const ITEMS_CONFIG = [
  { key: "137203", icon: "🇺🇸", label: "دلار آمریکا", tomanEligible: true, decimals: 0, section: "currency" },
  { key: "137205", icon: "🇪🇺", label: "یورو اروپا", tomanEligible: true, decimals: 0, section: "currency" },
  { key: "137207", icon: "🇬🇧", label: "پوند انگلیس", tomanEligible: true, decimals: 0, section: "currency" },
  { key: "137223", icon: "🇨🇭", label: "فرانک سوئیس", tomanEligible: true, decimals: 0, section: "currency" },
  { key: "137221", icon: "🇨🇦", label: "دلار کانادا", tomanEligible: true, decimals: 0, section: "currency" },
  { key: "137225", icon: "🇹🇷", label: "لیر ترکیه", tomanEligible: true, decimals: 0, section: "currency" },
  { key: "137214", icon: "🇷🇺", label: "روبل روسیه", tomanEligible: true, decimals: 0, section: "currency" },
  { key: "137228", icon: "🇮🇳", label: "روپیه هند", tomanEligible: true, decimals: 0, section: "currency" },
  { key: "137222", icon: "🇨🇳", label: "یوان چین", tomanEligible: true, decimals: 0, section: "currency" },
  { key: "137217", icon: "🇮🇶", label: "دینار عراق", tomanEligible: true, decimals: 0, section: "currency" },
  { key: "137206", icon: "🇦🇪", label: "درهم امارات", tomanEligible: true, decimals: 0, section: "currency" },
  { key: "137137", icon: "•", label: "سکه", tomanEligible: true, decimals: 0, section: "gold" },
  { key: "137120", icon: "•", label: "هر مثقال طلا", tomanEligible: true, decimals: 0, section: "gold" },
  { key: "137121", icon: "•", label: "هر گرم طلا 18 عیار 750", tomanEligible: true, decimals: 0, section: "gold" },
  { key: "398110", icon: "💵", label: "تتر", tomanEligible: true, decimals: 0, section: "crypto" },
  { key: "398096", icon: "💰", label: "بیت کوین", tomanEligible: false, fixedUnit: "دلار", decimals: 2, section: "crypto" },
  { key: "398097", icon: "💰", label: "اتریوم", tomanEligible: false, fixedUnit: "دلار", decimals: 2, section: "crypto" },
  { key: "764637", icon: "💰", label: "تون‌کوین", tomanEligible: false, fixedUnit: "دلار", decimals: 2, section: "crypto" },
];

const CODE_VERSION = "v6-unit-toggle-2026-07-21";

const TGJU_API_URL = `https://api.tgju.org/v1/widget/tmp?keys=${ITEMS_CONFIG.map((i) => i.key).join(",")}`;

const TGJU_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";

const WELCOME_MESSAGE =
  "سلام! به ربات اعلام قیمت خوش آمدید.\nارسال خودکار برای شما فعال است و هر ۱۵ دقیقه لیست آخرین قیمت‌ها ارسال می‌شود.\nهر وقت خواستید بلافاصله قیمت لحظه‌ای رو ببینید، دستور /list رو بزنید.\nبرای مدیریت تنظیمات (ارسال خودکار، واحد نمایش) دستور /settings رو بزنید.";

const MENU_TEXT = "⚙️ تنظیمات ربات نرخ ارز و طلا:";

const HELP_TEXT =
  "ℹ️ راهنمای ربات:\n\n" +
  "🔔 ارسال خودکار: روشن/خاموش کردن ارسال دوره‌ای قیمت‌ها (هر ~۱۵ دقیقه)\n" +
  "💱 واحد نمایش: تغییر واحد نمایش قیمت‌های ریالی بین تومان و ریال\n\n" +
  "در گروه‌ها:\n" +
  "• برای دریافت لیست فوری، پیامی شامل «الان چنده» بفرستید\n" +
  "• برای باز کردن این منو، پیامی شامل «منو» بفرستید\n" +
  "(تغییر ارسال خودکار و واحد نمایش در گروه فقط برای ادمین‌ها مجاز است)";

const GROUP_LIST_TRIGGER = "الان چنده";
const GROUP_MENU_TRIGGER = "منو";

