/**
 * ربات تلگرام نرخ ارز و طلا — Cloudflare Worker (ES Modules)
 * ----------------------------------------------------------
 * - وب‌هوک تلگرام: POST /webhook
 * - پخش همگانی توسط UptimeRobot: GET /cron?token=YOUR_KEEPALIVE_TOKEN
 *
 * Environment Variables:
 *   BOT_TOKEN        توکن ربات تلگرام
 *   KEEPALIVE_TOKEN  توکن امنیتی برای اعتبارسنجی UptimeRobot
 *
 * KV Namespace binding:
 *   USER_STORE       ذخیره chat_id کاربران
 */

const TGJU_API_URL =
  "https://api.tgju.org/v1/widget/tmp?keys=137121,137122,391292,137138,137139,137140,137141,137203,137205,137206,137225";

const TGJU_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";

const WELCOME_MESSAGE =
  "سلام! به ربات اعلام قیمت خوش آمدید. از این پس هر ۱۵ دقیقه لیست آخرین قیمت‌ها برای شما ارسال می‌شود.";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** تبدیل ارقام انگلیسی به فارسی */
function toPersianDigits(input) {
  const persian = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return String(input).replace(/[0-9]/g, (d) => persian[Number(d)]);
}

/**
 * جداکننده سه‌رقمی (کاماگذاری) + تبدیل به ارقام فارسی
 * ورودی می‌تواند رشته یا عدد باشد (ممکن است شامل اعشار یا علامت منفی باشد)
 */
function formatPrice(value) {
  if (value === null || value === undefined || value === "") return "-";

  // فقط ارقام، نقطه اعشار و علامت منفی را نگه می‌داریم
  const cleaned = String(value).replace(/[^\d.-]/g, "");
  const num = Number(cleaned);
  if (Number.isNaN(num)) return toPersianDigits(String(value));

  const negative = num < 0;
  const absNum = Math.abs(num);

  // جداسازی بخش صحیح و اعشاری
  const parts = absNum.toString().split(".");
  let intPart = parts[0];
  const decPart = parts[1];

  // کاماگذاری سه‌رقمی
  intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  let result = intPart + (decPart ? "." + decPart : "");
  if (negative) result = "-" + result;

  return toPersianDigits(result);
}

/** فرمت زمان به تاریخ/ساعت شمسی-عددی با ارقام فارسی (بر اساس timestamp یونیکس یا رشته) */
function formatUpdatedTime(value) {
  let date;
  if (!value) {
    date = new Date();
  } else if (typeof value === "number" || /^\d+$/.test(String(value))) {
    // timestamp به ثانیه یا میلی‌ثانیه
    const num = Number(value);
    date = new Date(num > 1e12 ? num : num * 1000);
  } else {
    date = new Date(value);
    if (Number.isNaN(date.getTime())) date = new Date();
  }

  const pad = (n) => String(n).padStart(2, "0");
  const hh = pad(date.getUTCHours());
  const mm = pad(date.getUTCMinutes());
  const ss = pad(date.getUTCSeconds());
  const yyyy = date.getUTCFullYear();
  const mo = pad(date.getUTCMonth() + 1);
  const dd = pad(date.getUTCDate());

  return toPersianDigits(`${hh}:${mm}:${ss} - ${yyyy}-${mo}-${dd}`);
}

/** دریافت و پارس داده از API tgju */
async function fetchPrices() {
  const response = await fetch(TGJU_API_URL, {
    headers: {
      "User-Agent": TGJU_USER_AGENT,
      Accept: "application/json,text/plain,*/*",
    },
  });

  if (!response.ok) {
    throw new Error(`tgju API error: HTTP ${response.status}`);
  }

  const data = await response.json();
  const indicators = data?.response?.indicators;

  if (!Array.isArray(indicators)) {
    throw new Error("tgju API: unexpected response shape (indicators missing)");
  }

  return indicators.map((item) => ({
    title: item.title ?? "نامشخص",
    price: formatPrice(item.p),
    high: formatPrice(item.h),
    low: formatPrice(item.l),
    updatedAt: formatUpdatedTime(item.updated_at ?? item.t),
  }));
}

/** ساخت متن پیام نهایی قیمت‌ها */
function buildPriceMessage(items) {
  const now = formatUpdatedTime(Date.now() / 1000);

  const lines = [
    "📊 *لیست قیمت‌های لحظه‌ای*",
    `⏱ *زمان بروزرسانی:* ${now}`,
    "__________________________________",
    "",
  ];

  for (const item of items) {
    lines.push(`🔹 *${escapeMarkdown(item.title)}*`);
    lines.push(`💰 قیمت فعلی: ${item.price} ریال`);
    lines.push(`📈 بالاترین: ${item.high} | 📉 پایین‌ترین: ${item.low}`);
    lines.push("");
  }

  return lines.join("\n").trim();
}

