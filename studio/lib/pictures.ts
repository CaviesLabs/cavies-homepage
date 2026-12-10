// The resized pictures scripts/prepare-images.mjs writes. Kept apart from lib/lobby.ts so the lobby's
// scripts (the reel, the live window) do not carry the whole project list (lib/projects.ts) with them.

/** The widths scripts/prepare-images.mjs writes for every picture (next.config.ts lists them). */
export const pictureWidths = [384, 640, 1080, 1536, 1920];
export const srcSetOf = (src: string) =>
  pictureWidths.map((w) => `/_img${src.replace(/\.[a-z]+$/i, "")}-${w}.webp ${w}w`).join(", ");
export const pictureAt = (src: string, w: number) => `/_img${src.replace(/\.[a-z]+$/i, "")}-${w}.webp`;
