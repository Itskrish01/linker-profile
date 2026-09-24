import { Logo } from "~/components/logo";

/**
 * Landing wordmark. Thin wrapper over the shared app Logo so the header and
 * footer stay in lockstep with the rest of the product chrome.
 */
export function Wordmark({ className = "" }: { className?: string }) {
  return <Logo className={`rounded-full ${className}`} />;
}
