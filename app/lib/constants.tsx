import {
  Paintbrush,
  Image,
  Type,
  Music,
  Camera,
  Video,
  Code,
  Heart,
  Star,
  LinkIcon,
} from "lucide-react";
import { emojiCursor } from "./emojiCursor";
import { bubbleCursor } from "./bubbleCursor";
import { rainbowCursor } from "./rainbowCursor";
import { fireCursor } from "./fireCursor";

import {
  FaGithub,
  FaGitlab,
  FaStackOverflow,
  FaCodepen,
  FaTwitter,
  FaLinkedin,
  FaYoutube,
  FaDribbble,
  FaFacebook,
  FaInstagram,
  FaPinterest,
  FaReddit,
  FaMedium,
  FaDeviantart,
  FaBehance,
  FaSoundcloud,
  FaSpotify,
  FaTwitch,
  FaSteam,
  FaDiscord,
  FaXbox,
  FaPlaystation,
  FaSnapchat,
  FaTiktok,
  FaWhatsapp,
  FaTelegram,
  FaSlack,
  FaWeibo,
  FaQuora,
  FaHackerrank,
  FaKaggle,
  FaPatreon,
} from "react-icons/fa";
import {
  SiLeetcode,
  SiHackerearth,
  SiCodeforces,
  SiTopcoder,
  SiNintendo,
  SiKofi,
  SiBuymeacoffee,
} from "react-icons/si";

export interface Provider {
  value: string;
  label: string;
  icon: React.ReactNode;
  url: string;
  isCopiable?: boolean;
}

export const providers: Provider[] = [
  {
    value: "github",
    label: "GitHub",
    icon: <FaGithub className="h-5 w-5" />,
    url: "https://github.com/",
  },
  {
    value: "gitlab",
    label: "GitLab",
    icon: <FaGitlab className="h-5 w-5" />,
    url: "https://gitlab.com/",
  },
  {
    value: "stackoverflow",
    label: "Stack Overflow",
    icon: <FaStackOverflow className="h-5 w-5" />,
    url: "https://stackoverflow.com/users/",
  },
  {
    value: "codepen",
    label: "CodePen",
    icon: <FaCodepen className="h-5 w-5" />,
    url: "https://codepen.io/",
  },
  {
    value: "twitter",
    label: "Twitter",
    icon: <FaTwitter className="h-5 w-5" />,
    url: "https://twitter.com/",
  },
  {
    value: "linkedin",
    label: "LinkedIn",
    icon: <FaLinkedin className="h-5 w-5" />,
    url: "https://www.linkedin.com/in/",
  },
  {
    value: "youtube",
    label: "YouTube",
    icon: <FaYoutube className="h-5 w-5" />,
    url: "https://www.youtube.com/channel/",
  },
  {
    value: "dribbble",
    label: "Dribbble",
    icon: <FaDribbble className="h-5 w-5" />,
    url: "https://dribbble.com/",
  },
  {
    value: "facebook",
    label: "Facebook",
    icon: <FaFacebook className="h-5 w-5" />,
    url: "https://www.facebook.com/",
  },
  {
    value: "instagram",
    label: "Instagram",
    icon: <FaInstagram className="h-5 w-5" />,
    url: "https://www.instagram.com/",
  },
  {
    value: "pinterest",
    label: "Pinterest",
    icon: <FaPinterest className="h-5 w-5" />,
    url: "https://www.pinterest.com/",
  },
  {
    value: "reddit",
    label: "Reddit",
    icon: <FaReddit className="h-5 w-5" />,
    url: "https://www.reddit.com/user/",
  },
  {
    value: "medium",
    label: "Medium",
    icon: <FaMedium className="h-5 w-5" />,
    url: "https://medium.com/@",
  },
  {
    value: "deviantart",
    label: "DeviantArt",
    icon: <FaDeviantart className="h-5 w-5" />,
    url: "https://www.deviantart.com/",
  },
  {
    value: "behance",
    label: "Behance",
    icon: <FaBehance className="h-5 w-5" />,
    url: "https://www.behance.net/",
  },
  {
    value: "soundcloud",
    label: "SoundCloud",
    icon: <FaSoundcloud className="h-5 w-5" />,
    url: "https://soundcloud.com/",
  },
  {
    value: "spotify",
    label: "Spotify",
    icon: <FaSpotify className="h-5 w-5" />,
    url: "https://open.spotify.com/user/",
  },
  {
    value: "twitch",
    label: "Twitch",
    icon: <FaTwitch className="h-5 w-5" />,
    url: "https://www.twitch.tv/",
  },
  {
    value: "steam",
    label: "Steam",
    icon: <FaSteam className="h-5 w-5" />,
    url: "https://steamcommunity.com/id/",
  },
  {
    value: "discord",
    label: "Discord",
    icon: <FaDiscord className="h-5 w-5" />,
    url: "Your username: ",
    isCopiable: true,
  },
  {
    value: "xbox",
    label: "Xbox",
    icon: <FaXbox className="h-5 w-5" />,
    url: "https://account.xbox.com/profile?gamertag=",
  },
  {
    value: "playstation",
    label: "PlayStation",
    icon: <FaPlaystation className="h-5 w-5" />,
    url: "https://psnprofiles.com/",
  },
  {
    value: "custom",
    label: "Custom",
    icon: <LinkIcon className="h-5 w-5" />,
    url: "",
  },
  {
    value: "snapchat",
    label: "Snapchat",
    icon: <FaSnapchat className="h-5 w-5" />,
    url: "https://www.snapchat.com/add/",
  },
  {
    value: "tiktok",
    label: "TikTok",
    icon: <FaTiktok className="h-5 w-5" />,
    url: "https://www.tiktok.com/@",
  },
  {
    value: "whatsapp",
    label: "WhatsApp",
    icon: <FaWhatsapp className="h-5 w-5" />,
    url: "https://wa.me/",
  },
  {
    value: "telegram",
    label: "Telegram",
    icon: <FaTelegram className="h-5 w-5" />,
    url: "https://t.me/",
  },

  {
    value: "slack",
    label: "Slack",
    icon: <FaSlack className="h-5 w-5" />,
    url: "https://app.slack.com/client/",
  },
  {
    value: "weibo",
    label: "Weibo",
    icon: <FaWeibo className="h-5 w-5" />,
    url: "https://weibo.com/u/",
  },

  {
    value: "quora",
    label: "Quora",
    icon: <FaQuora className="h-5 w-5" />,
    url: "https://www.quora.com/profile/",
  },
  {
    value: "hackerrank",
    label: "HackerRank",
    icon: <FaHackerrank className="h-5 w-5" />,
    url: "https://www.hackerrank.com/",
  },
  {
    value: "leetcode",
    label: "LeetCode",
    icon: <SiLeetcode className="h-5 w-5" />,
    url: "https://leetcode.com/",
  },
  {
    value: "kaggle",
    label: "Kaggle",
    icon: <FaKaggle className="h-5 w-5" />,
    url: "https://www.kaggle.com/",
  },
  {
    value: "hackerearth",
    label: "HackerEarth",
    icon: <SiHackerearth className="h-5 w-5" />,
    url: "https://www.hackerearth.com/@",
  },
  {
    value: "codeforces",
    label: "Codeforces",
    icon: <SiCodeforces className="h-5 w-5" />,
    url: "https://codeforces.com/profile/",
  },
  {
    value: "topcoder",
    label: "TopCoder",
    icon: <SiTopcoder className="h-5 w-5" />,
    url: "https://www.topcoder.com/members/",
  },
  {
    value: "patreon",
    label: "Patreon",
    icon: <FaPatreon className="h-5 w-5" />,
    url: "https://www.patreon.com/",
  },
  {
    value: "kofi",
    label: "Ko-fi",
    icon: <SiKofi className="h-5 w-5" />,
    url: "https://ko-fi.com/",
  },
  {
    value: "buymeacoffee",
    label: "Buy Me A Coffee",
    icon: <SiBuymeacoffee className="h-5 w-5" />,
    url: "https://www.buymeacoffee.com/",
  },
];

