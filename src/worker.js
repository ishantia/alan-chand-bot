/**
 * ربات تلگرام نرخ ارز و طلا — Cloudflare Worker (ES Modules)
 * ----------------------------------------------------------
 * - وب‌هوک تلگرام: POST /webhook
 * - پخش همگانی توسط UptimeRobot: GET/HEAD /cron?token=YOUR_KEEPALIVE_TOKEN
 *
 * Environment Variables:
 *   BOT_TOKEN        توکن ربات تلگرام
 *   KEEPALIVE_TOKEN  توکن امنیتی برای اعتبارسنجی UptimeRobot
 *
 * KV Namespace binding:
 *   USER_STORE       ذخیره chat_id کاربران
 */

/**
 * تنظیمات کامل آیتم‌ها. ترتیب این آرایه دقیقاً باید با ترتیب کلیدها در
 * TGJU_API_KEYS یکی باشد، چون تطبیق هر آیتم با پاسخ API بر اساس
 * اندیس (index) در آرایه انجام می‌شود (نه شناسه‌ی برگشتی از API).
 *
 * toman: true یعنی مقدار خام API (که به ریال است) بر ۱۰ تقسیم می‌شود تا تومان شود.
 * decimals: تعداد رقم اعشار برای نمایش (پیش‌فرض ۰).
 */
const ITEMS_CONFIG = [
  // --- ارزها ---
  { key: "137203", icon: "🇺🇸", label: "دلار آمریکا", unit: "تومان", toman: true, decimals: 0, section: "currency" },
  { key: "137205", icon: "🇪🇺", label: "یورو اروپا", unit: "تومان", toman: true, decimals: 0, section: "currency" },
  { key: "137207", icon: "🇬🇧", label: "پوند انگلیس", unit: "تومان", toman: true, decimals: 0, section: "currency" },
  { key: "137223", icon: "🇨🇭", label: "فرانک سوئیس", unit: "تومان", toman: true, decimals: 0, section: "currency" },
  { key: "137221", icon: "🇨🇦", label: "دلار کانادا", unit: "تومان", toman: true, decimals: 0, section: "currency" },
  { key: "137225", icon: "🇹🇷", label: "لیر ترکیه", unit: "تومان", toman: true, decimals: 0, section: "currency" },
  { key: "137214", icon: "🇷🇺", label: "روبل روسیه", unit: "تومان", toman: true, decimals: 0, section: "currency" },
  { key: "137228", icon: "🇮🇳", label: "روپیه هند", unit: "تومان", toman: true, decimals: 0, section: "currency" },
  { key: "137222", icon: "🇨🇳", label: "یوان چین", unit: "تومان", toman: true, decimals: 0, section: "currency" },
  { key: "137217", icon: "🇮🇶", label: "دینار عراق", unit: "تومان", toman: true, decimals: 0, section: "currency" },
  { key: "137206", icon: "🇦🇪", label: "درهم امارات", unit: "تومان", toman: true, decimals: 0, section: "currency" },
  // --- طلا و سکه ---
  { key: "137137", icon: "•", label: "سکه", unit: "تومان", toman: true, decimals: 0, section: "gold" },
  { key: "137120", icon: "•", label: "هر مثقال طلا", unit: "تومان", toman: true, decimals: 0, section: "gold" },
  { key: "137121", icon: "•", label: "هر گرم طلا 18 عیار 750", unit: "تومان", toman: true, decimals: 0, section: "gold" },
  // --- ارزهای دیجیتال ---
  { key: "398110", icon: "💵", label: "تتر", unit: "تومان", toman: true, decimals: 0, section: "crypto" },
  { key: "398096", icon: "💰", label: "بیت کوین", unit: "دلار", toman: false, decimals: 2, section: "crypto" },
  { key: "398097", icon: "💰", label: "اتریوم", unit: "دلار", toman: false, decimals: 2, section: "crypto" },
  { key: "764637", icon: "💰", label: "تون‌کوین", unit: "دلار", toman: false, decimals: 2, section: "crypto" },
];