/** جلوگیری از شکستن فرمت Markdown تلگرام در صورت وجود کاراکترهای خاص در عنوان */
function escapeMarkdown(text) {
  return String(text).replace(/([_*[\]()~`>#+\-=|{}.!])/g, "\\$1");
}

/** ارسال پیام به یک chat_id مشخص از طریق Telegram Bot API */
async function sendTelegramMessage(botToken, chatId, text) {
  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: "Markdown",
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    console.error(`Failed to send message to ${chatId}: ${res.status} ${errBody}`);
    return false;
  }
  return true;
}

/** ذخیره chat_id در KV (در صورت عدم وجود) */
async function saveChatId(kv, chatId) {
  const key = `chat:${chatId}`;
  const existing = await kv.get(key);
  if (existing === null) {
    await kv.put(key, "1");
  }
}

/** خواندن تمام chat_idهای ذخیره‌شده از KV (با صفحه‌بندی خودکار) */
async function getAllChatIds(kv) {
  const chatIds = [];
  let cursor = undefined;

  do {
    const list = await kv.list({ prefix: "chat:", cursor });
    for (const key of list.keys) {
      chatIds.push(key.name.replace("chat:", ""));
    }
    cursor = list.list_complete ? undefined : list.cursor;
  } while (cursor);

  return chatIds;
}

// ---------------------------------------------------------------------------
// Route Handlers
// ---------------------------------------------------------------------------

async function handleWebhook(request, env) {
  let update;
  try {
    update = await request.json();
  } catch (e) {
    return new Response("Bad Request", { status: 400 });
  }

  const message = update?.message;
  const chatId = message?.chat?.id;
  const text = message?.text ?? "";

  if (!chatId) {
    // آپدیت‌هایی که پیام معمولی ندارند (مثل callback_query) نادیده گرفته می‌شوند
    return new Response("OK", { status: 200 });
  }

  if (text.startsWith("/start")) {
    try {
      await saveChatId(env.USER_STORE, chatId);
    } catch (e) {
      console.error("KV save error:", e);
    }

    try {
      await sendTelegramMessage(env.BOT_TOKEN, chatId, WELCOME_MESSAGE);
    } catch (e) {
      console.error("Failed to send welcome message:", e);
    }

    try {
      const items = await fetchPrices();
      const priceMessage = buildPriceMessage(items);
      await sendTelegramMessage(env.BOT_TOKEN, chatId, priceMessage);
    } catch (e) {
      console.error("Failed to fetch/send initial prices:", e);
      await sendTelegramMessage(
        env.BOT_TOKEN,
        chatId,
        "⚠️ در حال حاضر امکان دریافت قیمت‌ها وجود ندارد. لطفاً کمی بعد دوباره تلاش کنید."
      ).catch(() => {});
    }
  }

  return new Response("OK", { status: 200 });
}

async function handleCronBroadcast(request, env) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  const isHead = request.method === "HEAD";

  // برای متد HEAD طبق استاندارد HTTP نباید بدنه‌ای در پاسخ باشد،
  // اما منطق کامل پخش قیمت‌ها همچنان باید اجرا شود (چون UptimeRobot
  // در پلن رایگان فقط درخواست HEAD می‌فرستد).
  const respond = (bodyObj, status) =>
    new Response(isHead ? null : JSON.stringify(bodyObj), {
      status,
      headers: { "Content-Type": "application/json" },
    });

  if (!env.KEEPALIVE_TOKEN || token !== env.KEEPALIVE_TOKEN) {
    return isHead ? new Response(null, { status: 401 }) : new Response("Unauthorized", { status: 401 });
  }

  let items;
  try {
    items = await fetchPrices();
  } catch (e) {
    console.error("Failed to fetch prices for broadcast:", e);
    return respond({ success: false, error: "price_fetch_failed" }, 502);
  }

  const message = buildPriceMessage(items);

  let chatIds = [];
  try {
    chatIds = await getAllChatIds(env.USER_STORE);
  } catch (e) {
    console.error("Failed to read chat ids from KV:", e);
    return respond({ success: false, error: "kv_read_failed" }, 500);
  }

  let successCount = 0;
  for (const chatId of chatIds) {
    try {
      const ok = await sendTelegramMessage(env.BOT_TOKEN, chatId, message);
      if (ok) successCount++;
    } catch (e) {
      console.error(`Error sending to ${chatId}:`, e);
    }
  }

  return respond(
    {
      success: true,
      broadcast_count: successCount,
      total_users: chatIds.length,
    },
    200
  );
}

// ---------------------------------------------------------------------------
// Entry Point
// ---------------------------------------------------------------------------

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    try {
      if (request.method === "POST" && (url.pathname === "/webhook" || url.pathname === "/")) {
        return await handleWebhook(request, env);
      }

      if ((request.method === "GET" || request.method === "HEAD") && url.pathname === "/cron") {
        return await handleCronBroadcast(request, env);
      }

      return new Response("Not Found", { status: 404 });
    } catch (err) {
      console.error("Unhandled error:", err);
      return new Response(
        JSON.stringify({ success: false, error: "internal_error" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  },
};