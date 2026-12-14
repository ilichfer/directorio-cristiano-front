import React, { useEffect, useState } from "react";
import { Loader2, ShieldAlert, Phone, MapPin, Send, Inbox } from "lucide-react";
import { ServiceRequest, ServiceRequestStatus, BusinessStatus } from "../types";
import { serviceRequestService, apiError } from "../services/serviceRequests";
import ServiceRequestStatusBadge from "./ServiceRequestStatusBadge";
import { formatDate } from "./MyServiceRequests";

interface Props {
  businessId: string;
  businessName: string;
  businessStatus: BusinessStatus;
  onBack: () => void;
  /** Avisa al panel para actualizar el contador de nuevas. */
  onChanged: () => void;
}

const FILTERS: { id: ServiceRequestStatus | "all"; label: string }[] = [
  { id: "new", label: "Nuevas" },
  { id: "accepted", label: "Aceptadas" },
  { id: "all", label: "Todas" },
];

function whatsappLink(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}

/** Bandeja de solicitudes de una tienda (specs/003, US3). */
export default function BusinessRequestsInbox({ businessId, businessName, businessStatus, onBack, onChanged }: Props) {
  const [filter, setFilter] = useState<ServiceRequestStatus | "all">("new");
  const [requests, setRequests] = useState<ServiceRequest[] | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const readOnly = businessStatus === "suspended";

  const load = (f = filter) => {
    setRequests(null);
    serviceRequestService.forBusiness(businessId, f === "all" ? undefined : f)
      .then(setRequests)
      .catch(() => setError("No pudimos cargar las solicitudes. Recarga la página en un momento."));
  };

  useEffect(() => { load(filter); }, [filter, businessId]);

  const act = async (request: ServiceRequest, action: () => Promise<ServiceRequest>) => {
    setBusyId(request.id);
    setError("");
    try {
      const updated = await action();
      setRequests((prev) => prev?.map((r) => (r.id === updated.id ? updated : r)) ?? null);
      setRejecting(null);
      setReason("");
      onChanged();
    } catch (err: any) {
      setError(apiError(err, "No se pudo actualizar la solicitud."));
      if (err?.response?.status === 409) load();
    } finally {
      setBusyId(null);
    }
  };

  const reject = (r: ServiceRequest) => {
    if (!reason.trim()) {
      setError("Escribe el motivo del rechazo; el cliente lo verá.");
      return;
    }
    act(r, () => serviceRequestService.reject(r, reason.trim()));
  };

  return (
    <div className="pb-16 pt-8 px-5 md:px-8 max-w-4xl mx-auto" id="business-requests-inbox">
      <button type="button" onClick={onBack} className="text-[13px] text-ink-soft hover:text-ink underline underline-offset-2">
        Volver a mis negocios
      </button>
      <h1 className="text-2xl font-extrabold text-ink mt-3">Pedidos de {businessName}</h1>
      <p className="text-[14px] text-ink-soft mt-1">
        {readOnly
          ? "La tienda está suspendida: puedes ver los pedidos, pero no responderlos."
          : "Acepta los que puedas tomar y contacta al cliente para coordinar. Si no puedes, recházalo con un motivo."}
      </p>

      <div className="mt-5 flex gap-1 bg-page rounded-chip p-1 w-fit" role="tablist">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)}
            className={`px-3.5 py-1.5 rounded-chip text-xs font-semibold transition-colors ${
              filter === f.id ? "bg-surface text-ink shadow-sm" : "text-ink-soft hover:text-ink"
            }`}>
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-4 bg-danger-soft text-danger text-[13px] px-4 py-3 rounded-xl border border-danger/30 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {requests === null ? (
        <div className="flex justify-center py-20 text-ink-faint"><Loader2 className="w-5 h-5 animate-spin" /></div>
      ) : requests.length === 0 ? (
        <div className="mt-6 bg-surface border border-rule rounded-3xl p-8 text-center">
          <Inbox className="w-8 h-8 text-ink-faint mx-auto" />
          <p className="text-[15px] font-bold text-ink mt-3">
            {filter === "new" ? "No tienes pedidos nuevos" : "No hay pedidos en esta lista"}
          </p>
          <p className="text-[13px] text-ink-soft mt-1">
            Los pedidos que te hagan desde la ficha de tu tienda aparecen aquí.
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {requests.map((r) => (
            <li key={r.id} className="bg-surface border border-rule rounded-3xl overflow-hidden" data-request-status={r.status}>
              <div className="p-5 grid grid-cols-1 md:grid-cols-[1fr_15rem] gap-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <ServiceRequestStatusBadge status={r.status} />
                    <span className="text-[12px] text-ink-faint">Recibida el {formatDate(r.createdAt)}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {r.services.map((s) => (
                      <span key={s} className="text-[12px] bg-page border border-rule rounded-chip px-2.5 py-0.5 text-ink font-medium">{s}</span>
                    ))}
                  </div>
                  <p className="text-[14px] text-ink mt-3 leading-relaxed whitespace-pre-line">{r.message}</p>
                  {r.preferredDate && (
                    <p className="text-[13px] text-ink mt-2 font-semibold">Para el {formatDate(r.preferredDate)}</p>
                  )}
                  {r.status === "rejected" && r.rejectionReason && (
                    <p className="text-[12px] text-ink-soft mt-2">Motivo que diste: {r.rejectionReason}</p>
                  )}
                </div>

                <div className="bg-page rounded-2xl p-4 text-[13px] space-y-2.5 h-fit">
                  <p className="font-bold text-ink">{r.requester.name}</p>
                  <a href={`tel:${r.requester.phone}`} className="flex items-center gap-2 text-brand hover:text-brand-hover font-semibold">
                    <Phone className="w-3.5 h-3.5 shrink-0" />{r.requester.phone}
                  </a>
                  <a href={whatsappLink(r.requester.phone)} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-brand hover:text-brand-hover font-semibold">
                    <Send className="w-3.5 h-3.5 shrink-0" />Escribir por WhatsApp
                  </a>
                  <p className="flex items-start gap-2 text-ink-soft">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{r.requester.zone}{r.requester.address ? `, ${r.requester.address}` : ""}</span>
                  </p>
                </div>
              </div>

              {!readOnly && (r.status === "new" || r.status === "accepted") && (
                <div className="border-t border-rule bg-page/60 px-5 py-3.5">
                  {rejecting === r.id ? (
                    <div className="space-y-2">
                      <label className="block text-[12px] font-medium text-ink-soft" htmlFor={`reason-${r.id}`}>
                        ¿Por qué no puedes tomarlo? El cliente verá este motivo.
                      </label>
                      <textarea id={`reason-${r.id}`} rows={2} value={reason} onChange={(e) => setReason(e.target.value)}
                        placeholder="Por ejemplo: esa semana no tengo hora disponible."
                        className="w-full bg-surface rounded-xl border border-rule py-2 px-3 text-sm focus:outline-none focus:border-brand" />
                      <div className="flex gap-2 justify-end">
                        <button type="button" onClick={() => { setRejecting(null); setReason(""); }}
                          className="text-[13px] text-ink-soft hover:text-ink px-3 py-2">Volver</button>
                        <button type="button" disabled={busyId === r.id} onClick={() => reject(r)}
                          className="bg-danger text-white rounded-xl font-semibold text-[13px] py-2 px-4 disabled:opacity-50">
                          Rechazar pedido
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2 justify-end">
                      {r.status === "new" ? (
                        <>
                          <button type="button" onClick={() => { setRejecting(r.id); setReason(""); }}
                            className="rounded-xl border border-rule bg-surface text-ink font-medium text-[13px] py-2 px-4 hover:border-danger hover:text-danger transition-colors">
                            No puedo tomarlo
                          </button>
                          <button type="button" disabled={busyId === r.id}
                            onClick={() => act(r, () => serviceRequestService.accept(r))}
                            className="bg-good hover:brightness-95 text-white rounded-xl font-semibold text-[13px] py-2 px-4 disabled:opacity-50">
                            Aceptar pedido
                          </button>
                        </>
                      ) : (
                        <button type="button" disabled={busyId === r.id}
                          onClick={() => act(r, () => serviceRequestService.complete(r))}
                          className="bg-brand hover:bg-brand-hover text-white rounded-xl font-semibold text-[13px] py-2 px-4 disabled:opacity-50">
                          Marcar como completado
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
