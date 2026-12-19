export type StatEvent =
  | "page_view"
  | "start_design"
  | "style_selected"
  | "export_png"
  | "copy_caption"
  | "error"
  | "feedback";

export type LogPayload = {
  event: StatEvent;
  agency_id?: string;
  agency_name?: string;
  style_id?: string;
  background_id?: string;
  photo_count?: number;
  text_length?: number;
  error_code?: string;
  rating?: number;
  comment?: string;
};

function getSessionId(): string {
  if (typeof window === "undefined") return "server";
  try {
    let sid = sessionStorage.getItem("dsd_news_sid");
    if (!sid) {
      sid = localStorage.getItem("dsd_news_sid");
      if (!sid) {
        sid = "s_" + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
        try {
          localStorage.setItem("dsd_news_sid", sid);
        } catch {}
      }
      try {
        sessionStorage.setItem("dsd_news_sid", sid);
      } catch {}
    }
    return sid;
  } catch {
    return "s_anon_" + Date.now().toString(36);
  }
}

function getDeviceType(): "mobile" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  return /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
    ? "mobile"
    : "desktop";
}

export function logEvent(data: LogPayload) {
  if (typeof window === "undefined") return;

  const event_id = "e_" + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
  const session_id = getSessionId();
  const device = getDeviceType();
  const app_version = process.env.NEXT_PUBLIC_APP_VERSION || "1.0.0";

  const payload = {
    ...data,
    event_id,
    session_id,
    device,
    app_version,
  };

  fetch("/api/log", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {});
}
