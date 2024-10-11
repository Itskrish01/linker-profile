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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./ui/tooltip";

interface SocialLinkProps {
  platform: string;
  username: string;
  url?: string;
  className?: string;
}

const platformConfig: Record<
  string,
  { icon: React.ElementType; color: string; label: string }
> = {
  github: {
    icon: FaGithub,
    color: "bg-gray-900 hover:bg-gray-700",
    label: "Github",
  },
  twitter: {
    icon: FaTwitter,
    color: "bg-sky-500 hover:bg-sky-600",
    label: "Twitter",
  },
  linkedin: {
    icon: FaLinkedin,
    color: "bg-blue-600 hover:bg-blue-700",
    label: "LinkedIn",
  },
  youtube: {
    icon: FaYoutube,
    color: "bg-red-600 hover:bg-red-700",
    label: "Youtube",
  },
  facebook: {
    icon: FaFacebook,
    color: "bg-blue-600 hover:bg-blue-700",
    label: "Facebook",
  },
  instagram: {
    icon: FaInstagram,
    color: "bg-pink-600 hover:bg-pink-700",
    label: "Instagram",
  },
  codepen: {
    icon: FaCodepen,
    color: "bg-gray-900 hover:bg-gray-700",
    label: "Code pen",
  },
  dribbble: {
    icon: FaDribbble,
    color: "bg-pink-600 hover:bg-pink-700",
    label: "Dribble",
  },
  gitlab: {
    icon: FaGitlab,
    color: "bg-dark hover:bg-dark/80",
    label: "Gitlab",
  },
  stackoverflow: {
    icon: FaStackOverflow,
    color: "bg-orange-500 hover:bg-orange-600",
    label: "Stack overflow",
  },
};

export default function SocialLink({
  platform,
  username,
  className = "",
  url,
}: SocialLinkProps) {
  const {
    icon: Icon,
    color,
    label,
  } = platformConfig[platform.toLowerCase()] || {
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
    <TooltipProvider>
      <Tooltip delayDuration={0.4}>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            onClick={openLink}
            className={`justify-between hover:text-white ${color} text-white ${className}`}
          >
            <div className="flex items-center justify-center">
              <Icon className="h-5 w-5" />
            </div>
          </Button>
        </TooltipTrigger>
        <TooltipContent className="dark:bg-darkSecondary border-none bg-lightSecondary">
          <p>{label}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
