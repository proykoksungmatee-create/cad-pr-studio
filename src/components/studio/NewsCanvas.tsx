"use client";

import { forwardRef, useLayoutEffect, useMemo, useState } from "react";
import { fitText } from "@/lib/autofit";
import { photoRects } from "@/lib/layouts";
import {
  buildMiddleBgCss,
  isLightHex,
  renderPatternSvg,
  shadeHex,
  type PatternId,
  type PatternOpacity,
} from "@/lib/patterns";

export const CANVAS_W = 1080;
export const CANVAS_H = 1350;

export type StyleId =
  | "gov-luxe"
  | "clean-editorial"
  | "vibrant-soft"
  | "warm-polaroid"
  | "bold-dark-tech";

export type LayoutBlockId = "photos" | "headline" | "chips" | "body";

export const DEFAULT_LAYOUT_ORDER: LayoutBlockId[] = ["photos", "headline", "chips", "body"];

export type BodyAlign = "left" | "center" | "right" | "justify";

export type FooterStyle = "match" | "accent";

export type NewsData = {
  agency: string;
  dateText: string;
  headline: string;
  body: string;
  chips: string[];
  contact: string;
  photos: string[];
  photoPositions?: ("top" | "center" | "bottom")[];
  layoutOrder?: LayoutBlockId[];
  styleId?: StyleId;
  customLogo?: string;
  // โซน 1: สีชุดหัว-ท้าย (รูปที่ 1 & 2)
  headerFooterColor: string;
  accentColor: string;
  footerStyle?: FooterStyle;
  // โซน 2: สีพื้นหลังตรงกลาง (รูปที่ 3)
  middleBgColor: string;
  middleBgMode?: "solid" | "gradient";
  // โซน 3: ลวดลายพื้นหลังตรงกลาง (Pattern Overlay)
  patternId?: PatternId;
  patternOpacity?: PatternOpacity;
  // โซน 4: กรอบข้อความ & สีตัวอักษร
  cardTheme?: "auto" | "white" | "glass" | "dark" | "custom";
  cardBgColor?: string;
  customHeadlineColor?: string;
  customBodyTextColor?: string;
  // ตัวเลือกเพิ่มเติม
  showWatermark?: boolean;
  badgeText?: string;
  photoFrame?: "default" | "gold" | "rounded" | "shadow3d";
  customHeadlineSize?: number;
  bodyAlign?: BodyAlign;
};

export type FitStatus = "ok" | "shrunk" | "overflow";

type Fit = {
  photoH: number;
  bodySize: number;
  headSize: number;
  agencySize: number;
  status: FitStatus;
};

const PROMPT = "var(--font-prompt), var(--font-sarabun), sans-serif";
const SARABUN = "var(--font-sarabun), sans-serif";

const MARGIN = 56;
const CONTENT_W = CANVAS_W - MARGIN * 2; // 968 px
const HEADER_H = 192;
const HEAD_H = 175;
const CHIPS_H = 54;
const FOOTER_H = 68;
const GAP = 14;
const BODY_PAD = 26;
const PHOTO_LEVELS = [500, 440, 380, 320];

function computeDynamicLayout(
  order: LayoutBlockId[],
  photoCount: number,
  photoH: number,
  hasChips: boolean
) {
  const START_TOP = HEADER_H + 16; // 208
  const BOTTOM_LIMIT = CANVAS_H - FOOTER_H - GAP; // 1268
  const TOTAL_AVAILABLE = BOTTOM_LIMIT - START_TOP; // 1060

  const photoEffectiveH = photoCount > 0 ? photoH : 0;
  const chipsEffectiveH = hasChips ? CHIPS_H : 0;
  const headEffectiveH = HEAD_H;

  // กรองเฉพาะบล็อกที่มีข้อมูล
  const activeOrder = order.filter((id) => {
    if (id === "photos") return photoCount > 0;
    if (id === "chips") return hasChips;
    return true;
  });

  const numGaps = Math.max(0, activeOrder.length - 1);
  const gapSize = 14;
  const fixedHeights = photoEffectiveH + headEffectiveH + chipsEffectiveH;
  const bodyH = Math.max(120, TOTAL_AVAILABLE - fixedHeights - numGaps * gapSize);

  const blockPositions: Record<LayoutBlockId, { top: number; h: number }> = {
    photos: { top: 0, h: photoEffectiveH },
    headline: { top: 0, h: headEffectiveH },
    chips: { top: 0, h: chipsEffectiveH },
    body: { top: 0, h: bodyH },
  };

  let currentY = START_TOP;
  for (const blockId of activeOrder) {
    const h = blockId === "body" ? bodyH : blockPositions[blockId].h;
    blockPositions[blockId] = { top: currentY, h };
    currentY += h + gapSize;
  }

  return {
    blockPositions,
    bodyH,
    headTop: blockPositions.headline.top,
    chipsTop: blockPositions.chips.top,
    bodyTop: blockPositions.body.top,
    photoTop: blockPositions.photos.top,
  };
}

