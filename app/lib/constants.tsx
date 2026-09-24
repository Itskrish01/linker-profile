import type { IconType } from "react-icons";
import {
  FaGithub, FaGitlab, FaStackOverflow, FaCodepen, FaLinkedin, FaYoutube, FaFacebook,
  FaInstagram, FaPinterest, FaReddit, FaMedium, FaDeviantart, FaSoundcloud, FaSpotify,
  FaTwitch, FaSteam, FaXbox, FaPlaystation, FaSnapchat, FaTiktok, FaWhatsapp, FaTelegram,
  FaSlack, FaWeibo, FaQuora, FaHackerrank, FaKaggle, FaPatreon, FaEnvelope, FaPhone,
  FaGlobe, FaLink,
} from "react-icons/fa";
import {
  SiX, SiThreads, SiBluesky, SiMastodon, SiSubstack, SiFigma, SiProducthunt, SiApplemusic,
  SiBandcamp, SiVimeo, SiLeetcode, SiKofi, SiBuymeacoffee, SiCodeforces, SiHackerearth,
  SiTopcoder, SiDevdotto, SiHashnode, SiPeerlist, SiDiscord, SiBehance, SiDribbble,
  SiLetterboxd, SiGoodreads, SiCashapp, SiVenmo, SiPaypal, SiEtsy, SiGumroad, SiCalendly,
  SiNotion, SiSignal, SiStrava, SiArtstation, SiItchdotio, SiHuggingface, SiReplit, SiNpm,
  SiKick, SiUnsplash,
} from "react-icons/si";

export type ProviderCategory = "social" | "creative" | "dev" | "music" | "gaming" | "money" | "contact";

export interface Provider {
  value: string;
  label: string;
  Icon: IconType;
  /** Prefix prepended to a bare handle. Empty = the value must be a full URL. */
  url: string;
  category: ProviderCategory;
  placeholder?: string;
  /** Copy the handle to the clipboard instead of opening a URL. */
  isCopiable?: boolean;
  /** Brand colour (#rrggbb) used to tint Bento social tiles. */
  brand?: string;
  /** Text/icon colour to use on `brand` (defaults to white). */
  brandText?: string;
}

