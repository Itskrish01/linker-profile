export const USERNAME_PATTERN = /^[a-z0-9](?:[a-z0-9._-]{1,28}[a-z0-9])?$/;

export const RESERVED_USERNAMES = new Set([
  "about", "admin", "api", "app", "assets", "auth", "blog", "build", "dashboard",
  "docs", "help", "home", "index", "login", "logout", "new", "pricing", "privacy",
  "profile", "public", "settings", "signin", "signup", "static", "support",
  "terms", "themes", "u", "user", "users", "www", "linker", "linker-profile", "linkerprofile", "favicon.ico", "robots.txt",
]);

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/^@/, "").replace(/\s+/g, "-");
}

/** Returns an error message, or null when the username is valid. */
export function validateUsername(name: string): string | null {
  if (name.length < 3) return "At least 3 characters.";
  if (name.length > 30) return "30 characters max.";
  if (!USERNAME_PATTERN.test(name))
    return "Use lowercase letters, numbers, dots, dashes or underscores.";
  if (RESERVED_USERNAMES.has(name)) return "That one is reserved.";
  return null;
}
