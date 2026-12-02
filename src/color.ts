// generates a random hex color
export function generateRandomColor(): string {
  const randomColor = Math.floor(Math.random() * 16777216).toString(16);
  return '#' + randomColor.padStart(6, '0');
}

// converts hex color to human-readable color name using Color Pizza API with fallback
export async function getColorName(hex: string): Promise<string> {
  try {
    const cleanHex = hex.replace('#', '');
    const response = await fetch(`https://api.color.pizza/v1/?values=${cleanHex}&list=nbsIscc`);
    if (response.ok) {
      const data = (await response.json()) as { colors?: { name?: string }[] };
      const name = data.colors?.[0]?.name;
      if (name) return name.toLowerCase();
    }
  } catch (error) {
    console.warn('Color Pizza API failed, using fallback:', error);
  }
  return getLocalColorName(hex);
}

// local fallback function for color naming
export function getLocalColorName(hex: string): string {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);

  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const brightness = (max + min) / 2;
  const delta = max - min;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * brightness - 1));

  if (saturation < 0.15) {
    if (brightness < 0.15) return 'blackish';
    if (brightness < 0.85) return 'grayish';
    return 'whitish';
  }

  let hue = 0;
  if (delta !== 0) {
    const rNorm = r / 255;
    const gNorm = g / 255;
    const bNorm = b / 255;
    if (max === rNorm) {
      hue = ((gNorm - bNorm) / delta + (gNorm < bNorm ? 6 : 0)) / 6;
    } else if (max === gNorm) {
      hue = ((bNorm - rNorm) / delta + 2) / 6;
    } else {
      hue = ((rNorm - gNorm) / delta + 4) / 6;
    }
  }

  const hueDegrees = hue * 360;
  if (hueDegrees < 15 || hueDegrees >= 330) return 'reddish';
  if (hueDegrees < 45) return 'orangish';
  if (hueDegrees < 90) return 'yellowish';
  if (hueDegrees < 150) return 'greenish';
  if (hueDegrees < 180) return 'teal-ish';
  if (hueDegrees < 240) return 'bluish';
  if (hueDegrees < 300) return 'purplish';
  return 'pinkish';
}
