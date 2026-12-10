export type EstadoPublicacion = {
  lista: boolean;
  frontend: number | null;
  api: number | null;
};

function normalizarUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

async function consultarStatus(url: string): Promise<number | null> {
  try {
    const respuesta = await fetch(url, { method: "GET" });
    return respuesta.status;
  } catch {
    return null;
  }
}

export async function comprobarPublicacion(
  frontend: string,
  api: string
): Promise<EstadoPublicacion> {
  const baseFrontend = normalizarUrl(frontend);
  const baseApi = normalizarUrl(api);

  const [statusFrontend, statusApi] = await Promise.all([
    consultarStatus(`${baseFrontend}/catalogo`),
    consultarStatus(`${baseApi}/salud`),
  ]);

  return {
    lista: statusFrontend === 200 && statusApi === 200,
    frontend: statusFrontend,
    api: statusApi,
  };
}