import { useEffect, useState } from "react";
import { AlertCircle, Clock, Plus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TimePicker } from "@/components/ui/time-picker";
import { cn } from "@/lib/utils";
import { DIAS_CLASE, hora12, nombreCargo, nombreDia } from "@/lib/disciplinas";
import {
  getCoaches,
  type Coach,
  type HorarioCoach,
  type Sucursal,
} from "@/api/Servicesapi";

export interface ConfiguracionCoach {
  clasesPorSemana: number | string;
  cupoHorario: number | string;
  horariosCoach: HorarioCoach[];
}

interface Props {
  disciplina: string;
  valor: ConfiguracionCoach;
  onChange: (cambio: Partial<ConfiguracionCoach>) => void;
  /** Sucursales marcadas en el servicio */
  sucursales: Sucursal[];
}

const entero = (texto: string) =>
  texto === "" ? "" : Math.max(0, parseInt(texto) || 0);

// Lo que falta para poder guardar, o null
export const errorConfiguracionCoach = (
  v: ConfiguracionCoach,
  sucursales: string[]
): string | null => {
  if (!(Number(v.clasesPorSemana) >= 1)) {
    return "Indique cuántas clases por semana incluye el servicio";
  }
  if (!(Number(v.cupoHorario) >= 1)) {
    return "Indique el cupo de personas por horario";
  }
  if (v.horariosCoach.length === 0) {
    return "Agregue al menos un horario de coach";
  }
  if (v.horariosCoach.some((h) => !sucursales.includes(h.sucursalId))) {
    return "Hay horarios en una sucursal que no está marcada en el servicio";
  }
  return null;
};

