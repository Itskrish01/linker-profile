import { applyTheme, DEFAULT_DESIGN } from "./design";
import { newBlock, newSocial } from "./profile";
import type { ProfileDoc } from "./types";

/** A fully populated sample profile used for previews and empty states. */
export function demoProfile(themeId = "studio", patch: Partial<ProfileDoc> = {}): ProfileDoc {
  return {
    uid: "demo",
    username: "ada",
    displayName: "Ada Moreau",
    avatarUrl: "",
    bio: "Type designer & tinkerer. Making the internet a little more hand-set.",
    pronouns: "she/her",
    location: "Lisbon",
    work: "Studio Moreau",
    education: "",
    website: "https://example.com",
    email: "",
    status: { emoji: "☕", text: "Drawing a new serif" },
    tags: ["type", "design"],
    available: true,
    socials: [newSocial("instagram", "ada"), newSocial("github", "ada"), newSocial("x", "ada"), newSocial("dribbble", "ada")],
    blocks: [
      newBlock("link", { title: "Moreau Serif — out now", url: "https://example.com/serif", emoji: "🅰️", featured: true }),
      newBlock("link", { title: "Studio journal", url: "https://example.com/journal", emoji: "📓" }),
      newBlock("link", { title: "Book a portfolio review", url: "https://calendly.com", emoji: "🗓️" }),
    ],
    design: applyTheme(DEFAULT_DESIGN, themeId),
    seo: { title: "", description: "" },
    createdAt: Date.UTC(2024, 0, 1),
    updatedAt: Date.UTC(2024, 0, 1),
    ...patch,
  };
}