export const providers: Provider[] = [
  { value: "x", label: "X", Icon: SiX, url: "https://x.com/", category: "social" },
  { value: "twitter", label: "Twitter", Icon: SiX, url: "https://twitter.com/", category: "social" },
  { value: "instagram", label: "Instagram", Icon: FaInstagram, url: "https://www.instagram.com/", category: "social" },
  { value: "threads", label: "Threads", Icon: SiThreads, url: "https://www.threads.net/@", category: "social" },
  { value: "bluesky", label: "Bluesky", Icon: SiBluesky, url: "https://bsky.app/profile/", category: "social", placeholder: "you.bsky.social" },
  { value: "mastodon", label: "Mastodon", Icon: SiMastodon, url: "", category: "social", placeholder: "https://mastodon.social/@you" },
  { value: "tiktok", label: "TikTok", Icon: FaTiktok, url: "https://www.tiktok.com/@", category: "social" },
  { value: "youtube", label: "YouTube", Icon: FaYoutube, url: "https://www.youtube.com/@", category: "social" },
  { value: "linkedin", label: "LinkedIn", Icon: FaLinkedin, url: "https://www.linkedin.com/in/", category: "social" },
  { value: "facebook", label: "Facebook", Icon: FaFacebook, url: "https://www.facebook.com/", category: "social" },
  { value: "snapchat", label: "Snapchat", Icon: FaSnapchat, url: "https://www.snapchat.com/add/", category: "social" },
  { value: "pinterest", label: "Pinterest", Icon: FaPinterest, url: "https://www.pinterest.com/", category: "social" },
  { value: "reddit", label: "Reddit", Icon: FaReddit, url: "https://www.reddit.com/user/", category: "social" },
  { value: "weibo", label: "Weibo", Icon: FaWeibo, url: "https://weibo.com/u/", category: "social" },
  { value: "quora", label: "Quora", Icon: FaQuora, url: "https://www.quora.com/profile/", category: "social" },
  { value: "twitch", label: "Twitch", Icon: FaTwitch, url: "https://www.twitch.tv/", category: "social" },
  { value: "kick", label: "Kick", Icon: SiKick, url: "https://kick.com/", category: "social" },
  { value: "strava", label: "Strava", Icon: SiStrava, url: "", category: "social", placeholder: "https://www.strava.com/athletes/…" },
  { value: "letterboxd", label: "Letterboxd", Icon: SiLetterboxd, url: "https://letterboxd.com/", category: "social" },
  { value: "goodreads", label: "Goodreads", Icon: SiGoodreads, url: "", category: "social", placeholder: "https://www.goodreads.com/user/show/…" },

  { value: "dribbble", label: "Dribbble", Icon: SiDribbble, url: "https://dribbble.com/", category: "creative" },
  { value: "behance", label: "Behance", Icon: SiBehance, url: "https://www.behance.net/", category: "creative" },
  { value: "figma", label: "Figma", Icon: SiFigma, url: "https://www.figma.com/@", category: "creative" },
  { value: "artstation", label: "ArtStation", Icon: SiArtstation, url: "https://www.artstation.com/", category: "creative" },
  { value: "deviantart", label: "DeviantArt", Icon: FaDeviantart, url: "https://www.deviantart.com/", category: "creative" },
  { value: "unsplash", label: "Unsplash", Icon: SiUnsplash, url: "https://unsplash.com/@", category: "creative" },
  { value: "vimeo", label: "Vimeo", Icon: SiVimeo, url: "https://vimeo.com/", category: "creative" },
  { value: "medium", label: "Medium", Icon: FaMedium, url: "https://medium.com/@", category: "creative" },
  { value: "substack", label: "Substack", Icon: SiSubstack, url: "", category: "creative", placeholder: "https://you.substack.com" },
  { value: "producthunt", label: "Product Hunt", Icon: SiProducthunt, url: "https://www.producthunt.com/@", category: "creative" },
  { value: "notion", label: "Notion", Icon: SiNotion, url: "", category: "creative", placeholder: "https://you.notion.site" },

  { value: "github", label: "GitHub", Icon: FaGithub, url: "https://github.com/", category: "dev" },
  { value: "gitlab", label: "GitLab", Icon: FaGitlab, url: "https://gitlab.com/", category: "dev" },
  { value: "stackoverflow", label: "Stack Overflow", Icon: FaStackOverflow, url: "https://stackoverflow.com/users/", category: "dev" },
  { value: "codepen", label: "CodePen", Icon: FaCodepen, url: "https://codepen.io/", category: "dev" },
  { value: "devto", label: "DEV", Icon: SiDevdotto, url: "https://dev.to/", category: "dev" },
  { value: "hashnode", label: "Hashnode", Icon: SiHashnode, url: "", category: "dev", placeholder: "https://you.hashnode.dev" },
  { value: "peerlist", label: "Peerlist", Icon: SiPeerlist, url: "https://peerlist.io/", category: "dev" },
  { value: "huggingface", label: "Hugging Face", Icon: SiHuggingface, url: "https://huggingface.co/", category: "dev" },
  { value: "replit", label: "Replit", Icon: SiReplit, url: "https://replit.com/@", category: "dev" },
  { value: "npm", label: "npm", Icon: SiNpm, url: "https://www.npmjs.com/~", category: "dev" },
  { value: "leetcode", label: "LeetCode", Icon: SiLeetcode, url: "https://leetcode.com/u/", category: "dev" },
  { value: "hackerrank", label: "HackerRank", Icon: FaHackerrank, url: "https://www.hackerrank.com/profile/", category: "dev" },
  { value: "kaggle", label: "Kaggle", Icon: FaKaggle, url: "https://www.kaggle.com/", category: "dev" },
  { value: "hackerearth", label: "HackerEarth", Icon: SiHackerearth, url: "https://www.hackerearth.com/@", category: "dev" },
  { value: "codeforces", label: "Codeforces", Icon: SiCodeforces, url: "https://codeforces.com/profile/", category: "dev" },
  { value: "topcoder", label: "TopCoder", Icon: SiTopcoder, url: "https://www.topcoder.com/members/", category: "dev" },
  { value: "itchio", label: "itch.io", Icon: SiItchdotio, url: "", category: "dev", placeholder: "https://you.itch.io" },

  { value: "spotify", label: "Spotify", Icon: FaSpotify, url: "https://open.spotify.com/user/", category: "music" },
  { value: "applemusic", label: "Apple Music", Icon: SiApplemusic, url: "", category: "music", placeholder: "https://music.apple.com/…" },
  { value: "soundcloud", label: "SoundCloud", Icon: FaSoundcloud, url: "https://soundcloud.com/", category: "music" },
  { value: "bandcamp", label: "Bandcamp", Icon: SiBandcamp, url: "", category: "music", placeholder: "https://you.bandcamp.com" },

  { value: "discord", label: "Discord", Icon: SiDiscord, url: "", category: "gaming", isCopiable: true, placeholder: "your discord username" },
  { value: "steam", label: "Steam", Icon: FaSteam, url: "https://steamcommunity.com/id/", category: "gaming" },
  { value: "xbox", label: "Xbox", Icon: FaXbox, url: "https://account.xbox.com/profile?gamertag=", category: "gaming" },
  { value: "playstation", label: "PlayStation", Icon: FaPlaystation, url: "https://psnprofiles.com/", category: "gaming" },

  { value: "patreon", label: "Patreon", Icon: FaPatreon, url: "https://www.patreon.com/", category: "money" },
  { value: "kofi", label: "Ko-fi", Icon: SiKofi, url: "https://ko-fi.com/", category: "money" },
  { value: "buymeacoffee", label: "Buy Me a Coffee", Icon: SiBuymeacoffee, url: "https://www.buymeacoffee.com/", category: "money" },
  { value: "gumroad", label: "Gumroad", Icon: SiGumroad, url: "", category: "money", placeholder: "https://you.gumroad.com" },
  { value: "etsy", label: "Etsy", Icon: SiEtsy, url: "https://www.etsy.com/shop/", category: "money" },
  { value: "paypal", label: "PayPal", Icon: SiPaypal, url: "https://paypal.me/", category: "money" },
  { value: "cashapp", label: "Cash App", Icon: SiCashapp, url: "https://cash.app/$", category: "money" },
  { value: "venmo", label: "Venmo", Icon: SiVenmo, url: "https://venmo.com/u/", category: "money" },

  { value: "email", label: "Email", Icon: FaEnvelope, url: "mailto:", category: "contact", placeholder: "you@example.com" },
  { value: "phone", label: "Phone", Icon: FaPhone, url: "tel:", category: "contact", placeholder: "+1 555 0100" },
  { value: "whatsapp", label: "WhatsApp", Icon: FaWhatsapp, url: "https://wa.me/", category: "contact", placeholder: "15550100 (digits only)" },
  { value: "telegram", label: "Telegram", Icon: FaTelegram, url: "https://t.me/", category: "contact" },
  { value: "signal", label: "Signal", Icon: SiSignal, url: "", category: "contact", placeholder: "https://signal.me/#p/…" },
  { value: "slack", label: "Slack", Icon: FaSlack, url: "", category: "contact", placeholder: "https://yourteam.slack.com" },
  { value: "calendly", label: "Calendly", Icon: SiCalendly, url: "https://calendly.com/", category: "contact" },
  { value: "website", label: "Website", Icon: FaGlobe, url: "", category: "contact", placeholder: "https://yoursite.com" },
  { value: "custom", label: "Custom link", Icon: FaLink, url: "", category: "contact", placeholder: "https://…" },
];

