import { CalendarDays, Clock, User } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { HorarioCoachPlan, Plan } from "@/api/PlanesApi";
import { DIAS_CLASE, hora12 } from "@/lib/disciplinas";

const DIA_POR_CLAVE: Record<string, number> = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
  sunday: 7,
};

const Hora = ({ inicio, fin }: { inicio: string; fin: string }) => (
  <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1 text-sm font-medium tabular-nums text-foreground">
    <Clock className="h-3.5 w-3.5 text-primary" aria-hidden />
    {hora12(inicio)} - {hora12(fin)}
  </span>
);

const FilaDia = ({
  dia,
  children,
}: {
  dia: string;
  children: React.ReactNode;
}) => (
  <div className="flex gap-3 py-2">
    <span className="w-20 shrink-0 pt-1 text-sm text-muted-foreground">
      {dia}
    </span>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);

function HorariosDeCoaches({ horarios }: { horarios: HorarioCoachPlan[] }) {
  const variasSucursales = new Set(horarios.map((h) => h.sucursal)).size > 1;

  // Un bloque por coach (y por sucursal, si el plan se da en más de una)
  const bloques = new Map<string, HorarioCoachPlan[]>();
  for (const h of horarios) {
    const clave = `${h.coachId}-${h.sucursal}`;
    bloques.set(clave, [...(bloques.get(clave) ?? []), h]);
  }

  return (
    <div className="space-y-3">
      {[...bloques].map(([clave, clases]) => (
        <section
          key={clave}
          className="rounded-xl border border-border bg-card p-4"
        >
          <h3 className="flex items-center gap-2 font-semibold text-foreground">
            <User className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            {clases[0].coach}
          </h3>
          {variasSucursales && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {clases[0].sucursal}
            </p>
          )}
          <div className="mt-2 divide-y divide-border/60">
            {DIAS_CLASE.map((dia) => {
              const delDia = clases.filter((h) => h.dia === dia.id);
              if (delDia.length === 0) return null;
              return (
                <FilaDia key={dia.id} dia={dia.nombre}>
                  {delDia.map((h) => (
                    <Hora key={h.id} inicio={h.inicio} fin={h.fin} />
                  ))}
                </FilaDia>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function HorarioGeneral({ plan }: { plan: Plan }) {
  if (!plan.hasTimeRange || !plan.startTime || !plan.endTime) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-sm text-foreground">
        <CalendarDays className="h-5 w-5 shrink-0 text-primary" aria-hidden />
        Este plan no tiene un horario fijo: puedes venir cualquier día, mientras
        el gimnasio esté abierto.
      </div>
    );
  }

  const dias = plan.specificDays.map((d) => DIA_POR_CLAVE[d]);
  const hora = <Hora inicio={plan.startTime} fin={plan.endTime} />;
  return (
    <div className="divide-y divide-border/60 rounded-xl border border-border bg-card px-4 py-2">
      {dias.length === 0 ? (
        <FilaDia dia="Todos los días">{hora}</FilaDia>
      ) : (
        DIAS_CLASE.filter((d) => dias.includes(d.id)).map((d) => (
          <FilaDia key={d.id} dia={d.nombre}>
            {hora}
          </FilaDia>
        ))
      )}
    </div>
  );
}

interface Props {
  plan: Plan | null;
  onClose: () => void;
}

export function HorariosPlanDialog({ plan, onClose }: Props) {
  const clases = plan?.clasesPorSemana;
  return (
    <Dialog open={!!plan} onOpenChange={(abierto) => !abierto && onClose()}>
      <DialogContent className="flex max-h-[85dvh] w-[calc(100%-2rem)] flex-col rounded-2xl p-5 sm:rounded-2xl sm:p-6">
        {plan && (
          <>
            <DialogHeader className="pr-8 text-left">
              <DialogTitle className="text-xl">{plan.nombre}</DialogTitle>
              <DialogDescription>
                {!clases
                  ? "Días y horas del plan"
                  : clases === 1
                    ? "Eliges 1 clase por semana con el coach que prefieras"
                    : `Eliges ${clases} clases por semana con el coach que prefieras`}
              </DialogDescription>
            </DialogHeader>
            <div className="-mr-2 min-h-0 overflow-y-auto pr-2">
              {plan.horariosCoach.length > 0 ? (
                <HorariosDeCoaches horarios={plan.horariosCoach} />
              ) : clases ? (
                <p className="rounded-xl border border-border bg-card p-4 text-sm text-foreground">
                  Los horarios de este plan todavía no están publicados. Consulta
                  en recepción.
                </p>
              ) : (
                <HorarioGeneral plan={plan} />
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