function computeFit(d: NewsData): Fit {
  const agency = fitText(d.agency || " ", {
    width: 780,
    maxHeight: 90,
    maxSize: 40,
    minSize: 26,
    lineHeight: 1.2,
    fontFamily: PROMPT,
    fontWeight: 600,
  });

  let headSize = 62;
  let headFits = true;

  if (d.customHeadlineSize && d.customHeadlineSize > 0) {
    headSize = d.customHeadlineSize;
  } else {
    const head = fitText(d.headline || " ", {
      width: CONTENT_W - 44,
      maxHeight: HEAD_H - 18,
      maxSize: 68,
      minSize: 20,
      lineHeight: 1.25,
      fontFamily: PROMPT,
      fontWeight: 700,
      maxLines: 4,
    });
    headSize = head.size;
    headFits = head.fits;
  }

  const levels = d.photos.length > 0 ? PHOTO_LEVELS : [0];
  const maxBody = d.photos.length > 0 ? 32 : 38;
  const order = d.layoutOrder && d.layoutOrder.length === 4 ? d.layoutOrder : DEFAULT_LAYOUT_ORDER;

  let last: Fit | null = null;
  for (let i = 0; i < levels.length; i++) {
    const m = computeDynamicLayout(order, d.photos.length, levels[i], d.chips.length > 0);
    const r = fitText(d.body || " ", {
      width: CONTENT_W - BODY_PAD * 2,
      maxHeight: m.bodyH - BODY_PAD * 2,
      maxSize: maxBody,
      minSize: 22,
      lineHeight: 1.55,
      fontFamily: SARABUN,
      fontWeight: 400,
    });
    last = {
      photoH: levels[i],
      bodySize: r.size,
      headSize,
      agencySize: agency.size,
      status: r.fits && headFits ? (i === 0 ? "ok" : "shrunk") : "overflow",
    };
    if (r.fits) return last;
  }
  return last!;
}

type Props = { data: NewsData; onFit?: (s: FitStatus) => void };

