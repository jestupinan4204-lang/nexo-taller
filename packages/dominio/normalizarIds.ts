export function normalizarIds(valor: unknown): number[] {
  if (!Array.isArray(valor)) {
    return [];
  }

  const vistos = new Set<number>();
  const resultado: number[] = [];

  for (const elemento of valor) {
    let candidato: number | null = null;

    if (typeof elemento === "number") {
      candidato = elemento;
    } else if (typeof elemento === "string") {
      const texto = elemento.trim();
      if (texto !== "" && /^[+-]?\d+$/.test(texto)) {
        candidato = Number(texto);
      }
    }

    if (
      candidato !== null &&
      Number.isSafeInteger(candidato) &&
      candidato > 0 &&
      !vistos.has(candidato)
    ) {
      vistos.add(candidato);
      resultado.push(candidato);
    }
  }

  return resultado;
}