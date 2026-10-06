import React, { useCallback, useEffect, useState } from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import { categoryColorVar } from "../lib/categoryColor";
import { ModeratedBusinessItem, ModerationInboxItem, moderationService } from "../services/moderation";
import ChangeRequestReview from "./ChangeRequestReview";

interface ModerationInboxProps {
  /** Avisa a la app para recargar el directorio público tras una decisión. */
  onDecided: () => void;
}

const waitingText = (days: number) =>
  days === 0 ? "Enviada hoy" : days === 1 ? "Hace 1 día" : `Hace ${days} días`;

type Tab = "pending" | "suspended";

/**
 * Bandeja del moderador: solicitudes pendientes, la más antigua primero (FR-016, SC-003), y
 * negocios suspendidos para reactivarlos (US5).
 */
export default function ModerationInbox({ onDecided }: ModerationInboxProps) {
  const [tab, setTab] = useState<Tab>("pending");
  const [items, setItems] = useState<ModerationInboxItem[] | null>(null);
  const [suspended, setSuspended] = useState<ModeratedBusinessItem[] | null>(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [reactivating, setReactivating] = useState<string | null>(null);

  const load = useCallback(() => {
    setError("");
    moderationService.getInbox()
      .then((page) => setItems(page.content))
      .catch(() => setError("No pudimos cargar la bandeja. Intenta de nuevo en un momento."));
    moderationService.listBusinesses("suspended")
      .then((page) => setSuspended(page.content))
      .catch(() => setError("No pudimos cargar la bandeja. Intenta de nuevo en un momento."));
  }, []);

  const reactivate = async (businessId: string) => {
    setReactivating(businessId);
    setError("");
    try {
      await moderationService.reactivate(businessId);
      setSuspended((prev) => (prev ?? []).filter((b) => b.businessId !== businessId));
      onDecided();
    } catch (err: any) {
      setError(err?.response?.data?.error || "No se pudo reactivar el negocio. Intenta de nuevo.");
    } finally {
      setReactivating(null);
    }
  };

  const tabs: { id: Tab; label: string; count: number | null }[] = [
    { id: "pending", label: "Pendientes", count: items?.length ?? null },
    { id: "suspended", label: "Suspendidos", count: suspended?.length ?? null },
  ];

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
            <h1 className="text-xl font-extrabold text-ink mt-0.5">
              {tab === "pending" ? "Solicitudes pendientes" : "Negocios suspendidos"}
            </h1>
            <p className="text-[13px] text-ink-soft mt-0.5">
              {tab === "pending"
                ? "Negocios nuevos y cambios a negocios publicados, de la más antigua a la más nueva."
                : "No se muestran en el directorio. Al reactivarlos vuelven con su última versión aprobada y sus testimonios."}
            </p>
            <div className="flex gap-1.5 mt-4" role="tablist" id="inbox-tabs">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`rounded-chip border text-[13px] font-medium py-1.5 px-3.5 transition-colors ${
                    tab === t.id ? "bg-ink text-white border-ink" : "bg-surface text-ink border-rule hover:bg-page"
                  }`}
                  id={`inbox-tab-${t.id}`}
                >
                  {t.label}{t.count !== null ? ` (${t.count})` : ""}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="mb-5 bg-danger-soft text-danger rounded-xl border border-danger/30 px-4 py-3 flex items-center gap-2.5 text-[13px]">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {tab === "suspended" ? (
            suspended === null && !error ? (
              <div className="flex justify-center py-16 text-ink-faint"><Loader2 className="w-5 h-5 animate-spin" /></div>
            ) : suspended && suspended.length === 0 ? (
              <p className="text-center py-16 px-6 bg-surface border border-dashed border-rule rounded-2xl text-[13px] text-ink-soft" id="suspended-empty">
                No hay negocios suspendidos.
              </p>
            ) : suspended && (
              <ul className="divide-y divide-rule bg-surface border border-rule rounded-2xl overflow-hidden" id="suspended-list">
                {suspended.map((b) => (
                  <li key={b.businessId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-sm font-bold text-ink truncate block">{b.businessName}</span>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[12px] text-ink-soft">
                        {b.category && (
                          <>
                            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: categoryColorVar(b.category) }} />
                            <span>{b.category}</span>
                            <span className="text-ink-faint">·</span>
                          </>
                        )}
                        <span>{b.ownerName}</span>
                      </div>
                      {b.suspensionReason && (
                        <p className="text-[12px] text-danger mt-1">Suspendido: {b.suspensionReason}</p>
                      )}
                      {b.ownBusiness && (
                        <p className="text-[12px] text-ink-soft mt-1">No puedes reactivar tu propio negocio.</p>
                      )}
                    </div>
                    {!b.ownBusiness && (
                      <button
                        type="button"
                        disabled={reactivating === b.businessId}
                        onClick={() => reactivate(b.businessId)}
                        className="border rounded-xl border-rule bg-surface text-ink font-medium text-[13px] py-2 px-4 hover:bg-page transition-colors shrink-0 disabled:opacity-50"
                      >
                        {reactivating === b.businessId ? "Reactivando…" : "Reactivar"}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )
          ) : items === null && !error ? (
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
