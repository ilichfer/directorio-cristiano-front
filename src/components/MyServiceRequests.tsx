import React, { useEffect, useState } from "react";
import { Loader2, ShieldAlert, Inbox } from "lucide-react";
import { ServiceRequest } from "../types";
import { serviceRequestService, apiError } from "../services/serviceRequests";
import ServiceRequestStatusBadge, { RequestProgress } from "./ServiceRequestStatusBadge";

export function formatDate(iso: string | null): string {
  if (!iso) return "";
  const date = iso.length === 10 ? new Date(`${iso}T12:00:00`) : new Date(iso);
  return date.toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric" });
}

/** "Mis solicitudes": lo que el cliente pidió y en qué va cada pedido (specs/003, FR-011). */
export default function MyServiceRequests({ onExplore }: { onExplore: () => void }) {
  const [requests, setRequests] = useState<ServiceRequest[] | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () =>
    serviceRequestService.mine()
      .then(setRequests)
      .catch(() => setError("No pudimos cargar tus solicitudes. Recarga la página en un momento."));

  useEffect(() => { load(); }, []);

  const cancel = async (request: ServiceRequest) => {
    setBusyId(request.id);
    setError("");
    try {
      const updated = await serviceRequestService.cancel(request);
      setRequests((prev) => prev?.map((r) => (r.id === updated.id ? updated : r)) ?? null);
    } catch (err) {
      setError(apiError(err, "No se pudo cancelar la solicitud."));
      load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="pb-16 pt-8 px-5 md:px-8 max-w-3xl mx-auto" id="my-service-requests">
      <h1 className="text-2xl font-extrabold text-ink">Mis solicitudes</h1>
      <p className="text-[14px] text-ink-soft mt-1">Lo que has pedido a las tiendas y en qué va cada pedido.</p>

      {error && (
        <div className="mt-5 bg-danger-soft text-danger text-[13px] px-4 py-3 rounded-xl border border-danger/30 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {requests === null ? (
        <div className="flex justify-center py-20 text-ink-faint"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : requests.length === 0 ? (
        <div className="mt-8 bg-surface border border-rule rounded-3xl p-8 text-center">
          <Inbox className="w-8 h-8 text-ink-faint mx-auto" />
          <p className="text-[15px] font-bold text-ink mt-3">Todavía no has pedido nada</p>
          <p className="text-[13px] text-ink-soft mt-1">
            Abre la ficha de una tienda y usa "Pedir un servicio" para contarle lo que necesitas.
          </p>
          <button type="button" onClick={onExplore}
            className="mt-5 bg-brand hover:bg-brand-hover text-white rounded-xl font-semibold py-2.5 px-5 text-[13px] transition-colors">
            Explorar tiendas
          </button>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {requests.map((r) => (
            <li key={r.id} className="bg-surface border border-rule rounded-3xl p-5" data-request-status={r.status}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[16px] font-extrabold text-ink truncate">{r.businessName}</p>
                  <p className="text-[12px] text-ink-faint mt-0.5">Enviada el {formatDate(r.createdAt)}</p>
                </div>
                <ServiceRequestStatusBadge status={r.status} />
              </div>

              <div className="mt-4"><RequestProgress status={r.status} /></div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {r.services.map((s) => (
                  <span key={s} className="text-[12px] bg-page border border-rule rounded-chip px-2.5 py-0.5 text-ink">{s}</span>
                ))}
              </div>
              <p className="text-[14px] text-ink mt-3 leading-relaxed whitespace-pre-line">{r.message}</p>
              {r.preferredDate && (
                <p className="text-[12px] text-ink-soft mt-2">Fecha que pediste: {formatDate(r.preferredDate)}</p>
              )}

              {r.status === "rejected" && r.rejectionReason && (
                <p className="mt-3 text-[13px] text-danger bg-danger-soft rounded-xl px-3.5 py-2.5">
                  La tienda no pudo tomarlo: {r.rejectionReason}
                </p>
              )}
              {r.status === "accepted" && (
                <p className="mt-3 text-[13px] text-ink bg-brand-soft rounded-xl px-3.5 py-2.5">
                  La tienda aceptó tu pedido y te contactará por teléfono o WhatsApp para coordinar.
                </p>
              )}

              {r.status === "new" && (
                <div className="mt-4 flex justify-end">
                  <button type="button" disabled={busyId === r.id} onClick={() => cancel(r)}
                    className="text-[13px] text-ink-soft hover:text-danger underline underline-offset-2 disabled:opacity-50">
                    {busyId === r.id ? "Cancelando..." : "Cancelar solicitud"}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
