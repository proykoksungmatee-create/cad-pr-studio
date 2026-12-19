// ====================================================================
// Google Apps Script สำหรับระบบบันทึกสถิติและ Dashboard ข่าวประชาสัมพันธ์
// DSD News Studio - กรมพัฒนาฝีมือแรงงาน
// Spreadsheet ID: 1wkwPeQwZchNp-ZKhdxUD0IH8mPx38s8DniBqqUT4Zow
// ====================================================================

const INGEST_TOKEN = "dsd_news_secret_token"; // รหัสความปลอดภัย (ตรงกับ STATS_TOKEN ใน Vercel)

/**
 * ฟังก์ชันเริ่มต้น: กดปุ่ม "เรียกใช้ (Run)" ฟังก์ชันนี้ 1 ครั้ง
 * เพื่อสร้างชีต Usage_Log, Daily_Summary, Feedback พร้อมหัวตารางสีสวยงามให้อัตโนมัติ!
 */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. สร้างชีต Usage_Log
  let logSheet = ss.getSheetByName("Usage_Log");
  if (!logSheet) {
    const firstSheet = ss.getSheets()[0];
    if (firstSheet && firstSheet.getName() === "ชีต1") {
      logSheet = firstSheet.setName("Usage_Log");
    } else {
      logSheet = ss.insertSheet("Usage_Log");
    }
  }

  const logHeaders = [
    "วันที่-เวลา",
    "Event ID",
    "เหตุการณ์ (Event)",
    "Session ID",
    "รหัสหน่วยงาน",
    "ชื่อหน่วยงาน",
    "สไตล์",
    "พื้นหลัง",
    "จำนวนรูป",
    "ความยาวข้อความ",
    "อุปกรณ์",
    "เวอร์ชันแอป",
    "รหัสข้อผิดพลาด"
  ];

  logSheet.getRange(1, 1, 1, logHeaders.length).setValues([logHeaders]);
  logSheet.getRange(1, 1, 1, logHeaders.length)
    .setBackground("#4c1d95")
    .setFontColor("#ffffff")
    .setFontWeight("bold")
    .setHorizontalAlignment("center");
  logSheet.setFrozenRows(1);

  // 2. สร้างชีต Daily_Summary
  let sumSheet = ss.getSheetByName("Daily_Summary");
  if (!sumSheet) {
    sumSheet = ss.insertSheet("Daily_Summary");
  }
  const sumHeaders = ["วันที่", "หน่วยงาน", "สร้างภาพ (Export)", "คัดลอกแคปชัน", "เข้าชมหน้าเว็บ"];
  sumSheet.getRange(1, 1, 1, sumHeaders.length).setValues([sumHeaders]);
  sumSheet.getRange(1, 1, 1, sumHeaders.length)
    .setBackground("#d4a437")
    .setFontColor("#0a1c3f")
    .setFontWeight("bold")
    .setHorizontalAlignment("center");
  sumSheet.setFrozenRows(1);

  // 3. สร้างชีต Feedback (สำหรับเก็บคะแนนและข้อเสนอแนะ)
  let fbSheet = ss.getSheetByName("Feedback");
  if (!fbSheet) {
    fbSheet = ss.insertSheet("Feedback");
  }
  const fbHeaders = ["วันที่-เวลา", "ชื่อหน่วยงาน", "คะแนน (ดาว)", "ข้อเสนอแนะ", "อุปกรณ์", "Session ID"];
  fbSheet.getRange(1, 1, 1, fbHeaders.length).setValues([fbHeaders]);
  fbSheet.getRange(1, 1, 1, fbHeaders.length)
    .setBackground("#5b2c83")
    .setFontColor("#ffffff")
    .setFontWeight("bold")
    .setHorizontalAlignment("center");
  fbSheet.setFrozenRows(1);

  // 4. บันทึก Token ลง Script Properties
  PropertiesService.getScriptProperties().setProperty("INGEST_TOKEN", INGEST_TOKEN);

  Logger.log("ตั้งค่าชีตเรียบร้อยแล้ว!");
}

