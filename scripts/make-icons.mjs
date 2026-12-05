// Renders public/favicon.svg into the PNG icons iOS and the PWA manifest need.
import { readFileSync, writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

const svg = readFileSync("public/favicon.svg", "utf8");
// iOS rounds the corners itself, so the touch icon gets square corners.
const square = svg.replace('rx="96"', 'rx="0"');

const out = [
  ["public/icon-192.png", 192, square],
  ["public/icon-512.png", 512, square],
  ["public/apple-touch-icon.png", 180, square]
];
for (const [file, size, src] of out) {
  const png = new Resvg(src, { fitTo: { mode: "width", value: size } }).render().asPng();
  writeFileSync(file, png);
  console.log("wrote", file);
}
