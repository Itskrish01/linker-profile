import { Button } from "~/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./ui/tooltip";
import { providers } from "~/lib/constants";
import toast from "react-hot-toast";

interface SocialLinkProps {
  platform: string;
  username: string;
  className?: string;
}

export default function SocialLink({
  platform,
  username,
  className = "",
}: SocialLinkProps) {
  const provider = providers.find((p) => p.value === platform.toLowerCase());

  if (!provider) {
    return null;
  }

  const { label, icon: Icon, url } = provider;

  const href = provider.isCopiable ? username : `${url}${username}`;
  const target = "_blank";
  const rel = "noopener noreferrer";

  const handleClick = () => {
    if (provider.isCopiable) {
      navigator.clipboard.writeText(username).then(() => {
        toast.success("Copied discord username!");
      });
    } else {
      window.open(href, target, rel);
    }
  };

  return (
    <TooltipProvider>
      <Tooltip delayDuration={0.4}>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            onClick={handleClick}
            className={`justify-between hover:text-white text-white border-2 border-dark px-4 py-6 ${className}`}
          >
            {Icon}
          </Button>
        </TooltipTrigger>
        <TooltipContent className="dark:bg-darkSecondary border-none bg-lightSecondary">
          <p>{label}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