/**
 * doPost: รับข้อมูลจาก Next.js API (/api/log) แล้วบันทึกลงชีต Usage_Log และ Feedback
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "No data" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const d = JSON.parse(e.postData.contents);
    const token = PropertiesService.getScriptProperties().getProperty("INGEST_TOKEN") || INGEST_TOKEN;
    if (d.token !== token) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "Unauthorized" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // ป้องกันการนับเบิ้ล (Deduplication within 15 seconds สำหรับ page_view)
    if (d.event === "page_view" && d.session_id) {
      const cache = CacheService.getScriptCache();
      const cacheKey = "pv_" + clip(d.session_id, 40);
      if (cache && cache.get(cacheKey)) {
        return ContentService.createTextOutput(JSON.stringify({ ok: true, dedup: true }))
          .setMimeType(ContentService.MimeType.JSON);
      }
      if (cache) cache.put(cacheKey, "1", 20);
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const now = new Date();
    const safeAgency = safeText(d.agency_name || "ไม่ระบุ");

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      // 1. บันทึกลงชีต Feedback หากเป็นเหตุการณ์ feedback
      if (d.event === "feedback") {
        let fbSheet = ss.getSheetByName("Feedback");
        if (!fbSheet) {
          fbSheet = ss.insertSheet("Feedback");
          const fbHeaders = ["วันที่-เวลา", "ชื่อหน่วยงาน", "คะแนน (ดาว)", "ข้อเสนอแนะ", "อุปกรณ์", "Session ID"];
          fbSheet.getRange(1, 1, 1, fbHeaders.length).setValues([fbHeaders]);
          fbSheet.getRange(1, 1, 1, fbHeaders.length)
            .setBackground("#5b2c83")
            .setFontColor("#ffffff")
            .setFontWeight("bold")
            .setHorizontalAlignment("center");
          fbSheet.setFrozenRows(1);
        }
        const fbRow = [
          now,
          safeAgency,
          Number(d.rating) || 5,
          clip(d.comment || "-", 500),
          clip(d.device, 10),
          clip(d.session_id, 40)
        ];
        fbSheet.appendRow(fbRow);
      }

      // 2. บันทึกลงชีต Usage_Log
      let logSheet = ss.getSheetByName("Usage_Log");
      if (!logSheet) {
        setupSheets();
        logSheet = ss.getSheetByName("Usage_Log");
      }

      const row = [
        now,
        clip(d.event_id, 40),
        clip(d.event, 30),
        clip(d.session_id, 40),
        clip(d.agency_id, 40),
        safeAgency,
        clip(d.style_id, 30),
        clip(d.background_id, 30),
        Number(d.photo_count) || 0,
        Number(d.text_length) || 0,
        clip(d.device, 10),
        clip(d.app_version, 10),
        clip(d.error_code, 40)
      ];

      logSheet.appendRow(row);
    } finally {
      lock.releaseLock();
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * doGet: แสดงหน้า Dashboard สรุปยอดผู้ใช้งาน กราฟ และรีวิว
 */
