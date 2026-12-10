import {
  useEffect,
  useMemo,
  useReducer,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  cerrarSesion,
  iniciarSesion,
  registrarUsuario,
  type Credenciales,
  type Sesion,
} from "../../../apps/web/lib/autenticacion";
import { crearMision, type NuevaMision } from "../../../apps/web/lib/operaciones";
import { cargarJSON } from "../../../packages/dominio/cargar";
import { equipoReducer } from "../../../packages/dominio/equipoReducer";
import { filtrarHeroes } from "../../../packages/dominio/filtrar";
import { crearParametros, leerFiltros } from "../../../packages/dominio/filtros";
import { resumirEquipo } from "../../../packages/dominio/resumir";
import type { Heroe, Lugar, Mision } from "../../../packages/dominio/tipos";

type CatalogoRespuesta = {
  heroes: Heroe[];
  misiones: Mision[];
  lugares: Lugar[];
};

const API_BASE = (import.meta.env.VITE_API_URL || "https://frontend-ucaldas-yanethm.fly.dev/api/nexo/v1")
  .replace(/\/+$/, "");
const API = `${API_BASE}/catalogo`;
const NEXO_API = (import.meta.env.VITE_NEXO_API || API_BASE.replace(/\/v1$/, "/v2"))
  .replace(/\/+$/, "");

function esSesion(valor: unknown): valor is Sesion {
  if (
    typeof valor !== "object" ||
    valor === null ||
    !("token" in valor) ||
    !("expiraEn" in valor) ||
    !("usuario" in valor)
  ) {
    return false;
  }

  const usuario = valor.usuario;
  return (
    typeof valor.token === "string" &&
    typeof valor.expiraEn === "string" &&
    typeof usuario === "object" &&
    usuario !== null &&
    "id" in usuario &&
    "usuario" in usuario &&
    "rol" in usuario &&
    typeof usuario.id === "number" &&
    typeof usuario.usuario === "string" &&
    (usuario.rol === "operador" || usuario.rol === "coordinador")
  );
}

function esMision(valor: unknown): valor is Mision {
  if (
    typeof valor !== "object" ||
    valor === null ||
    !("id" in valor) ||
    !("nombre" in valor) ||
    !("lugarId" in valor) ||
    !("presupuesto" in valor) ||
    !("objetivo" in valor) ||
    !("rolesRequeridos" in valor)
  ) {
    return false;
  }

  return (
    typeof valor.id === "number" &&
    typeof valor.nombre === "string" &&
    typeof valor.lugarId === "number" &&
    typeof valor.presupuesto === "number" &&
    typeof valor.objetivo === "number" &&
    Array.isArray(valor.rolesRequeridos) &&
    valor.rolesRequeridos.every((rol) => typeof rol === "string")
  );
}

function estadoHttp(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null && "status" in error) {
    return typeof error.status === "number" ? error.status : undefined;
  }
  return undefined;
}

