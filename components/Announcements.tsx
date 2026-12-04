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
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {posts.map((p) => (
            <article key={p.id} className="card p-6 sm:p-7">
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
              <h3 className="mt-4 text-xl font-semibold">{p.title}</h3>
              {p.media_url && p.media_type === "image" && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.media_url}
                  alt={p.title}
                  loading="lazy"
                  className="mt-4 max-h-80 w-full rounded-xl object-cover"
                />
              )}
              {p.media_url && p.media_type === "video" && (
                <video
                  src={p.media_url}
                  controls
                  playsInline
                  preload="metadata"
                  className="mt-4 max-h-96 w-full rounded-xl bg-black"
                />
              )}
              {p.body && (
                <p className="mt-3 whitespace-pre-line leading-relaxed text-ink-muted">{p.body}</p>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
