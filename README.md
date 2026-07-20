# 📈 الان چند؟ | Alan Chand Telegram Bot

ربات تلگرام اعلام نرخ لحظه‌ای و زمان‌بندی‌شده‌ی طلا، سکه و ارز. میزبانی‌شده روی شبکه Edge کلاودفلر (Serverless).

---

### 🛠 پیش‌نیازها
1. نصب [Node.js](https://nodejs.org/)
2. اکانت [Cloudflare](https://dash.cloudflare.com/)
3. اکانت [UptimeRobot](https://uptimerobot.com/)
4. توکن ربات تلگرام از [BotFather@](https://t.me/BotFather)

---

### 🚀 مراحل راه‌اندازی و دیپلوی با VSCode

#### ۱. ورود به اکانت کلاودفلر در ترمینال
ترمینال VSCode را باز کرده و دستور زیر را اجرا کنید تا به حساب کلاودفلر متصل شوید:
```bash
npx wrangler login
```

#### ۲. ساخت KV Namespace
جهت ذخیره `chat_id` کاربران دستور زیر را بزنید:
```bash
npx wrangler kv:namespace create USER_STORE
```
*آیدی خروجی داده‌شده را کپی کرده و در فایل `wrangler.toml` بخش `id` قرار دهید.*

#### ۳. تعریف متغیرهای محیطی امن (Secrets)
```bash
npx wrangler secret put BOT_TOKEN
# توکن دریافتی از BotFather را وارد کنید

npx wrangler secret put KEEPALIVE_TOKEN
# یک توکن امنیتی سفارشی وارد کنید
```

#### ۴. دیپلوی پروژه روی کلاودفلر
```bash
npx wrangler deploy
```

---

### 🔗 تنظیمات وب‌هوک و UptimeRobot

#### ۱. ست کردن Webhook تلگرام
آدرس URL ورکر را که بعد از دیپلوی دریافت کردید، در لینک زیر جایگذاری و در مرورگر باز کنید:
```text
https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=https://<YOUR_WORKER_URL>/webhook
```

#### ۲. تنظیم UptimeRobot (تارگت ۱۵ دقیقه‌ای)
یک مانیتور جدید از نوع **HTTP(s)** در UptimeRobot بسازید:
* **URL:** `https://<YOUR_WORKER_URL>/cron?token=<YOUR_KEEPALIVE_TOKEN>`
* **Interval:** Every 15 minutes (یا 5 دقیقه بر اساس پلن رایگان)
*(این مسیر از متدهای GET و HEAD پشتیبانی کامل می‌کند).*
