// Génère les déclinaisons du logo à partir de brand/logo-source.jpg (fond blanc).
// Le fond est supprimé par remplissage depuis les bords (les nuages blancs du logo
// ne touchent pas le fond « pur » et restent donc opaques).
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const SRC = "brand/logo-source.jpg";
const WHITE_THRESHOLD = 244; // min(r,g,b) au-dessus duquel un pixel est considéré « fond »

async function removeBackground(input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const isBg = new Uint8Array(width * height);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = y * width + x;
    if (isBg[i]) return;
    const p = i * 4;
    if (Math.min(data[p], data[p + 1], data[p + 2]) < WHITE_THRESHOLD) return;
    isBg[i] = 1;
    stack.push(i);
  };
  for (let x = 0; x < width; x++) { push(x, 0); push(x, height - 1); }
  for (let y = 0; y < height; y++) { push(0, y); push(width - 1, y); }
  while (stack.length) {
    const i = stack.pop();
    const x = i % width, y = (i - x) / width;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }
  // Masque alpha adouci sur 1 px pour éviter un contour crénelé.
  const mask = Buffer.alloc(width * height);
  for (let i = 0; i < mask.length; i++) mask[i] = isBg[i] ? 0 : 255;
  const soft = await sharp(mask, { raw: { width, height, channels: 1 } }).blur(0.8).extractChannel(0).raw().toBuffer();
  // Léger « choke » du masque pour supprimer le liseré blanc hérité du JPEG.
  for (let i = 0; i < width * height; i++) data[i * 4 + 3] = Math.max(0, Math.min(255, (soft[i] - 150) * 2.5));
  return sharp(data, { raw: { width, height, channels: 4 } }).png().toBuffer();
}

await mkdir("public/brand", { recursive: true });
const transparent = await removeBackground(SRC);

// Logo complet (globe + nom)
await sharp(transparent)
  .extract({ left: 110, top: 370, width: 1780, height: 1100 })
  .resize({ width: 800 })
  .png({ compressionLevel: 9 })
  .toFile("public/brand/logo.png");

// Symbole seul (globe + avion), carré
const mark = await sharp(transparent)
  .extract({ left: 550, top: 370, width: 1130, height: 880 })
  .resize({ width: 512, height: 512, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();
await sharp(mark).toFile("public/brand/logo-mark.png");
await sharp(mark).resize(256, 256).toFile("src/app/icon.png");

// Icône Apple : pas de transparence, fond bleu nuit
await sharp({ create: { width: 180, height: 180, channels: 4, background: "#0B1B3A" } })
  .composite([{ input: await sharp(mark).resize(150, 150).toBuffer(), gravity: "center" }])
  .png()
  .toFile("src/app/apple-icon.png");

await sharp("brand/banner-source.jpg").jpeg({ quality: 85 }).toFile("public/brand/banner.jpg");
console.log("Assets de marque générés dans public/brand et src/app");
