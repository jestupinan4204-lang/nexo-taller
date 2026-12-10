function parsearHex(hex: string): [number, number, number] {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
    throw new Error(`Color inválido, se espera formato #rrggbb: "${hex}"`);
  }

  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;

  return [r, g, b];
}

function linealizarCanal(canal: number): number {
  return canal <= 0.04045
    ? canal / 12.92
    : Math.pow((canal + 0.055) / 1.055, 2.4);
}

export function luminancia(hex: string): number {
  const [r, g, b] = parsearHex(hex);
  const rLin = linealizarCanal(r);
  const gLin = linealizarCanal(g);
  const bLin = linealizarCanal(b);

  return 0.2126 * rLin + 0.7152 * gLin + 0.0722 * bLin;
}

export function contraste(a: string, b: string): number {
  const lumA = luminancia(a);
  const lumB = luminancia(b);
  const masClara = Math.max(lumA, lumB);
  const masOscura = Math.min(lumA, lumB);
  const ratio = (masClara + 0.05) / (masOscura + 0.05);

  return Math.round(ratio * 100) / 100;
}

export function cumpleAA(texto: string, fondo: string, grande = false): boolean {
  const ratio = contraste(texto, fondo);
  const umbral = grande ? 3 : 4.5;
  return ratio >= umbral;
}