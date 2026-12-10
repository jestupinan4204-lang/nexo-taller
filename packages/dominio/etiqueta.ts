export function etiquetaMision(mision?: { nombre?: string | null; presupuesto?: number | null }) {
  const nombre = mision?.nombre ?? "Sin misión";
  const presupuesto = mision?.presupuesto ?? 100;

  return { nombre, presupuesto };
}