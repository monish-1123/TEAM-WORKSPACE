// run: node scripts/make-icons.mjs   Draws the app icons from the check-mark logo.
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const svg = (radius, scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${radius}" fill="#15142a"/><path d="M${[[150, 268], [224, 342], [366, 182]].map(([x, y]) => `${256 + (x - 256) * scale} ${256 + (y - 256) * scale}`).join("L")}" fill="none" stroke="#8db9f0" stroke-width="${58 * scale}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const png = (source, size, file) => sharp(Buffer.from(source)).resize(size, size).png().toFile(file);

writeFileSync("src/app/icon.svg", svg(112, 1));
await Promise.all([
  png(svg(112, 1), 192, "public/icon-192.png"), png(svg(112, 1), 512, "public/icon-512.png"),
  png(svg(0, 0.8), 512, "public/icon-maskable.png"), // phones cut this one into their own shape
  png(svg(0, 0.9), 180, "src/app/apple-icon.png"),
]);

// favicon.ico, for browsers that ask for it: one PNG with the 22 bytes an .ico starts with
const image = await sharp(Buffer.from(svg(112, 1))).resize(48, 48).png().toBuffer();
const head = Buffer.alloc(22);
[[2, 1], [4, 1], [10, 1], [12, 32]].forEach(([at, value]) => head.writeUInt16LE(value, at));
head[6] = head[7] = 48;
head.writeUInt32LE(image.length, 14);
head.writeUInt32LE(22, 18);
writeFileSync("src/app/favicon.ico", Buffer.concat([head, image]));
