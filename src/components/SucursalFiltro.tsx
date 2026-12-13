// src/components/SucursalFiltro.tsx
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getStoredUserData } from "@/api/loginapi";
import { useSucursales } from "@/hooks/useSucursales";

/** Sucursal en la que se está trabajando; "all" si no hay ninguna. */
export const sucursalActiva = (): string =>
  getStoredUserData()?.idsucursal?.toString() || "all";

interface SucursalFiltroProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

/** Selector para ver otra sucursal o todas, sin cambiar la sucursal activa.
 *  No se muestra si el gimnasio tiene una sola sucursal. */
export function SucursalFiltro({
  value,
  onChange,
  className = "w-full sm:w-[230px]",
}: SucursalFiltroProps) {
  const { sucursales, unica, cargando } = useSucursales();

  // Con una sola sucursal (o mientras se sabe) no hay nada que elegir
  if (unica || cargando) return null;

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={className} aria-label="Sucursal">
        <SelectValue placeholder="Sucursal" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Todas las sucursales</SelectItem>
        {sucursales.map((s) => (
          <SelectItem key={s.id} value={s.id.toString()}>
            {s.nombre}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
