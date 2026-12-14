import React from "react";
import { Check } from "lucide-react";
import { ServiceRequestStatus } from "../types";

/** Estado de una solicitud con texto y colores semánticos (principio III), como BusinessStatusBadge. */
const STYLES: Record<ServiceRequestStatus, { label: string; className: string }> = {
  new: { label: "Nueva", className: "bg-gold-soft text-ink border-gold/40" },
  accepted: { label: "Aceptada", className: "bg-brand-soft text-brand border-brand/30" },
  completed: { label: "Completada", className: "bg-good-soft text-good border-good/30" },
  rejected: { label: "Rechazada", className: "bg-danger-soft text-danger border-danger/30" },
  cancelled: { label: "Cancelada", className: "bg-page text-ink-soft border-rule" },
};

export function statusLabel(status: ServiceRequestStatus): string {
  return STYLES[status].label;
}

export default function ServiceRequestStatusBadge({ status }: { status: ServiceRequestStatus }) {
  const style = STYLES[status] ?? STYLES.new;
  return (
    <span className={`inline-flex items-center rounded-chip border px-2.5 py-0.5 text-[11px] font-semibold ${style.className}`}
      data-status={status}>
      {style.label}
    </span>
  );
}

const STEPS = ["Enviada", "Aceptada", "Completada"] as const;

/**
 * Recorrido de la solicitud. Es una secuencia real (nueva → aceptada → completada), por eso se
 * muestra como pasos; rechazada y cancelada cortan el recorrido y se dicen con texto.
 */
export function RequestProgress({ status }: { status: ServiceRequestStatus }) {
  if (status === "rejected" || status === "cancelled") {
    return null;
  }
  const reached = status === "new" ? 0 : status === "accepted" ? 1 : 2;
  return (
    <ol className="flex items-center gap-0 w-full max-w-sm" aria-label={`Estado: ${statusLabel(status)}`}>
      {STEPS.map((step, i) => {
        const done = i <= reached;
        const current = i === reached;
        return (
          <li key={step} className={`flex items-center ${i < STEPS.length - 1 ? "flex-1" : ""}`}>
            <span className="flex flex-col items-center gap-1 shrink-0">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border-2 transition-colors ${
                  done ? "bg-good border-good text-white" : "bg-surface border-rule text-ink-faint"
                } ${current && status !== "completed" ? "ring-4 ring-good/15" : ""}`}
              >
                {done ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : i + 1}
              </span>
              <span className={`text-[11px] ${done ? "text-ink font-semibold" : "text-ink-faint"}`}>{step}</span>
            </span>
            {i < STEPS.length - 1 && (
              <span className={`h-0.5 flex-1 mx-1.5 -mt-5 rounded-full ${i < reached ? "bg-good" : "bg-rule"}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
