// src/pages/admin/RemindersAdmin.tsx
// Recordatorios por WhatsApp: bienvenida a los nuevos y aviso de vencimiento.
// Al enviar, el recordatorio queda registrado y la persona sale de la lista.
import { useCallback, useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  CalendarClock,
  Edit,
  Loader2,
  PartyPopper,
  Phone,
  RefreshCw,
  Send,
} from "lucide-react";
import {
  abrirWhatsApp,
  getExpiringMembers,
  getNewMembers,
  marcarRecordatorioEnviado,
  type ExpiringMember,
  type NewMember,
  type TipoRecordatorio,
} from "@/api/RemindersAdminapi";
import { useUser } from "@/contexts/UserContext";

type Recordatorio = NewMember | ExpiringMember;

export function RemindersAdmin() {
  const { user } = useUser();
  const sucursalId = user?.idsucursal ? Number(user.idsucursal) : null;
  const { toast } = useToast();

  const [newMembers, setNewMembers] = useState<NewMember[]>([]);
  const [expiringMembers, setExpiringMembers] = useState<ExpiringMember[]>([]);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState<string | null>(null);

  const [editando, setEditando] = useState<{
    item: Recordatorio;
    tipo: TipoRecordatorio;
  } | null>(null);
  const [textoEditado, setTextoEditado] = useState("");

  const cargar = useCallback(async () => {
    if (!sucursalId) return;
    setCargando(true);
    try {
      const [nuevos, porVencer] = await Promise.all([
        getNewMembers(sucursalId),
        getExpiringMembers(sucursalId),
      ]);
      setNewMembers(nuevos);
      setExpiringMembers(porVencer);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "No se pudieron cargar los recordatorios",
        variant: "destructive",
      });
    } finally {
      setCargando(false);
    }
  }, [sucursalId, toast]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const abrirEditor = (item: Recordatorio, tipo: TipoRecordatorio) => {
    setEditando({ item, tipo });
    setTextoEditado(item.mensaje);
  };

  const guardarMensaje = () => {
    if (!editando) return;
    const mensaje = textoEditado.trim();
    if (!mensaje) {
      toast({
        title: "Error",
        description: "El mensaje no puede estar vacío",
        variant: "destructive",
      });
      return;
    }
    const cambiar = <T extends Recordatorio>(lista: T[]) =>
      lista.map((m) => (m.id === editando.item.id ? { ...m, mensaje } : m));
    if (editando.tipo === "bienvenida") setNewMembers(cambiar);
    else setExpiringMembers(cambiar);
    setEditando(null);
  };

  const enviar = async (item: Recordatorio, tipo: TipoRecordatorio) => {
    if (!sucursalId) return;
    if (!item.telefono) {
      toast({
        title: "Sin teléfono",
        description: `${item.nombre} no tiene un número registrado`,
        variant: "destructive",
      });
      return;
    }
    // Se abre WhatsApp en el mismo clic (si no, el navegador lo bloquea)
    abrirWhatsApp(item.telefono, item.mensaje);
    setEnviando(item.id);
    try {
      await marcarRecordatorioEnviado(sucursalId, item.inscripcionId, tipo);
      if (tipo === "bienvenida") {
        setNewMembers((l) => l.filter((m) => m.id !== item.id));
      } else {
        setExpiringMembers((l) => l.filter((m) => m.id !== item.id));
      }
      toast({
        title: "Recordatorio enviado",
        description: `${item.nombre} ya no aparecerá en esta lista`,
        variant: "success",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setEnviando(null);
    }
  };

  const Fila = ({
    item,
    tipo,
    detalle,
  }: {
    item: Recordatorio;
    tipo: TipoRecordatorio;
    detalle: React.ReactNode;
  }) => (
    <div className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <p className="font-medium">{item.nombre}</p>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Phone className="h-3.5 w-3.5" />
          {item.telefono || "Sin teléfono"}
          <span className="mx-1">·</span>
          {item.servicio}
        </p>
        {detalle}
      </div>
      <div className="flex flex-shrink-0 gap-2">
        <Button variant="outline" size="sm" onClick={() => abrirEditor(item, tipo)}>
          <Edit className="mr-1 h-4 w-4" />
          Editar mensaje
        </Button>
        <Button
          size="sm"
          onClick={() => enviar(item, tipo)}
          disabled={enviando === item.id || !item.telefono}
        >
          {enviando === item.id ? (
            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
          ) : (
            <Send className="mr-1 h-4 w-4" />
          )}
          Enviar
        </Button>
      </div>
    </div>
  );

  const Vacio = ({ texto }: { texto: string }) => (
    <div className="p-8 text-center text-muted-foreground">{texto}</div>
  );

  const Cargando = () => (
    <div className="flex items-center justify-center p-8">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <span className="ml-2">Cargando...</span>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary">Recordatorios WhatsApp</h1>
          <p className="text-muted-foreground">
            Mensajes de bienvenida y avisos de vencimiento. Lo que ya enviaste
            no vuelve a aparecer.
          </p>
        </div>
        <Button onClick={cargar} variant="outline" disabled={cargando}>
          {cargando ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          Actualizar
        </Button>
      </div>

      <Tabs defaultValue="bienvenida" className="space-y-4">
        <TabsList>
          <TabsTrigger value="bienvenida" className="gap-2">
            <PartyPopper className="h-4 w-4" />
            Bienvenida
            {newMembers.length > 0 && (
              <Badge variant="secondary">{newMembers.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="vencimiento" className="gap-2">
            <CalendarClock className="h-4 w-4" />
            Vencimiento
            {expiringMembers.length > 0 && (
              <Badge variant="secondary">{expiringMembers.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="bienvenida">
          <Card>
            <CardHeader>
              <CardTitle>Nuevos miembros</CardTitle>
              <CardDescription>
                Personas que se inscribieron por primera vez en los últimos 3 días
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {cargando ? (
                <Cargando />
              ) : newMembers.length === 0 ? (
                <Vacio texto="No hay bienvenidas pendientes." />
              ) : (
                newMembers.map((m) => (
                  <Fila
                    key={m.id}
                    item={m}
                    tipo="bienvenida"
                    detalle={
                      <p className="text-sm text-muted-foreground">
                        Inscrito el {m.fechaRegistro}
                      </p>
                    }
                  />
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="vencimiento">
          <Card>
            <CardHeader>
              <CardTitle>Membresías por vencer</CardTitle>
              <CardDescription>
                Vencen en los próximos 3 días y todavía no se renovaron
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {cargando ? (
                <Cargando />
              ) : expiringMembers.length === 0 ? (
                <Vacio texto="No hay avisos de vencimiento pendientes." />
              ) : (
                expiringMembers.map((m) => (
                  <Fila
                    key={m.id}
                    item={m}
                    tipo="vencimiento"
                    detalle={
                      <p className="text-sm text-muted-foreground">
                        Vence el {m.fechaVencimiento} ·{" "}
                        <span
                          className={
                            m.diasRestantes <= 1
                              ? "font-medium text-destructive"
                              : "font-medium text-warning"
                          }
                        >
                          {m.diasRestantes === 0
                            ? "vence hoy"
                            : m.diasRestantes === 1
                              ? "falta 1 día"
                              : `faltan ${m.diasRestantes} días`}
                        </span>
                      </p>
                    }
                  />
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!editando} onOpenChange={(o) => !o && setEditando(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar mensaje</DialogTitle>
            <DialogDescription>
              Personaliza el mensaje antes de enviarlo a {editando?.item.nombre}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 py-2">
            <Label htmlFor="mensaje-recordatorio">Mensaje</Label>
            <Textarea
              id="mensaje-recordatorio"
              value={textoEditado}
              onChange={(e) => setTextoEditado(e.target.value)}
              rows={5}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button onClick={guardarMensaje}>Guardar mensaje</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