const NewsCanvas = forwardRef<HTMLDivElement, Props>(function NewsCanvas({ data, onFit }, ref) {
  const [fit, setFit] = useState<Fit>({
    photoH: 500,
    bodySize: 30,
    headSize: 62,
    agencySize: 36,
    status: "ok",
  });

  const styleId: StyleId = data.styleId || "gov-luxe";
  const logoSrc = data.customLogo || "/logos/cad-logo.png";

  const key = JSON.stringify([
    data.agency,
    data.headline,
    data.body,
    data.chips,
    data.photos.length,
    data.layoutOrder,
    styleId,
    data.cardTheme,
    data.customHeadlineSize,
    data.bodyAlign,
  ]);

  useLayoutEffect(() => {
    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      const f = computeFit(data);
      setFit(f);
      onFit?.(f.status);
    };
    run();
    document.fonts.ready.then(run);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // สีแต่ละโซน (แยกอิสระ 4 โซน)
  const hfColor = data.headerFooterColor || "#3b0764";
  const accentColor = data.accentColor || "#eab308";
  const footerStyle: FooterStyle = data.footerStyle || "match";
  const middleBgColor = data.middleBgColor || "#4c1d95";
  const middleBgMode = data.middleBgMode || "solid";
  const patternId: PatternId = data.patternId || "none";
  const patternOpacity: PatternOpacity = data.patternOpacity || "soft";

  // พื้นหลังตรงกลาง + ลวดลายซ้อนทับ
  const middleBgCss = useMemo(
    () => buildMiddleBgCss(middleBgColor, middleBgMode),
    [middleBgColor, middleBgMode]
  );

  const patternSvgUrl = useMemo(() => {
    const svg = renderPatternSvg(patternId, middleBgColor, accentColor, patternOpacity);
    return svg ? `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")` : "none";
  }, [patternId, middleBgColor, accentColor, patternOpacity]);

  const order = data.layoutOrder && data.layoutOrder.length === 4 ? data.layoutOrder : DEFAULT_LAYOUT_ORDER;
  const m = computeDynamicLayout(order, data.photos.length, fit.photoH, data.chips.length > 0);
  const rects = photoRects(data.photos.length, CONTENT_W, fit.photoH);

  // สไตล์กราฟิก (ควบคุมเฉพาะกรอบรูป & กรอบข้อความ ไม่ไปยุ่งกับสีแถบท้ายรูปที่ 2)
  const isEditorial = styleId === "clean-editorial";
  const isSoft = styleId === "vibrant-soft";
  const isPolaroid = styleId === "warm-polaroid";
  const isTech = styleId === "bold-dark-tech";

  // ตรวจสอบความสว่างสีเพื่อการันตี High Contrast ทุกโซน
  const isHeaderLight = isLightHex(hfColor);
  const isAccentLight = isLightHex(accentColor);
  const isMiddleLight = isLightHex(middleBgColor);

  // สีอักษรบน Header (รูปที่ 1)
  const headerTextColor = isHeaderLight ? "#0f172a" : "#ffffff";
  const headerDateColor = isHeaderLight
    ? "#334155"
    : isAccentLight
    ? accentColor
    : "#f8fafc";

  // สีแถบ Footer (รูปที่ 2) — เป็นชุดเดียวกับ Header เสมอ (ตัดผลของ styleId ออกแล้ว)
  const footerBg = footerStyle === "accent" ? accentColor : hfColor;
  const footerBorderTop =
    footerStyle === "accent"
      ? `4px solid ${hfColor}`
      : `5px solid ${accentColor}`;
  const isFooterLight = isLightHex(footerBg);
  const footerTextColor = isFooterLight ? "#0f172a" : "#ffffff";

  // 1. สีและรูปทรงของกล่องข้อความ (Headline & Body Card)
  const cardMode = data.cardTheme || "auto";
  let cardSurfaceBg: string;
  let cardSurfaceIsLight: boolean;

  if (cardMode === "white") {
    cardSurfaceBg = "#ffffff";
    cardSurfaceIsLight = true;
  } else if (cardMode === "dark") {
    cardSurfaceBg = "rgba(15, 23, 42, 0.94)";
    cardSurfaceIsLight = false;
  } else if (cardMode === "glass") {
    if (isMiddleLight) {
      cardSurfaceBg = "rgba(255, 255, 255, 0.88)";
      cardSurfaceIsLight = true;
    } else {
      cardSurfaceBg = "rgba(15, 23, 42, 0.68)";
      cardSurfaceIsLight = false;
    }
  } else if (cardMode === "custom" && data.cardBgColor) {
    cardSurfaceBg = data.cardBgColor;
    cardSurfaceIsLight = isLightHex(data.cardBgColor);
  } else {
    // AUTO MODE: ใช้สีกรอบที่ตั้งไว้ (เช่น จากการสุ่มชุดสี) หรือเลือกให้เหมาะกับสไตล์
    if (data.cardBgColor) {
      cardSurfaceBg = data.cardBgColor;
      cardSurfaceIsLight = isLightHex(data.cardBgColor);
    } else if (isTech) {
      cardSurfaceBg = "rgba(15, 23, 42, 0.94)";
      cardSurfaceIsLight = false;
    } else {
      cardSurfaceBg = "#ffffff";
      cardSurfaceIsLight = true;
    }
  }

  // รูปทรงกล่องพาดหัว (ตามสไตล์กราฟิก)
  const headlineBg = cardSurfaceBg;
  const headlineBorderLeft = isEditorial
    ? `12px solid ${hfColor}`
    : `12px solid ${accentColor}`;
  const headlineRadius = isSoft ? 24 : isTech ? 6 : isEditorial ? 14 : isPolaroid ? 12 : 16;
  const headlineShadow = isTech
    ? `0 0 18px ${accentColor}38`
    : isMiddleLight
    ? "0 4px 16px rgba(15,23,42,0.08)"
    : "0 6px 20px rgba(0,0,0,0.22)";

  // สีตัวอักษรพาดหัว (การันตีคอนทราสต์)
  const headlineColor =
    data.customHeadlineColor || (cardSurfaceIsLight ? "#0f172a" : "#ffffff");

  // รูปทรงกล่องเนื้อหา (ตามสไตล์กราฟิก)
  const bodyBg = cardSurfaceBg;
  const bodyRadius = isSoft ? 32 : isTech ? 8 : isEditorial ? 12 : isPolaroid ? 14 : 22;
  const bodyBorder =
    cardMode === "glass"
      ? isMiddleLight
        ? `1.5px solid ${accentColor}88`
        : "1.5px solid rgba(255, 255, 255, 0.35)"
      : isTech
      ? `2px solid ${accentColor}`
      : isEditorial
      ? "1.5px solid #cbd5e1"
      : isSoft
      ? `2px solid ${accentColor}55`
      : `2px solid ${accentColor}`;

  // สีตัวอักษรเนื้อหา (การันตีคอนทราสต์)
  const bodyTextColor =
    data.customBodyTextColor || (cardSurfaceIsLight ? "#0f172a" : "#f8fafc");

  const photoRadius = isSoft ? 26 : isTech ? 6 : isEditorial ? 10 : 16;

  return (
    <div
      ref={ref}
      lang="th"
      style={{
        position: "relative",
        width: CANVAS_W,
        height: CANVAS_H,
        overflow: "hidden",
        background: middleBgCss,
        color: isMiddleLight ? "#0f172a" : "#ffffff",
        fontFamily: SARABUN,
      }}
    >
      {/* โซน 3: เลเยอร์ลวดลายซ้อนทับเฉพาะพื้นที่ตรงกลาง (ไม่ทับหัว-ท้าย) */}
      {patternId !== "none" && (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: HEADER_H,
            width: CANVAS_W,
            height: CANVAS_H - HEADER_H - FOOTER_H,
            backgroundImage: patternSvgUrl,
            backgroundSize: "100% 100%",
            pointerEvents: "none",
            zIndex: 0,
          }}
        />
      )}

      {/* โซน 1 (บน): แถบส่วนหัว Header Bar (รูปที่ 1) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: CANVAS_W,
          height: HEADER_H,
          background: `linear-gradient(180deg, ${shadeHex(hfColor, 10)} 0%, ${hfColor} 100%)`,
          borderBottom: `6px solid ${accentColor}`,
          boxSizing: "border-box",
          display: "flex",
          alignItems: "center",
          paddingLeft: MARGIN,
          paddingRight: MARGIN,
          gap: 24,
          zIndex: 10,
          boxShadow: "0 4px 14px rgba(0,0,0,0.18)",
        }}
      >
        {/* โลโก้หน่วยงาน */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoSrc}
          alt="โลโก้"
          style={{
            width: 136,
            height: 136,
            borderRadius: isTech ? 12 : "50%",
            background: "#ffffff",
            objectFit: "contain",
            flexShrink: 0,
            padding: 4,
            boxShadow: isTech
              ? `0 0 20px ${accentColor}66`
              : "0 6px 20px rgba(0,0,0,.32)",
            border: isTech ? `3px solid ${accentColor}` : "none",
          }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              display: "inline-block",
              background: accentColor,
              color: isAccentLight ? "#0f172a" : "#ffffff",
              fontFamily: PROMPT,
              fontWeight: 700,
              fontSize: 22,
              padding: "4px 20px",
              borderRadius: isTech ? 4 : 999,
              marginBottom: 8,
              letterSpacing: isTech ? 1 : 0,
              boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
            }}
          >
            ข่าวประชาสัมพันธ์
          </div>
          <div
            style={{
              fontFamily: PROMPT,
              fontWeight: 600,
              fontSize: fit.agencySize,
              lineHeight: 1.2,
              maxHeight: 90,
              overflow: "hidden",
              color: headerTextColor,
              textShadow: isHeaderLight ? "none" : "0 2px 6px rgba(0,0,0,.4)",
            }}
          >
            {data.agency}
          </div>
          {data.dateText && (
            <div
              style={{
                color: headerDateColor,
                fontSize: 26,
                fontWeight: 600,
                marginTop: 4,
                textShadow: isHeaderLight ? "none" : "0 1px 4px rgba(0,0,0,.35)",
              }}
            >
              วันที่ {data.dateText}
            </div>
          )}
        </div>
      </div>

      {/* ลายน้ำตราหน่วยงานขนาดใหญ่ตรงกลาง (Watermark Seal) */}
      {data.showWatermark && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: 720,
            transform: "translate(-50%, -50%)",
            width: 600,
            height: 600,
            pointerEvents: "none",
            opacity: isMiddleLight ? 0.08 : 0.12,
            zIndex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoSrc}
            alt="Watermark"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              filter: isMiddleLight ? "grayscale(100%) contrast(140%)" : "invert(100%)",
            }}
          />
        </div>
      )}

      {/* ป้ายสติกเกอร์ประชาสัมพันธ์ (PR Badge) */}
      {data.badgeText && (
        <div
          style={{
            position: "absolute",
            right: MARGIN,
            top: data.photos.length > 0 ? m.photoTop - 16 : m.headTop - 28,
            zIndex: 25,
            background: "linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)",
            color: "#ffffff",
            fontFamily: PROMPT,
            fontWeight: 700,
            fontSize: 22,
            padding: "5px 20px",
            borderRadius: 999,
            boxShadow: "0 6px 18px rgba(185, 28, 28, 0.45)",
            border: "2.5px solid #ffffff",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <span>★</span>
          <span>{data.badgeText}</span>
        </div>
      )}

      {/* รูปภาพกิจกรรม (Photos) */}
      {data.photos.length > 0 && (
        <div
          style={{
            position: "absolute",
            left: MARGIN,
            top: m.photoTop,
            width: CONTENT_W,
            height: fit.photoH,
            zIndex: 2,
          }}
        >
          {rects.map((r, i) => {
            const pos = (data.photoPositions && data.photoPositions[i]) || "center";
            const frame = data.photoFrame || "default";

            let customRadius = photoRadius;
            let customBorder = isEditorial
              ? "3px solid #ffffff"
              : isTech
              ? `3px solid ${accentColor}`
              : `4px solid ${accentColor}`;
            let customShadow = "0 6px 18px rgba(0,0,0,0.2)";

            if (frame === "gold") {
              customBorder = `4.5px solid ${accentColor}`;
              customShadow = `0 8px 24px ${accentColor}55`;
            } else if (frame === "rounded") {
              customRadius = 36;
              customBorder = "4px solid #ffffff";
              customShadow = "0 8px 22px rgba(0,0,0,0.18)";
            } else if (frame === "shadow3d") {
              customBorder = "3px solid #ffffff";
              customShadow = "0 16px 36px rgba(0,0,0,0.35)";
            }

            if (isPolaroid) {
              const tilt = (i % 2 === 0 ? -1 : 1) * ((i + 1) * 0.8);
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: r.x,
                    top: r.y,
                    width: r.w,
                    height: r.h,
                    background: "#ffffff",
                    padding: "8px 8px 24px 8px",
                    borderRadius: 8,
                    boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
                    boxSizing: "border-box",
                    transform: `rotate(${tilt}deg)`,
                    transition: "transform 0.2s",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={data.photos[i]}
                    alt=""
                    data-export-photo="true"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      objectPosition: pos,
                      borderRadius: 4,
                    }}
                  />
                </div>
              );
            }

            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                src={data.photos[i]}
                alt=""
                data-export-photo="true"
                style={{
                  position: "absolute",
                  left: r.x,
                  top: r.y,
                  width: r.w,
                  height: r.h,
                  objectFit: "cover",
                  objectPosition: pos,
                  borderRadius: customRadius,
                  border: customBorder,
                  boxShadow: customShadow,
                  boxSizing: "border-box",
                }}
              />
            );
          })}
        </div>
      )}

      {/* พาดหัว (Headline) */}
      <div
        style={{
          position: "absolute",
          left: MARGIN,
          top: m.headTop,
          width: CONTENT_W,
          height: HEAD_H,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          borderLeft: headlineBorderLeft,
          paddingLeft: 22,
          paddingRight: 22,
          paddingTop: 8,
          paddingBottom: 8,
          boxSizing: "border-box",
          background: headlineBg,
          borderRadius: headlineRadius,
          boxShadow: headlineShadow,
          overflow: "hidden",
          zIndex: 3,
        }}
      >
        <div
          style={{
            fontFamily: PROMPT,
            fontWeight: 700,
            fontSize: fit.headSize,
            lineHeight: 1.25,
            width: "100%",
            color: headlineColor,
            textShadow:
              !cardSurfaceIsLight && isLightHex(headlineColor)
                ? "0 2px 8px rgba(0,0,0,.4)"
                : "none",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            overflowWrap: "break-word",
          }}
        >
          {data.headline}
        </div>
      </div>

      {/* ป้ายไฮไลต์ (Chips) */}
      {data.chips.length > 0 && (
        <div
          style={{
            position: "absolute",
            left: MARGIN,
            top: m.chipsTop,
            width: CONTENT_W,
            height: CHIPS_H,
            display: "flex",
            gap: 12,
            alignItems: "center",
            zIndex: 3,
          }}
        >
          {data.chips.map((c, i) => (
            <div
              key={i}
              style={{
                background: isEditorial ? hfColor : accentColor,
                color: isEditorial
                  ? isHeaderLight
                    ? "#0f172a"
                    : "#ffffff"
                  : isAccentLight
                  ? "#0f172a"
                  : "#ffffff",
                border: isTech ? `2px solid ${accentColor}` : "none",
                fontFamily: PROMPT,
                fontWeight: 700,
                fontSize: 26,
                padding: "6px 22px",
                borderRadius: isTech ? 4 : 999,
                whiteSpace: "nowrap",
                boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              }}
            >
              {c}
            </div>
          ))}
        </div>
      )}

      {/* เนื้อหาข่าว (Body Text Box) */}
      <div
        style={{
          position: "absolute",
          left: MARGIN,
          top: m.bodyTop,
          width: CONTENT_W,
          height: m.bodyH,
          background: bodyBg,
          border: bodyBorder,
          borderRadius: bodyRadius,
          padding: BODY_PAD,
          boxSizing: "border-box",
          overflow: "hidden",
          zIndex: 3,
          boxShadow: isMiddleLight
            ? "0 8px 24px rgba(15,23,42,0.08)"
            : "0 8px 28px rgba(0,0,0,0.25)",
        }}
      >
        <div
          style={{
            fontSize: fit.bodySize,
            lineHeight: 1.55,
            whiteSpace: "pre-wrap",
            overflowWrap: "break-word",
            wordBreak: "break-word",
            color: bodyTextColor,
            fontWeight: 400,
            textAlign: data.bodyAlign || "left",
            textJustify: data.bodyAlign === "justify" ? "inter-word" : undefined,
            textAlignLast: data.bodyAlign === "justify" ? "left" : undefined,
          }}
        >
          {data.body}
        </div>
      </div>

      {/* โซน 1 (ล่าง): ท้ายกระดาษ Footer Bar (รูปที่ 2) — เป็นชุดสีเดียวกับส่วนหัว (ตัดสีของสไตล์กราฟิกออกแล้ว) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: CANVAS_H - FOOTER_H,
          width: CANVAS_W,
          height: FOOTER_H,
          background: footerBg,
          borderTop: footerBorderTop,
          boxSizing: "border-box",
          color: footerTextColor,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: PROMPT,
          fontWeight: 600,
          fontSize: 26,
          letterSpacing: 0.5,
          zIndex: 10,
        }}
      >
        {data.contact || data.agency}
      </div>
    </div>
  );
});

export default NewsCanvas;
