import React, { useEffect, useState } from "react";
import { CheckCircle, Loader2, ShieldAlert } from "lucide-react";
import {
  ChangeRequestDetail, FieldChange, ModerationEvent, StaleRequestError, moderationService,
} from "../services/moderation";

interface ChangeRequestReviewProps {
  requestId: string;
  onBack: () => void;
  /** Se llama tras aprobar o rechazar, para refrescar la bandeja. */
  onDecided: () => void;
}

const DATE_FORMAT = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
const formatDate = (iso?: string | null) => (iso ? DATE_FORMAT.format(new Date(iso)) : "");

const ACTION_LABELS: Record<ModerationEvent["action"], string> = {
  submitted: "Envió a revisión",
  resubmitted: "Actualizó la solicitud",
  approved: "Aprobó",
  rejected: "Rechazó",
  cancelled: "Canceló la solicitud",
  suspended: "Suspendió el negocio",
  reactivated: "Reactivó el negocio",
  paused: "Pausó el negocio",
  resumed: "Reanudó el negocio",
};

const STATUS_LABELS: Record<ChangeRequestDetail["status"], string> = {
  pending: "Pendiente",
  approved: "Aprobada",
  rejected: "Rechazada",
  cancelled: "Cancelada",
};

const IMAGE_FIELDS = new Set(["logoUrl", "coverUrl"]);

function ChangeValue({ change, value }: { change: FieldChange; value: string | null }) {
  if (value === null) return <span className="text-ink-faint">Sin dato</span>;
  if (IMAGE_FIELDS.has(change.field)) {
    return (
      <img
        src={value}
        alt={change.label}
        referrerPolicy="no-referrer"
        className="w-28 h-20 object-cover rounded-lg border border-rule"
      />
    );
  }
  return <span className="whitespace-pre-line [overflow-wrap:anywhere]">{value}</span>;
}

