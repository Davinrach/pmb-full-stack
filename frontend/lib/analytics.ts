import { API_BASE_URL } from "./api";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const VISITOR_STORAGE_KEY = "pmb_anonymous_visitor_id";
const GA_ID_REGEX = /^(G|GT|AW|UA)-[A-Z0-9-]+$/i;

export function normalizeGAId(id?: string | null): string {
  return (id || "").trim().toUpperCase();
}

export function isValidGAId(id?: string | null): boolean {
  const clean = normalizeGAId(id);
  return clean.length > 0 && GA_ID_REGEX.test(clean);
}

export function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && existing.length <= 64) {
      return existing;
    }
    const generated =
      typeof window.crypto !== "undefined" && typeof window.crypto.randomUUID === "function"
        ? `v_${window.crypto.randomUUID()}`
        : `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(VISITOR_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `v_${Date.now().toString(36)}`;
  }
}

export function trackGAPageView(gaId: string, urlPath: string): void {
  if (typeof window === "undefined" || !isValidGAId(gaId)) return;
  if (typeof window.gtag === "function") {
    window.gtag("config", normalizeGAId(gaId), {
      page_path: urlPath,
      page_title: typeof document !== "undefined" ? document.title : undefined,
    });
  }
}

export function trackGAEvent(eventName: string, params?: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, params || {});
  }
}

export async function trackPortalVisit(urlPath: string, pageTitle?: string): Promise<void> {
  if (typeof window === "undefined") return;
  if (urlPath.startsWith("/admincms") || urlPath.startsWith("/loginadmin")) return;

  try {
    const visitorId = getOrCreateVisitorId();
    await fetch(`${API_BASE_URL}/public/analytics/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        visitor_id: visitorId,
        path: urlPath,
        page_title: pageTitle || (typeof document !== "undefined" ? document.title : ""),
        referrer: typeof document !== "undefined" ? document.referrer : "",
      }),
    });
  } catch {
    // Analytics tracking must never disrupt user navigation
  }
}
