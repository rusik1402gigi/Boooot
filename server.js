const express = require("express");
const crypto = require("crypto");
const path = require("path");
const { Telegraf, Markup } = require("telegraf");

const BOT_TOKEN = process.env.BOT_TOKEN;
const WEBAPP_URL = process.env.WEBAPP_URL;
const PORT = Number(process.env.PORT || 3000);

if (!BOT_TOKEN) throw new Error("BOT_TOKEN is required");
if (!WEBAPP_URL || !WEBAPP_URL.startsWith("https://")) {
  throw new Error("WEBAPP_URL must be a public HTTPS URL");
}

const bot = new Telegraf(BOT_TOKEN);
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function validateTelegramInitData(initData) {
  if (!initData) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");
  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`).join("\n");
  const secretKey = crypto.createHmac("sha256", "WebAppData").update(BOT_TOKEN).digest();
  const calculatedHash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  const a = Buffer.from(calculatedHash, "hex"), b = Buffer.from(hash, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const authDate = Number(params.get("auth_date") || 0);
  if (!authDate || Math.floor(Date.now()/1000) - authDate > 86400) return null;
  try { return JSON.parse(params.get("user") || "null"); } catch { return null; }
}

bot.start(ctx => ctx.reply(
  "🎧 Добро пожаловать в Glass Player!\\n\\nОткрой плеер, добавляй аудиофайлы с устройства и управляй музыкой в интерфейсе Liquid Glass.",
  Markup.inlineKeyboard([Markup.button.webApp("Открыть Glass Player", WEBAPP_URL)])
));
bot.command("player", ctx => ctx.reply(
  "Твой музыкальный плеер готов:",
  Markup.inlineKeyboard([Markup.button.webApp("🎵 Открыть плеер", WEBAPP_URL)])
));
bot.help(ctx => ctx.reply("Команды:\\n/start — открыть Glass Player\\n/player — открыть плеер\\n/help — помощь"));

app.get("/health", (_req,res) => res.json({ok:true, app:"glass-player"}));
app.post("/api/auth", (req,res) => {
  const user = validateTelegramInitData(req.body?.initData);
  if (!user) return res.status(401).json({ok:false,error:"Invalid or expired Telegram initData"});
  res.json({ok:true,user:{id:user.id,first_name:user.first_name||"",username:user.username||null}});
});
app.get("*", (_req,res) => res.sendFile(path.join(__dirname,"public","index.html")));

const server = app.listen(PORT, () => {
  console.log(`Glass Player listening on ${PORT}`);
  bot.launch().then(() => console.log("Telegram bot started")).catch(err => {
    console.error("Telegram bot failed to start:", err); process.exit(1);
  });
});
function shutdown(signal){ bot.stop(signal); server.close(()=>process.exit(0)); }
process.once("SIGINT",()=>shutdown("SIGINT"));
process.once("SIGTERM",()=>shutdown("SIGTERM"));