function doGet(e) {
  return HtmlService.createTemplateFromFile("Dashboard")
    .evaluate()
    .setTitle("DSD News Studio - สรุปสถิติ & Dashboard")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * ดึงข้อมูลสรุปสำหรับ Dashboard (คำนวณ Sessions แม่นยำ ไม่นับเบิ้ล พร้อมข้อมูลกราฟ)
 */
function getDashboardData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Usage_Log");

  let totalExports = 0;
  let totalViews = 0;
  let totalCaptions = 0;
  let totalPhotos = 0;
  const uniqueSessions = new Set();
  const agencyCounts = {};
  let recent = [];

  const dailyMap = {}; // { 'YYYY-MM-DD': { date, visitsSet: Set(), exports: 0, captions: 0 } }

  if (sheet && sheet.getLastRow() >= 2) {
    const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 13).getValues();

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const timeVal = row[0];
      const event = row[2];
      const sid = row[3];
      const agencyName = row[5] || "ไม่ระบุ";
      const photos = Number(row[8]) || 0;

      let dateKey = "";
      try {
        const dObj = new Date(timeVal);
        if (!isNaN(dObj.getTime())) {
          dateKey = Utilities.formatDate(dObj, "Asia/Bangkok", "yyyy-MM-dd");
        }
      } catch (err) {}

      if (dateKey && !dailyMap[dateKey]) {
        dailyMap[dateKey] = {
          date: dateKey,
          visitsSet: new Set(),
          exports: 0,
          captions: 0
        };
      }

      if (sid) {
        uniqueSessions.add(sid);
        if (dateKey) {
          dailyMap[dateKey].visitsSet.add(sid);
        }
      }

      if (event === "export_png") {
        totalExports++;
        totalPhotos += photos;
        agencyCounts[agencyName] = (agencyCounts[agencyName] || 0) + 1;
        if (dateKey) dailyMap[dateKey].exports++;
      } else if (event === "copy_caption") {
        totalCaptions++;
        if (dateKey) dailyMap[dateKey].captions++;
      } else if (event === "page_view") {
        totalViews++;
      }
    }

    recent = data.slice(-15).reverse().map(r => ({
      time: Utilities.formatDate(new Date(r[0]), "Asia/Bangkok", "dd/MM/yyyy HH:mm"),
      event: r[2],
      agency: r[5],
      photos: r[8],
      device: r[10]
    }));
  }

  // แปลง dailyMap เป็นรายการจัดเรียงตามวันที่ สำหรับ Line Chart
  const sortedDays = Object.keys(dailyMap).sort().map(d => ({
    date: d,
    visits: dailyMap[d].visitsSet.size, // จำนวน Session ไม่ซ้ำในแต่ละวัน (แม่นยำ ไม่นับเบิ้ล)
    exports: dailyMap[d].exports,
    captions: dailyMap[d].captions
  }));

  const agencyList = Object.keys(agencyCounts)
    .map(name => ({ name: name, count: agencyCounts[name] }))
    .sort((a, b) => b.count - a.count);

  // ดึงข้อมูล Feedback & รีวิว
  let totalFeedbacks = 0;
  let ratingSum = 0;
  let feedbacks = [];

  const fbSheet = ss.getSheetByName("Feedback");
  if (fbSheet && fbSheet.getLastRow() >= 2) {
    const fbData = fbSheet.getRange(2, 1, fbSheet.getLastRow() - 1, 6).getValues();
    totalFeedbacks = fbData.length;

    for (let i = 0; i < fbData.length; i++) {
      const r = fbData[i];
      const stars = Number(r[2]) || 0;
      ratingSum += stars;
      feedbacks.push({
        date: Utilities.formatDate(new Date(r[0]), "Asia/Bangkok", "dd/MM/yyyy HH:mm"),
        agency: r[1] || "ไม่ระบุ",
        rating: stars,
        comment: r[3] || "-",
        device: r[4] || "desktop"
      });
    }
    feedbacks.reverse();
  }

  const avgRating = totalFeedbacks > 0 ? (ratingSum / totalFeedbacks).toFixed(1) : "0.0";

  return {
    totalVisits: uniqueSessions.size, // นับจำนวน Sessions ที่ไม่ซ้ำจริง
    totalExports: totalExports,
    totalCaptions: totalCaptions,
    totalViews: totalViews,
    totalPhotos: totalPhotos,
    activeAgenciesCount: agencyList.length,
    averageRating: avgRating,
    totalFeedbacks: totalFeedbacks,
    agencies: agencyList,
    recent: recent,
    feedbacks: feedbacks,
    sortedDays: sortedDays
  };
}

function clip(v, n) {
  return String(v || "").slice(0, n);
}

function safeText(s) {
  s = String(s || "");
  if (/^[=+\-@\t\r]/.test(s)) return "'" + s;
  return s;
}
