import { AGENCIES } from "@/data/agencies";

const ALLOWED_EVENTS = [
  "page_view",
  "start_design",
  "style_selected",
  "export_png",
  "copy_caption",
  "error",
  "feedback",
];

const STYLES = ["gov-luxe", "clean-editorial", "vibrant-soft", "warm-polaroid", "bold-dark-tech"];
const ERROR_CODES = ["EXPORT_TIMEOUT", "EXPORT_CANVAS_LIMIT", "FONT_LOAD_FAILED", "IMAGE_DECODE_FAILED", "UNKNOWN"];
const DEVICES = ["mobile", "desktop"];

const recentEvents = new Map<string, number>();

const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
const num = (v: unknown, min: number, max: number) => Math.min(max, Math.max(min, Number(v) || 0));

export async function POST(req: Request) {
  try {
    const text = await req.text();
    if (text.length > 4000) return new Response(null, { status: 413 });

    let d: any;
    try {
      d = JSON.parse(text);
    } catch {
      return new Response(null, { status: 400 });
    }

    if (!ALLOWED_EVENTS.includes(d.event) || !str(d.event_id, 40) || !str(d.session_id, 40)) {
      return new Response(null, { status: 400 });
    }

    // ป้องกันการนับเบิ้ล (Deduplicate page_view ภายใน 15 วินาที สำหรับ session เดียวกัน)
    if (d.event === "page_view") {
      const key = `${d.session_id}_page_view`;
      const last = recentEvents.get(key);
      const now = Date.now();
      if (last && now - last < 15000) {
        return new Response(null, { status: 204 });
      }
      recentEvents.set(key, now);
    }

    // จับคู่ชื่อหน่วยงาน
    const agency = AGENCIES.find((a) => a.id === d.agency_id || a.name === d.agency_name || a.name === d.agency_id);
    const agencyName = str(d.agency_name, 100) || (agency ? agency.name : "ไม่ระบุ");
    const agencyId = agency ? agency.id : (d.agency_id === "other" ? "other" : "dsd-custom");

    // สร้าง payload จาก Allowlist เท่านั้น (ไม่ส่งต่อ field สุ่มสี่สุ่มห้า หรือข้อความข่าว/รูปภาพ)
    const payload = {
      event: d.event,
      event_id: str(d.event_id, 40),
      session_id: str(d.session_id, 40),
      agency_id: agencyId,
      agency_name: agencyName,
      style_id: STYLES.includes(d.style_id) ? d.style_id : "gov-luxe",
      background_id: str(d.background_id, 30),
      photo_count: num(d.photo_count, 0, 6),
      text_length: num(d.text_length, 0, 5000),
      device: DEVICES.includes(d.device) ? d.device : "desktop",
      app_version: str(d.app_version, 12),
      error_code: ERROR_CODES.includes(d.error_code) ? d.error_code : "",
      rating: num(d.rating, 0, 5),
      comment: str(d.comment, 500),
      token: process.env.STATS_TOKEN || "dsd_news_secret_token",
    };

    const appsScriptUrl = process.env.APPS_SCRIPT_URL;
    if (appsScriptUrl) {
      try {
        await fetch(appsScriptUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload),
        });
      } catch (e) {
        console.error("Apps Script log failed:", e);
      }
    }

    return new Response(null, { status: 204 });
  } catch (err) {
    console.error("API /api/log error:", err);
    return new Response(null, { status: 204 });
  }
}
