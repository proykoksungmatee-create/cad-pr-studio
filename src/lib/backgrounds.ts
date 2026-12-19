export type Palette = { id: string; name: string; primary: string; accent: string; surface: string; text: string };

export const palettes: Palette[] = [
  { id: "official", name: "ทางการ น้ำเงิน-ทอง", primary: "#12306b", accent: "#d4a437", surface: "#0a1c3f", text: "#ffffff" },
  { id: "purple", name: "ม่วง-ทอง", primary: "#4c1d95", accent: "#fbbf24", surface: "#2e1065", text: "#ffffff" },
  { id: "tech", name: "ช่าง/เทคนิค ฟ้า-เข้ม", primary: "#0f172a", accent: "#38bdf8", surface: "#020617", text: "#ffffff" },
  { id: "green", name: "ชุมชน/จิตอาสา เขียว-ทอง", primary: "#14532d", accent: "#facc15", surface: "#052e16", text: "#ffffff" },
  { id: "rose", name: "ความงาม/บริการ ชมพู-ทอง", primary: "#831843", accent: "#fbcfe8", surface: "#500724", text: "#ffffff" },
  { id: "editorial", name: "ขาวคลีน มินิมอล", primary: "#1e293b", accent: "#2563eb", surface: "#f8fafc", text: "#0f172a" },
];

export type BackgroundDef = {
  id: string;
  name: string;
  category: "ตัวอย่างหน่วยงาน" | "ลวดลายโมเดิร์น";
  contentTheme: "light" | "dark";
  render: (p: Palette) => { css: string; svg: string };
};

const W = 1080;
const H = 1350;

