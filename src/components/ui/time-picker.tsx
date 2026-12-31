import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { hora12 } from "@/lib/disciplinas";
import { HORAS_CADA_MEDIA, interpretarHora } from "@/lib/horas";

interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  align?: "left" | "right";
}

/** Hora con lista cada 30 minutos (un clic) o escrita a mano ("7:15 pm"). */
export function TimePicker({ value, onChange, className, placeholder = "--:--", align = "left" }: TimePickerProps) {
  const [abierto, setAbierto] = useState(false);
  // null = no se está escribiendo; se muestra el valor guardado
  const [texto, setTexto] = useState<string | null>(null);
  const listaRef = useRef<HTMLDivElement>(null);

  const actual = value ? value.slice(0, 5) : "";
  const escritas = texto ? interpretarHora(texto, actual) : [];
  const opciones = texto ? escritas : HORAS_CADA_MEDIA;

  // Al abrir, la lista empieza en la hora elegida (o a las 6:00 AM)
  useEffect(() => {
    if (!abierto || texto) return;
    const lista = listaRef.current;
    const [h, m] = (actual || "06:00").split(":").map(Number);
    const fila = lista?.children[Math.floor((h * 60 + m) / 30)] as HTMLElement | undefined;
    if (lista && fila) lista.scrollTop = fila.offsetTop - lista.clientHeight / 3;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, texto === null]);

  const cerrar = () => {
    setAbierto(false);
    setTexto(null);
  };

  // Escape cierra solo la lista. Se atiende en window, antes que la ventana
  // (Dialog) que contiene el campo: si no, se cerraría todo el formulario.
  useEffect(() => {
    if (!abierto) return;
    const alEscape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      cerrar();
    };
    window.addEventListener("keydown", alEscape, true);
    return () => window.removeEventListener("keydown", alEscape, true);
  }, [abierto]);

  const elegir = (hora: string) => {
    if (hora !== actual) onChange(hora);
    cerrar();
  };

  // Al salir del campo vale lo escrito; si no es una hora, queda la anterior
  const confirmar = () => (escritas.length > 0 ? elegir(escritas[0]) : cerrar());

  return (
    <div className="relative">
      <input
        type="text"
        role="combobox"
        aria-expanded={abierto}
        autoComplete="off"
        value={texto ?? (actual ? hora12(actual) : "")}
        placeholder={placeholder}
        onFocus={(e) => {
          e.target.select();
          setAbierto(true);
        }}
        onClick={() => setAbierto(true)}
        onChange={(e) => {
          setTexto(e.target.value);
          setAbierto(true);
        }}
        onBlur={confirmar}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            confirmar();
          }
        }}
        className={cn(
          "h-10 w-full rounded-md border border-border bg-input px-3 py-2 pr-9 text-sm text-foreground",
          "placeholder:text-muted-foreground hover:border-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30",
          className
        )}
      />
      <Clock className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />

      {abierto && (
        <div
          ref={listaRef}
          role="listbox"
          // El clic en la lista no debe quitar el foco del campo
          onMouseDown={(e) => e.preventDefault()}
          className={cn(
            "absolute z-50 mt-1 max-h-56 w-full min-w-[130px] overflow-y-auto rounded-md border border-border bg-card p-1 shadow-lg",
            align === "left" ? "left-0" : "right-0"
          )}
        >
          {opciones.map((hora) => (
            <button
              key={hora}
              type="button"
              role="option"
              aria-selected={hora === actual}
              tabIndex={-1}
              onClick={() => elegir(hora)}
              className={cn(
                "block w-full rounded px-3 py-1.5 text-left text-sm transition-colors",
                hora === actual
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-primary/20"
              )}
            >
              {hora12(hora)}
            </button>
          ))}
          {opciones.length === 0 && (
            <p className="px-3 py-2 text-xs text-muted-foreground">Ej.: 7:15 pm</p>
          )}
        </div>
      )}
    </div>
  );
}
