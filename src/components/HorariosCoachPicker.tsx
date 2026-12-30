import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { DIAS_CLASE, hora12 } from "@/lib/disciplinas";
import {
  getHorariosCoach,
  type HorarioDisponible,
} from "@/api/RegisterMemberApi";

export interface HorariosElegidos {
  ids: number[];
  /** "Ana Pérez: Lun 8:00 AM, Mié 7:00 PM" */
  texto: string;
}

interface Props {
  servicioId: number;
  sucursalId: number;
  /** AAAA-MM-DD */
  inicio: string;
  fin: string;
  /** Clientes ya registrados: su lugar actual no les quita cupo al renovar */
  personaIds: number[];
  /** Cuántos clientes se inscriben juntos */
  personas: number;
  clasesPorSemana: number;
  elegidos: number[];
  onChange: (elegidos: HorariosElegidos) => void;
  disabled?: boolean;
  /** Cambia para volver a consultar los cupos */
  refresco?: number;
}

export function HorariosCoachPicker({
  servicioId,
  sucursalId,
  inicio,
  fin,
  personaIds,
  personas,
  clasesPorSemana,
  elegidos,
  onChange,
  disabled,
  refresco = 0,
}: Props) {
  const [horarios, setHorarios] = useState<HorarioDisponible[] | null>(null);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [coachId, setCoachId] = useState("");
  const [intento, setIntento] = useState(0);
  const clientes = personaIds.join(",");

  const guardar = (lista: HorarioDisponible[], ids: number[]) => {
    const suyos = lista.filter((h) => ids.includes(h.id));
    const texto = suyos.length
      ? `${suyos[0].coach}: ${suyos
          .map(
            (h) =>
              `${DIAS_CLASE.find((d) => d.id === h.dia)?.corto} ${hora12(h.inicio)}`
          )
          .join(", ")}`
      : "";
    onChange({ ids: suyos.map((h) => h.id), texto });
  };

  // Lo último elegido, para comprobarlo cuando llegan los cupos nuevos
  const actual = useRef({ elegidos, guardar });
  actual.current = { elegidos, guardar };

  useEffect(() => {
    let vigente = true;
    setError("");
    getHorariosCoach({ servicioId, sucursalId, inicio, fin, personas: clientes })
      .then((lista) => {
        if (!vigente) return;
        setHorarios(lista);
        const { elegidos, guardar } = actual.current;
        const siguen = elegidos.filter((id) =>
          lista.some((h) => h.id === id && h.libres >= personas)
        );
        if (siguen.length < elegidos.length) {
          setAviso("Un horario que eligió ya no tiene cupo. Elija otro.");
          guardar(lista, siguen);
        }
      })
      .catch((e) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [servicioId, sucursalId, inicio, fin, clientes, personas, refresco, intento]);

  if (error) {
    return (
      <div className="space-y-2 text-sm">
        <p className="text-destructive">{error}</p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setIntento((n) => n + 1)}
        >
          Reintentar
        </Button>
      </div>
    );
  }
  if (!horarios) {
    return (
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Cargando horarios...
      </p>
    );
  }
  if (horarios.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Este servicio no tiene horarios de coach en esta sucursal. Agréguelos en
        Servicios.
      </p>
    );
  }

  const coaches = [...new Map(horarios.map((h) => [h.coachId, h.coach]))].map(
    ([id, nombre]) => {
      const suyos = horarios.filter((h) => h.coachId === id);
      const conCupo = suyos.filter((h) => h.libres >= personas).length;
      return { id, nombre, alcanza: conCupo >= clasesPorSemana };
    }
  );
  const coach = coachId || (coaches.length === 1 ? String(coaches[0].id) : "");
  const delCoach = horarios.filter((h) => String(h.coachId) === coach);
  const faltan = clasesPorSemana - elegidos.length;

  const alternar = (h: HorarioDisponible) => {
    setAviso("");
    if (elegidos.includes(h.id)) {
      guardar(horarios, elegidos.filter((id) => id !== h.id));
    } else if (clasesPorSemana === 1) {
      guardar(horarios, [h.id]);
    } else if (faltan > 0) {
      guardar(horarios, [...elegidos, h.id]);
    }
  };

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label className="text-sm text-foreground">
          Coach <span className="text-destructive">*</span>
        </Label>
        <Select
          value={coach}
          disabled={disabled}
          onValueChange={(v) => {
            setCoachId(v);
            setAviso("");
            guardar(horarios, []);
          }}
        >
          <SelectTrigger aria-label="Coach">
            <SelectValue placeholder="Seleccionar coach" />
          </SelectTrigger>
          <SelectContent>
            {coaches.map((c) => (
              <SelectItem key={c.id} value={String(c.id)} disabled={!c.alcanza}>
                {c.nombre}
                {!c.alcanza && " (sin cupos suficientes)"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {coach && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <Label className="text-sm text-foreground">
              Horarios <span className="text-destructive">*</span>
            </Label>
            <span
              aria-live="polite"
              className={cn(
                "text-xs font-medium",
                faltan > 0 ? "text-orange-500" : "text-green-600"
              )}
            >
              {faltan > 0
                ? `Elija ${faltan} ${elegidos.length ? "más" : faltan === 1 ? "horario" : "horarios"}`
                : "Horarios completos"}
            </span>
          </div>
          {DIAS_CLASE.filter((d) => delCoach.some((h) => h.dia === d.id)).map((d) => (
            <div key={d.id} className="flex items-start gap-2">
              <span className="w-[4.5rem] shrink-0 pt-2 text-xs text-muted-foreground">
                {d.nombre}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {delCoach
                  .filter((h) => h.dia === d.id)
                  .map((h) => {
                    const elegido = elegidos.includes(h.id);
                    const lleno = h.libres < personas;
                    const bloqueado =
                      disabled ||
                      (!elegido && (lleno || (faltan <= 0 && clasesPorSemana > 1)));
                    return (
                      <button
                        key={h.id}
                        type="button"
                        aria-pressed={elegido}
                        disabled={bloqueado}
                        onClick={() => alternar(h)}
                        className={cn(
                          "rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors",
                          elegido
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border text-foreground enabled:hover:border-primary",
                          bloqueado && "cursor-not-allowed opacity-50"
                        )}
                      >
                        <span className="block font-medium">
                          {hora12(h.inicio)} - {hora12(h.fin)}
                        </span>
                        <span className="block">
                          {h.libres === 0
                            ? "Lleno"
                            : `${h.libres} de ${h.cupo} libres`}
                        </span>
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      )}
      {aviso && (
        <p role="alert" className="text-xs text-orange-500">
          {aviso}
        </p>
      )}
    </div>
  );
}
