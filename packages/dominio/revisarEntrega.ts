export type Evidencia = {
  paso: number;
  ruta: string;
  simbolo: string;
  prueba: string;
};

const PASO_MINIMO = 1;
const PASO_MAXIMO = 29;

function tieneTextoValido(valor: unknown): boolean {
  return typeof valor === "string" && valor.trim().length > 0;
}

export function revisarEntrega(evidencias: Evidencia[]): {
  lista: boolean;
  faltantes: number[];
} {
  const conteoPorPaso = new Map<number, number>();

  for (const item of Array.isArray(evidencias) ? evidencias : []) {
    if (!item || typeof item.paso !== "number" || !Number.isInteger(item.paso)) {
      continue;
    }

    if (item.paso < PASO_MINIMO || item.paso > PASO_MAXIMO) {
      continue;
    }

    const esValida =
      tieneTextoValido(item.ruta) &&
      tieneTextoValido(item.simbolo) &&
      tieneTextoValido(item.prueba);

    if (esValida) {
      conteoPorPaso.set(item.paso, (conteoPorPaso.get(item.paso) ?? 0) + 1);
    }
  }

  const faltantes: number[] = [];

  for (let paso = PASO_MINIMO; paso <= PASO_MAXIMO; paso += 1) {
    if (conteoPorPaso.get(paso) !== 1) {
      faltantes.push(paso);
    }
  }

  return {
    lista: faltantes.length === 0,
    faltantes,
  };
}