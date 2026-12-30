/** Clothes colours by their key in the wardrobe. */
export const LOOK_COLORS: Record<string, string> = {
  blue: "#4f8fd6",
  green: "#4caa74",
  coral: "#ee7a62",
  purple: "#8b73d1",
  yellow: "#efb63f",
};

export const lookColor = (key: string) => LOOK_COLORS[key] ?? "#4f8fd6";

/** Mixes a #rrggbb colour with black (amount below 0) or white (above 0). */
export function shade(hex: string, amount: number): string {
  const target = amount < 0 ? 0 : 255;
  const share = Math.min(1, Math.abs(amount));
  const channels = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16);
    return Math.round(value + (target - value) * share)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${channels.join("")}`;
}
