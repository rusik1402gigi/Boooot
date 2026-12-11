const tg = window.Telegram?.WebApp;
if (tg) { tg.ready(); tg.expand(); try { tg.setHeaderColor('#090b11'); tg.setBackgroundColor('#090b11'); } catch(e) {} }

const $ = id => document.getElementById(id);
const audio = $('audio');
let tracks = [], current = -1, shuffle = false, repeat = false, objectUrls = [], favorites = new Set();

const fmt = s => { if (!Number.isFinite(s)) return '0:00'; const m=Math.floor(s/60), sec=Math.floor(s%60); return `${m}:${String(sec).padStart(2,'0')}`; };
function render() {
  $('trackCount').textContent = tracks.length;
  const list=$('playlist');
  if (!tracks.length) { list.innerHTML='<div class="empty"><span>♫</span><b>Здесь пока тихо</b><small>Нажми «＋» и добавь музыку с устройства</small></div>'; return; }
  list.innerHTML='';
  tracks.forEach((t,i)=>{
    const row=document.createElement('div'); row.className='track-row'+(i===current?' selected':'');
    const thumb=document.createElement('div'); thumb.className='track-thumb'; thumb.textContent=i===current&& !audio.paused?'♫':'♪';
    const details=document.createElement('div'); details.className='track-details';
    const name=document.createElement('b'); name.textContent=t.title;
    const artist=document.createElement('small'); artist.textContent=t.artist;
    const duration=document.createElement('span'); duration.className='track-duration'; duration.textContent=fmt(t.duration);
    details.append(name,artist); row.append(thumb,details,duration); row.addEventListener('click',()=>playIndex(i)); list.append(row);
  });
}
function setTrack(i, autoplay=true) {
  if (!tracks.length) return;
  current=(i+tracks.length)%tracks.length;
  audio.src=tracks[current].url;
  $('trackTitle').textContent=tracks[current].title;
  $('trackArtist').textContent=tracks[current].artist;
  $('cover').querySelector('img')?.remove();
  $('cover').style.background=tracks[current].cover ? 'transparent' : '';
  if (tracks[current].cover) { const img=document.createElement('img'); img.src=tracks[current].cover; $('cover').prepend(img); }
  $('favoriteBtn').textContent=favorites.has(current)?'♥':'♡';
  $('favoriteBtn').classList.toggle('active',favorites.has(current));
  $('stateLabel').textContent='СЕЙЧАС ИГРАЕТ';
  render();
  if (autoplay) audio.play().catch(()=>{});
}
function playIndex(i){setTrack(i,true)}
function next(){if(!tracks.length)return; let n=current; if(shuffle&&tracks.length>1){while(n===current)n=Math.floor(Math.random()*tracks.length)}else n=(current+1)%tracks.length;setTrack(n,true)}
function prev(){if(audio.currentTime>3){audio.currentTime=0;return} if(!tracks.length)return;setTrack((current-1+tracks.length)%tracks.length,true)}
$('addBtn').onclick=()=>$('fileInput').click();
$('fileInput').addEventListener('change',e=>{
  [...e.target.files].filter(f=>f.type.startsWith('audio/')||/\.(mp3|m4a|aac|ogg|wav|flac)$/i.test(f.name)).forEach(file=>{
    const url=URL.createObjectURL(file); objectUrls.push(url);
    const title=file.name.replace(/\.[^.]+$/,'');
    const t={title,artist:'Локальный файл',url,duration:0,cover:null};
    const probe=new Audio(); probe.src=url; probe.addEventListener('loadedmetadata',()=>{t.duration=probe.duration;render()},{once:true});
    tracks.push(t);
  });
  e.target.value=''; render(); if(current===-1&&tracks.length) setTrack(0,false);
});
$('playBtn').onclick=()=>{if(current<0){if(tracks.length)setTrack(0,true);else $('fileInput').click();return} if(audio.paused)audio.play().catch(()=>{});else audio.pause()};
$('nextBtn').onclick=next; $('prevBtn').onclick=prev;
$('shuffleBtn').onclick=()=>{shuffle=!shuffle;$('shuffleBtn').classList.toggle('active',shuffle)};
$('repeatBtn').onclick=()=>{repeat=!repeat;audio.loop=repeat;$('repeatBtn').classList.toggle('active',repeat)};
$('favoriteBtn').onclick=()=>{if(current<0)return;if(favorites.has(current))favorites.delete(current);else favorites.add(current);$('favoriteBtn').textContent=favorites.has(current)?'♥':'♡';$('favoriteBtn').classList.toggle('active',favorites.has(current))};
$('clearBtn').onclick=()=>{audio.pause();audio.removeAttribute('src');audio.load();objectUrls.forEach(URL.revokeObjectURL);objectUrls=[];tracks=[];current=-1;$('trackTitle').textContent='Выбери свой трек';$('trackArtist').textContent='Добавь аудиофайлы, чтобы начать';$('currentTime').textContent='0:00';$('duration').textContent='0:00';$('seek').value=0;$('playBtn').textContent='▶';$('stateLabel').textContent='ГОТОВ К ВОСПРОИЗВЕДЕНИЮ';render()};
$('volume').oninput=e=>audio.volume=Number(e.target.value); audio.volume=.85;
$('seek').oninput=e=>{if(Number.isFinite(audio.duration))audio.currentTime=(Number(e.target.value)/1000)*audio.duration};
audio.addEventListener('timeupdate',()=>{if(!audio.duration)return;$('seek').value=Math.round(audio.currentTime/audio.duration*1000);$('currentTime').textContent=fmt(audio.currentTime);$('duration').textContent=fmt(audio.duration)});
audio.addEventListener('play',()=>{$('playBtn').textContent='Ⅱ';$('stateLabel').textContent='ВОСПРОИЗВЕДЕНИЕ';$('player')?.classList.add('playing');render()});
audio.addEventListener('pause',()=>{$('playBtn').textContent='▶';$('stateLabel').textContent='ПАУЗА';$('player')?.classList.remove('playing');render()});
audio.addEventListener('ended',()=>{if(!repeat)next()});
audio.addEventListener('loadedmetadata',()=>{$('duration').textContent=fmt(audio.duration)});
render();