import toast from "react-hot-toast";
import { getProvider, socialHandle, socialHref } from "~/lib/constants";
import type { SocialLink } from "~/lib/types";
import { cn } from "~/lib/utils";

interface SocialLinksProps {
  socials: SocialLink[];
  variant: "icons" | "chips" | "circles";
  className?: string;
  onOpen?: (social: SocialLink) => void;
}

/** Row of social profile links rendered on a public card. */
export default function SocialLinks({ socials, variant, className, onOpen }: SocialLinksProps) {
  const items = socials.filter((s) => s.value.trim());
  if (!items.length) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {items.map((s) => (
        <SocialItem key={s.id} social={s} variant={variant} onOpen={onOpen} />
      ))}
    </div>
  );
}

export function SocialItem({
  social,
  variant,
  onOpen,
  className,
  children,
}: {
  social: SocialLink;
  variant: "icons" | "chips" | "circles" | "bare";
  onOpen?: (social: SocialLink) => void;
  className?: string;
  children?: React.ReactNode;
}) {
  const provider = getProvider(social.provider);
  const { Icon } = provider;
  const cls = cn(variant !== "bare" && `lp-social lp-social-${variant}`, className);
  const content = children ?? (
    <>
      <Icon className={variant === "chips" ? "h-3.5 w-3.5" : "h-[18px] w-[18px]"} aria-hidden />
      {variant === "chips" && <span>{provider.label}</span>}
    </>
  );

  if (provider.isCopiable) {
    return (
      <button
        type="button"
        className={cls}
        title={`${provider.label}: ${social.value}`}
        aria-label={`Copy ${provider.label} username`}
        onClick={() => {
          onOpen?.(social);
          navigator.clipboard
            .writeText(socialHandle(social.provider, social.value))
            .then(() => toast.success(`Copied ${provider.label} username`));
        }}
      >
        {content}
      </button>
    );
  }

  return (
    <a
      href={socialHref(social.provider, social.value)}
      target="_blank"
      rel="noopener noreferrer me"
      className={cls}
      title={provider.label}
      aria-label={provider.label}
      onClick={() => onOpen?.(social)}
    >
      {content}
    </a>
  );
}