export const backgrounds: BackgroundDef[] = [
  // ==========================================
  // กลุ่ม 1: รูปแบบตามตัวอย่างหน่วยงาน (สีสันคมชัด โดดเด่น ไม่ซ้ำกัน)
  // ==========================================
  {
    id: "tpl-panyapiwat",
    name: "⭐ ตัวอย่าง 1: ม่วงรอยัล-ลอนคลื่นแก้ว (Royal Purple Luxe)",
    category: "ตัวอย่างหน่วยงาน",
    contentTheme: "dark",
    render: (p) => ({
      css: `linear-gradient(175deg, #2e1065 0%, #4c1d95 18%, #581c87 55%, #3b0764 85%, #1e1b4b 100%)`,
      svg: `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="${W}" height="195" fill="#3b0764" opacity=".8"/>
        <line x1="0" y1="195" x2="${W}" y2="195" stroke="#fbbf24" stroke-width="8"/>
        <!-- คลื่นแก้วสีทองและสีม่วงโปร่งแสง -->
        <path d="M0,240 Q320,180 680,260 T${W},220" fill="none" stroke="#fbbf24" stroke-width="4" opacity=".35"/>
        <path d="M0,1080 Q320,1180 680,1090 T${W},1120 L${W},${H} L0,${H} Z" fill="#4c1d95" opacity=".7"/>
        <path d="M0,1130 Q280,1060 600,1140 T${W},1100 L${W},${H} L0,${H} Z" fill="#fbbf24" opacity=".35"/>
        <path d="M0,1170 Q450,1110 800,1180 T${W},1140 L${W},${H} L0,${H} Z" fill="#581c87" opacity=".6"/>
        <circle cx="940" cy="1200" r="70" fill="#fbbf24" opacity=".25"/>
        <circle cx="1020" cy="1235" r="45" fill="#a855f7" opacity=".35"/>
        <circle cx="870" cy="1245" r="35" fill="#fbbf24" opacity=".2"/>
        <circle cx="975" cy="1165" r="22" fill="#ffffff" opacity=".4"/>
        <!-- ขอบท้ายกระดาษ -->
        <rect x="0" y="${H - 75}" width="${W}" height="75" fill="#2e1065"/>
        <line x1="0" y1="${H - 75}" x2="${W}" y2="${H - 75}" stroke="#fbbf24" stroke-width="4"/>
      </svg>`,
    }),
  },
  {
    id: "tpl-phub",
    name: "⭐ ตัวอย่าง 2: กรมท่าราชการ-แถบเรขาคณิต (Navy Prestige)",
    category: "ตัวอย่างหน่วยงาน",
    contentTheme: "dark",
    render: (p) => ({
      css: `linear-gradient(160deg, #071329 0%, #0a1c3f 18%, #0f2b5c 52%, #12306b 80%, #071329 100%)`,
      svg: `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="${W}" height="195" fill="#071329" opacity=".9"/>
        <polygon points="560,195 ${W},195 ${W},250 510,250" fill="#1e3a8a"/>
        <polygon points="508,246 ${W},246 ${W},252 508,252" fill="#d4a437"/>
        <line x1="0" y1="195" x2="${W}" y2="195" stroke="#d4a437" stroke-width="8"/>
        <!-- ตารางดอทเมทริกซ์และแสงเรขาคณิต -->
        <g fill="#38bdf8" opacity=".25">
          ${Array.from({ length: 9 }, (_, r) =>
            Array.from({ length: 16 - r }, (__, c) =>
              `<circle cx="${30 + c * 22}" cy="${215 + r * 15}" r="3.5"/>`
            ).join("")
          ).join("")}
        </g>
        <circle cx="980" cy="500" r="350" fill="#38bdf8" opacity=".06"/>
        <polygon points="0,${H - 120} ${W},${H - 85} ${W},${H} 0,${H}" fill="#0f2b5c"/>
        <polygon points="0,${H - 124} ${W},${H - 89} ${W},${H - 85} 0,${H - 120}" fill="#d4a437"/>
        <rect x="0" y="${H - 75}" width="${W}" height="75" fill="#071329"/>
        <line x1="0" y1="${H - 75}" x2="${W}" y2="${H - 75}" stroke="#d4a437" stroke-width="4"/>
      </svg>`,
    }),
  },
  {
    id: "tpl-rayong",
    name: "⭐ ตัวอย่าง 3: แดงทับทิม-ริบบิ้นทอง (Ruby Crimson & Gold)",
    category: "ตัวอย่างหน่วยงาน",
    contentTheme: "dark",
    render: (p) => ({
      css: `linear-gradient(150deg, #4c0519 0%, #700a24 20%, #881337 55%, #9f1239 80%, #4c0519 100%)`,
      svg: `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="${W}" height="195" fill="#4c0519" opacity=".95"/>
        <rect x="0" y="195" width="${W}" height="8" fill="#facc15"/>
        <polygon points="0,203 400,203 350,260 0,260" fill="#be123c" opacity=".85"/>
        <polygon points="0,256 355,256 350,262 0,262" fill="#facc15"/>
        <!-- แสงโกลว์สีทองและริบบิ้นเฉียงล่าง -->
        <circle cx="950" cy="650" r="320" fill="#facc15" opacity=".08"/>
        <polygon points="0,${H - 140} ${W},${H - 80} ${W},${H} 0,${H}" fill="#700a24"/>
        <line x1="0" y1="${H - 140}" x2="${W}" y2="${H - 80}" stroke="#facc15" stroke-width="6"/>
        <rect x="0" y="${H - 75}" width="${W}" height="75" fill="#4c0519"/>
        <line x1="0" y1="${H - 75}" x2="${W}" y2="${H - 75}" stroke="#facc15" stroke-width="4"/>
      </svg>`,
    }),
  },
  {
    id: "tpl-aviation",
    name: "⭐ ตัวอย่าง 4: สกายบลู-เทคโนโลยีการบิน (Sky Aero Blue)",
    category: "ตัวอย่างหน่วยงาน",
    contentTheme: "dark",
    render: (p) => ({
      css: `linear-gradient(170deg, #075985 0%, #0369a1 18%, #0284c7 52%, #075985 82%, #0c4a6e 100%)`,
      svg: `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="${W}" height="195" fill="#0c4a6e"/>
        <rect x="0" y="195" width="${W}" height="8" fill="#fbbf24"/>
        <!-- เส้นกริดรันเวย์เทคนิคและวงเวียนการบิน -->
        <g stroke="#ffffff" stroke-opacity=".2" stroke-width="1.5" fill="none">
          <line x1="0" y1="60" x2="${W}" y2="60"/>
          <line x1="0" y1="120" x2="${W}" y2="120"/>
          <path d="M 60,140 L 160,20 L 260,140"/>
          <line x1="160" y1="20" x2="160" y2="140" stroke-dasharray="6,4"/>
          <circle cx="920" cy="80" r="45"/>
          <circle cx="920" cy="80" r="30" stroke-dasharray="4,4"/>
        </g>
        <polygon points="260,203 820,203 850,250 230,250" fill="#fbbf24"/>
        <polygon points="230,250 260,203 210,225" fill="#0369a1"/>
        <polygon points="850,250 820,203 870,225" fill="#0369a1"/>
        <circle cx="120" cy="680" r="280" fill="#38bdf8" opacity=".12"/>
        <circle cx="960" cy="950" r="360" fill="#fbbf24" opacity=".1"/>
        <rect x="0" y="${H - 75}" width="${W}" height="75" fill="#0c4a6e"/>
        <polygon points="320,${H - 75} 760,${H - 75} 730,${H} 350,${H}" fill="#fbbf24"/>
        <line x1="0" y1="${H - 75}" x2="${W}" y2="${H - 75}" stroke="#fbbf24" stroke-width="4"/>
      </svg>`,
    }),
  },
  {
    id: "tpl-green-nature",
    name: "⭐ ตัวอย่าง 5: เขียวมรกต-ธรรมชาติรักษ์โลก (Emerald Eco Green)",
    category: "ตัวอย่างหน่วยงาน",
    contentTheme: "dark",
    render: (p) => ({
      css: `linear-gradient(165deg, #022c22 0%, #064e3b 18%, #047857 52%, #065f46 80%, #022c22 100%)`,
      svg: `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="${W}" height="195" fill="#022c22"/>
        <rect x="0" y="195" width="${W}" height="8" fill="#facc15"/>
        <!-- เงาต้นไม้ป่าสนธรรมชาติรักษ์โลก -->
        <g fill="#34d399" opacity=".16">
          <polygon points="80,1220 120,1080 160,1220"/>
          <polygon points="90,1170 120,1050 150,1170"/>
          <polygon points="100,1130 120,1020 140,1130"/>
          <polygon points="200,1240 250,1060 300,1240"/>
          <polygon points="215,1180 250,1020 285,1180"/>
          <polygon points="780,1230 830,1050 880,1230"/>
          <polygon points="795,1160 830,1010 865,1160"/>
          <polygon points="920,1250 965,1090 1010,1250"/>
          <polygon points="935,1180 965,1060 995,1180"/>
        </g>
        <circle cx="850" cy="550" r="320" fill="#facc15" opacity=".08"/>
        <rect x="0" y="${H - 75}" width="${W}" height="75" fill="#022c22"/>
        <line x1="0" y1="${H - 75}" x2="${W}" y2="${H - 75}" stroke="#facc15" stroke-width="4"/>
      </svg>`,
    }),
  },
  {
    id: "tpl-dsd-gold",
    name: "⭐ ตัวอย่าง 6: โกลด์แอมเบอร์ ม่วง-ทอง",
    category: "ตัวอย่างหน่วยงาน",
    contentTheme: "light",
    render: (p) => ({
      css: `linear-gradient(180deg, #3b0764 0%, #4c1d95 14%, #fef9c3 14.8%, #fde047 30%, #eab308 60%, #ca8a04 80%, #a16207 90.5%, #4c1d95 91.2%, #3b0764 100%)`,
      svg: `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <!-- แถบหัวสีม่วงพร้อมแถบเรขาคณิตด้านบน -->
        <rect x="0" y="0" width="${W}" height="195" fill="#4c1d95"/>
        <polygon points="680,0 ${W},0 ${W},195 590,195" fill="#6d28d9" opacity=".6"/>
        <polygon points="800,0 ${W},0 ${W},195 730,195" fill="#7c3aed" opacity=".4"/>
        <polygon points="0,195 ${W},195 ${W},203 0,203" fill="#fbbf24"/>
        <!-- แสงโกลว์สีทองกึ่งกลางเนื้อหา -->
        <circle cx="540" cy="560" r="460" fill="#fef08a" opacity=".25"/>
        <circle cx="980" cy="940" r="360" fill="#f59e0b" opacity=".18"/>
        <circle cx="100" cy="1000" r="300" fill="#b45309" opacity=".15"/>
        <!-- แถบท้ายสีม่วงและขอบทองด้านล่าง เรียบหรู สะอาดตา -->
        <polygon points="0,${H - 85} ${W},${H - 85} ${W},${H - 79} 0,${H - 79}" fill="#fbbf24"/>
        <polygon points="0,${H - 79} ${W},${H - 79} ${W},${H - 75} 0,${H - 75}" fill="#38bdf8"/>
        <rect x="0" y="${H - 75}" width="${W}" height="75" fill="#4c1d95"/>
      </svg>`,
    }),
  },

  // ==========================================
  // กลุ่ม 2: ลวดลายกราฟิกโมเดิร์น
  // ==========================================
  {
    id: "luxe-wave",
    name: "คลื่นหรู (Luxe Wave)",
    category: "ลวดลายโมเดิร์น",
    contentTheme: "dark",
    render: (p) => ({
      css: `linear-gradient(165deg, ${p.primary} 0%, ${p.surface} 100%)`,
      svg: `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <path d="M0 160 Q270 50 540 160 T1080 160 V0 H0Z" fill="${p.accent}" opacity=".22"/>
        <path d="M0 1190 Q270 1090 540 1190 T1080 1190 V1350 H0Z" fill="${p.accent}" opacity=".18"/>
        <circle cx="980" cy="1080" r="260" fill="${p.accent}" opacity=".08"/>
      </svg>`,
    }),
  },
  {
    id: "diagonal",
    name: "เส้นทแยง (Diagonal Lines)",
    category: "ลวดลายโมเดิร์น",
    contentTheme: "dark",
    render: (p) => ({
      css: `linear-gradient(135deg, ${p.primary} 0%, ${p.surface} 100%)`,
      svg: `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <g stroke="${p.accent}" stroke-opacity=".15" stroke-width="3">
          ${Array.from({ length: 24 }, (_, i) => `<line x1="${-400 + i * 90}" y1="0" x2="${i * 90 + 500}" y2="${H}"/>`).join("")}
        </g>
        <polygon points="0,0 380,0 0,380" fill="${p.accent}" opacity=".18"/>
        <polygon points="1080,1350 700,1350 1080,970" fill="${p.accent}" opacity=".15"/>
      </svg>`,
    }),
  },
  {
    id: "dots",
    name: "ลายจุดโมเดิร์น (Modern Dots)",
    category: "ลวดลายโมเดิร์น",
    contentTheme: "dark",
    render: (p) => ({
      css: `radial-gradient(circle at 20% 0%, ${p.primary} 0%, ${p.surface} 80%)`,
      svg: `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <defs><pattern id="d" width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="3" fill="${p.accent}" fill-opacity=".2"/></pattern></defs>
        <rect width="${W}" height="${H}" fill="url(#d)"/>
        <circle cx="1000" cy="120" r="220" fill="${p.accent}" opacity=".12"/>
        <circle cx="80" cy="1250" r="180" fill="${p.accent}" opacity=".12"/>
      </svg>`,
    }),
  },
  {
    id: "mesh-glow",
    name: "แสงฟุ้งหรูหรา (Mesh Glow)",
    category: "ลวดลายโมเดิร์น",
    contentTheme: "dark",
    render: (p) => ({
      css: `radial-gradient(circle at 85% 15%, ${p.accent}33 0%, transparent 50%), radial-gradient(circle at 15% 85%, ${p.primary}88 0%, transparent 60%), linear-gradient(160deg, ${p.surface} 0%, ${p.primary} 100%)`,
      svg: `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <circle cx="540" cy="200" r="400" fill="${p.accent}" opacity=".06"/>
        <path d="M-100 400 Q400 300 1180 500" stroke="${p.accent}" stroke-opacity=".12" stroke-width="4" fill="none"/>
        <path d="M-100 450 Q500 350 1180 550" stroke="${p.accent}" stroke-opacity=".08" stroke-width="2" fill="none"/>
      </svg>`,
    }),
  },
  {
    id: "geo-frames",
    name: "กรอบเรขาคณิต (Geometric Frame)",
    category: "ลวดลายโมเดิร์น",
    contentTheme: "dark",
    render: (p) => ({
      css: `linear-gradient(175deg, ${p.surface} 0%, ${p.primary} 100%)`,
      svg: `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <rect x="30" y="30" width="1020" height="1290" rx="20" fill="none" stroke="${p.accent}" stroke-opacity=".2" stroke-width="2"/>
        <rect x="42" y="42" width="100" height="100" fill="none" stroke="${p.accent}" stroke-opacity=".4" stroke-width="4"/>
        <rect x="938" y="1208" width="100" height="100" fill="none" stroke="${p.accent}" stroke-opacity=".4" stroke-width="4"/>
      </svg>`,
    }),
  },
  {
    id: "clean-grid",
    name: "มินิมอลตาราง (Minimal Grid)",
    category: "ลวดลายโมเดิร์น",
    contentTheme: "light",
    render: (p) => ({
      css: `linear-gradient(180deg, #f8fafc 0%, #edf2f7 100%)`,
      svg: `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <defs><pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="#cbd5e1" stroke-width="1" opacity=".6"/></pattern></defs>
        <rect width="${W}" height="${H}" fill="url(#grid)"/>
        <rect x="0" y="0" width="${W}" height="200" fill="${p.primary}"/>
        <rect x="0" y="196" width="${W}" height="8" fill="${p.accent}"/>
      </svg>`,
    }),
  },
  {
    id: "soft-curves",
    name: "ลอนโค้งละมุน (Soft Curves)",
    category: "ลวดลายโมเดิร์น",
    contentTheme: "dark",
    render: (p) => ({
      css: `linear-gradient(150deg, ${p.primary} 0%, ${p.surface} 100%)`,
      svg: `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        <path d="M0 0 C 400 100, 600 0, 1080 120 L1080 0 Z" fill="${p.accent}" opacity=".2"/>
        <path d="M0 1350 C 300 1250, 700 1380, 1080 1220 L1080 1350 Z" fill="${p.accent}" opacity=".15"/>
        <circle cx="150" cy="300" r="100" fill="${p.accent}" opacity=".08"/>
      </svg>`,
    }),
  },
];
