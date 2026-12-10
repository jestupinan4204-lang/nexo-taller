import type { Heroe } from "./tipos";

export function resumirEquipo(equipo: Heroe[]) {
  // 1. Sumar coste usando reduce
  const coste = equipo.reduce((acc, h: any) => acc + (h.coste ?? 0), 0);

  let sumaStats = 0;
  const rolesSet = new Set<string>();

  // 2. Recorrer para sumar estadísticas y extraer roles únicos
  for (const heroe of equipo) {
    const h = heroe as any;
    const stats = h.estadisticas || h;
    
    const fuerza = stats.fuerza ?? 0;
    const inteligencia = stats.inteligencia ?? 0;
    const velocidad = stats.velocidad ?? 0;

    sumaStats += (fuerza + inteligencia + velocidad);

    if (h.rol) {
      rolesSet.add(h.rol);
    }
  }

  // 3. Potencia con la fórmula indicada, redondeando solo al final
  const potencia = Math.round(sumaStats / 3);

  return {
    coste,
    potencia,
    roles: Array.from(rolesSet),
  };
}
