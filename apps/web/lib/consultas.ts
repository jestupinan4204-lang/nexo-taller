export type Lugar = {
  nombre: string;
};

export type HeroeResumen = {
  id: number | string;
  nombre: string;
  rol: string;
};

export type MisionDetalle = {
  nombre: string;
  lugar: Lugar;
  heroes: HeroeResumen[];
};

export type AsignarInput = {
  id?: number | string;
  equipoId: number | string;
  misionId: number | string;
};

export type AsignarResultado = {
  id: number | string;
  equipoId: number | string;
  misionId: number | string;
};

type GraphQLRespuesta<T> = {
  data?: T;
  errors?: Array<{ message?: string }>;
};

const ENDPOINT_GRAPHQL = "/api/nexo/v2/graphql";

const QUERY_MISION = `
  query ConsultarMision($id: Int!) {
    mision(id: $id) {
      nombre
      lugar {
        nombre
      }
      heroes {
        id
        nombre
        rol
      }
    }
  }
`;

const MUTACION_ASIGNAR_EQUIPO = `
  mutation AsignarEquipo($input: AsignarInput!) {
    asignarEquipo(input: $input) {
      id
      equipoId
      misionId
    }
  }
`;

async function ejecutarGraphQL<TData>(
  query: string,
  variables: Record<string, unknown>,
  token?: string
): Promise<TData> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const respuesta = await fetch(ENDPOINT_GRAPHQL, {
    method: "POST",
    headers,
    body: JSON.stringify({ query, variables }),
  });

  if (!respuesta.ok) {
    throw new Error(`Error HTTP ${respuesta.status}`);
  }

  const json = (await respuesta.json()) as GraphQLRespuesta<TData>;

  if (Array.isArray(json.errors) && json.errors.length > 0) {
    const mensaje = json.errors
      .map((err) => err.message)
      .filter(Boolean)
      .join(" | ");
    throw new Error(mensaje || "Error en la operación GraphQL");
  }

  if (!json.data) {
    throw new Error("Respuesta GraphQL sin datos");
  }

  return json.data;
}

export async function consultarMision(id: number): Promise<MisionDetalle> {
  const data = await ejecutarGraphQL<{ mision: MisionDetalle }>(
    QUERY_MISION,
    { id: Number(id) }
  );
  return data.mision;
}

export async function asignarEquipo(
  token: string,
  input: AsignarInput
): Promise<AsignarResultado> {
  const data = await ejecutarGraphQL<{ asignarEquipo: AsignarResultado }>(
    MUTACION_ASIGNAR_EQUIPO,
    { input },
    token
  );
  return data.asignarEquipo;
}
