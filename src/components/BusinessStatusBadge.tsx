import React from "react";
import { BusinessStatus } from "../types";

/**
 * Estado de un negocio con texto y colores semánticos (principio III): nunca colores de
 * categoría ni el azul de marca, que están reservados para rubros y acciones.
 */
const STYLES: Record<BusinessStatus, { label: string; className: string }> = {
  draft: { label: "Borrador", className: "bg-page text-ink-soft border-rule" },
  in_review: { label: "En revisión", className: "bg-gold-soft text-ink border-gold/40" },
  published: { label: "Publicado", className: "bg-good-soft text-good border-good/30" },
  paused: { label: "Pausado", className: "bg-page text-ink-soft border-rule" },
  suspended: { label: "Suspendido", className: "bg-danger-soft text-danger border-danger/30" },
};

export default function BusinessStatusBadge({ status }: { status: BusinessStatus }) {
  const style = STYLES[status] ?? STYLES.draft;
  return (
    <span
      className={`inline-flex items-center rounded-chip border px-2.5 py-0.5 text-[11px] font-semibold ${style.className}`}
      data-status={status}
    >
      {style.label}
    </span>
  );
}
