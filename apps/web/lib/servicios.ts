export type EntradaEquipo = { nombre: string; integrantes: number[] };

const BASE = "/api/nexo/v2";

async function consultar(url: string, init?: RequestInit) {
  let respuesta: Response;
  try {
    respuesta = await fetch(url, init);
  } catch (error) {
    throw error instanceof Error ? error : new Error(String(error));
  }

  const esOk =
    typeof respuesta.ok === "boolean"
      ? respuesta.ok
      : respuesta.status >= 200 && respuesta.status < 300;

  if (!esOk) {
    let detalle = "";
    try {
      const cuerpo = await respuesta.json();
      detalle =
        cuerpo?.error?.mensaje ||
        cuerpo?.mensaje ||
        cuerpo?.message ||
        (typeof cuerpo?.error === "string" ? cuerpo.error : "") ||
        "";
    } catch {
      try {
        detalle = await respuesta.text();
      } catch {}
    }
    const mensaje = detalle || `Error HTTP ${respuesta.status}`;
    throw Object.assign(new Error(mensaje), { status: respuesta.status });
  }

  return await respuesta.json();
}

export async function obtenerHeroes(pagina: number) {
  return consultar(`${BASE}/heroes?pagina=${pagina}`);
}

export async function obtenerHeroe(id: number) {
  return consultar(`${BASE}/heroes/${id}`);
}

export async function crearEquipo(token: string, datos: EntradaEquipo) {
  return consultar(`${BASE}/equipos`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(datos),
  });
}
