export type Props = {
  estado: "cargando" | "error" | "listo";
  heroes?: { id: number; nombre: string }[];
  error?: string;
  onReintentar?: () => void;
  onSeleccionar?: (id: number) => void;
};

export function EstadoCatalogo(props: Props) {
  if (props.estado === "cargando") {
    return <div role="status">Cargando...</div>;
  }

  if (props.estado === "error") {
    return (
      <div>
        <span role="alert">{props.error || "Ocurrió un error"}</span>
        <button onClick={props.onReintentar}>Reintentar</button>
      </div>
    );
  }

  if (props.estado === "listo") {
    if (!props.heroes || props.heroes.length === 0) {
      return <div>Sin héroes</div>;
    }

    return (
      <ul>
        {props.heroes.map((heroe) => (
          <li key={heroe.id}>
            <button onClick={() => props.onSeleccionar && props.onSeleccionar(heroe.id)}>
              {heroe.nombre}
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return null;
}