export const patterns = [
  { id: "dots", url: "/patterns/dots.svg", name: "Dots" },
  { id: "lines", url: "/patterns/lines.svg", name: "Lines" },
  { id: "waves", url: "/patterns/waves.svg", name: "Waves" },
  { id: "squares", url: "/patterns/squares.svg", name: "Squares" },
  { id: "circles", url: "/patterns/circles.svg", name: "Circles" },
];

export const icons = [
  { id: "paintbrush", component: Paintbrush, name: "Paintbrush" },
  { id: "image", component: Image, name: "Image" },
  { id: "type", component: Type, name: "Type" },
  { id: "music", component: Music, name: "Music" },
  { id: "camera", component: Camera, name: "Camera" },
  { id: "video", component: Video, name: "Video" },
  { id: "code", component: Code, name: "Code" },
  { id: "heart", component: Heart, name: "Heart" },
  { id: "star", component: Star, name: "Star" },
];

export const gradients = [
  { id: "sunset", name: "Sunset", class: "from-orange-400 to-pink-500" },
  { id: "ocean", name: "Ocean", class: "from-blue-400 to-cyan-500" },
  { id: "forest", name: "Forest", class: "from-green-400 to-teal-500" },
  { id: "lavender", name: "Lavender", class: "from-purple-400 to-indigo-500" },
  { id: "sunrise", name: "Sunrise", class: "from-yellow-400 to-orange-500" },
  { id: "twilight", name: "Twilight", class: "from-indigo-500 to-purple-600" },
  { id: "fire", name: "Fire", class: "from-red-500 to-yellow-500" },
  { id: "mint", name: "Mint", class: "from-green-300 to-blue-400" },
  {
    id: "cotton-candy",
    name: "Cotton Candy",
    class: "from-pink-200 via-pink-300 to-pink-400",
  },
  {
    id: "peach-blossom",
    name: "Peach Blossom",
    class: "from-rose-200 via-pink-200 to-pink-300",
  },
  {
    id: "sakura",
    name: "Sakura",
    class: "from-pink-100 via-pink-300 to-purple-200",
  },
  {
    id: "ocean-breeze",
    name: "Ocean Breeze",
    class: "from-blue-300 via-cyan-200 to-teal-200",
  },
  {
    id: "mint-cream",
    name: "Mint Cream",
    class: "from-green-200 via-emerald-200 to-teal-200",
  },
  {
    id: "lavender-mist",
    name: "Lavender Mist",
    class: "from-violet-200 via-purple-200 to-indigo-200",
  },
  {
    id: "golden-hour",
    name: "Golden Hour",
    class: "from-amber-200 via-orange-200 to-rose-200",
  },
];

export const cursorEffects = [
  { id: "emojis", name: "Emojis", preview: "😂" },
  {
    id: "rainbow",
    name: "Rainbow Trail",
    class: "cursor-rainbow",
    preview: "🌈",
  },
  { id: "fire", name: "Fire", preview: "🔥" },
  { id: "bubbles", name: "Bubbles", preview: "🫧" },
  { id: "none", name: "None", preview: "🚫" },
];

export const getCursorClass = (cursorId: string | undefined) => {
  switch (cursorId) {
    case "emojis":
      return emojiCursor();
    case "rainbow":
      return rainbowCursor();
    case "fire":
      return fireCursor();
    case "bubbles":
      return bubbleCursor();
    default:
      return "";
  }
};
