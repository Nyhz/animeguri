import { LIST_STATUSES, type ListStatus } from "@/domain/status";
import { createLocalStore } from "@/lib/local-store";

export const DEFAULT_BOARD_ORDER: readonly ListStatus[] = LIST_STATUSES;

/** Orden válido: los 5 estados, cada uno una vez. */
function isOrder(value: unknown): value is ListStatus[] {
  return (
    Array.isArray(value) &&
    value.length === LIST_STATUSES.length &&
    LIST_STATUSES.every((s) => value.includes(s))
  );
}

/** Orden de las columnas del tablero elegido por el usuario (se arrastran por la cabecera). */
export const boardOrder = createLocalStore<ListStatus[]>(
  "animeguri:board-order",
  [...DEFAULT_BOARD_ORDER],
  isOrder,
);

export function isDefaultOrder(order: readonly ListStatus[]): boolean {
  return order.every((s, i) => s === DEFAULT_BOARD_ORDER[i]);
}