const CODE_VERSION = "v4-key-sorted-fix-2026-07-21";

const TGJU_API_URL = `https://api.tgju.org/v1/widget/tmp?keys=${ITEMS_CONFIG.map((i) => i.key).join(",")}`;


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

/** کاماگذاری سه‌رقمی با ارقام لاتین + پشتیبانی از رقم اعشار و تقسیم بر ۱۰ (ریال به تومان) */
function formatPriceLatin(value, divideByTen, decimals) {
  if (value === null || value === undefined || value === "") return "-";

  const cleaned = String(value).replace(/[^\d.-]/g, "");
  let num = Number(cleaned);
  if (Number.isNaN(num)) return String(value);

  if (divideByTen) num = num / 10;

  const negative = num < 0;
  const fixed = Math.abs(num).toFixed(decimals || 0);
  let [intPart, decPart] = fixed.split(".");
  intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  let result = intPart + (decPart ? "." + decPart : "");
  if (negative) result = "-" + result;
  return result;
}

/**
 * تبدیل تاریخ میلادی به شمسی (جلالی) — الگوریتم خودکفا، استفاده به‌عنوان fallback
 * در صورتی که Intl.DateTimeFormat با تقویم فارسی در دسترس نباشد.
 */
function gregorianToJalaliFallback(gy, gm, gd) {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy;
  if (gy > 1600) {
    jy = 979;
    gy -= 1600;
  } else {
    jy = 0;
    gy -= 621;
  }
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) -
    80 +
    gd +
    g_d_m[gm - 1];
  jy += 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let jm, jd;
  if (days < 186) {
    jm = 1 + Math.floor(days / 31);
    jd = 1 + (days % 31);
  } else {
    jm = 7 + Math.floor((days - 186) / 30);
    jd = 1 + ((days - 186) % 30);
  }
  const PERSIAN_WEEKDAYS = { 0: "یکشنبه", 1: "دوشنبه", 2: "سه‌شنبه", 3: "چهارشنبه", 4: "پنجشنبه", 5: "جمعه", 6: "شنبه" };
  const PERSIAN_MONTHS = ["", "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
  const utcDate = new Date(Date.UTC(gy, gm - 1, gd));
  return {
    weekday: PERSIAN_WEEKDAYS[utcDate.getUTCDay()],
    monthName: PERSIAN_MONTHS[jm],
    jy,
    jd,
  };
}

/**
 * تاریخ و ساعت *فعلی* به وقت تهران، به تقویم شمسی — همیشه لحظه‌ی واقعیِ اجرا را برمی‌گرداند
 * (نه زمان API). ترجیحاً از Intl (که در Cloudflare Workers با ICU کامل در دسترس است) استفاده
 * می‌شود؛ در صورت بروز خطا به الگوریتم دستی fallback می‌کند.
 */
function getCurrentTehranJalaliHeader() {
  const now = new Date();

  try {
    const dtf = new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-latn", {
      timeZone: "Asia/Tehran",
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    const parts = dtf.formatToParts(now);
    const get = (type) => parts.find((p) => p.type === type)?.value ?? "";

    const weekday = get("weekday");
    const day = get("day");
    const month = get("month");
    const year = get("year");
    let hour = get("hour");
    const minute = get("minute");
    if (hour === "24") hour = "00";

    return {
      dateLine: `${toPersianDigits(day)} ${month} ${toPersianDigits(year)}`,
      weekday,
      timeLine: `${toPersianDigits(hour)}:${toPersianDigits(minute)}`,
    };
  } catch (e) {
    // --- Fallback: محاسبه دستی در صورت نبود پشتیبانی Intl از تقویم فارسی ---
    const iranMs = now.getTime() + 3.5 * 3600 * 1000;
    const d = new Date(iranMs);
    const gy = d.getUTCFullYear();
    const gm = d.getUTCMonth() + 1;
    const gd = d.getUTCDate();
    const { weekday, monthName, jy, jd } = gregorianToJalaliFallback(gy, gm, gd);
    const pad = (n) => String(n).padStart(2, "0");

    return {
      dateLine: `${toPersianDigits(jd)} ${monthName} ${toPersianDigits(jy)}`,
      weekday,
      timeLine: toPersianDigits(`${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`),
    };
  }
}

