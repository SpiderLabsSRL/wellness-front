// src/hooks/useSucursales.ts
// Sucursales activas, pedidas una sola vez (se comparten entre pantallas).
// Si el gimnasio tiene UNA sola sucursal, en ningún lugar se pide elegirla:
// `unica` trae esa sucursal y los selectores se ocultan.
import { useEffect, useState } from "react";
import { getSucursalesActivas, type Sucursal } from "@/api/sucursalesApi";

const VIGENCIA_MS = 5 * 60 * 1000;

let cache: { datos: Sucursal[]; hora: number } | null = null;
let pendiente: Promise<Sucursal[]> | null = null;

export function obtenerSucursalesActivas(): Promise<Sucursal[]> {
  if (cache && Date.now() - cache.hora < VIGENCIA_MS) {
    return Promise.resolve(cache.datos);
  }
  if (!pendiente) {
    pendiente = getSucursalesActivas()
      .then((datos) => {
        cache = { datos, hora: Date.now() };
        return datos;
      })
      .finally(() => {
        pendiente = null;
      });
  }
  return pendiente;
}

/** Lo ya cargado, sin esperar (null si todavía no se pidió). */
export const sucursalesEnCache = (): Sucursal[] | null => cache?.datos ?? null;

export function useSucursales() {
  const [sucursales, setSucursales] = useState<Sucursal[] | null>(
    sucursalesEnCache,
  );

  useEffect(() => {
    let vigente = true;
    obtenerSucursalesActivas()
      .then((datos) => vigente && setSucursales(datos))
      .catch((e) => console.error("Error cargando sucursales:", e));
    return () => {
      vigente = false;
    };
  }, []);

  return {
    sucursales: sucursales ?? [],
    cargando: sucursales === null,
    /** La sucursal, si es la única activa; si no, null */
    unica: sucursales && sucursales.length === 1 ? sucursales[0] : null,
  };
}
