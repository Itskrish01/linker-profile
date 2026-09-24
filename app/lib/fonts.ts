export interface FontOption {
  id: string;
  label: string;
  /** CSS font-family stack. */
  stack: string;
  /** Google Fonts `family=` query value, or empty for system fonts. */
  google: string;
  kind: "serif" | "sans" | "mono" | "display" | "script";
}

export const FONTS: FontOption[] = [
  { id: "instrument-serif", label: "Instrument Serif", stack: "'Instrument Serif', Georgia, serif", google: "Instrument+Serif:ital@0;1", kind: "serif" },
  { id: "newsreader", label: "Newsreader", stack: "'Newsreader', Georgia, serif", google: "Newsreader:ital,opsz,wght@0,6..72,300..600;1,6..72,300..600", kind: "serif" },
  { id: "fraunces", label: "Fraunces", stack: "'Fraunces', Georgia, serif", google: "Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..700", kind: "serif" },
  { id: "playfair", label: "Playfair Display", stack: "'Playfair Display', Georgia, serif", google: "Playfair+Display:ital,wght@0,400..800;1,400..800", kind: "serif" },
  { id: "dm-serif", label: "DM Serif Display", stack: "'DM Serif Display', Georgia, serif", google: "DM+Serif+Display:ital@0;1", kind: "serif" },
  { id: "inter", label: "Inter", stack: "'Inter', ui-sans-serif, system-ui, sans-serif", google: "Inter:ital,opsz,wght@0,14..32,300..700;1,14..32,300..700", kind: "sans" },
  { id: "dm-sans", label: "DM Sans", stack: "'DM Sans', ui-sans-serif, system-ui, sans-serif", google: "DM+Sans:ital,opsz,wght@0,9..40,300..700;1,9..40,300..700", kind: "sans" },
  { id: "manrope", label: "Manrope", stack: "'Manrope', ui-sans-serif, system-ui, sans-serif", google: "Manrope:wght@300..800", kind: "sans" },
  { id: "outfit", label: "Outfit", stack: "'Outfit', ui-sans-serif, system-ui, sans-serif", google: "Outfit:wght@300..800", kind: "sans" },
  { id: "space-grotesk", label: "Space Grotesk", stack: "'Space Grotesk', ui-sans-serif, system-ui, sans-serif", google: "Space+Grotesk:wght@300..700", kind: "sans" },
  { id: "bricolage", label: "Bricolage Grotesque", stack: "'Bricolage Grotesque', ui-sans-serif, system-ui, sans-serif", google: "Bricolage+Grotesque:opsz,wght@12..96,300..800", kind: "display" },
  { id: "syne", label: "Syne", stack: "'Syne', ui-sans-serif, system-ui, sans-serif", google: "Syne:wght@400..800", kind: "display" },
  { id: "unbounded", label: "Unbounded", stack: "'Unbounded', ui-sans-serif, system-ui, sans-serif", google: "Unbounded:wght@300..800", kind: "display" },
  { id: "archivo-black", label: "Archivo Black", stack: "'Archivo Black', ui-sans-serif, system-ui, sans-serif", google: "Archivo+Black", kind: "display" },
  { id: "geist-mono", label: "Geist Mono", stack: "'Geist Mono', ui-monospace, monospace", google: "Geist+Mono:wght@300..700", kind: "mono" },
  { id: "geist", label: "Geist", stack: "'Geist', ui-sans-serif, system-ui, sans-serif", google: "Geist:wght@300..700", kind: "sans" },
  { id: "jetbrains", label: "JetBrains Mono", stack: "'JetBrains Mono', ui-monospace, monospace", google: "JetBrains+Mono:ital,wght@0,300..700;1,300..700", kind: "mono" },
  { id: "space-mono", label: "Space Mono", stack: "'Space Mono', ui-monospace, monospace", google: "Space+Mono:ital,wght@0,400;0,700;1,400", kind: "mono" },
  { id: "vt323", label: "VT323", stack: "'VT323', ui-monospace, monospace", google: "VT323", kind: "mono" },
  { id: "press-start", label: "Press Start 2P", stack: "'Press Start 2P', ui-monospace, monospace", google: "Press+Start+2P", kind: "display" },
  { id: "caveat", label: "Caveat", stack: "'Caveat', cursive", google: "Caveat:wght@400..700", kind: "script" },
  { id: "pacifico", label: "Pacifico", stack: "'Pacifico', cursive", google: "Pacifico", kind: "script" },
  { id: "system", label: "System UI", stack: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif", google: "", kind: "sans" },
];

export function getFont(id: string | undefined): FontOption {
  return FONTS.find((f) => f.id === id) ?? FONTS[0];
}

export function googleFontsHref(ids: string[]): string | null {
  const families = Array.from(new Set(ids))
    .map((id) => getFont(id).google)
    .filter(Boolean);
  if (!families.length) return null;
  return `https://fonts.googleapis.com/css2?${families
    .map((f) => `family=${f}`)
    .join("&")}&display=swap`;
}
