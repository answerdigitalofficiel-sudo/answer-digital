"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Compte les visites (anonymes) pour le tableau de bord du CEO dans ADG.
// Aucune donnée personnelle : un identifiant aléatoire stocké dans le navigateur.
const KEY = "ad_vid";

function visitorId(): string {
  try {
    let v = window.localStorage.getItem(KEY);
    if (!v || v.length < 8) {
      v =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : Math.random().toString(36).slice(2) + Date.now().toString(36);
      window.localStorage.setItem(KEY, v);
    }
    return v;
  } catch {
    return "";
  }
}

export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key || !pathname) return;
    if (pathname.startsWith("/admin")) return;
    if (navigator.webdriver || /bot|crawl|spider|headless/i.test(navigator.userAgent)) return;
    const id = visitorId();
    if (id.length < 8) return;
    fetch(`${url}/rest/v1/rpc/track_visit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key },
      body: JSON.stringify({ p_visitor: id, p_path: pathname }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);

  return null;
}
