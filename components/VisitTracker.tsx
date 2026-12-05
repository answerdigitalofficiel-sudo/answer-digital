"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Suivi anonyme des visites pour le CEO (tableau de bord ADG).
 * Envoie : pages vues, temps passé, clics sur les boutons/liens, sections vues, début et envoi du formulaire.
 * Ne lit JAMAIS ce que le visiteur saisit dans les champs.
 */
type Evt = { k: string; v: string };

const VKEY = "ad_vid"; // identifiant anonyme du navigateur
const SKEY = "ad_sid"; // identifiant de la session en cours
const LKEY = "ad_last"; // dernier envoi (ms)
const SESSION_GAP = 30 * 60 * 1000;
const HEARTBEAT = 20 * 1000;
const KEY_KINDS = ["form", "whatsapp", "devis", "welcome", "call", "mail"];

function uid(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function visitorId(): string {
  try {
    let v = window.localStorage.getItem(VKEY);
    if (!v || v.length < 8) {
      v = uid();
      window.localStorage.setItem(VKEY, v);
    }
    return v;
  } catch {
    return "";
  }
}

function sessionExpired(): boolean {
  try {
    const sid = window.sessionStorage.getItem(SKEY);
    const last = Number(window.sessionStorage.getItem(LKEY) || 0);
    return !sid || Date.now() - last > SESSION_GAP;
  } catch {
    return true;
  }
}

function sessionId(): string {
  try {
    let sid = window.sessionStorage.getItem(SKEY);
    if (!sid || sessionExpired()) {
      sid = uid();
      window.sessionStorage.setItem(SKEY, sid);
    }
    window.sessionStorage.setItem(LKEY, String(Date.now()));
    return sid;
  } catch {
    return uid();
  }
}

function deviceType(): string {
  const w = window.innerWidth;
  return w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop";
}

function referrerHost(): string {
  try {
    if (!document.referrer) return "direct";
    const h = new URL(document.referrer).hostname;
    return h === window.location.hostname ? "" : h;
  } catch {
    return "";
  }
}

export function VisitTracker() {
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const queue = useRef<Evt[]>([]);
  const flushRef = useRef<() => void>(() => {});
  const seen = useRef<Set<string>>(new Set());

  pathRef.current = pathname;

  // Mise en place unique : envoi régulier + écouteurs d'événements
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    if (navigator.webdriver || /bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)) return;
    const vid = visitorId();
    if (vid.length < 8) return;

    const flush = () => {
      const p = pathRef.current;
      if (!p || p.startsWith("/admin")) {
        queue.current = [];
        return;
      }
      const events = queue.current.splice(0, 10);
      fetch(`${url}/rest/v1/rpc/track_ping`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: key },
        body: JSON.stringify({
          p_visitor: vid,
          p_session: sessionId(),
          p_path: p,
          p_events: events,
          p_device: deviceType(),
          p_ref: referrerHost(),
        }),
        keepalive: true,
      }).catch(() => {});
    };
    flushRef.current = flush;

    const add = (e: Evt) => {
      queue.current.push(e);
      if (KEY_KINDS.includes(e.k)) flush();
    };

    const onClick = (ev: MouseEvent) => {
      const el = (ev.target as HTMLElement | null)?.closest?.("a,button") as HTMLElement | null;
      if (!el) return;
      const href = el.getAttribute("href") || "";
      const label = (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60);
      if (/wa\.me|whatsapp/i.test(href)) add({ k: "whatsapp", v: "Clic sur WhatsApp" });
      else if (href.startsWith("tel:")) add({ k: "call", v: "Clic sur le numéro de téléphone" });
      else if (href.startsWith("mailto:")) add({ k: "mail", v: "Clic sur l’e-mail" });
      else if (href.startsWith("/devis")) add({ k: "devis", v: "Clic vers la demande de devis" });
      else if (label) add({ k: "click", v: label });
    };

    let typing = false;
    const onFocus = (ev: FocusEvent) => {
      const t = ev.target as HTMLElement | null;
      if (typing || !t || !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (!t.closest("form")) return;
      typing = true;
      add({ k: "form", v: "Commence à remplir le formulaire" });
    };
    const onSubmit = () => add({ k: "form", v: "Formulaire de devis envoyé" });
    const onCustom = (ev: Event) => {
      const d = (ev as CustomEvent<Evt>).detail;
      if (d && d.k && d.v) add(d);
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("focusin", onFocus, true);
    document.addEventListener("submit", onSubmit, true);
    window.addEventListener("ad:track", onCustom);
    document.addEventListener("visibilitychange", onHide);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") flush();
    }, HEARTBEAT);

    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("focusin", onFocus, true);
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("ad:track", onCustom);
      document.removeEventListener("visibilitychange", onHide);
      window.clearInterval(timer);
    };
  }, []);

  // À chaque page : page vue + sections vues
  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    // 1re page d'une session : le serveur l'enregistre déjà comme page d'arrivée
    if (!sessionExpired()) queue.current.push({ k: "page", v: pathname });
    flushRef.current();

    let io: IntersectionObserver | null = null;
    const t = window.setTimeout(() => {
      if (typeof IntersectionObserver === "undefined") return;
      io = new IntersectionObserver(
        (entries) => {
          for (const en of entries) {
            if (!en.isIntersecting) continue;
            const id = (en.target as HTMLElement).id;
            const k = `${pathname}#${id}`;
            if (!id || seen.current.has(k)) continue;
            seen.current.add(k);
            queue.current.push({ k: "section", v: `Section vue : ${id}` });
          }
        },
        { threshold: 0.5 },
      );
      document.querySelectorAll("section[id]").forEach((s) => io?.observe(s));
    }, 800);

    return () => {
      window.clearTimeout(t);
      io?.disconnect();
    };
  }, [pathname]);

  return null;
}