export function App() {
  const [heroes, setHeroes] = useState<Heroe[]>([]);
  const [misiones, setMisiones] = useState<Mision[]>([]);
  const [lugares, setLugares] = useState<Lugar[]>([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);
  const [intento, setIntento] = useState(0);
  const [misionActiva, setMisionActiva] = useState<number | null>(null);
  const [vistaActual, setVistaActual] = useState<"misiones" | "arsenal">(() =>
    window.location.hash === "#arsenal" ? "arsenal" : "misiones",
  );
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [modoAcceso, setModoAcceso] = useState<"login" | "registro" | null>(null);
  const [alias, setAlias] = useState("");
  const [clave, setClave] = useState("");
  const [procesandoAcceso, setProcesandoAcceso] = useState(false);
  const [errorAcceso, setErrorAcceso] = useState("");
  const [nombreMisionNueva, setNombreMisionNueva] = useState("");
  const [lugarMisionNueva, setLugarMisionNueva] = useState("");
  const [presupuestoMisionNuevo, setPresupuestoMisionNuevo] = useState("");
  const [objetivoMisionNuevo, setObjetivoMisionNuevo] = useState("");
  const [rolesMisionNuevos, setRolesMisionNuevos] = useState<string[]>([]);
  const [procesandoCreacion, setProcesandoCreacion] = useState(false);
  const [errorCreacion, setErrorCreacion] = useState("");
  const [mensajeCreacion, setMensajeCreacion] = useState("");
  const [filtros, setFiltros] = useState(() => leerFiltros(window.location.search));
  const [idsEquipo, despachar] = useReducer(equipoReducer, []);

  useEffect(() => {
    const controller = new AbortController();
    setCargando(true);
    setError("");

    cargarJSON<CatalogoRespuesta>(API, controller.signal)
      .then((datos) => {
        if (
          !Array.isArray(datos.heroes) ||
          !Array.isArray(datos.misiones) ||
          !Array.isArray(datos.lugares)
        ) {
          throw new Error("La respuesta del catálogo no contiene héroes, misiones y lugares válidos.");
        }
        setHeroes(datos.heroes);
        setMisiones(datos.misiones);
        setLugares(datos.lugares);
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

  useEffect(() => {
    const actualizarVista = () => {
      setVistaActual(window.location.hash === "#arsenal" ? "arsenal" : "misiones");
    };

    window.addEventListener("hashchange", actualizarVista);
    return () => window.removeEventListener("hashchange", actualizarVista);
  }, []);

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
  const primeraMision = misiones[0];
  const misionSeleccionada = misiones.find((mision) => mision.id === misionActiva);
  const lugarInicial = lugares.find((lugar) => lugar.id === primeraMision?.lugarId);

  const estiloRetrato = (heroe: Heroe, cuerpoCompleto = false): CSSProperties => {
    const arte = heroe.arte;
    if (!arte) return {};

    return {
      backgroundImage: `url(${cuerpoCompleto ? arte.cuerpoCompleto ?? arte.retrato : arte.retrato})`,
      backgroundSize: `${arte.columnas * 100}% ${arte.filas * 100}%`,
      backgroundPosition: `${
        arte.columnas > 1 ? (arte.columna / (arte.columnas - 1)) * 100 : 0
      }% ${arte.filas > 1 ? (arte.fila / (arte.filas - 1)) * 100 : 0}%`,
    };
  };

  const prepararMision = (id: number) => {
    setMisionActiva(id);
  };

  const abrirArsenal = () => {
    window.location.hash = "arsenal";
    setVistaActual("arsenal");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const alternarReclutamiento = (heroe: Heroe) => {
    const estaReclutado = idsEquipo.includes(heroe.id);
    despachar(
      estaReclutado
        ? { tipo: "retirar", id: heroe.id }
        : { tipo: "añadir", id: heroe.id },
    );
  };

  const enviarAcceso = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (!modoAcceso) return;

    setProcesandoAcceso(true);
    setErrorAcceso("");

    try {
      const credenciales: Credenciales = { usuario: alias.trim(), clave };
      const respuesta = modoAcceso === "registro"
        ? await registrarUsuario(credenciales, NEXO_API)
        : await iniciarSesion(credenciales, NEXO_API);

      if (!esSesion(respuesta)) {
        throw new Error("La API no devolvió una sesión válida. Intenta de nuevo.");
      }

      setSesion(respuesta);
      setClave("");
      setModoAcceso(null);
    } catch (errorPeticion: unknown) {
      setErrorAcceso(errorPeticion instanceof Error ? errorPeticion.message : String(errorPeticion));
    } finally {
      setProcesandoAcceso(false);
    }
  };

  const salir = async () => {
    if (!sesion) return;

    setProcesandoAcceso(true);
    setErrorAcceso("");

    try {
      await cerrarSesion(sesion.token, NEXO_API);
      setSesion(null);
    } catch (errorPeticion: unknown) {
      setErrorAcceso(errorPeticion instanceof Error ? errorPeticion.message : String(errorPeticion));
      setModoAcceso("login");
    } finally {
      setProcesandoAcceso(false);
    }
  };

  const alternarRolMision = (rol: string) => {
    setRolesMisionNuevos((actuales) =>
      actuales.includes(rol)
        ? actuales.filter((elemento) => elemento !== rol)
        : [...actuales, rol],
    );
    setErrorCreacion("");
  };

  const enviarMision = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setErrorCreacion("");
    setMensajeCreacion("");

    if (!sesion || sesion.usuario.rol !== "coordinador") {
      setErrorCreacion("Solo una cuenta coordinadora puede crear misiones.");
      return;
    }

    const lugarId = Number(lugarMisionNueva);
    const presupuesto = Number(presupuestoMisionNuevo);
    const objetivo = Number(objetivoMisionNuevo);

    if (
      !nombreMisionNueva.trim() ||
      !lugares.some((lugar) => lugar.id === lugarId) ||
      !Number.isInteger(presupuesto) ||
      presupuesto < 1 ||
      presupuesto > 1000 ||
      !Number.isInteger(objetivo) ||
      objetivo < 1 ||
      objetivo > 400 ||
      rolesMisionNuevos.length === 0
    ) {
      setErrorCreacion("Completa los campos y selecciona al menos un rol requerido.");
      return;
    }

    const datos: NuevaMision = {
      nombre: nombreMisionNueva.trim(),
      lugarId,
      presupuesto,
      objetivo,
      rolesRequeridos: rolesMisionNuevos,
    };

    setProcesandoCreacion(true);

    try {
      const respuesta = await crearMision(sesion.token, datos, NEXO_API);
      const creada = esMision(respuesta)
        ? respuesta
        : typeof respuesta === "object" &&
            respuesta !== null &&
            "mision" in respuesta &&
            esMision(respuesta.mision)
          ? respuesta.mision
          : null;

      if (creada) {
        setMisiones((actuales) =>
          actuales.some((mision) => mision.id === creada.id)
            ? actuales.map((mision) => mision.id === creada.id ? creada : mision)
            : [...actuales, creada],
        );
      }

      setMensajeCreacion(`Misión «${datos.nombre}» creada correctamente.`);
      setNombreMisionNueva("");
      setLugarMisionNueva("");
      setPresupuestoMisionNuevo("");
      setObjetivoMisionNuevo("");
      setRolesMisionNuevos([]);
    } catch (errorPeticion: unknown) {
      setErrorCreacion(
        estadoHttp(errorPeticion) === 403
          ? "Acceso denegado: el servidor requiere el rol coordinador para crear misiones."
          : errorPeticion instanceof Error
            ? errorPeticion.message
            : String(errorPeticion),
      );
    } finally {
      setProcesandoCreacion(false);
    }
  };

  return (
    <>
      <header className="site-header">
        <a className="marca" href="#inicio" aria-label="NEXO, inicio">
          <strong>NEXO</strong>
          <span>OPERATIONS NETWORK</span>
        </a>
        <nav aria-label="Navegación principal">
          <a className="nav-campana" href="#misiones">Campaña</a>
          <a href="#arsenal">Sala de mando <span className="contador-equipo">{equipo.length}</span></a>
          {sesion?.usuario.rol === "coordinador" && <a href="#crear-mision">Nueva misión</a>}
        </nav>
        <span className="estado-red"><i aria-hidden="true" /> Central en línea</span>
        {sesion ? (
          <div className="sesion-cabecera">
            <span>{sesion.usuario.usuario}<small>{sesion.usuario.rol}</small></span>
            <button type="button" onClick={salir} disabled={procesandoAcceso}>
              {procesandoAcceso ? "Saliendo…" : "Salir"}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="boton-entrar"
            onClick={() => {
              setModoAcceso("login");
              setErrorAcceso("");
            }}
          >
            Ingresar
          </button>
        )}
      </header>

      {modoAcceso && (
        <section className="panel-acceso" aria-labelledby="titulo-acceso">
          <div className="encabezado-acceso">
            <div>
              <p className="kicker">Acceso a NEXO</p>
              <h2 id="titulo-acceso">
                {modoAcceso === "registro" ? "Crear cuenta" : "Iniciar sesión"}
              </h2>
            </div>
            <button
              type="button"
              className="cerrar-acceso"
              onClick={() => setModoAcceso(null)}
              disabled={procesandoAcceso}
              aria-label="Cerrar formulario de acceso"
            >
              ×
            </button>
          </div>
          <form className="formulario-acceso" onSubmit={enviarAcceso}>
            <label>
              Alias
              <input
                type="text"
                name="usuario"
                autoComplete="username"
                value={alias}
                onChange={(evento) => setAlias(evento.target.value)}
                required
              />
            </label>
            <label>
              Clave
              <input
                type="password"
                name="clave"
                autoComplete={modoAcceso === "registro" ? "new-password" : "current-password"}
                value={clave}
                onChange={(evento) => setClave(evento.target.value)}
                required
              />
            </label>
            {errorAcceso && <p className="error-acceso" role="alert">{errorAcceso}</p>}
            <button type="submit" className="boton-primario" disabled={procesandoAcceso}>
              {procesandoAcceso
                ? "Conectando…"
                : modoAcceso === "registro"
                  ? "Crear cuenta"
                  : "Ingresar"}
            </button>
          </form>
          <p className="cambiar-acceso">
            {modoAcceso === "registro" ? "¿Ya tienes cuenta?" : "¿Primera vez en NEXO?"}
            <button
              type="button"
              disabled={procesandoAcceso}
              onClick={() => {
                setModoAcceso(modoAcceso === "registro" ? "login" : "registro");
                setErrorAcceso("");
              }}
            >
              {modoAcceso === "registro" ? "Inicia sesión" : "Crear cuenta"}
            </button>
          </p>
          {modoAcceso === "registro" && (
            <p className="nota-registro">
              La cuenta se crea como operador. La coordinación se habilita manualmente; escribir
              «coordinador» en el alias no cambia los permisos.
            </p>
          )}
        </section>
      )}

      {sesion?.usuario.rol === "coordinador" && (
        <section className="panel-coordinacion" id="crear-mision" aria-labelledby="titulo-crear-mision">
          <div className="encabezado-coordinacion">
            <div>
              <p className="kicker">Acceso de coordinación</p>
              <h2 id="titulo-crear-mision">Publicar misión</h2>
            </div>
            <p>Define el objetivo y los requisitos de la operación.</p>
          </div>
          <form className="formulario-mision" onSubmit={enviarMision}>
            <label>
              Nombre de la misión
              <input
                type="text"
                value={nombreMisionNueva}
                onChange={(evento) => setNombreMisionNueva(evento.target.value)}
                required
                maxLength={120}
              />
            </label>
            <label>
              Lugar
              <select
                value={lugarMisionNueva}
                onChange={(evento) => setLugarMisionNueva(evento.target.value)}
                required
              >
                <option value="">Selecciona un lugar</option>
                {lugares.map((lugar) => (
                  <option value={lugar.id} key={lugar.id}>{lugar.nombre}</option>
                ))}
              </select>
            </label>
            <label>
              Presupuesto (1–1000)
              <input
                type="number"
                min={1}
                max={1000}
                step={1}
                value={presupuestoMisionNuevo}
                onChange={(evento) => setPresupuestoMisionNuevo(evento.target.value)}
                required
              />
            </label>
            <label>
              Objetivo (1–400)
              <input
                type="number"
                min={1}
                max={400}
                step={1}
                value={objetivoMisionNuevo}
                onChange={(evento) => setObjetivoMisionNuevo(evento.target.value)}
                required
              />
            </label>
            <fieldset className="roles-nueva-mision">
              <legend>Roles requeridos</legend>
              {roles.length === 0 ? (
                <span>Los roles no están disponibles.</span>
              ) : (
                roles.map((rol) => (
                  <label key={rol}>
                    <input
                      type="checkbox"
                      checked={rolesMisionNuevos.includes(rol)}
                      onChange={() => alternarRolMision(rol)}
                    />
                    {rol}
                  </label>
                ))
              )}
            </fieldset>
            {errorCreacion && <p className="error-creacion" role="alert">{errorCreacion}</p>}
            {mensajeCreacion && <p className="exito-creacion" role="status">{mensajeCreacion}</p>}
            <button
              type="submit"
              className="boton-primario"
              disabled={procesandoCreacion || cargando || Boolean(error) || lugares.length === 0 || roles.length === 0}
            >
              {procesandoCreacion ? "Publicando…" : "Crear misión"}
            </button>
          </form>
        </section>
      )}

      <main>
        {vistaActual === "misiones" ? (
          <>
        <section className="hero" id="inicio" aria-labelledby="titulo-portada">
          <div className="hero-copy">
            <p className="kicker">
              Ciudad Nexo{lugarInicial ? ` / ${lugarInicial.nombre}` : ""}
            </p>
            <h1 id="titulo-portada">
              El mañana
              <br />
              necesita
              <br />
              <span>un equipo.</span>
            </h1>
            <p className="hero-descripcion">
              Elige a quienes harán la diferencia.
              <br />
              Forma tu escuadrón. Protege la ciudad.
            </p>
            <a className="boton-primario" href="#misiones">
              Elegir una misión <span aria-hidden="true">↗</span>
            </a>
            <div className="hero-meta">
              <span>
                {primeraMision
                  ? `${String(primeraMision.id).padStart(2, "0")} / ${primeraMision.nombre}`
                  : "Operaciones activas"}
              </span>
              <span>
                {heroes.length} agentes · {misiones.length} misiones
              </span>
            </div>
          </div>
          <div className="hero-arte" aria-label="Agentes de NEXO">
            {heroes.slice(0, 3).map((heroe, index) => (
              <div
                className={`agente agente-${index + 1}`}
                key={heroe.id}
                role="img"
                aria-label={heroe.nombre}
                style={estiloRetrato(heroe, true)}
              />
            ))}
          </div>
          <span className="hero-indice">NEXO / OPERACIONES DE CAMPO</span>
        </section>

        <section className="seccion-misiones" id="misiones" aria-labelledby="misiones-titulo">
          <div className="encabezado-seccion">
            <div>
              <p className="kicker">01 / El objetivo</p>
              <h2 id="misiones-titulo">La ciudad no espera.</h2>
            </div>
            <p className="seccion-ayuda">
              Conoce el objetivo y sus condiciones.
              <br />
              Abre una misión antes de reunir a tu equipo.
            </p>
          </div>

          {cargando ? (
            <p className="mensaje-estado" role="status">Recibiendo misiones…</p>
          ) : error ? (
            <div className="mensaje-error" role="alert">
              <p>{error}</p>
              <button type="button" onClick={() => setIntento((numero) => numero + 1)}>
                Reintentar
              </button>
            </div>
          ) : misiones.length === 0 ? (
            <p className="mensaje-estado">No hay misiones disponibles.</p>
          ) : (
            <div className="misiones">
              {misiones.map((mision) => {
                const lugar = lugares.find((elemento) => elemento.id === mision.lugarId);
                const agentesRequeridos = mision.rolesRequeridos
                  .map((rol) => heroes.find((heroe) => heroe.rol === rol))
                  .filter((heroe): heroe is Heroe => heroe !== undefined && heroe.arte !== undefined);
                const seleccionada = mision.id === misionActiva;
                return (
                  <article
                    className={`tarjeta-mision${seleccionada ? " seleccionada" : ""}`}
                    key={mision.id}
                  >
                    <div className="escena-mision">
                      <div className="agentes-mision">
                        {agentesRequeridos.map((heroe) => (
                          <div
                            className="agente-mision"
                            key={heroe.id}
                            role="img"
                            aria-label={heroe.nombre}
                            style={estiloRetrato(heroe, true)}
                          />
                        ))}
                      </div>
                      <span className="etiqueta-riesgo">
                        {mision.riesgo && `Riesgo ${mision.riesgo}`}
                      </span>
                      {lugar && <span className="nombre-lugar">{lugar.nombre}</span>}
                    </div>
                    <div className="contenido-mision">
                      <p className="numero-operacion">
                        Operación {String(mision.id).padStart(2, "0")}
                      </p>
                      <h3>{mision.nombre}</h3>
                      {mision.descripcion && <p className="descripcion-mision">{mision.descripcion}</p>}
                      <dl className="datos-mision">
                        <div>
                          <dt>Créditos máx.</dt>
                          <dd>{mision.presupuesto}</dd>
                        </div>
                        <div>
                          <dt>Potencia mín.</dt>
                          <dd>{mision.objetivo}</dd>
                        </div>
                      </dl>
                      <div className="roles-mision">
                        <span>Necesita</span>
                        {mision.rolesRequeridos.map((rol) => (
                          <span className="etiqueta-rol" key={rol}>{rol}</span>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="enlace-mision"
                        aria-pressed={seleccionada}
                        onClick={() => prepararMision(mision.id)}
                      >
                        {seleccionada ? "Misión seleccionada" : "Ver briefing y requisitos"}
                        <span aria-hidden="true">↗</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {misionSeleccionada && (
          <section className="briefing-mision" id="briefing" aria-labelledby="briefing-titulo">
            <div className="briefing-escena">
              <div className="briefing-agentes">
                {misionSeleccionada.rolesRequeridos
                  .map((rol) => heroes.find((heroe) => heroe.rol === rol))
                  .filter((heroe): heroe is Heroe => heroe !== undefined && heroe.arte !== undefined)
                  .map((heroe) => (
                    <div
                      className="briefing-agente"
                      key={heroe.id}
                      role="img"
                      aria-label={heroe.nombre}
                      style={estiloRetrato(heroe, true)}
                    />
                  ))}
              </div>
              <div className="briefing-copy">
                <p className="kicker">
                  {lugares.find((lugar) => lugar.id === misionSeleccionada.lugarId)?.nombre}
                </p>
                <h2 id="briefing-titulo">{misionSeleccionada.nombre}</h2>
                <p>{misionSeleccionada.descripcion || "Prepárate para proteger la ciudad."}</p>
                <button
                  type="button"
                  className="boton-primario"
                  onClick={abrirArsenal}
                >
                  Reclutar equipo <span aria-hidden="true">↗</span>
                </button>
              </div>
              <button
                type="button"
                className="cerrar-briefing"
                onClick={() => setMisionActiva(null)}
                aria-label="Cerrar briefing"
              >
                ×
              </button>
            </div>
            <div className="briefing-datos">
              <div>
                <span>Créditos máximos</span>
                <strong>{misionSeleccionada.presupuesto}</strong>
              </div>
              <div>
                <span>Potencia mínima</span>
                <strong>{misionSeleccionada.objetivo}</strong>
              </div>
              <div>
                <span>Roles requeridos</span>
                <strong>{misionSeleccionada.rolesRequeridos.join(", ")}</strong>
              </div>
            </div>
          </section>
        )}

          </>
        ) : (
        <section className="panel-equipo" id="arsenal" aria-labelledby="equipo-titulo">
          <div className="encabezado-equipo">
            <div>
              <p className="kicker">02 / Sala de mando</p>
              <h2 id="equipo-titulo">
                {misionSeleccionada ? misionSeleccionada.nombre : "Arsenal de héroes"}
              </h2>
              <p className="descripcion-sala">
                {misionSeleccionada
                  ? "Forma el equipo que llevará a cabo la misión."
                  : "Selecciona una misión para preparar tu escuadrón."}
              </p>
            </div>
            <p>{equipo.length} de 4 agentes</p>
          </div>

          <div className="sala-mando">
            <div className="arsenal">
              <div className="filtros" aria-label="Filtros del arsenal">
                <label>
                  Buscar por nombre
                  <input
                    type="search"
                    value={filtros.nombre}
                    onChange={(event) =>
                      setFiltros((actuales) => ({ ...actuales, nombre: event.target.value }))
                    }
                    placeholder="Buscar agente"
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

              {cargando ? (
                <p className="mensaje-estado" role="status">Buscando héroes…</p>
              ) : error ? (
                <p className="mensaje-estado">El arsenal no está disponible hasta completar la carga.</p>
              ) : heroesFiltrados.length === 0 ? (
                <p className="mensaje-estado">No hay héroes que coincidan con esos filtros.</p>
              ) : (
                <div className="catalogo">
                  {heroesFiltrados.map((heroe) => {
                    const estaReclutado = idsEquipo.includes(heroe.id);
                    return (
                      <article className={`tarjeta-heroe${estaReclutado ? " reclutada" : ""}`} key={heroe.id}>
                        {heroe.arte && (
                          <div
                            className="retrato"
                            role="img"
                            aria-label={heroe.nombre}
                            style={estiloRetrato(heroe)}
                          />
                        )}
                        <div className="ficha">
                          <small>{heroe.rol}</small>
                          <h3>{heroe.nombre}</h3>
                          <dl className="stats-heroe">
                            <div><dt>Fuerza</dt><dd>{heroe.fuerza}</dd></div>
                            <div><dt>Inteligencia</dt><dd>{heroe.inteligencia}</dd></div>
                            <div><dt>Velocidad</dt><dd>{heroe.velocidad}</dd></div>
                          </dl>
                          <button
                            type="button"
                            aria-label={`${estaReclutado ? "Retirar" : "Reclutar"} ${heroe.nombre}`}
                            disabled={!estaReclutado && idsEquipo.length >= 4}
                            onClick={() => alternarReclutamiento(heroe)}
                          >
                            {estaReclutado ? "Retirar agente" : "Reclutar agente"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <aside className="resumen-mision" aria-label="Resumen del equipo">
              {misionSeleccionada ? (
                <>
                  <p className="kicker">Plan de misión</p>
                  <h3>{misionSeleccionada.nombre}</h3>
                  <p>{misionSeleccionada.descripcion || "Protege la ciudad y completa el objetivo."}</p>
                  <dl>
                    <div><dt>Objetivo</dt><dd>{misionSeleccionada.objetivo}</dd></div>
                    <div><dt>Presupuesto</dt><dd>{misionSeleccionada.presupuesto}</dd></div>
                    <div><dt>Riesgo</dt><dd>{misionSeleccionada.riesgo || "No definido"}</dd></div>
                  </dl>
                  <div className="equipo-resumen">
                    <h4>Equipo seleccionado</h4>
                    {equipo.length === 0 ? (
                      <p>Recluta agentes del arsenal.</p>
                    ) : (
                      <ul>
                        {equipo.map((heroe) => (
                          <li key={heroe.id}>
                            <span>{heroe.nombre}<small>{heroe.rol}</small></span>
                            <button
                              type="button"
                              aria-label={`Retirar ${heroe.nombre}`}
                              onClick={() => despachar({ tipo: "retirar", id: heroe.id })}
                            >
                              ×
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <dl className="totales-equipo">
                    <div><dt>Coste del equipo</dt><dd>{resumen.coste} créditos</dd></div>
                    <div><dt>Potencia media</dt><dd>{resumen.potencia}</dd></div>
                    <div><dt>Roles</dt><dd>{resumen.roles.join(", ") || "Sin asignar"}</dd></div>
                  </dl>
                  <button
                    type="button"
                    className="boton-secundario"
                    disabled={equipo.length === 0}
                    onClick={() => despachar({ tipo: "vaciar" })}
                  >
                    Vaciar equipo
                  </button>
                </>
              ) : (
                <p className="resumen-vacio">Elige una misión para ver su briefing y preparar el equipo.</p>
              )}
            </aside>
          </div>
        </section>
        )}
      </main>

      <footer className="site-footer">
        <span>NEXO</span>
        <p>Distintos poderes. Un mismo propósito.</p>
        <span>{heroes.length} agentes · {misiones.length} misiones</span>
      </footer>
    </>
  );
}
