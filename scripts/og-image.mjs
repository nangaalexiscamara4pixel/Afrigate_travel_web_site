// Image de partage (Open Graph) 1200×630 : logo sur fond bleu nuit avec halo orange.
import sharp from "sharp";

const W = 1200, H = 630;
const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <radialGradient id="a" cx="85%" cy="0%" r="80%"><stop offset="0" stop-color="#243e88" stop-opacity=".9"/><stop offset="1" stop-color="#0a1630" stop-opacity="0"/></radialGradient>
    <radialGradient id="b" cx="10%" cy="110%" r="70%"><stop offset="0" stop-color="#f7731f" stop-opacity=".35"/><stop offset="1" stop-color="#0a1630" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="#0a1630"/><rect width="100%" height="100%" fill="url(#a)"/><rect width="100%" height="100%" fill="url(#b)"/>
  <text x="600" y="580" text-anchor="middle" font-family="Segoe UI, Arial" font-size="34" fill="#ffb547" letter-spacing="2">Votre voyage, notre mission</text>
</svg>`);
const logo = await sharp("public/brand/logo.png").resize({ width: 760 }).toBuffer();
await sharp(bg).composite([{ input: logo, top: 40, left: (W - 760) / 2 }]).jpeg({ quality: 86 }).toFile("public/brand/og.jpg");
console.log("public/brand/og.jpg généré");
