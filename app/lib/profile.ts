import { DEFAULT_BENTO, normalizeBento } from "./bento";
import { DEFAULT_DESIGN, normalizeDesign } from "./design";
import { uid } from "./id";
import type { Block, BlockType, ProfileDoc, SocialLink, StatsDoc } from "./types";

export function newBlock(type: BlockType, patch: Partial<Block> = {}): Block {
  return {
    id: uid("b_"),
    type,
    title: "",
    url: "",
    subtitle: "",
    emoji: "",
    image: "",
    enabled: true,
    featured: false,
    ...patch,
  };
}

export function newSocial(provider: string, value = ""): SocialLink {
  return { id: uid("s_"), provider, value };
}

export function createDefaultProfile(
  userId: string,
  username: string,
  displayName: string,
  avatarUrl = ""
): ProfileDoc {
  const now = Date.now();
  return {
    uid: userId,
    username,
    displayName: displayName || username,
    avatarUrl,
    bio: "Designer of small internet things. Collector of good links.",
    pronouns: "",
    location: "",
    work: "",
    education: "",
    website: "",
    email: "",
    status: { emoji: "✨", text: "Just set up my Linker Profile" },
    tags: [],
    available: false,
    socials: [],
    blocks: [
      newBlock("link", { title: "My latest project", url: "https://example.com", emoji: "🚀", featured: true }),
      newBlock("link", { title: "Read my writing", url: "https://example.com/blog", emoji: "✍️" }),
    ],
    design: DEFAULT_DESIGN,
    bento: DEFAULT_BENTO,
    seo: { title: "", description: "" },
    createdAt: now,
    updatedAt: now,
  };
}

const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);

/** Coerce a stored Firestore document into a complete ProfileDoc. */
export function normalizeProfile(raw: Record<string, unknown>): ProfileDoc {
  const status = (raw.status ?? {}) as Record<string, unknown>;
  const seo = (raw.seo ?? {}) as Record<string, unknown>;
  const blocks = Array.isArray(raw.blocks) ? (raw.blocks as Partial<Block>[]) : [];
  const socials = Array.isArray(raw.socials) ? (raw.socials as Partial<SocialLink>[]) : [];
  return {
    uid: str(raw.uid),
    username: str(raw.username),
    displayName: str(raw.displayName),
    avatarUrl: str(raw.avatarUrl),
    bio: str(raw.bio),
    pronouns: str(raw.pronouns),
    location: str(raw.location),
    work: str(raw.work),
    education: str(raw.education),
    website: str(raw.website),
    email: str(raw.email),
    status: { emoji: str(status.emoji), text: str(status.text) },
    tags: Array.isArray(raw.tags) ? (raw.tags as unknown[]).filter((t): t is string => typeof t === "string") : [],
    available: Boolean(raw.available),
    socials: socials.map((s) => ({ id: str(s.id) || uid("s_"), provider: str(s.provider, "custom"), value: str(s.value) })),
    blocks: blocks.map((b) => ({ ...newBlock((b.type as BlockType) ?? "link"), ...b }) as Block),
    design: normalizeDesign(raw.design),
    bento: normalizeBento(raw.bento),
    seo: { title: str(seo.title), description: str(seo.description) },
    createdAt: typeof raw.createdAt === "number" ? raw.createdAt : Date.now(),
    updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : Date.now(),
  };
}

export function normalizeStats(raw: Record<string, unknown> | undefined | null): StatsDoc {
  return {
    views: typeof raw?.views === "number" ? raw.views : 0,
    clicks: (raw?.clicks as Record<string, number>) ?? {},
    days: (raw?.days as Record<string, number>) ?? {},
  };
}

export function dayKey(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

/** Build an absolute href for a link block (adds https:// when missing). */
export function toHref(url: string): string {
  const u = url.trim();
  if (!u) return "#";
  if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
  if (u.includes("@") && !u.includes("/")) return `mailto:${u}`;
  return `https://${u}`;
}

export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "?"
  );
}
