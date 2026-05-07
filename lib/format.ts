export function formatDate(value: Date | null | undefined) {
  if (!value) return "-";
  return new Date(value).toLocaleString("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function formatDateShort(value: Date | null | undefined) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("fr-FR");
}

export function getStatusLabel(status: string) {
  switch (status) {
    case "live": return "LIVE";
    case "scheduled": return "Programmé";
    case "completed": return "Terminé";
    case "postponed": return "Reporté";
    case "canceled": return "Annulé";
    default: return status;
  }
}

export function getStatusClass(status: string) {
  switch (status) {
    case "live": return "text-red-500";
    case "completed": return "text-green-600";
    case "scheduled": return "text-blue-600";
    case "postponed": return "text-orange-500";
    case "canceled": return "text-neutral-500";
    default: return "text-neutral-700";
  }
}