function toPersianDigits(input) {
  const persian = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return String(input).replace(/[0-9]/g, (d) => persian[Number(d)]);
}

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
  return { weekday: PERSIAN_WEEKDAYS[utcDate.getUTCDay()], monthName: PERSIAN_MONTHS[jm], jy, jd };
}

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

async function fetchRawPrices() {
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
  if (!response.ok) throw new Error(`tgju API error: HTTP ${response.status}`);

  const data = await response.json();
  const indicators = data?.response?.indicators;
  if (!Array.isArray(indicators)) throw new Error("tgju API: unexpected response shape (indicators missing)");

  const sortedConfigs = [...ITEMS_CONFIG].sort((a, b) => Number(a.key) - Number(b.key));
  const rawByKey = {};
  sortedConfigs.forEach((config, index) => {
    const raw = indicators[index];
    rawByKey[config.key] = raw ? raw.p : null;
  });
  return rawByKey;
}

function formatItemsForDisplay(rawByKey, unitPref) {
  return ITEMS_CONFIG.map((config) => {
    const divideByTen = config.tomanEligible && unitPref !== "rial";
    const unit = config.tomanEligible ? (unitPref === "rial" ? "ریال" : "تومان") : config.fixedUnit;
    const price = formatPriceLatin(rawByKey[config.key], divideByTen, config.decimals);
    return { ...config, price, unit };
  });
}

function buildPriceMessage(items) {
  const { dateLine, weekday, timeLine } = getCurrentTehranJalaliHeader();
  const lines = ["◄ نرخ ارز و طلا در بازار آزاد :", "", `• تاریخ : ${weekday} ${dateLine}`, `• ساعت : ${timeLine}`, ""];

  const currencyItems = items.filter((i) => i.section === "currency");
  const goldItems = items.filter((i) => i.section === "gold");
  const cryptoItems = items.filter((i) => i.section === "crypto");

  for (const item of currencyItems) lines.push(`\u200F${item.icon} ${item.label} : ${item.price} ${item.unit}`);
  lines.push("~ ~ ~ ~ ~ ~");
  for (const item of goldItems) lines.push(`\u200F${item.icon} ${item.label} : ${item.price} ${item.unit}`);

  if (cryptoItems.length > 0) {
    lines.push("~ ~ ~ ~ ~ ~");
    lines.push("◄ قیمت ارزهای دیجیتال:");
    lines.push("");
    for (const item of cryptoItems) lines.push(`\u200F${item.icon}  ${item.label} : ${item.price} ${item.unit}`);
  }

  return lines.join("\n").trim();
}

async function sendTelegramMessage(botToken, chatId, text, replyMarkup) {
  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
  const body = { chat_id: chatId, text };
  if (replyMarkup) body.reply_markup = replyMarkup;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    console.error(`Failed to send message to ${chatId}: ${res.status} ${errBody}`);
    return false;
  }
  return true;
}

async function editMessageReplyMarkup(botToken, chatId, messageId, replyMarkup) {
  const url = `https://api.telegram.org/bot${botToken}/editMessageReplyMarkup`;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, message_id: messageId, reply_markup: replyMarkup }),
    });
  } catch (e) {
    console.error("editMessageReplyMarkup failed:", e);
  }
}

async function answerCallbackQuery(botToken, callbackQueryId, text, showAlert) {
  const url = `https://api.telegram.org/bot${botToken}/answerCallbackQuery`;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callback_query_id: callbackQueryId, text: text || undefined, show_alert: !!showAlert }),
    });
  } catch (e) {
    console.error("answerCallbackQuery failed:", e);
  }
}

