import type { Heroe } from "./tipos";

export function reclutar(equipo: Heroe[], heroe: Heroe): Heroe[] {
  if (equipo.length >= 4) {
    return [...equipo];
  }
  const yaExiste = equipo.some((h) => h.id === heroe.id || h.nombre === heroe.nombre);
  if (yaExiste) {
    return [...equipo];
  }
  return [...equipo, heroe];
}

export function sumarCreditos(...costes: number[]): number {
  return costes.reduce((acc, curr) => acc + curr, 0);
}
