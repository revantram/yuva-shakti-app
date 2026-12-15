const admin = require("firebase-admin");

if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  console.error("Missing FIREBASE_SERVICE_ACCOUNT secret");
  process.exit(1);
}

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();
const messaging = admin.messaging();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Backup सुविचार (अगर Firestore में आज का सुविचार न मिले)
const FALLBACK_SUVICHAR = [
  "एकता और सेवा ही किसी भी समाज और परिवार की सबसे बड़ी ताकत होती है।",
  "सच्चा सम्मान पद या पैसे से नहीं, बल्कि दूसरों के काम आने और अच्छे व्यवहार से मिलता है।",
  "हर नया दिन एक नया अवसर है—बीती बातों से सीखें और आज को बेहतर बनाएं।",
  "संस्कारों की जड़ें जितनी गहरी होती हैं, परिवार और समाज की इमारत उतनी ही मजबूत बनती है।",
  "विनम्रता और अनुशासन सफलता की पहली सीढ़ी हैं।",
  "मिलकर उठाया गया एक छोटा कदम भी बड़ी मंजिल तक पहुंचा सकता है।",
  "समय और शब्दों का सही उपयोग जीवन को नई दिशा देता है।"
];

function getISTDateParts(dateObj = new Date()) {
  const istStr = dateObj.toLocaleString("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const [yyyy, mm, dd] = istStr.split("-");
  return {
    yyyy,
    mm,
    dd,
    ymd: `${yyyy}-${mm}-${dd}`,
    md: `${mm}-${dd}`,
    dayOfYear: Math.floor(
      (new Date(`${yyyy}-${mm}-${dd}T00:00:00Z`) - new Date(`${yyyy}-01-01T00:00:00Z`)) /
        86400000
    ),
  };
}

function extractMonthDay(value) {
  if (!value) return null;
  let d;
  if (typeof value.toDate === "function") {
    d = value.toDate();
  } else {
    d = new Date(value);
  }
  if (isNaN(d.getTime())) return null;
  return getISTDateParts(d).md;
}

async function getDailySuvichar(todayParts) {
  const collectionsToCheck = ["suvichar", "quotes"];

  for (const colName of collectionsToCheck) {
    try {
      const snap = await db.collection(colName).get();
      if (snap.empty) continue;

      let matchedQuote = null;
      const allQuotes = [];

      snap.forEach((doc) => {
        const data = doc.data();
        const text = (data.text || data.quote || data.suvichar || "").trim();
        const author = (data.author || "").trim();
        if (!text) return;

        const formatted = author ? `“${text}” — ${author}` : `“${text}”`;
        allQuotes.push(formatted);

        const docDate = String(data.date || "").trim();
        if (docDate === todayParts.ymd || docDate === todayParts.md) {
          matchedQuote = formatted;
        }
      });

      if (matchedQuote) return matchedQuote;
      if (allQuotes.length > 0) {
        return allQuotes[todayParts.dayOfYear % allQuotes.length];
      }
    } catch (err) {
      console.warn(`Collection ${colName} check skipped:`, err.message);
    }
  }

  const fallbackText =
    FALLBACK_SUVICHAR[todayParts.dayOfYear % FALLBACK_SUVICHAR.length];
  return `“${fallbackText}”`;
}

async function sendToTokens(tokens, title, body, extraData = {}) {
  if (tokens.length === 0) {
    console.log("Koi FCM token nahi mila. Notification skip kiya gaya.");
    return;
  }

  const notificationTag = `yuva_shakti_${extraData.type || "general"}`;

  const chunkSize = 500;
  for (let i = 0; i < tokens.length; i += chunkSize) {
    const chunk = tokens.slice(i, i + chunkSize);
    const response = await messaging.sendEachForMulticast({
      tokens: chunk,
      notification: {
        title,
        body,
      },
      data: {
        click_action: "FLUTTER_NOTIFICATION_CLICK",
        ...extraData,
      },
      android: {
        priority: "high",
        notification: {
          channelId: "yuva_shakti_alerts",
          tag: notificationTag,
          sound: "default",
        },
      },
      webpush: {
        headers: {
          Urgency: "high",
        },
        notification: {
          title,
          body,
          icon: "ic_launcher.png",
        },
      },
      apns: {
        payload: {
          aps: {
            sound: "default",
          },
        },
      },
    });
    console.log(
      `[${extraData.type || "general"}] Batch ${i / chunkSize + 1}: Success=${response.successCount}, Failure=${response.failureCount}`
    );
  }
}

// तय करना कि इस रन में क्या भेजना है: 'suvichar', 'events', या 'manual'
function resolveRunMode() {
  const inputMode = (process.env.INPUT_MODE || "").trim().toLowerCase();
  if (inputMode) return inputMode;

  const cron = (process.env.CRON_SCHEDULE || "").trim();
  if (cron === "0 1 * * *") return "suvichar"; // 06:30 AM IST
  if (cron === "30 2 * * *") return "events";  // 08:00 AM IST

  return "suvichar";
}

async function main() {
  const mode = resolveRunMode();
  console.log(`Running FCM job in mode: ${mode}`);

  const snapshot = await db.collection("members").get();
  const tokensSet = new Set();

  snapshot.forEach((doc) => {
    const data = doc.data();
    if (data.fcmToken && typeof data.fcmToken === "string" && data.fcmToken.trim()) {
      tokensSet.add(data.fcmToken.trim());
    }
  });

  const uniqueTokens = [...tokensSet];

  // 1. Manual Mode
  if (mode === "manual") {
    const manualTitle = (process.env.MANUAL_TITLE || "").trim();
    const manualBody = (process.env.MANUAL_BODY || "").trim();
    if (!manualTitle || !manualBody) {
      console.log("Manual mode ke liye title aur body dono zaroori hain.");
      return;
    }
    await sendToTokens(uniqueTokens, manualTitle, manualBody, { type: "manual" });
    return;
  }

  const today = getISTDateParts();

  // 2. Suvichar Mode (सुबह 6:30 बजे IST)
  if (mode === "suvichar") {
    const suvicharText = await getDailySuvichar(today);
    await sendToTokens(
      uniqueTokens,
      "☀️ आज का सुविचार - युवा शक्ति ग्रुप",
      suvicharText,
      { type: "suvichar", screen: "suvichar" }
    );
    return;
  }

  // 3. Events Mode (सुबह 8:00 बजे IST - जन्मदिन और पुण्यतिथि)
  if (mode === "events") {
    const birthdays = [];
    const punyaTithis = [];

    snapshot.forEach((doc) => {
      const data = doc.data();
      const name = data.name || data.fullName || "सदस्य";

      const bMD = extractMonthDay(data.dob || data.birthDate || data.birthday);
      if (bMD === today.md) {
        birthdays.push(name);
      }

      const pMD = extractMonthDay(
        data.punyaTithi || data.demiseDate || data.deathDate
      );
      if (pMD === today.md) {
        punyaTithis.push(name);
      }
    });

    if (birthdays.length > 0) {
      await sendToTokens(
        uniqueTokens,
        "🎂 जन्मदिन की शुभकामनाएं - युवा शक्ति ग्रुप",
        `आज ${birthdays.join(", ")} का जन्मदिन है। परिवार की ओर से हार्दिक बधाई!`,
        { type: "birthday", screen: "birthdays" }
      );
      await sleep(2000);
    }

    if (punyaTithis.length > 0) {
      await sendToTokens(
        uniqueTokens,
        "🙏 पुण्यतिथि स्मरण - युवा शक्ति ग्रुप",
        `आज ${punyaTithis.join(", ")} की पुण्यतिथि है। सादर श्रद्धांजलि।`,
        { type: "punya_tithi", screen: "punya_tithi" }
      );
      await sleep(2000);
    }

    // 4. अमावस्या से 1 या 2 दिन पहले का ऑटोमैटिक रिमाइंडर
    const AMAVASYA_DATES = [
      "2026-12-08", "2027-01-07", "2027-02-06", "2027-03-07", "2027-04-06",
      "2027-05-05", "2027-06-04", "2027-07-03", "2027-08-01", "2027-08-31",
      "2027-09-29", "2027-10-29", "2027-11-27", "2027-12-27"
    ];
    const tomorrowYmd = getISTDateParts(new Date(Date.now() + 86400000)).ymd;
    const dayAfterYmd = getISTDateParts(new Date(Date.now() + 2 * 86400000)).ymd;
    if (AMAVASYA_DATES.includes(tomorrowYmd) || AMAVASYA_DATES.includes(dayAfterYmd)) {
      const daysLeft = AMAVASYA_DATES.includes(tomorrowYmd) ? "कल" : "परसों (2 दिन बाद)";
      await sendToTokens(
        uniqueTokens,
        "🌑 अमावस्या अंशदान रिमाइंडर - युवा शक्ति ग्रुप",
        `${daysLeft} अमावस्या है! सभी सदस्यों से निवेदन है कि अपना मासिक सहयोग अंशदान समय पर जमा करवाएं।`,
        { type: "amavasya_reminder", screen: "contributions" }
      );
    }

    if (birthdays.length === 0 && punyaTithis.length === 0) {
      console.log(`Aaj (${today.md}) koi birthday ya punya-tithi nahi mili.`);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Error sending FCM notifications:", err);
    process.exit(1);
  });