async function isChatAdmin(botToken, chatId, userId) {
  const url = `https://api.telegram.org/bot${botToken}/getChatMember?chat_id=${chatId}&user_id=${userId}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    const status = data?.result?.status;
    return status === "creator" || status === "administrator";
  } catch (e) {
    console.error("getChatMember failed:", e);
    return false;
  }
}

function buildMenuKeyboard(autoEnabled, unitPref) {
  return {
    inline_keyboard: [
      [{ text: autoEnabled ? "🔔 ارسال خودکار: روشن ✅" : "🔕 ارسال خودکار: خاموش ❌", callback_data: "toggle_auto" }],
      [
        {
          text: unitPref === "rial" ? "💱 واحد: ریال (تغییر به تومان)" : "💱 واحد: تومان (تغییر به ریال)",
          callback_data: "toggle_unit",
        },
      ],
      [{ text: "ℹ️ راهنما", callback_data: "help" }],
    ],
  };
}

function parseChatSettings(raw) {
  if (!raw) return { auto: true, isGroup: false, unit: "toman" };
  if (raw === "1") return { auto: true, isGroup: false, unit: "toman" };
  try {
    const parsed = JSON.parse(raw);
    return {
      auto: parsed.auto !== false,
      isGroup: !!parsed.isGroup,
      unit: parsed.unit === "rial" ? "rial" : "toman",
    };
  } catch (e) {
    return { auto: true, isGroup: false, unit: "toman" };
  }
}

async function ensureChatRegistered(kv, chatId, isGroup) {
  const key = `chat:${chatId}`;
  const existing = await kv.get(key);
  if (existing === null) {
    const settings = { auto: true, isGroup, unit: "toman" };
    await kv.put(key, JSON.stringify(settings));
    return settings;
  }
  return parseChatSettings(existing);
}

async function toggleAutoBroadcast(kv, chatId, isGroup) {
  const key = `chat:${chatId}`;
  const existing = await kv.get(key);
  const current = parseChatSettings(existing);
  const updated = { auto: !current.auto, isGroup, unit: current.unit };
  await kv.put(key, JSON.stringify(updated));
  return updated;
}

async function toggleUnitPreference(kv, chatId, isGroup) {
  const key = `chat:${chatId}`;
  const existing = await kv.get(key);
  const current = parseChatSettings(existing);
  const newUnit = current.unit === "rial" ? "toman" : "rial";
  const updated = { auto: current.auto, isGroup, unit: newUnit };
  await kv.put(key, JSON.stringify(updated));
  return updated;
}

async function getAutoBroadcastChats(kv) {
  const chats = [];
  let cursor = undefined;
  do {
    const list = await kv.list({ prefix: "chat:", cursor });
    for (const keyInfo of list.keys) {
      const raw = await kv.get(keyInfo.name);
      const settings = parseChatSettings(raw);
      if (settings.auto) {
        chats.push({ chatId: keyInfo.name.replace("chat:", ""), unit: settings.unit });
      }
    }
    cursor = list.list_complete ? undefined : list.cursor;
  } while (cursor);
  return chats;
}

async function sendImmediateList(env, chatId, unitPref) {
  try {
    const rawByKey = await fetchRawPrices();
    const items = formatItemsForDisplay(rawByKey, unitPref);
    const priceMessage = buildPriceMessage(items);
    await sendTelegramMessage(env.BOT_TOKEN, chatId, priceMessage);
  } catch (e) {
    console.error("Failed to fetch/send prices:", e);
    await sendTelegramMessage(
      env.BOT_TOKEN,
      chatId,
      "⚠️ در حال حاضر امکان دریافت قیمت‌ها وجود ندارد. لطفاً کمی بعد دوباره تلاش کنید."
    ).catch(() => {});
  }
}

async function handleCallbackQuery(cq, env) {
  const data = cq.data;
  const chat = cq.message?.chat;
  const chatId = chat?.id;
  const messageId = cq.message?.message_id;
  const userId = cq.from?.id;
  const isGroupChat = chat?.type && chat.type !== "private";

  if (!chatId) {
    await answerCallbackQuery(env.BOT_TOKEN, cq.id, "", false);
    return;
  }

  if (data === "help") {
    await answerCallbackQuery(env.BOT_TOKEN, cq.id, HELP_TEXT, true);
    return;
  }

  if (data === "toggle_auto") {
    if (isGroupChat) {
      const admin = await isChatAdmin(env.BOT_TOKEN, chatId, userId);
      if (!admin) {
        await answerCallbackQuery(env.BOT_TOKEN, cq.id, "فقط ادمین‌های گروه می‌توانند این تنظیم را تغییر دهند.", true);
        return;
      }
    }
    const newSettings = await toggleAutoBroadcast(env.USER_STORE, chatId, !!isGroupChat);
    await answerCallbackQuery(env.BOT_TOKEN, cq.id, `ارسال خودکار ${newSettings.auto ? "روشن" : "خاموش"} شد.`, false);
    if (messageId) {
      await editMessageReplyMarkup(env.BOT_TOKEN, chatId, messageId, buildMenuKeyboard(newSettings.auto, newSettings.unit));
    }
    return;
  }

  if (data === "toggle_unit") {
    if (isGroupChat) {
      const admin = await isChatAdmin(env.BOT_TOKEN, chatId, userId);
      if (!admin) {
        await answerCallbackQuery(env.BOT_TOKEN, cq.id, "فقط ادمین‌های گروه می‌توانند این تنظیم را تغییر دهند.", true);
        return;
      }
    }
    const newSettings = await toggleUnitPreference(env.USER_STORE, chatId, !!isGroupChat);
    await answerCallbackQuery(
      env.BOT_TOKEN,
      cq.id,
      `واحد نمایش به ${newSettings.unit === "rial" ? "ریال" : "تومان"} تغییر کرد.`,
      false
    );
    if (messageId) {
      await editMessageReplyMarkup(env.BOT_TOKEN, chatId, messageId, buildMenuKeyboard(newSettings.auto, newSettings.unit));
    }
    return;
  }

  await answerCallbackQuery(env.BOT_TOKEN, cq.id, "", false);
}

async function handleWebhook(request, env) {
  let update;
  try {
    update = await request.json();
  } catch (e) {
    return new Response("Bad Request", { status: 400 });
  }

  if (update.callback_query) {
    await handleCallbackQuery(update.callback_query, env);
    return new Response("OK", { status: 200 });
  }

  if (update.my_chat_member) {
    try {
      const chat = update.my_chat_member.chat;
      const newStatus = update.my_chat_member.new_chat_member?.status;
      if (chat && (newStatus === "member" || newStatus === "administrator")) {
        await ensureChatRegistered(env.USER_STORE, chat.id, chat.type !== "private");
      }
    } catch (e) {
      console.error("my_chat_member handling error:", e);
    }
    return new Response("OK", { status: 200 });
  }

  const message = update.message;
  if (!message) return new Response("OK", { status: 200 });

  const chatId = message.chat?.id;
  const chatType = message.chat?.type;
  const text = message.text ?? "";
  if (!chatId) return new Response("OK", { status: 200 });

  const isPrivate = chatType === "private";

  try {
    if (isPrivate) {
      if (text.startsWith("/start")) {
        const settings = await ensureChatRegistered(env.USER_STORE, chatId, false);
        await sendTelegramMessage(env.BOT_TOKEN, chatId, WELCOME_MESSAGE);
        await sendImmediateList(env, chatId, settings.unit);
      } else if (text.startsWith("/list")) {
        const settings = await ensureChatRegistered(env.USER_STORE, chatId, false);
        await sendImmediateList(env, chatId, settings.unit);
      } else if (text.startsWith("/settings")) {
        const settings = await ensureChatRegistered(env.USER_STORE, chatId, false);
        await sendTelegramMessage(env.BOT_TOKEN, chatId, MENU_TEXT, buildMenuKeyboard(settings.auto, settings.unit));
      }
    } else {
      if (text.includes(GROUP_LIST_TRIGGER)) {
        const settings = await ensureChatRegistered(env.USER_STORE, chatId, true);
        await sendImmediateList(env, chatId, settings.unit);
      } else if (text.includes(GROUP_MENU_TRIGGER)) {
        const settings = await ensureChatRegistered(env.USER_STORE, chatId, true);
        await sendTelegramMessage(env.BOT_TOKEN, chatId, MENU_TEXT, buildMenuKeyboard(settings.auto, settings.unit));
      }
    }
  } catch (e) {
    console.error("handleWebhook processing error:", e);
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

  let rawByKey;
  try {
    rawByKey = await fetchRawPrices();
  } catch (e) {
    console.error("Failed to fetch prices for broadcast:", e);
    return respond({ success: false, error: "price_fetch_failed" }, 502);
  }

  let chats = [];
  try {
    chats = await getAutoBroadcastChats(env.USER_STORE);
  } catch (e) {
    console.error("Failed to read chat settings from KV:", e);
    return respond({ success: false, error: "kv_read_failed" }, 500);
  }

  let successCount = 0;
  for (const { chatId, unit } of chats) {
    try {
      const items = formatItemsForDisplay(rawByKey, unit);
      const message = buildPriceMessage(items);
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
      total_users: chats.length,
      version: CODE_VERSION,
    },
    200
  );
}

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
      return new Response(JSON.stringify({ success: false, error: "internal_error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};