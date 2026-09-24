/* ------------------------------------------------------------------ */
/*  Core data model for Linker profiles (stored in Cloud Firestore)    */
/* ------------------------------------------------------------------ */

export type LayoutId =
  | "classic"
  | "stack"
  | "split"
  | "bento"
  | "editorial"
  | "minimal"
  | "terminal"
  | "badge";

export type BackgroundType =
  | "solid"
  | "gradient"
  | "mesh"
  | "aurora"
  | "pattern"
  | "image";

export type PatternId =
  | "dots"
  | "grid"
  | "diagonal"
  | "checker"
  | "waves"
  | "noise"
  | "plus";

export type ShadowId = "none" | "soft" | "float" | "hard" | "glow";
export type ButtonStyle =
  | "fill"
  | "outline"
  | "soft"
  | "glass"
  | "brutal"
  | "underline";
export type ButtonShape = "pill" | "rounded" | "square";
/** How link buttons use their preview image: icon only, a thumbnail, or a large image card. */
export type LinkPreviewStyle = "icon" | "thumbnail" | "card";
export type HoverEffect = "none" | "lift" | "grow" | "shine" | "wobble" | "glow" | "slide";
export type AvatarShape = "circle" | "rounded" | "square" | "blob" | "hexagon" | "arch";
export type SizeStep = "sm" | "md" | "lg" | "xl";
export type EntranceId = "none" | "fade" | "rise" | "stagger" | "scale" | "blur";

export type CursorEffectId =
  | "none"
  | "emoji"
  | "rainbow"
  | "fire"
  | "bubbles"
  | "sparkle"
  | "snow"
  | "ghost"
  | "ring"
  | "spotlight"
  | "text"
  | "glyphs"
  | "pet";

export type CursorPointerId =
  | "default"
  | "dot"
  | "ring"
  | "crosshair"
  | "emoji"
  | "ink"
  | "hidden";

export type ClickEffectId = "none" | "ripple" | "confetti" | "burst" | "emoji";

export interface CursorConfig {
  effect: CursorEffectId;
  /** Characters used by the emoji / pet / click-emoji effects. */
  emojis: string;
  /** Primary colour used by effects that support tinting. */
  color: string;
  /** Replacement for the system pointer. */
  pointer: CursorPointerId;
  pointerEmoji: string;
  click: ClickEffectId;
  /** Whether the effect covers the whole page or only the card. */
  scope: "page" | "card";
  /** Text used by the "text" trail effect. */
  text: string;
  /** Relative particle density, 1–3. */
  intensity: number;
}

export interface DesignConfig {
  /** Last preset applied (informational only). */
  themeId: string;
  layout: LayoutId;
  background: {
    type: BackgroundType;
    color: string;
    from: string;
    via: string;
    to: string;
    angle: number;
    pattern: PatternId;
    patternColor: string;
    imageUrl: string;
    blur: number;
    dim: number;
  };
  card: {
    color: string;
    /** 0–100 */
    opacity: number;
    blur: number;
    radius: number;
    borderWidth: number;
    borderColor: string;
    shadow: ShadowId;
    width: "narrow" | "normal" | "wide";
    padding: "compact" | "comfortable" | "spacious";
    tilt: boolean;
    cover: "none" | "gradient" | "image" | "accent";
    coverImage: string;
  };
  text: {
    color: string;
    muted: string;
    accent: string;
    headingFont: string;
    bodyFont: string;
    headingItalic: boolean;
    align: "left" | "center";
    nameSize: SizeStep;
  };
  buttons: {
    style: ButtonStyle;
    shape: ButtonShape;
    color: string;
    textColor: string;
    hover: HoverEffect;
    showIcons: boolean;
    align: "left" | "center";
    preview: LinkPreviewStyle;
  };
  avatar: {
    shape: AvatarShape;
    size: SizeStep;
    ring: boolean;
    ringColor: string;
    hidden: boolean;
  };
  socials: {
    position: "top" | "bottom" | "hidden";
    style: "icons" | "chips" | "circles";
  };
  cursor: CursorConfig;
  motion: {
    entrance: EntranceId;
    float: boolean;
  };
  extras: {
    showViews: boolean;
    showBadge: boolean;
    showShare: boolean;
    verified: boolean;
  };
}

export type BlockType =
  | "link"
  | "header"
  | "text"
  | "youtube"
  | "spotify"
  | "image"
  | "divider";

export interface Block {
  id: string;
  type: BlockType;
  title: string;
  url: string;
  subtitle: string;
  emoji: string;
  /** Preview image for links (usually the target page's og:image). */
  image: string;
  enabled: boolean;
  featured: boolean;
}

export interface SocialLink {
  id: string;
  provider: string;
  /** Username / handle or full URL depending on the provider. */
  value: string;
}

export interface ProfileDoc {
  uid: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  pronouns: string;
  location: string;
  work: string;
  education: string;
  website: string;
  email: string;
  status: { emoji: string; text: string };
  tags: string[];
  available: boolean;
  socials: SocialLink[];
  blocks: Block[];
  design: DesignConfig;
  seo: { title: string; description: string };
  createdAt: number;
  updatedAt: number;
}

export interface StatsDoc {
  views: number;
  clicks: Record<string, number>;
  days: Record<string, number>;
}

/* Marketing-site helpers kept from the original app. */
export type NavItem = { name: string; href: string };
export type FooterSection = {
  title: string;
  links: { name: string; href: string }[];
};