export function HorariosCoachEditor({
  disciplina,
  valor,
  onChange,
  sucursales,
}: Props) {
  const [coaches, setCoaches] = useState<Coach[] | null>(null);
  const [coachId, setCoachId] = useState("");
  const [sucursalElegida, setSucursalElegida] = useState("");
  const [dias, setDias] = useState<number[]>([]);
  const [inicio, setInicio] = useState("08:00");
  const [fin, setFin] = useState("09:00");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    getCoaches()
      .then(setCoaches)
      .catch(() => {
        setCoaches([]);
        setAviso("No se pudo cargar la lista de coaches. Vuelva a abrir el servicio.");
      });
  }, []);

  const { horariosCoach: horarios } = valor;
  const sucursalId =
    sucursales.length === 1 ? String(sucursales[0].id) : sucursalElegida;
  const propios = (coaches || []).filter((c) => c.disciplina === disciplina);
  const otros = (coaches || []).filter((c) => c.disciplina !== disciplina);
  const clases = Number(valor.clasesPorSemana);

  const agregar = () => {
    const coach = coaches?.find((c) => String(c.id) === coachId);
    if (!coach) return setAviso("Seleccione un coach");
    if (!sucursales.some((s) => String(s.id) === sucursalId)) {
      return setAviso("Seleccione la sucursal del horario");
    }
    if (dias.length === 0) return setAviso("Marque al menos un día");
    if (inicio >= fin) {
      return setAviso("La hora de inicio debe ser menor a la hora de fin");
    }
    const cruce = horarios.find(
      (h) =>
        h.coachId === coach.id &&
        dias.includes(h.dia) &&
        h.inicio < fin &&
        inicio < h.fin
    );
    if (cruce) {
      return setAviso(
        `${coach.nombre} ya tiene clase el ${nombreDia(cruce.dia).toLowerCase()} de ${hora12(cruce.inicio)} a ${hora12(cruce.fin)}`
      );
    }
    setAviso("");
    onChange({
      horariosCoach: [
        ...horarios,
        ...dias.map((dia) => ({
          coachId: coach.id,
          coach: coach.nombre,
          sucursalId,
          dia,
          inicio,
          fin,
        })),
      ],
    });
  };

  const cambiarCoach = (de: number, a: string) => {
    const nuevo = coaches?.find((c) => String(c.id) === a);
    if (!nuevo) return;
    const suyos = horarios.filter((h) => h.coachId === nuevo.id);
    const cruza = horarios.some(
      (h) =>
        h.coachId === de &&
        suyos.some(
          (s) => s.dia === h.dia && s.inicio < h.fin && h.inicio < s.fin
        )
    );
    if (cruza) {
      return setAviso(
        `${nuevo.nombre} ya tiene clases que se cruzan con esos horarios`
      );
    }
    setAviso("");
    onChange({
      horariosCoach: horarios.map((h) =>
        h.coachId === de
          ? { ...h, coachId: nuevo.id, coach: nuevo.nombre, coachActivo: true }
          : h
      ),
    });
  };

  const opcionesCoach = (excepto?: number) => (
    <SelectContent>
      {[
        { titulo: nombreCargo(disciplina), lista: propios },
        { titulo: "Otras disciplinas", lista: otros },
      ].map(({ titulo, lista }) => {
        const visibles = lista.filter((c) => c.id !== excepto);
        return (
          visibles.length > 0 && (
            <SelectGroup key={titulo}>
              <SelectLabel>{titulo}</SelectLabel>
              {visibles.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {c.nombre}
                </SelectItem>
              ))}
            </SelectGroup>
          )
        );
      })}
    </SelectContent>
  );

  const idsCoach = [...new Set(horarios.map((h) => h.coachId))];

  return (
    <div className="space-y-4 rounded-lg border border-primary/40 p-3">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Users className="h-4 w-4 text-primary" />
          Horarios por coach
        </h3>
        <p className="text-xs text-muted-foreground">
          Al inscribir, el cliente elige un coach y sus horarios.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="clasesPorSemana">
            Clases por semana <span className="text-red-500">*</span>
          </Label>
          <Input
            id="clasesPorSemana"
            type="number"
            min="1"
            value={valor.clasesPorSemana}
            onChange={(e) => onChange({ clasesPorSemana: entero(e.target.value) })}
            placeholder="Ej: 2"
          />
          <p className="text-xs text-muted-foreground">
            Cuántos horarios elige cada cliente
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="cupoHorario">
            Cupo por horario <span className="text-red-500">*</span>
          </Label>
          <Input
            id="cupoHorario"
            type="number"
            min="1"
            value={valor.cupoHorario}
            onChange={(e) => onChange({ cupoHorario: entero(e.target.value) })}
            placeholder="Ej: 4"
          />
          <p className="text-xs text-muted-foreground">
            Máximo de personas en cada horario
          </p>
        </div>
      </div>

      {coaches?.length === 0 && !aviso ? (
        <p className="rounded-md bg-muted/40 p-3 text-sm">
          Todavía no hay coaches. Regístrelos en Gestión de Trabajadores con el
          cargo {nombreCargo(disciplina)}.
        </p>
      ) : sucursales.length === 0 ? (
        <p className="rounded-md bg-muted/40 p-3 text-sm">
          Marque primero la sucursal del servicio.
        </p>
      ) : (
        <div className="space-y-3 rounded-md bg-muted/30 p-3">
          <div
            className={cn(
              "grid grid-cols-1 gap-3",
              sucursales.length > 1 && "sm:grid-cols-2"
            )}
          >
            <div className="space-y-1.5">
              <Label>Coach</Label>
              <Select value={coachId} onValueChange={setCoachId}>
                <SelectTrigger aria-label="Coach">
                  <SelectValue
                    placeholder={coaches ? "Seleccionar coach" : "Cargando..."}
                  />
                </SelectTrigger>
                {opcionesCoach()}
              </Select>
            </div>
            {sucursales.length > 1 && (
              <div className="space-y-1.5">
                <Label>Sucursal</Label>
                <Select value={sucursalElegida} onValueChange={setSucursalElegida}>
                  <SelectTrigger aria-label="Sucursal del horario">
                    <SelectValue placeholder="Seleccionar sucursal" />
                  </SelectTrigger>
                  <SelectContent>
                    {sucursales.map((s) => (
                      <SelectItem key={s.id} value={String(s.id)}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Días</Label>
            <div className="flex flex-wrap gap-1.5">
              {DIAS_CLASE.map((d) => {
                const marcado = dias.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={marcado}
                    aria-label={d.nombre}
                    onClick={() =>
                      setDias((prev) =>
                        marcado
                          ? prev.filter((x) => x !== d.id)
                          : [...prev, d.id].sort()
                      )
                    }
                    className={cn(
                      "h-9 min-w-11 rounded-md border px-2 text-sm transition-colors",
                      marcado
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border hover:border-primary"
                    )}
                  >
                    {d.corto}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Desde</Label>
              <TimePicker value={inicio} onChange={setInicio} />
            </div>
            <div className="space-y-1.5">
              <Label>Hasta</Label>
              <TimePicker value={fin} onChange={setFin} align="right" />
            </div>
          </div>

          <Button type="button" variant="outline" className="w-full" onClick={agregar}>
            <Plus className="mr-1 h-4 w-4" />
            Agregar horario
          </Button>
        </div>
      )}

      {aviso && (
        <p role="alert" className="flex items-start gap-1.5 text-sm text-red-500">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {aviso}
        </p>
      )}

      {idsCoach.map((id) => {
        const suyos = horarios.filter((h) => h.coachId === id);
        return (
          <div key={id} className="space-y-2 rounded-md border border-border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium">
                {suyos[0].coach}
                {suyos[0].coachActivo === false && (
                  <span className="ml-1 text-xs text-red-500">(inactivo)</span>
                )}
              </span>
              <Select value="" onValueChange={(v) => cambiarCoach(id, v)}>
                <SelectTrigger
                  className="h-8 w-auto gap-1 text-xs"
                  aria-label={`Pasar los horarios de ${suyos[0].coach} a otro coach`}
                >
                  <SelectValue placeholder="Pasar a otro coach" />
                </SelectTrigger>
                {opcionesCoach(id)}
              </Select>
            </div>
            {sucursales
              .map((s) => String(s.id))
              .concat(
                [...new Set(suyos.map((h) => h.sucursalId))].filter(
                  (x) => !sucursales.some((s) => String(s.id) === x)
                )
              )
              .map((suc) => {
                const enSucursal = suyos.filter((h) => h.sucursalId === suc);
                if (enSucursal.length === 0) return null;
                const nombre = sucursales.find((s) => String(s.id) === suc)?.name;
                return (
                  <div key={suc} className="space-y-1.5">
                    {(sucursales.length > 1 || !nombre) && (
                      <p
                        className={cn(
                          "text-xs font-medium",
                          nombre ? "text-muted-foreground" : "text-red-500"
                        )}
                      >
                        {nombre || "Sucursal no marcada en el servicio"}
                      </p>
                    )}
                    {DIAS_CLASE.filter((d) =>
                      enSucursal.some((h) => h.dia === d.id)
                    ).map((d) => (
                      <div key={d.id} className="flex items-start gap-2">
                        <span className="w-20 shrink-0 pt-1 text-xs text-muted-foreground">
                          {d.nombre}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {enSucursal
                            .filter((h) => h.dia === d.id)
                            .sort((a, b) => a.inicio.localeCompare(b.inicio))
                            .map((h) => (
                              <span
                                key={h.inicio}
                                className="inline-flex items-center gap-1 whitespace-nowrap rounded-md bg-muted px-2 py-1 text-xs"
                              >
                                <Clock className="h-3 w-3 text-primary" />
                                {hora12(h.inicio)} - {hora12(h.fin)}
                                {h.inscritos ? (
                                  <span
                                    className="text-muted-foreground"
                                    title="Con clientes inscritos no se puede quitar"
                                  >
                                    · {h.inscritos}{" "}
                                    {h.inscritos === 1 ? "inscrito" : "inscritos"}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    aria-label={`Quitar ${d.nombre} ${hora12(h.inicio)}`}
                                    onClick={() =>
                                      onChange({
                                        horariosCoach: horarios.filter((x) => x !== h),
                                      })
                                    }
                                    className="-mr-1 rounded p-1 hover:text-red-500"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                )}
                              </span>
                            ))}
                        </div>
                      </div>
                    ))}
                    {clases > enSucursal.length && (
                      <p className="text-xs text-orange-500">
                        Tiene {enSucursal.length}{" "}
                        {enSucursal.length === 1 ? "horario" : "horarios"} y el plan
                        pide {clases}: no se podrá elegir hasta agregar más.
                      </p>
                    )}
                  </div>
                );
              })}
          </div>
        );
      })}
    </div>
  );
}