/** Detalle de una solicitud: antes/después, decisión e historial (FR-017, FR-018, FR-020, FR-024). */
export default function ChangeRequestReview({ requestId, onBack, onDecided }: ChangeRequestReviewProps) {
  const [detail, setDetail] = useState<ChangeRequestDetail | null>(null);
  const [history, setHistory] = useState<ModerationEvent[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const loadHistory = (businessId: string) =>
    moderationService.getHistory(businessId).then(setHistory).catch(() => setHistory([]));

  useEffect(() => {
    moderationService.getRequest(requestId)
      .then((d) => {
        setDetail(d);
        loadHistory(d.business.id);
      })
      .catch(() => setError("No pudimos cargar la solicitud."));
  }, [requestId]);

  const decide = async (action: "approve" | "reject") => {
    if (!detail) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const updated = action === "approve"
        ? await moderationService.approve(detail.id, detail.version)
        : await moderationService.reject(detail.id, detail.version, reason);
      setDetail(updated);
      setRejecting(false);
      setNotice(action === "approve"
        ? "Solicitud aprobada. Los cambios ya están publicados."
        : "Solicitud rechazada. El emprendedor verá el motivo.");
      loadHistory(updated.business.id);
      onDecided();
    } catch (err: any) {
      if (err instanceof StaleRequestError) {
        // El emprendedor la cambió mientras se revisaba: se muestra la versión nueva.
        setDetail(err.current);
        setError(err.message);
        loadHistory(err.current.business.id);
      } else {
        setError(err?.response?.data?.error || "No se pudo registrar la decisión. Intenta de nuevo.");
      }
    } finally {
      setBusy(false);
    }
  };

  if (!detail) {
    return (
      <div className="flex justify-center py-20 text-ink-faint">
        {error ? <span className="text-[13px] text-danger">{error}</span> : <Loader2 className="w-5 h-5 animate-spin" />}
      </div>
    );
  }

  const isPending = detail.status === "pending";

  return (
    <div className="space-y-6" id="change-request-review">
      <button type="button" onClick={onBack} className="text-[13px] text-ink-soft hover:text-ink underline underline-offset-2">
        Volver a la bandeja
      </button>

      <div>
        <span className="text-xs text-ink-faint">
          {detail.type === "new_business" ? "Negocio nuevo" : "Edición de un negocio publicado"} · {STATUS_LABELS[detail.status]}
        </span>
        <h2 className="text-xl font-extrabold text-ink mt-0.5">{detail.business.name}</h2>
        <p className="text-[13px] text-ink-soft mt-0.5">
          Enviada por {detail.submittedBy.displayName} el {formatDate(detail.submittedAt)}
        </p>
      </div>

      {notice && (
        <div className="bg-good-soft text-good rounded-xl border border-good/30 px-4 py-3 flex items-center gap-2.5 text-[13px]" id="review-notice">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="bg-gold-soft text-ink rounded-xl border border-gold/40 px-4 py-3 flex items-center gap-2.5 text-[13px]" id="review-error">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {detail.ownRequest && (
        <div className="bg-page text-ink-soft rounded-xl border border-rule px-4 py-3 text-[13px]" id="review-own">
          No puedes revisar tu propio negocio. Otro moderador debe decidir esta solicitud.
        </div>
      )}
      {detail.status === "rejected" && detail.rejectionReason && (
        <div className="bg-danger-soft text-ink rounded-xl border border-danger/30 px-4 py-3 text-[13px]">
          Motivo del rechazo: {detail.rejectionReason}
        </div>
      )}

      <div className="bg-surface border border-rule rounded-2xl overflow-hidden">
        <div className="hidden sm:grid grid-cols-[minmax(90px,140px)_1fr_1fr] text-[11px] font-semibold text-ink-soft bg-page border-b border-rule">
          <span className="px-4 py-2.5">Campo</span>
          <span className="px-4 py-2.5">{detail.type === "new_business" ? "" : "Antes"}</span>
          <span className="px-4 py-2.5">{detail.type === "new_business" ? "Propuesto" : "Ahora"}</span>
        </div>
        {detail.changes.length === 0 ? (
          <p className="px-4 py-6 text-[13px] text-ink-faint text-center">Esta solicitud no tiene cambios respecto de la versión publicada.</p>
        ) : (
          <ul className="divide-y divide-rule" id="review-changes">
            {detail.changes.map((change, idx) => (
              <li key={`${change.field}-${idx}`} className="grid sm:grid-cols-[minmax(90px,140px)_1fr_1fr] text-[13px] py-2 sm:py-0">
                {/* En móvil cada cambio se apila: campo, antes y ahora, cada uno con su rótulo. */}
                <span className="px-4 py-1 sm:py-3 font-semibold text-ink">{change.label}</span>
                {detail.type === "new_business" ? (
                  <span className="hidden sm:block" />
                ) : (
                  <span className="px-4 py-1 sm:py-3 text-ink-soft">
                    <span className="sm:hidden block text-[11px] text-ink-faint">Antes</span>
                    <ChangeValue change={change} value={change.before} />
                  </span>
                )}
                <span className="px-4 py-1 sm:py-3 text-ink">
                  <span className="sm:hidden block text-[11px] text-ink-faint">
                    {detail.type === "new_business" ? "Propuesto" : "Ahora"}
                  </span>
                  <ChangeValue change={change} value={change.after} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {isPending && !detail.ownRequest && (
        <div className="space-y-3" id="review-actions">
          {rejecting && (
            <div>
              <label htmlFor="reject-reason" className="block text-[11px] text-ink-soft mb-1.5">
                Motivo del rechazo (el emprendedor lo verá)
              </label>
              <textarea
                id="reject-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ej: La foto de portada no corresponde al negocio."
                className="w-full bg-surface rounded-xl border border-rule py-2 px-3 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:border-brand leading-relaxed"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {rejecting ? (
              <>
                <button
                  type="button"
                  disabled={busy || !reason.trim()}
                  onClick={() => decide("reject")}
                  className="bg-danger text-white rounded-xl font-medium text-[13px] py-2.5 px-4 transition-opacity disabled:opacity-50"
                  id="review-confirm-reject"
                >
                  Rechazar con este motivo
                </button>
                <button type="button" onClick={() => setRejecting(false)} className="border rounded-xl border-rule text-ink font-medium text-[13px] py-2.5 px-4 hover:bg-page transition-colors">
                  Cancelar
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => decide("approve")}
                  className="bg-brand hover:bg-brand-hover text-white rounded-xl font-medium text-[13px] py-2.5 px-4 transition-colors disabled:opacity-50"
                  id="review-approve"
                >
                  Aprobar
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setRejecting(true)}
                  className="border rounded-xl border-rule text-ink font-medium text-[13px] py-2.5 px-4 hover:bg-page transition-colors disabled:opacity-50"
                  id="review-reject"
                >
                  Rechazar
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-sm font-bold text-ink mb-2">Historial</h3>
        {history.length === 0 ? (
          <p className="text-[13px] text-ink-faint">Sin movimientos registrados.</p>
        ) : (
          <ol className="divide-y divide-rule border-t border-b border-rule" id="review-history">
            {history.map((event, idx) => (
              <li key={idx} className="py-2.5 text-[13px] flex flex-col sm:flex-row sm:justify-between gap-0.5">
                <span className="text-ink">
                  <span className="font-semibold">{event.actor}</span> · {ACTION_LABELS[event.action]}
                  {event.reason && <span className="text-ink-soft"> — {event.reason}</span>}
                </span>
                <span className="text-[12px] text-ink-faint shrink-0">{formatDate(event.createdAt)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
