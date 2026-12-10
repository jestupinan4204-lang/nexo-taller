import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals-core";

export type Presupuesto = {
  costes: Signal<number[]>;
  disponible: ReadonlySignal<number>;
  añadir: (coste: number) => void;
  retirar: (indice: number) => void;
};

export function crearPresupuesto(limite: number): Presupuesto {
  const costes = signal<number[]>([]);

  const disponible = computed(() => {
    const gastado = costes.value.reduce((total, coste) => total + coste, 0);
    return limite - gastado;
  });

  const añadir = (coste: number): void => {
    costes.value = [...costes.value, coste];
  };

  const retirar = (indice: number): void => {
    costes.value = costes.value.filter((_, i) => i !== indice);
  };

  return {
    costes,
    disponible,
    añadir,
    retirar,
  };
}