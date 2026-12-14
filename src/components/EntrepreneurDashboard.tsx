import React, { useEffect, useState } from "react";
import { CheckCircle, Loader2, Plus, ShieldAlert } from "lucide-react";
import { User } from "../types";
import { businessService, OwnerBusinessResponse } from "../services/businesses";
import { categoryColorVar } from "../lib/categoryColor";
import BusinessEditor from "./BusinessEditor";
import BusinessStatusBadge from "./BusinessStatusBadge";
import BusinessRequestsInbox from "./BusinessRequestsInbox";

interface DashboardProps {
  currentUser: User;
  onClose: () => void;
  /** Avisa a la app para recargar el directorio público (p. ej. tras un cambio de precio). */
  onBusinessesChanged: () => void;
}

/** "Mi negocio": todos los negocios del emprendedor con su estado de moderación (FR-015, FR-022). */
export default function EntrepreneurDashboard({ currentUser, onClose, onBusinessesChanged }: DashboardProps) {
  const [mine, setMine] = useState<OwnerBusinessResponse[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [flash, setFlash] = useState("");
  // Tienda cuya bandeja de pedidos está abierta (specs/003).
  const [inboxId, setInboxId] = useState<string | null>(null);

  const reloadMine = () => businessService.getMine().then(setMine).catch(() => undefined);

  useEffect(() => {
    businessService.getMine()
      .then((list) => {
        setMine(list);
        if (list.length === 0) setEditing("new");
      })
      .catch(() => setLoadError("No pudimos cargar tus negocios. Intenta de nuevo en un momento."));
  }, []);

  const handleSaved = (saved: OwnerBusinessResponse, message: string) => {
    setMine((prev) => {
      const list = prev ?? [];
      return list.some((b) => b.id === saved.id)
        ? list.map((b) => (b.id === saved.id ? saved : b))
        : [...list, saved];
    });
    setEditing(saved.id);
    setFlash(message);
    onBusinessesChanged();
  };

  const openEditor = (id: string | "new" | null) => {
    setFlash("");
    setEditing(id);
  };

  if (loadError) {
    return (
      <div className="max-w-5xl mx-auto px-5 md:px-8 pt-8">
        <div className="bg-danger-soft text-danger rounded-xl border border-danger/30 px-4 py-3 flex items-center gap-2.5 text-[13px]">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      </div>
    );
  }

  if (mine === null) {
    return (
      <div className="flex justify-center py-20 text-ink-faint" id="dashboard-loading">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  const inboxBusiness = inboxId ? mine.find((b) => b.id === inboxId) : null;
  if (inboxBusiness) {
    return (
      <BusinessRequestsInbox
        businessId={inboxBusiness.id}
        businessName={inboxBusiness.name}
        businessStatus={inboxBusiness.status}
        onBack={() => { setInboxId(null); reloadMine(); }}
        onChanged={reloadMine}
      />
    );
  }

  if (editing !== null) {
    const business = editing === "new" ? null : mine.find((b) => b.id === editing) ?? null;
    return (
      <>
        {flash && (
          <div className="max-w-5xl mx-auto px-5 md:px-8 pt-6">
            <div className="bg-good-soft text-good rounded-xl border border-good/30 px-4 py-3 flex items-center gap-2.5 text-[13px]" id="dashboard-flash">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>{flash}</span>
            </div>
          </div>
        )}
        <BusinessEditor
          key={business?.id ?? "new"}
          currentUser={currentUser}
          business={business}
          onSaved={handleSaved}
          onBack={() => (mine.length === 0 ? onClose() : openEditor(null))}
        />
      </>
    );
  }

  return (
    <div className="pb-16 pt-8 px-5 md:px-8 max-w-5xl mx-auto" id="my-businesses">
      <div className="border-b border-rule pb-5 mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs text-ink-faint">Panel de emprendedor</span>
          <h1 className="text-xl font-extrabold text-ink mt-0.5">Mis negocios</h1>
          <p className="text-[13px] text-ink-soft mt-0.5">
            Cada negocio pasa por la revisión de un moderador antes de aparecer en el directorio.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openEditor("new")}
          className="bg-brand hover:bg-brand-hover text-white rounded-xl font-medium text-[13px] py-2.5 px-4 flex items-center gap-1.5 transition-colors shrink-0"
          id="new-business"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nuevo negocio</span>
        </button>
      </div>

      <ul className="divide-y divide-rule bg-surface border border-rule rounded-2xl" id="my-businesses-list">
        {mine.map((b) => (
          <li key={b.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-ink truncate">{b.name}</span>
                <BusinessStatusBadge status={b.status} />
              </div>
              <div className="flex items-center gap-1.5 mt-1 text-[12px] text-ink-soft">
                {b.category && (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: categoryColorVar(b.category) }} />
                    <span>{b.category}</span>
                  </>
                )}
                {b.zone && <span className="text-ink-faint">· {b.zone}</span>}
              </div>
              {b.pendingRequest?.type === "update" && (
                <p className="text-[12px] text-ink-soft mt-1">Tiene cambios en revisión.</p>
              )}
              {b.lastRejection && (
                <p className="text-[12px] text-danger mt-1">No aprobado: {b.lastRejection.reason}</p>
              )}
              {b.status === "suspended" && b.suspensionReason && (
                <p className="text-[12px] text-danger mt-1">Suspendido: {b.suspensionReason}</p>
              )}
            </div>
            <div className="flex gap-2 shrink-0">
              {b.status !== "draft" && b.status !== "in_review" && (
                <button
                  type="button"
                  onClick={() => setInboxId(b.id)}
                  className={`rounded-xl font-semibold text-[13px] py-2 px-4 flex items-center gap-2 transition-colors ${
                    b.newRequestsCount > 0
                      ? "bg-gold-soft border border-gold/50 text-ink hover:border-gold"
                      : "border border-rule text-ink hover:bg-page"
                  }`}
                  id={`requests-${b.id}`}
                >
                  Pedidos
                  {b.newRequestsCount > 0 && (
                    <span className="min-w-5 h-5 px-1.5 rounded-full bg-gold text-ink text-[11px] font-extrabold flex items-center justify-center"
                      aria-label={`${b.newRequestsCount} nuevos`}>
                      {b.newRequestsCount}
                    </span>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => openEditor(b.id)}
                className="border rounded-xl border-rule text-ink font-medium text-[13px] py-2 px-4 hover:bg-page transition-colors"
              >
                {b.status === "suspended" ? "Ver" : "Editar"}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6">
        <button type="button" onClick={onClose} className="text-[13px] text-ink-soft hover:text-ink underline underline-offset-2">
          Volver al directorio
        </button>
      </div>
    </div>
  );
}