/** دریافت و پارس داده از API tgju
 *
 * نکته مهم: پاسخ tgju آیتم‌ها را بر اساس ترتیب درخواستی کلیدها برنمی‌گرداند؛
 * بلکه همیشه بر اساس شماره کلید به‌صورت صعودی مرتب می‌کند. بنابراین ابتدا
 * کلیدها را صعودی مرتب می‌کنیم تا با پاسخ API هم‌تراز شوند، سپس با استفاده
 * از مقدار کلید (نه موقعیت در URL) قیمت درست را به هر آیتم نسبت می‌دهیم.
 */
async function fetchPrices() {
  // پارامتر ضدِ-کش برای جلوگیری از دریافت پاسخ تکراری/کش‌شده
  const bustedUrl = `${TGJU_API_URL}&_=${Date.now()}`;

  let response;
  try {
    response = await fetch(bustedUrl, {
      method: "GET",
      cf: { cacheTtl: 0, cacheEverything: false },
      headers: {
        "User-Agent": TGJU_USER_AGENT,
        Accept: "application/json,text/plain,*/*",
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
      },
    });
  } catch (e) {
    throw new Error(`tgju API fetch failed: ${e.message}`);
  }

  if (!response.ok) {
    throw new Error(`tgju API error: HTTP ${response.status}`);
  }

  const data = await response.json();
  const indicators = data?.response?.indicators;

  if (!Array.isArray(indicators)) {
    throw new Error("tgju API: unexpected response shape (indicators missing)");
  }

  // کلیدها را صعودی مرتب می‌کنیم تا با ترتیب واقعی پاسخ API هم‌تراز شوند
  const sortedConfigs = [...ITEMS_CONFIG].sort((a, b) => Number(a.key) - Number(b.key));

  const priceByKey = {};
  sortedConfigs.forEach((config, index) => {
    const raw = indicators[index];
    priceByKey[config.key] = raw ? formatPriceLatin(raw.p, config.toman, config.decimals) : "-";
  });

  // خروجی نهایی را به همان ترتیب نمایشیِ اصلی ITEMS_CONFIG برمی‌گردانیم
  return ITEMS_CONFIG.map((config) => ({
    ...config,
    price: priceByKey[config.key] ?? "-",
  }));
}

/** ساخت متن پیام نهایی قیمت‌ها مطابق قالب درخواستی */
function buildPriceMessage(items) {
  const { dateLine, weekday, timeLine } = getCurrentTehranJalaliHeader();

  const lines = [
    "◄ نرخ ارز و طلا در بازار آزاد :",
    "",
    `• تاریخ : ${weekday} ${dateLine}`,
    `• ساعت : ${timeLine}`,
    "",
  ];

  const currencyItems = items.filter((i) => i.section === "currency");
  const goldItems = items.filter((i) => i.section === "gold");
  const cryptoItems = items.filter((i) => i.section === "crypto");

  for (const item of currencyItems) {
    lines.push(`\u200F${item.icon} ${item.label} : ${item.price} ${item.unit}`);
  }

  lines.push("~ ~ ~ ~ ~ ~");

  for (const item of goldItems) {
    lines.push(`\u200F${item.icon} ${item.label} : ${item.price} ${item.unit}`);
  }

  if (cryptoItems.length > 0) {
    lines.push("~ ~ ~ ~ ~ ~");
    lines.push("◄ قیمت ارزهای دیجیتال:");
    lines.push("");
    for (const item of cryptoItems) {
      lines.push(`\u200F${item.icon}  ${item.label} : ${item.price} ${item.unit}`);
    }
  }

  return lines.join("\n").trim();
}

/** ارسال پیام به یک chat_id مشخص از طریق Telegram Bot API (متن ساده، بدون parse_mode) */
async function sendTelegramMessage(botToken, chatId, text) {
  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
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
      version: CODE_VERSION,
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