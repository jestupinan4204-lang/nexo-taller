export async function cargarCatalogoServidor(api: string): Promise<unknown> {
  const base = api.trim().replace(/\/+$/, "");
  const respuesta = await fetch(`${base}/catalogo`, {
    cache: "no-store",
  });

  const esOk =
    typeof respuesta.ok === "boolean"
      ? respuesta.ok
      : respuesta.status >= 200 && respuesta.status < 300;

  if (!esOk) {
    throw Object.assign(new Error(`Error HTTP ${respuesta.status}`), {
      status: respuesta.status,
    });
  }

  return await respuesta.json();
}