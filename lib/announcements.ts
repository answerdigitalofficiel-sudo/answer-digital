// Annonces et actualités publiées par le CEO depuis l'application ADG.
// Lecture publique uniquement (fonction SQL `public_site_posts` côté ADG).

export type SitePost = {
  id: string;
  title: string;
  body: string;
  kind: "annonce" | "actualite";
  pinned: boolean;
  created_at: string;
  media_url?: string | null;
  media_type?: "image" | "video" | null;
};

const ADG_URL = process.env.NEXT_PUBLIC_ADG_URL ?? "https://kearpnvypzztnnltmrpp.supabase.co";
const ADG_KEY =
  process.env.NEXT_PUBLIC_ADG_ANON_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtlYXJwbnZ5cHp6dG5ubHRtcnBwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzMjc4NTQsImV4cCI6MjEwOTkwMzg1NH0.-LlRnAmI1-5YSZBozHp9jiwn1dJOSD-JGDipmeyEiHA";

export async function getSitePosts(): Promise<SitePost[]> {
  try {
    const res = await fetch(`${ADG_URL}/rest/v1/rpc/public_site_posts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: ADG_KEY,
        Authorization: `Bearer ${ADG_KEY}`,
      },
      body: "{}",
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const data: unknown = await res.json();
    return Array.isArray(data) ? (data as SitePost[]) : [];
  } catch {
    return [];
  }
}
