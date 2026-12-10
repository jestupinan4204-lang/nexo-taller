import { useEffect, useMemo, useReducer, useState } from "react";
import { cargarJSON } from "../../../packages/dominio/cargar";
import { equipoReducer } from "../../../packages/dominio/equipoReducer";
import { filtrarHeroes } from "../../../packages/dominio/filtrar";
import { crearParametros, leerFiltros } from "../../../packages/dominio/filtros";
import { resumirEquipo } from "../../../packages/dominio/resumir";
import type { Heroe } from "../../../packages/dominio/tipos";

type CatalogoRespuesta = {
  heroes: Heroe[];
};

const API =
  (import.meta.env.VITE_API_URL || "https://frontend-ucaldas-yanethm.fly.dev/api/nexo/v1")
    .replace(/\/+$/, "") + "/catalogo";

export function App() {
  const [heroes, setHeroes] = useState<Heroe[]>([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const [intento, setIntento] = useState(0);
  const [filtros, setFiltros] = useState(() => leerFiltros(window.location.search));
  const [idsEquipo, despachar] = useReducer(equipoReducer, []);

  useEffect(() => {
    const controller = new AbortController();
    setCargando(true);
    setError("");

    cargarJSON<CatalogoRespuesta>(API, controller.signal)
      .then((datos) => {
        if (!Array.isArray(datos.heroes)) {
          throw new Error("Catálogo inválido");
        }
        setHeroes(datos.heroes);
      })
      .catch((errorCarga: unknown) => {
        if (!controller.signal.aborted) {
          setError(errorCarga instanceof Error ? errorCarga.message : String(errorCarga));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      });

    return () => controller.abort();
  }, [intento]);

  useEffect(() => {
    const query = crearParametros(filtros);
    const siguienteUrl = query
      ? `${window.location.pathname}?${query}${window.location.hash}`
      : `${window.location.pathname}${window.location.hash}`;
    window.history.replaceState(null, "", siguienteUrl);
  }, [filtros]);

  const heroesFiltrados = useMemo(() => {
    const porNombre = filtrarHeroes(heroes, filtros.nombre);
    return filtros.rol
      ? porNombre.filter((heroe) => heroe.rol === filtros.rol)
      : porNombre;
  }, [heroes, filtros]);

  const equipo = useMemo(
    () => idsEquipo
      .map((id) => heroes.find((heroe) => heroe.id === id))
      .filter((heroe): heroe is Heroe => heroe !== undefined),
    [heroes, idsEquipo],
  );
  const resumen = useMemo(() => resumirEquipo(equipo), [equipo]);
  const roles = useMemo(
    () => Array.from(new Set(heroes.map((heroe) => heroe.rol))).sort(),
    [heroes],
  );

  const alternarReclutamiento = (heroe: Heroe) => {
    const estaReclutado = idsEquipo.includes(heroe.id);
    despachar(
      estaReclutado
        ? { tipo: "retirar", id: heroe.id }
        : { tipo: "añadir", id: heroe.id },
    );
  };

  return (
    <main>
      <header>
        <p>RETO 04 / MI LABORATORIO</p>
        <h1>NEXO</h1>
        <p>Explora el catálogo y forma un equipo de hasta cuatro héroes.</p>
      </header>

      <section aria-labelledby="catalogo-titulo">
        <div className="encabezado-catalogo">
          <div>
            <h2 id="catalogo-titulo">Catálogo</h2>
            {!cargando && !error && (
              <p>{heroesFiltrados.length} de {heroes.length} héroes</p>
            )}
          </div>
          <div className="filtros" aria-label="Filtros del catálogo">
            <label>
              Buscar por nombre
              <input
                type="search"
                value={filtros.nombre}
                onChange={(event) =>
                  setFiltros((actuales) => ({ ...actuales, nombre: event.target.value }))
                }
                placeholder="Ej. Aurora"
              />
            </label>
            <label>
              Rol
              <select
                value={filtros.rol}
                onChange={(event) =>
                  setFiltros((actuales) => ({ ...actuales, rol: event.target.value }))
                }
              >
                <option value="">Todos los roles</option>
                {roles.map((rol) => <option key={rol} value={rol}>{rol}</option>)}
              </select>
            </label>
          </div>
        </div>

        {cargando ? (
          <p role="status">Buscando héroes…</p>
        ) : error ? (
          <div role="alert">
            <p>{error}</p>
            <button onClick={() => setIntento((numero) => numero + 1)}>Reintentar</button>
          </div>
        ) : heroesFiltrados.length === 0 ? (
          <p>No hay héroes que coincidan con esos filtros.</p>
        ) : (
          <div className="catalogo">
            {heroesFiltrados.map((heroe) => {
              const estaReclutado = idsEquipo.includes(heroe.id);
              return (
                <article key={heroe.id}>
                  {heroe.arte && (
                    <div
                      className="retrato"
                      role="img"
                      aria-label={heroe.nombre}
                      style={{
                        backgroundImage: `url(${heroe.arte.retrato})`,
                        backgroundSize: `${heroe.arte.columnas * 100}% ${heroe.arte.filas * 100}%`,
                        backgroundPosition: `${
                          heroe.arte.columnas > 1
                            ? (heroe.arte.columna / (heroe.arte.columnas - 1)) * 100
                            : 0
                        }% ${
                          heroe.arte.filas > 1
                            ? (heroe.arte.fila / (heroe.arte.filas - 1)) * 100
                            : 0
                        }%`,
                      }}
                    />
                  )}
                  <div className="ficha">
                    <small>{heroe.rol}</small>
                    <h3>{heroe.nombre}</h3>
                    <p>{heroe.coste} créditos</p>
                    <button
                      type="button"
                      aria-label={`${estaReclutado ? "Retirar" : "Reclutar"} ${heroe.nombre}`}
                      disabled={!estaReclutado && idsEquipo.length >= 4}
                      onClick={() => alternarReclutamiento(heroe)}
                    >
                      {estaReclutado ? "Retirar" : "Reclutar"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <aside className="panel-equipo" aria-labelledby="equipo-titulo">
        <div>
          <h2 id="equipo-titulo">Tu equipo</h2>
          <p>{equipo.length} de 4 héroes</p>
        </div>
        {equipo.length === 0 ? (
          <p>Recluta héroes del catálogo para empezar a formar tu equipo.</p>
        ) : (
          <>
            <ul>
              {equipo.map((heroe) => (
                <li key={heroe.id}>
                  <span>{heroe.nombre}</span>
                  <button
                    type="button"
                    aria-label={`Retirar ${heroe.nombre}`}
                    onClick={() => despachar({ tipo: "retirar", id: heroe.id })}
                  >
                    Retirar
                  </button>
                </li>
              ))}
            </ul>
            <dl className="resumen-equipo">
              <div><dt>Coste</dt><dd>{resumen.coste} créditos</dd></div>
              <div><dt>Potencia media</dt><dd>{resumen.potencia}</dd></div>
              <div><dt>Roles</dt><dd>{resumen.roles.join(", ")}</dd></div>
            </dl>
            <button type="button" className="boton-secundario" onClick={() => despachar({ tipo: "vaciar" })}>
              Vaciar equipo
            </button>
          </>
        )}
      </aside>
    </main>
  );
}
