/** สกัดข้อมูลจากข่าวดิบด้วย regex (ไม่ใช้ AI) ผลลัพธ์เป็นร่าง ผู้ใช้แก้ไขได้ */

export function extractDate(text: string): string {
  const m = text.match(/วันที่\s*(\d{1,2})\s*([ก-๙.]+)\s*(\d{4})/);
  return m ? `${m[1]} ${m[2]} ${m[3]}` : "";
}

export function extractChips(text: string): string[] {
  const chips: string[] = [];
  const hours = text.match(/(\d+)\s*ชั่วโมง/);
  if (hours) chips.push(`${hours[1]} ชั่วโมง`);

  const range = text.match(/วันที่\s*(\d{1,2})\s*[-–]\s*(\d{1,2})\s*([ก-๙.]+)\s*(\d{4})/);
  if (range) chips.push(`${range[1]}–${range[2]} ${shortMonth(range[3])} ${range[4].slice(2)}`);

  const people = text.match(/จำนวน\s*(\d+)\s*(คน|ราย)/);
  if (people) chips.push(`ผู้เข้าอบรม ${people[1]} ${people[2]}`);
  return chips;
}

export function extractHeadline(text: string): string {
  const course = text.match(/หลักสูตร\s*([^()（）]+?)\s*(?:\(|ระยะเวลา|ดำเนิน|$)/);
  if (course) {
    const verb = /เปิดฝึกอบรม/.test(text) ? "เปิดฝึกอบรม " : "";
    return `${verb}หลักสูตร${course[1].trim()}`;
  }
  const first = text.split(/[\n.]/)[0]?.trim() ?? "";
  return first.slice(0, 80);
}

const MONTHS: Record<string, string> = {
  มกราคม: "ม.ค.",
  กุมภาพันธ์: "ก.พ.",
  มีนาคม: "มี.ค.",
  เมษายน: "เม.ย.",
  พฤษภาคม: "พ.ค.",
  มิถุนายน: "มิ.ย.",
  กรกฎาคม: "ก.ค.",
  สิงหาคม: "ส.ค.",
  กันยายน: "ก.ย.",
  ตุลาคม: "ต.ค.",
  พฤศจิกายน: "พ.ย.",
  ธันวาคม: "ธ.ค.",
};
function shortMonth(m: string): string {
  return MONTHS[m] ?? m;
}
