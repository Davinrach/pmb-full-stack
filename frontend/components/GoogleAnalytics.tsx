"use client";

import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { API_BASE_URL } from "@/lib/api";
import {
  isValidGAId,
  normalizeGAId,
  trackGAPageView,
  trackPortalVisit,
} from "@/lib/analytics";

const ENV_GA_ID = normalizeGAId(process.env.NEXT_PUBLIC_GA_ID);

export default function GoogleAnalytics() {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const [gaId, setGaId] = useState<string>(isValidGAId(ENV_GA_ID) ? ENV_GA_ID : "");
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const lastTrackedRef = useRef<string>("");

  useEffect(() => {
    let active = true;

    const fetchAnalyticsConfig = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/public/settings`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = await res.json();
        const remoteId = normalizeGAId(json?.data?.google_analytics_id);
        if (!active) return;
        if (isValidGAId(remoteId)) {
          setGaId(remoteId);
        } else if (isValidGAId(ENV_GA_ID)) {
          setGaId(ENV_GA_ID);
        } else {
          setGaId("");
        }
      } catch {
        // Keep env fallback if backend is momentarily unavailable
      }
    };

    fetchAnalyticsConfig();

    const handleUpdated = (event: Event) => {
      const custom = event as CustomEvent<{ gaId?: string }>;
      const nextId = normalizeGAId(custom?.detail?.gaId);
      if (isValidGAId(nextId)) {
        setGaId(nextId);
      } else if (isValidGAId(ENV_GA_ID)) {
        setGaId(ENV_GA_ID);
      } else {
        setGaId("");
      }
    };

    window.addEventListener("pmb-ga-updated", handleUpdated);
    return () => {
      active = false;
      window.removeEventListener("pmb-ga-updated", handleUpdated);
    };
  }, []);

  const query = searchParams?.toString();
  const fullPath = query ? `${pathname}?${query}` : pathname;
  const isAdminRoute =
    pathname.startsWith("/admincms") || pathname.startsWith("/loginadmin");

  useEffect(() => {
    if (isAdminRoute) return;
    if (lastTrackedRef.current === fullPath) return;
    lastTrackedRef.current = fullPath;

    // 1. Catat statistik pengunjung portal ke backend untuk tampilan Admin CMS
    trackPortalVisit(fullPath, typeof document !== "undefined" ? document.title : "");

    // 2. Kirim page_view ke Google Analytics 4 jika gtag sudah aktif
    if (isValidGAId(gaId) && typeof window !== "undefined" && typeof window.gtag === "function") {
      trackGAPageView(gaId, fullPath);
    }
  }, [fullPath, gaId, isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute || !scriptLoaded || !isValidGAId(gaId)) return;
    trackGAPageView(gaId, fullPath);
  }, [scriptLoaded, gaId, fullPath, isAdminRoute]);

  if (!isValidGAId(gaId)) {
    return null;
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`}
        strategy="afterInteractive"
        onLoad={() => setScriptLoaded(true)}
      />
      <Script id="google-analytics-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){window.dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', '${gaId}', { send_page_view: false });
        `}
      </Script>
    </>
  );
}
