import * as colors from "@texel/color";

const LIGHTNESS = 0.7;
const CHROMA = 0.18;

const START_HUE = 240; // 1月：青
const END_HUE = 30; // 12月：赤

const HUE_RANGE = END_HUE + 360 - START_HUE;

export function getAnniversaryColor(date: Date): [number, number, number] {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });

  const parts = formatter.formatToParts(date);

  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);

  const startOfYear = Date.UTC(year, 0, 1);
  const currentDate = Date.UTC(year, month - 1, day);

  const elapsedDays = (currentDate - startOfYear) / (24 * 60 * 60 * 1000);
  const daysInYear = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / (24 * 60 * 60 * 1000);

  const hue = START_HUE + (elapsedDays / (daysInYear - 1)) * HUE_RANGE;

  const rgb = colors.convert([LIGHTNESS, CHROMA, hue], colors.OKLCH, colors.sRGB) as [
    number,
    number,
    number,
  ];

  const discordColor: [number, number, number] = [
    Math.round(rgb[0] * 255),
    Math.round(rgb[1] * 255),
    Math.round(rgb[2] * 255),
  ];

  return discordColor;
}
