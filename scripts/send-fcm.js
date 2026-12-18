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

const DAILY_SUVICHAR_LIST = [
      {
        quote: "संगठन में ही सबसे बड़ी शक्ति है। जब पूरा परिवार एक विचार और एक लक्ष्य के साथ चलता है, तो कोई भी संकट टिक नहीं सकता।",
        author: "युवा शक्ति विचार सूत्र"
      },
      {
        quote: "सच्चा धन भौतिक संपदा नहीं, बल्कि परिवार का आपसी प्रेम, अटूट विश्वास और परस्पर सम्मान है।",
        author: "नीति वचन"
      },
      {
        quote: "कर्म ही मनुष्य की सच्ची पहचान है। निष्ठा, ईमानदारी और सेवा भाव से किया गया छोटा सा प्रयास भी जीवन को महान बना देता है।",
        author: "श्रीमद्भगवद्गीता ज्ञान"
      },
      {
        quote: "धैर्य और संयम वो ढाल हैं, जो जीवन की सबसे विकट परिस्थितियों में भी मनुष्य को विचलित नहीं होने देते।",
        author: "महापुरुष अमृत विचार"
      },
      {
        quote: "मुस्कान और विनम्र वाणी वो अनमोल आभूषण हैं, जो बिना किसी खर्च के हर किसी के दिल को जीत लेते हैं।",
        author: "सद्वाणी"
      },
      {
        quote: "दान और अंशदान केवल धन का लेनदेन नहीं, बल्कि समाज और परिवार के प्रति हमारे समर्पण और अपनत्व का प्रतीक है।",
        author: "युवा शक्ति जीवन दृष्टि"
      },
      {
        quote: "अपनों के सुख में उत्सव मनाना और उनके दुख में सबसे आगे खड़े रहना ही एक आदर्श परिवार का सच्चा धर्म है।",
        author: "पारिवारिक संस्कार"
      },
      {
        quote: "समय अनमोल है; बीता हुआ पल कभी लौटकर नहीं आता। आज के शुभ संकल्प को कल पर कभी मत टालिए।",
        author: "समय दर्शन"
      },
      {
        quote: "ज्ञान से विनम्रता आती है, विनम्रता से योग्यता, और योग्यता से धर्म व सुख की प्राप्ति होती है।",
        author: "विद्या सूत्र"
      },
      {
        quote: "क्रोध में लिया गया निर्णय और अहंकार में बोला गया शब्द सदैव पश्चाताप का कारण बनता है। वाणी में संयम रखें।",
        author: "शांति संदेश"
      },
      {
        quote: "सफलता का कोई जादुई मार्ग नहीं होता; निरंतर कठिन परिश्रम, अनुशासन और सकारात्मक सोच ही विजय दिलाती है।",
        author: "प्रेरणा सूत्र"
      },
      {
        quote: "बड़ों का आशीर्वाद और छोटों का स्नेह, जीवन की वो अनमोल पूंजी है जो हर संकट में सुरक्षा कवच बनती है।",
        author: "संस्कार वाटिका"
      },
      {
        quote: "सेवा वह दीपक है, जो दूसरों के जीवन से अंधकार मिटाते हुए अपने मार्ग को भी आलोकित कर देता है।",
        author: "सेवा संकल्प"
      },
      {
        quote: "सत्य की नाव भले डगमगाए, लेकिन कभी डूबती नहीं। सत्य और धर्म के पथ पर चलने वाले सदैव विजयी होते हैं।",
        author: "सत्यमेव जयते"
      },
      {
        quote: "परिवर्तन संसार का शाश्वत नियम है। स्वयं को समय के साथ अधिक श्रेष्ठ, संवेदनशील और सक्षम बनाते रहें।",
        author: "चिंतन धारा"
      },
      {
        quote: "गलतियां इस बात का प्रमाण हैं कि आप प्रयास कर रहे हैं। गलतियों से सीखें और दुगुने उत्साह से आगे बढ़ें।",
        author: "सकारात्मक विचार"
      },
      {
        quote: "जिस घर और समूह में परस्पर संवाद, क्षमा और आदर का भाव होता है, वहां साक्षात ईश्वर का वास होता है।",
        author: "पारिवारिक सद्भाव"
      },
      {
        quote: "उत्साह और उमंग जीवन के वो पंख हैं, जिनकी मदद से हर ऊंची उड़ान और कठिन मंजिल संभव हो जाती है।",
        author: "उत्साह दर्शन"
      },
      {
        quote: "दूसरों की मदद के लिए उठे हाथ, प्रार्थना में जुड़े हाथों से कहीं अधिक पवित्र और पूजनीय होते हैं।",
        author: "मानव धर्म"
      },
      {
        quote: "स्वयं पर विश्वास ही सफलता की पहली सीढ़ी है। यदि मन में दृढ़ संकल्प है, तो कोई भी राह असंभव नहीं।",
        author: "आत्मविश्वास सूत्र"
      },
      {
        quote: "सादा जीवन और उच्च विचार ही मानव को सच्चा आदर, शांति और आत्मिक संतोष प्रदान करते हैं।",
        author: "संत विचार"
      },
      {
        quote: "प्रसन्नता कोई तैयार वस्तु नहीं है, यह आपके अपने सत्कर्मों, संतोषजनक विचारों और प्रेम से उत्पन्न होती है।",
        author: "सुख रहस्य"
      },
      {
        quote: "वृक्ष अपने फल स्वयं नहीं खाते और नदियां अपना जल स्वयं नहीं पीतीं; परोपकार ही जीवन का सर्वोच्च धर्म है।",
        author: "परोपकार सूत्र"
      },
      {
        quote: "कठिनाइयां जब आती हैं तो मनुष्य को तोड़ने नहीं, बल्कि उसकी आंतरिक सोई हुई शक्तियों को जगाने आती हैं।",
        author: "संकल्प शक्ति"
      },
      {
        quote: "एकता में वह शक्ति है जो साधारण तिनकों को जोड़कर एक शक्तिशाली रस्सी बना देती है, जिससे हाथी भी बंध जाता है।",
        author: "संगठन संदेश"
      },
      {
        quote: "अतीत को भुलाकर और भविष्य की व्यर्थ चिंता छोड़, वर्तमान के इस पावन पल में अपना सर्वश्रेष्ठ देने का प्रयास करें।",
        author: "कर्मयोग"
      },
      {
        quote: "मधुर वाणी और सहनशीलता वे दिव्य गुण हैं, जो पराए को भी अपना और शत्रु को भी मित्र बना लेते हैं।",
        author: "वाणी संयम"
      },
      {
        quote: "अपने अधिकारों से पहले अपने कर्तव्यों का ध्यान रखें; जब हर कोई कर्तव्य निभाएगा तो अधिकार स्वतः सुरक्षित होंगे।",
        author: "कर्तव्य बोध"
      },
      {
        quote: "हर नई सुबह एक नया अवसर लेकर आती है। नई ऊर्जा और नए संकल्प के साथ अपने दिन की शुरुआत करें।",
        author: "प्रभात संदेश"
      },
      {
        quote: "ईश्वर ने हमें जो कुछ भी दिया है, उसके प्रति कृतज्ञ रहें। संतोष ही सबसे बड़ा सुख और सबसे अनमोल धन है।",
        author: "संतोष सूत्र"
      },
      {
        quote: "युवा शक्ति किसी भी परिवार और समाज की रीढ़ होती है। सही दिशा में लगा युवा प्रयास पूरे कुल का नाम रोशन करता है।",
        author: "युवा गौरव"
      }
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

  const item = DAILY_SUVICHAR_LIST[(Number(todayParts.dd) - 1) % DAILY_SUVICHAR_LIST.length];
  return item.author ? `“${item.quote}” — ${item.author}` : `“${item.quote}”`;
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
