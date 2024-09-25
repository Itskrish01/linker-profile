import React from "react";
import { Button } from "~/components/ui/button";
import { ChevronRight } from "lucide-react";
import {
  FaCodepen,
  FaDribbble,
  FaFacebook,
  FaGithub,
  FaGitlab,
  FaInstagram,
  FaLinkedin,
  FaStackOverflow,
  FaTwitter,
  FaYoutube,
} from "react-icons/fa";

interface SocialLinkProps {
  platform: string;
  username: string;
  url?: string;
  className?: string;
}

const platformConfig: Record<
  string,
  { icon: React.ElementType; color: string }
> = {
  github: { icon: FaGithub, color: "bg-gray-900 hover:bg-gray-700" },
  twitter: { icon: FaTwitter, color: "bg-sky-500 hover:bg-sky-600" },
  linkedin: { icon: FaLinkedin, color: "bg-blue-600 hover:bg-blue-700" },
  youtube: { icon: FaYoutube, color: "bg-red-600 hover:bg-red-700" },
  facebook: { icon: FaFacebook, color: "bg-blue-600 hover:bg-blue-700" },
  instagram: { icon: FaInstagram, color: "bg-pink-600 hover:bg-pink-700" },
  codepen: { icon: FaCodepen, color: "bg-gray-900 hover:bg-gray-700" },
  dribbble: { icon: FaDribbble, color: "bg-pink-600 hover:bg-pink-700" },
  gitlab: { icon: FaGitlab, color: "bg-dark hover:bg-dark/80" },
  stackoverflow: {
    icon: FaStackOverflow,
    color: "bg-orange-500 hover:bg-orange-600",
  },
};

export default function SocialLink({
  platform,
  username,
  className = "",
  url,
}: SocialLinkProps) {
  const { icon: Icon, color } = platformConfig[platform.toLowerCase()] || {
    icon: FaCodepen,
    color: "bg-gray-500 hover:bg-gray-600",
  };

  const href = url || `https://${platform.toLowerCase()}.com/${username}`;

  const target = url ? "_blank" : "_self";
  const rel = url ? "noopener noreferrer" : "";

  const openLink = () => {
    if (url) {
      window.open(href, target, rel);
    }
  };

  return (
    <Button
      variant="ghost"
      onClick={openLink}
      className={`w-full justify-between hover:text-white ${color} text-white ${className}`}
    >
      <div className="flex items-center space-x-2">
        <Icon className="h-5 w-5" />
        <span className="font-semibold">{platform}</span>
      </div>
      <ChevronRight className="h-5 w-5" />
    </Button>
  );
}
