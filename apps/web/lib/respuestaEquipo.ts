export type Equipo = {
  id: number;
  usuarioId: number;
  nombre: string;
  integrantes: number[];
  coste: number;
  potencia: number;
  roles: string[];
};

const esEnteroPositivo = (valor: unknown): valor is number =>
  typeof valor === "number" && Number.isInteger(valor) && valor > 0;

const esNumeroNoNegativoFinito = (valor: unknown): valor is number =>
  typeof valor === "number" && Number.isFinite(valor) && valor >= 0;

export function esEquipo(valor: unknown): valor is Equipo {
  if (typeof valor !== "object" || valor === null) {
    return false;
  }

  const candidato = valor as Record<string, unknown>;

  return (
    esEnteroPositivo(candidato.id) &&
    esEnteroPositivo(candidato.usuarioId) &&
    typeof candidato.nombre === "string" &&
    Array.isArray(candidato.integrantes) &&
    candidato.integrantes.every(esEnteroPositivo) &&
    esNumeroNoNegativoFinito(candidato.coste) &&
    esNumeroNoNegativoFinito(candidato.potencia) &&
    Array.isArray(candidato.roles) &&
    candidato.roles.every((rol) => typeof rol === "string")
  );
}

export function interpretarEquipo(
  valor: unknown
): { ok: true; equipo: Equipo } | { ok: false; error: string } {
  if (esEquipo(valor)) {
    return { ok: true, equipo: valor };
  }

  return { ok: false, error: "Respuesta inválida" };
}
