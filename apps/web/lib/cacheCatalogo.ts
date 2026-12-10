export type CacheCatalogo<T> = {
  obtener: () => Promise<T>;
  invalidar: () => void;
};

export function crearCacheCatalogo<T>(
  cargar: () => Promise<T>
): CacheCatalogo<T> {
  let generacion = 0;
  let valorCacheado: { existe: boolean; valor: T | undefined } = {
    existe: false,
    valor: undefined,
  };
  let peticionPendiente: Promise<T> | null = null;

  const obtener = (): Promise<T> => {
    if (valorCacheado.existe) {
      return Promise.resolve(valorCacheado.valor as T);
    }

    if (peticionPendiente) {
      return peticionPendiente;
    }

    const generacionActual = generacion;

    const promesa = cargar()
      .then((resultado) => {
        if (generacionActual === generacion) {
          valorCacheado = { existe: true, valor: resultado };
          peticionPendiente = null;
        }
        return resultado;
      })
      .catch((error) => {
        if (generacionActual === generacion && peticionPendiente === promesa) {
          peticionPendiente = null;
        }
        throw error;
      });

    peticionPendiente = promesa;
    return promesa;
  };

  const invalidar = (): void => {
    generacion += 1;
    valorCacheado = { existe: false, valor: undefined };
    peticionPendiente = null;
  };

  return {
    obtener,
    invalidar,
  };
}