/** Brand colours for social tiles: [background, text?]. */
const BRANDS: Record<string, [string, string?]> = {
  x: ["#000000"], twitter: ["#000000"], instagram: ["#e1306c"], threads: ["#000000"], bluesky: ["#1185fe"],
  mastodon: ["#6364ff"], tiktok: ["#000000"], youtube: ["#ff0000"], linkedin: ["#0a66c2"], facebook: ["#1877f2"],
  snapchat: ["#fffc00", "#000000"], pinterest: ["#e60023"], reddit: ["#ff4500"], weibo: ["#e6162d"], quora: ["#b92b27"],
  twitch: ["#9146ff"], kick: ["#53fc18", "#000000"], strava: ["#fc4c02"], letterboxd: ["#202830"], goodreads: ["#553b08"],
  dribbble: ["#ea4c89"], behance: ["#1769ff"], figma: ["#a259ff"], artstation: ["#13aff0"], deviantart: ["#05cc47"],
  unsplash: ["#000000"], vimeo: ["#1ab7ea"], medium: ["#000000"], substack: ["#ff6719"], producthunt: ["#da552f"],
  notion: ["#000000"], github: ["#0d1117"], gitlab: ["#fc6d26"], stackoverflow: ["#f48024"], codepen: ["#000000"],
  devto: ["#0a0a0a"], hashnode: ["#2962ff"], peerlist: ["#00aa45"], huggingface: ["#ffd21e", "#000000"], replit: ["#f26207"],
  npm: ["#cb3837"], leetcode: ["#ffa116", "#000000"], hackerrank: ["#00ea64", "#000000"], kaggle: ["#20beff"],
  hackerearth: ["#2c3454"], codeforces: ["#1f8acb"], topcoder: ["#29a7df"], itchio: ["#fa5c5c"],
  spotify: ["#1db954"], applemusic: ["#fa243c"], soundcloud: ["#ff5500"], bandcamp: ["#1da0c3"],
  discord: ["#5865f2"], steam: ["#171a21"], xbox: ["#107c10"], playstation: ["#003791"],
  patreon: ["#ff424d"], kofi: ["#29abe0"], buymeacoffee: ["#ffdd00", "#000000"], gumroad: ["#ff90e8", "#000000"],
  etsy: ["#f1641e"], paypal: ["#003087"], cashapp: ["#00d632"], venmo: ["#008cff"],
  email: ["#ea4335"], phone: ["#34c759"], whatsapp: ["#25d366"], telegram: ["#26a5e4"], signal: ["#3a76f0"],
  slack: ["#4a154b"], calendly: ["#006bff"],
};
for (const p of providers) {
  const b = BRANDS[p.value];
  if (b) {
    p.brand = b[0];
    if (b[1]) p.brandText = b[1];
  }
}

