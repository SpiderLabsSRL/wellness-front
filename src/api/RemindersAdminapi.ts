// src/api/RemindersAdminapi.ts
// Recordatorios por WhatsApp: bienvenida y vencimiento.
// El token lo agrega setupAxios.
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export type TipoRecordatorio = "bienvenida" | "vencimiento";

interface RecordatorioBase {
  id: string;
  inscripcionId: number;
  personaId: number;
  nombre: string;
  telefono: string;
  servicio: string;
  mensaje: string;
}

export interface NewMember extends RecordatorioBase {
  fechaRegistro: string;
}

export interface ExpiringMember extends RecordatorioBase {
  fechaVencimiento: string;
  diasRestantes: number;
}

const mensajeDeError = (error: any, porDefecto: string) =>
  error?.response?.data?.message ||
  (error?.request && !error?.response
    ? "No se recibió respuesta del servidor"
    : porDefecto);

export const getNewMembers = async (sucursalId: number): Promise<NewMember[]> => {
  try {
    const { data } = await axios.get(`${API_URL}/reminders/new-members/${sucursalId}`);
    return data;
  } catch (error) {
    throw new Error(mensajeDeError(error, "Error al obtener nuevos miembros"));
  }
};

export const getExpiringMembers = async (
  sucursalId: number
): Promise<ExpiringMember[]> => {
  try {
    const { data } = await axios.get(
      `${API_URL}/reminders/expiring-members/${sucursalId}`
    );
    return data;
  } catch (error) {
    throw new Error(
      mensajeDeError(error, "Error al obtener membresías próximas a vencer")
    );
  }
};

/** Registra el envío: la persona deja de aparecer en la lista. */
export const marcarRecordatorioEnviado = async (
  sucursalId: number,
  inscripcionId: number,
  tipo: TipoRecordatorio
): Promise<void> => {
  try {
    await axios.post(`${API_URL}/reminders/${sucursalId}/sent`, {
      inscripcionId,
      tipo,
    });
  } catch (error) {
    throw new Error(mensajeDeError(error, "No se pudo registrar el envío"));
  }
};

/** Número para WhatsApp: los celulares de Bolivia (8 dígitos) llevan el 591. */
export const telefonoWhatsApp = (telefono: string): string => {
  const digitos = (telefono || "").replace(/\D/g, "");
  return digitos.length === 8 ? `591${digitos}` : digitos;
};

/** Abre WhatsApp con el mensaje listo para enviar. */
export const abrirWhatsApp = (telefono: string, mensaje: string): void => {
  const url = `https://wa.me/${telefonoWhatsApp(telefono)}?text=${encodeURIComponent(
    mensaje
  )}`;
  window.open(url, "_blank", "noopener,noreferrer");
};
