"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Petit message de bienvenue : discret (en bas à gauche, une seule fois par session),
 * visible, et il mène directement au formulaire de devis.
 */
const FLAG = "ad_welcome";

function track(k: string, v: string) {
  window.dispatchEvent(new CustomEvent("ad:track", { detail: { k, v } }));
}

export function WelcomeBubble() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const hidden = !pathname || pathname.startsWith("/admin") || pathname.startsWith("/devis");

  useEffect(() => {
    if (hidden) {
      setVisible(false);
      return;
    }
    try {
      if (window.sessionStorage.getItem(FLAG)) return;
    } catch {
      return;
    }
    const show = window.setTimeout(() => {
      setVisible(true);
      track("section", "Message de bienvenue affiché");
      try {
        window.sessionStorage.setItem(FLAG, "1");
      } catch {
        /* ignore */
      }
    }, 7000);
    return () => window.clearTimeout(show);
  }, [hidden]);

  // Disparaît tout seul après 25 s s'il n'a pas été utilisé
  useEffect(() => {
    if (!visible) return;
    const t = window.setTimeout(() => setVisible(false), 25000);
    return () => window.clearTimeout(t);
  }, [visible]);

  if (!visible || hidden) return null;

  return (
    <aside
      aria-live="polite"
      className="fixed bottom-5 left-5 z-[55] max-w-[19rem] animate-[fadeIn_.4s_ease-out] sm:bottom-7 sm:left-7"
    >
      <div className="relative rounded-2xl border border-white/15 bg-[#0e1a2b]/95 p-4 pr-9 text-white shadow-2xl backdrop-blur">
        <button
          type="button"
          aria-label="Fermer le message"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            track("click", "Message de bienvenue fermé");
            setVisible(false);
          }}
          className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          ×
        </button>
        <Link
          href="/devis"
          onClick={() => {
            track("welcome", "A cliqué sur le message de bienvenue");
            setVisible(false);
          }}
          className="block"
        >
          <p className="text-sm font-semibold">Bienvenue chez ANSWER DIGITAL 👋</p>
          <p className="mt-1 text-sm leading-snug text-white/75">
            Un projet, un besoin ? Écrivez-nous, nous vous répondons rapidement.
          </p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-green px-3.5 py-1.5 text-xs font-semibold text-black">
            Demander un devis →
          </span>
        </Link>
      </div>
    </aside>
  );
}
