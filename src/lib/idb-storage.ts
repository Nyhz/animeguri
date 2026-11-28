import { createStore, del, get, set, type UseStore } from "idb-keyval";

/*
 * Almacén asíncrono en IndexedDB para lo que pesa o no se puede perder (caché persistida y cola
 * de cambios pendientes). Las preferencias pequeñas siguen en `localStorage`, que se lee de forma
 * síncrona al arrancar y evita parpadeos.
 *
 * Tiene la forma de `AsyncStorage` (getItem/setItem/removeItem), la que espera el persister de
 * TanStack Query. Al leer una clave que aún no existe aquí, la migra desde `localStorage`
 * (versiones anteriores de la app) y la borra de allí.
 */

let store: UseStore | null = null;

/** La base de datos se abre al primer uso (en los tests, sin IndexedDB, nunca se abre). */
function db(): UseStore {
  store ??= createStore("animeguri", "kv");
  return store;
}

function legacy(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export const idbStorage = {
  async getItem(key: string): Promise<string | null> {
    const value = await get<string>(key, db());
    if (value !== undefined) return value;
    const old = legacy(key);
    if (old !== null) {
      await set(key, old, db());
      localStorage.removeItem(key);
    }
    return old;
  },
  // `async` para que un fallo al abrir la base de datos llegue como promesa rechazada, no lanzado.
  async setItem(key: string, value: string): Promise<void> {
    await set(key, value, db());
  },
  async removeItem(key: string): Promise<void> {
    await del(key, db());
  },
};
