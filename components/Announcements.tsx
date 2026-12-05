import type { SitePost } from "@/lib/announcements";

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Africa/Kinshasa",
    });
  } catch {
    return "";
  }
}

// Texte avec liens cliquables : les longues adresses passent à la ligne au lieu d'élargir la page.
function linkify(text: string) {
  return text.split(/(https?:\/\/\S+)/g).map((part, i) =>
    /^https?:\/\//.test(part) ? (
      <a
        key={i}
        href={part}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="text-brand-green underline underline-offset-2 [overflow-wrap:anywhere]"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );
}

export function Announcements({ posts }: { posts: SitePost[] }) {
  if (posts.length === 0) return null;
  return (
    <section id="annonces" className="section">
      <div className="container-x">
        <div className="max-w-3xl">
          <span className="eyebrow">Annonces</span>
          <h2 className="section-title">
            Les <span className="gradient-text">actualités</span> d'ANSWER DIGITAL
          </h2>
        </div>
        <div
          className={`mt-8 grid grid-cols-1 gap-5 sm:mt-10 ${
            posts.length > 1 ? "md:grid-cols-2" : "max-w-3xl"
          }`}
        >
          {posts.map((p) => (
            <article key={p.id} className="card min-w-0 overflow-hidden p-5 sm:p-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full bg-brand-green/15 px-3 py-1 text-xs font-semibold text-brand-green">
                  {p.kind === "actualite" ? "Actualité" : "Annonce"}
                </span>
                {p.pinned && (
                  <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-ink-muted">
                    À la une
                  </span>
                )}
                <span className="text-xs text-ink-faint">{formatDate(p.created_at)}</span>
              </div>
              <h3 className="mt-4 break-words text-lg font-semibold sm:text-xl">{p.title}</h3>
              {p.media_url && p.media_type === "image" && (
                <div className="mt-4 overflow-hidden rounded-xl bg-black/20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.media_url}
                    alt={p.title}
                    loading="lazy"
                    className="block h-auto max-h-[28rem] w-full object-contain"
                  />
                </div>
              )}
              {p.media_url && p.media_type === "video" && (
                <video
                  src={p.media_url}
                  controls
                  playsInline
                  preload="metadata"
                  className="mt-4 block max-h-[28rem] w-full rounded-xl bg-black"
                />
              )}
              {p.body && (
                <p className="mt-3 whitespace-pre-line break-words text-[15px] leading-relaxed text-ink-muted sm:text-base">
                  {linkify(p.body)}
                </p>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
