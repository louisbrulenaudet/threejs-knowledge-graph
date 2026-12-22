import { Color, LinearSRGBColorSpace } from "three";

export const palettes = [
  { name: "Crépuscule", colors: [0x278cff, 0x8660ff, 0xff4131] },
  { name: "Glacier", colors: [0x3945ff, 0x168fff, 0x53ffea] },
  { name: "Braise", colors: [0x9e2858, 0xff5330, 0xffbf57] },
] as const;
export type Palette = (typeof palettes)[number];

// The custom shaders operate in display RGB. Match their ramp in the DOM.
export function stops(palette: Palette) {
  return palette.colors.map((hex) =>
    new Color().setHex(hex, LinearSRGBColorSpace),
  );
}

export function accent(palette: Palette, x: number) {
  const [left, middle, right] = palette.colors;
  const color = new Color().setHex(middle, LinearSRGBColorSpace);
  color.lerp(
    new Color().setHex(x < 0 ? left : right, LinearSRGBColorSpace),
    Math.min(1, Math.abs(x) / 100),
  );
  return "#" + color.getHexString(LinearSRGBColorSpace);
}
