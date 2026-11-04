// Optimise les textures du globe (NASA Blue Marble / Black Marble, domaine public).
// Usage : node scripts/globe-textures.mjs <dossier contenant day.jpg night.jpg water.png clouds.png>
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const src = process.argv[2];
if (!src) throw new Error("Indiquer le dossier source des textures");
const out = "public/textures";
await mkdir(out, { recursive: true });

await sharp(join(src, "day.jpg")).resize(2048, 1024).jpeg({ quality: 82, mozjpeg: true }).toFile(join(out, "earth-day.jpg"));
await sharp(join(src, "night.jpg")).resize(2048, 1024).jpeg({ quality: 78, mozjpeg: true }).toFile(join(out, "earth-night.jpg"));
// Masque des océans (reflets spéculaires)
await sharp(join(src, "water.png")).resize(1024, 512).grayscale().jpeg({ quality: 70 }).toFile(join(out, "earth-water.jpg"));
// Nuages : la luminance sert de masque alpha
await sharp(join(src, "clouds.png")).resize(2048, 1024).grayscale().jpeg({ quality: 72, mozjpeg: true }).toFile(join(out, "earth-clouds.jpg"));
// Version légère pour le globe statique (mobile / appareils modestes)
await sharp(join(src, "day.jpg")).resize(1024, 512).webp({ quality: 72 }).toFile(join(out, "earth-day-small.webp"));
console.log("Textures écrites dans", out);
