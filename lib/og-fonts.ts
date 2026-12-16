// lib/og-fonts.ts

// Archivo for the generated share images, the font of our Pinterest pins.
// ImageResponse can't use the site's web fonts: it needs the font files
// themselves, read from assets/fonts (SIL Open Font License, see OFL.txt there).
// With custom fonts the renderer drops its own, so both weights are loaded.

import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { OG_FONT_FAMILY } from "@/lib/constants/og";

interface OgFont {
  name: string;
  data: Buffer;
  weight: 400 | 700;
  style: "normal";
}

let fonts: Promise<OgFont[] | undefined> | undefined;

/**
 * The fonts for ImageResponse's `fonts` option, read once per server.
 * Undefined when the files can't be read: the image then falls back to the
 * renderer's own font instead of failing.
 */
export function loadOgFonts(): Promise<OgFont[] | undefined> {
  fonts ??= Promise.all([
    // Written out in full: Vercel copies to the server only files it sees named in the code
    readFile(join(process.cwd(), "assets/fonts/Archivo-Regular.ttf")),
    readFile(join(process.cwd(), "assets/fonts/Archivo-Bold.ttf")),
  ]).then(
    ([regular, bold]): OgFont[] => [
      { name: OG_FONT_FAMILY, data: regular, weight: 400, style: "normal" },
      { name: OG_FONT_FAMILY, data: bold, weight: 700, style: "normal" },
    ],
    (error: unknown) => {
      console.error("Share image fonts could not be read:", error);
      fonts = undefined; // try again on the next image
      return undefined;
    },
  );
  return fonts;
}
