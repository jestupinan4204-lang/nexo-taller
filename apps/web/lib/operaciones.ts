const BASE = "/api/nexo/v2";

export type NuevaMision = {
  nombre: string;
  lugarId: number;
  presupuesto: number;
  objetivo: number;
  rolesRequeridos: string[];
};

async function consultar(
  ruta: string,
  token: string,
  metodo = "GET",
  datos?: Record<string, unknown>,
  base = BASE,
) {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };

  const init: RequestInit = {
    method: metodo,
    headers,
  };

  if (datos !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(datos);
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(`${base.replace(/\/+$/, "")}${ruta}`, init);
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
    throw Object.assign(new Error(mensaje), {
      status: respuesta.status,
      mensaje,
    });
  }

  if (respuesta.status === 204 || metodo === "DELETE") {
    return undefined;
  }

  return await respuesta.json();
}

export async function listarEquipos(token: string) {
  return consultar("/equipos", token, "GET");
}

export async function obtenerEquipo(token: string, id: number) {
  return consultar(`/equipos/${id}`, token, "GET");
}

export async function crearEquipo(token: string, datos: Record<string, unknown>) {
  return consultar("/equipos", token, "POST", datos);
}

export async function crearMision(token: string, datos: NuevaMision, base = BASE) {
  return consultar("/misiones", token, "POST", datos, base);
}

export async function reemplazarEquipo(
  token: string,
  id: number,
  datos: Record<string, unknown>
) {
  return consultar(`/equipos/${id}`, token, "PUT", datos);
}

export async function actualizarEquipo(
  token: string,
  id: number,
  datos: Record<string, unknown>
) {
  return consultar(`/equipos/${id}`, token, "PATCH", datos);
}

export async function eliminarEquipo(token: string, id: number) {
  return consultar(`/equipos/${id}`, token, "DELETE");
}

export async function listarAsignaciones(token: string) {
  return consultar("/asignaciones", token, "GET");
}

export async function obtenerAsignacion(token: string, id: number) {
  return consultar(`/asignaciones/${id}`, token, "GET");
}

export async function crearAsignacion(
  token: string,
  datos: Record<string, unknown>
) {
  return consultar("/asignaciones", token, "POST", datos);
}

export async function reemplazarAsignacion(
  token: string,
  id: number,
  datos: Record<string, unknown>
) {
  return consultar(`/asignaciones/${id}`, token, "PUT", datos);
}

export async function actualizarAsignacion(
  token: string,
  id: number,
  datos: Record<string, unknown>
) {
  return consultar(`/asignaciones/${id}`, token, "PATCH", datos);
}

export async function eliminarAsignacion(token: string, id: number) {
  return consultar(`/asignaciones/${id}`, token, "DELETE");
}
