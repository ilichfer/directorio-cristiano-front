import React, { useCallback, useEffect, useState } from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import { categoryColorVar } from "../lib/categoryColor";
import { ModerationInboxItem, moderationService } from "../services/moderation";
import ChangeRequestReview from "./ChangeRequestReview";

interface ModerationInboxProps {
  /** Avisa a la app para recargar el directorio público tras una decisión. */
  onDecided: () => void;
}

const waitingText = (days: number) =>
  days === 0 ? "Enviada hoy" : days === 1 ? "Hace 1 día" : `Hace ${days} días`;

/** Bandeja del moderador: solicitudes pendientes, la más antigua primero (FR-016, SC-003). */
export default function ModerationInbox({ onDecided }: ModerationInboxProps) {
  const [items, setItems] = useState<ModerationInboxItem[] | null>(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(() => {
    setError("");
    moderationService.getInbox()
      .then((page) => setItems(page.content))
      .catch(() => setError("No pudimos cargar la bandeja. Intenta de nuevo en un momento."));
  }, []);

  useEffect(load, [load]);

  return (
    <div className="pb-16 pt-8 px-5 md:px-8 max-w-5xl mx-auto" id="moderation-inbox">
      {openId ? (
        <ChangeRequestReview
          requestId={openId}
          onBack={() => { setOpenId(null); load(); }}
          onDecided={() => { load(); onDecided(); }}
        />
      ) : (
        <>
          <div className="border-b border-rule pb-5 mb-6">
            <span className="text-xs text-ink-faint">Moderación</span>
            <h1 className="text-xl font-extrabold text-ink mt-0.5">Solicitudes pendientes</h1>
            <p className="text-[13px] text-ink-soft mt-0.5">
              Negocios nuevos y cambios a negocios publicados, de la más antigua a la más nueva.
            </p>
          </div>

          {error && (
            <div className="mb-5 bg-danger-soft text-danger rounded-xl border border-danger/30 px-4 py-3 flex items-center gap-2.5 text-[13px]">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {items === null && !error ? (
            <div className="flex justify-center py-16 text-ink-faint"><Loader2 className="w-5 h-5 animate-spin" /></div>
          ) : items && items.length === 0 ? (
            <p className="text-center py-16 px-6 bg-surface border border-dashed border-rule rounded-2xl text-[13px] text-ink-soft" id="inbox-empty">
              No hay solicitudes pendientes.
            </p>
          ) : items && (
            <ul className="divide-y divide-rule bg-surface border border-rule rounded-2xl overflow-hidden" id="inbox-list">
              {items.map((item) => (
                <li
                  key={item.id}
                  className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${item.overdue ? "bg-gold-soft" : ""}`}
                  data-overdue={item.overdue}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-ink truncate">{item.businessName}</span>
                      <span className="text-[11px] font-semibold text-ink-soft rounded-chip border border-rule bg-page px-2 py-0.5">
                        {item.type === "new_business" ? "Negocio nuevo" : "Edición"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[12px] text-ink-soft">
                      {item.category && (
                        <>
                          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: categoryColorVar(item.category) }} />
                          <span>{item.category}</span>
                          <span className="text-ink-faint">·</span>
                        </>
                      )}
                      <span>{item.ownerName}</span>
                      <span className="text-ink-faint">·</span>
                      <span className={item.overdue ? "font-semibold text-ink" : ""}>
                        {waitingText(item.daysWaiting)}{item.overdue ? " (3 días o más esperando)" : ""}
                      </span>
                    </div>
                    {item.ownRequest && (
                      <p className="text-[12px] text-ink-soft mt-1">No puedes revisar tu propio negocio.</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenId(item.id)}
                    className="border rounded-xl border-rule bg-surface text-ink font-medium text-[13px] py-2 px-4 hover:bg-page transition-colors shrink-0"
                  >
                    {item.ownRequest ? "Ver" : "Revisar"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
