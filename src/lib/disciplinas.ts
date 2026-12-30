// Clases con coach, horario y cupo propios. La clave es también el cargo del
// trabajador. En el back está la misma regla: src/utils/disciplinas.js
export const DISCIPLINAS = [
  "pilates",
  "hidrogimnasia",
  "hidroterapia",
  "natacion",
] as const;

export const disciplinaDeTipo = (nombreTipo?: string | null) => {
  const texto = (nombreTipo || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return DISCIPLINAS.find((d) => texto.includes(d)) ?? null;
};

export const nombreCargo = (cargo: string) =>
  cargo === "natacion"
    ? "Natación"
    : cargo.charAt(0).toUpperCase() + cargo.slice(1);

export const DIAS_CLASE = [
  { id: 1, nombre: "Lunes", corto: "Lun" },
  { id: 2, nombre: "Martes", corto: "Mar" },
  { id: 3, nombre: "Miércoles", corto: "Mié" },
  { id: 4, nombre: "Jueves", corto: "Jue" },
  { id: 5, nombre: "Viernes", corto: "Vie" },
  { id: 6, nombre: "Sábado", corto: "Sáb" },
  { id: 7, nombre: "Domingo", corto: "Dom" },
];

export const nombreDia = (dia: number) =>
  DIAS_CLASE.find((d) => d.id === dia)?.nombre ?? "";

// "19:00" → "7:00 PM"
export const hora12 = (hora: string) => {
  const [h, m] = hora.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
