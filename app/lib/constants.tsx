import {
  FaCodepen,
  FaDribbble,
  FaGithub,
  FaGitlab,
  FaLinkedin,
  FaStackOverflow,
  FaTwitter,
  FaYoutube,
} from "react-icons/fa";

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
} from "lucide-react";
import { emojiCursor } from "./emojiCursor";
import { bubbleCursor } from "./bubbleCursor";
import { rainbowCursor } from "./rainbowCursor";
import { fireCursor } from "./fireCursor";

interface Provider {
  value: string;
  label: string;
  icon: React.ReactNode;
}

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

export const providers: Provider[] = [
  {
    value: "github",
    label: "GitHub",
    icon: <FaGithub className="h-4 w-4" />,
  },
  {
    value: "gitlab",
    label: "GitLab",
    icon: <FaGitlab className="h-4 w-4" />,
  },
  {
    value: "stackoverflow",
    label: "Stack Overflow",
    icon: <FaStackOverflow className="h-4 w-4" />,
  },
  {
    value: "codepen",
    label: "CodePen",
    icon: <FaCodepen className="h-4 w-4" />,
  },
  {
    value: "twitter",
    label: "Twitter",
    icon: <FaTwitter className="h-4 w-4" />,
  },
  {
    value: "linkedin",
    label: "LinkedIn",
    icon: <FaLinkedin className="h-4 w-4" />,
  },
  {
    value: "youtube",
    label: "YouTube",
    icon: <FaYoutube className="h-4 w-4" />,
  },
  {
    value: "dribbble",
    label: "Dribbble",
    icon: <FaDribbble className="h-4 w-4" />,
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
