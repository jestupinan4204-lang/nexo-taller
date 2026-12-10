export type Credenciales = { usuario: string; clave: string };
export type UsuarioSesion = {
  id: number;
  usuario: string;
  rol: "operador" | "coordinador";
};
export type Sesion = {
  token: string;
  expiraEn: string;
  usuario: UsuarioSesion;
};

const BASE = "/api/nexo/v2";

async function consultar(
  ruta: string,
  opciones: {
    metodo?: string;
    token?: string;
    datos?: unknown;
    sinCuerpo?: boolean;
  } = {},
  base = BASE,
) {
  const headers: Record<string, string> = {};

  if (opciones.token) {
    headers["Authorization"] = `Bearer ${opciones.token}`;
  }

  const init: RequestInit = {
    method: opciones.metodo ?? "GET",
    headers,
  };

  if (opciones.datos !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(opciones.datos);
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

  if (opciones.sinCuerpo || respuesta.status === 204) {
    return undefined;
  }

  return await respuesta.json();
}

export async function registrarUsuario(datos: Credenciales, base = BASE) {
  return consultar("/auth/registro", {
    metodo: "POST",
    datos,
  }, base);
}

export async function iniciarSesion(datos: Credenciales, base = BASE) {
  return consultar("/auth/login", {
    metodo: "POST",
    datos,
  }, base);
}

export async function obtenerUsuarioActual(token: string, base = BASE) {
  return consultar("/auth/me", {
    metodo: "GET",
    token,
  }, base);
}

export async function cerrarSesion(token: string, base = BASE) {
  return consultar("/auth/logout", {
    metodo: "POST",
    token,
    sinCuerpo: true,
  }, base);
}