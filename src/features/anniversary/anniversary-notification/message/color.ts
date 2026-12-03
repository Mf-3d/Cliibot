import * as colors from "@texel/color";

const LIGHTNESS = 0.7;
const CHROMA = 0.2;

const COLOR_STOPS = [
  { month: 1, day: 1, hue: 240 },
  { month: 4, day: 1, hue: 145 },
  { month: 10, day: 1, hue: 60 },
  { month: 11, day: 1, hue: 30 },
  { month: 12, day: 31, hue: 15 },
  { month: 1, day: 1, hue: 240 },
];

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

  const stops = COLOR_STOPS.map((stop, index) => ({
    ...stop,
    day:
      getDayOfYear(year + (index === COLOR_STOPS.length - 1 ? 1 : 0), stop.month, stop.day) +
      (index === COLOR_STOPS.length - 1 ? daysInYear : 0),
  }));

  const nextIndex = stops.findIndex((stop) => stop.day > elapsedDays);

  if (nextIndex === -1) {
    throw new Error("Failed to find the next color stop.");
  }

  const previousStop = stops[nextIndex - 1];
  const nextStop = stops[nextIndex];

  if (!previousStop || !nextStop) {
    throw new Error("Failed to find stops.");
  }

  const progress = (elapsedDays - previousStop.day) / (nextStop.day - previousStop.day);

  const hue = previousStop.hue + (nextStop.hue - previousStop.hue) * progress;
  const normalizedHue = ((hue % 360) + 360) % 360;

  const rgb = convertToSrgb(LIGHTNESS, CHROMA, normalizedHue);

  const discordColor: [number, number, number] = [
    Math.round(rgb[0] * 255),
    Math.round(rgb[1] * 255),
    Math.round(rgb[2] * 255),
  ];

  return discordColor;
}

function getDayOfYear(year: number, month: number, day: number): number {
  const startOfYear = Date.UTC(year, 0, 1);
  const targetDate = Date.UTC(year, month - 1, day);

  return (targetDate - startOfYear) / (24 * 60 * 60 * 1000);
}

console.log(colorBlock(getAnniversaryColor(new Date("2026-1-1"))));
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function colorBlock(rgb: number[]): string {
  const [r, g, b] = rgb.map(Math.round);

  return `\x1b[48;2;${r};${g};${b}m   \x1b[0m`;
}

function convertToSrgb(lightness: number, chroma: number, hue: number): [number, number, number] {
  let currentChroma = chroma;

  while (currentChroma > 0) {
    const rgb = colors.convert([lightness, currentChroma, hue], colors.OKLCH, colors.sRGB) as [
      number,
      number,
      number,
    ];

    if (rgb.every((value) => value >= 0 && value <= 1)) {
      return rgb;
    }

    currentChroma -= 0.005;
  }

  throw new Error("Failed to convert color to sRGB.");
}