export const PROVIDER_CATEGORIES: { id: ProviderCategory; label: string }[] = [
  { id: "social", label: "Social" },
  { id: "creative", label: "Creative" },
  { id: "dev", label: "Developer" },
  { id: "music", label: "Music" },
  { id: "gaming", label: "Gaming" },
  { id: "money", label: "Support" },
  { id: "contact", label: "Contact" },
];

export function getProvider(value: string): Provider {
  return providers.find((p) => p.value === value.toLowerCase()) ?? providers[providers.length - 1];
}

/** Resolve a stored social value (handle or URL) into a clickable href. */
export function socialHref(providerValue: string, value: string): string {
  const p = getProvider(providerValue);
  const v = value.trim();
  if (!v) return "#";
  if (/^(https?:|mailto:|tel:)/i.test(v)) return v;
  if (p.url) return p.url + v.replace(/^@/, "");
  return `https://${v}`;
}

/** Short display handle for a social value. */
export function socialHandle(providerValue: string, value: string): string {
  const v = value.trim();
  if (!/^https?:/i.test(v)) return v.replace(/^@/, "");
  try {
    const u = new URL(v);
    const last = u.pathname.split("/").filter(Boolean).pop();
    return last ? last.replace(/^@/, "") : u.hostname.replace(/^www\./, "");
  } catch {
    return getProvider(providerValue).label;
  }
}
