import React, { useState } from "react";
import { motion } from "motion/react";
import { X, ShieldAlert, CheckCircle2 } from "lucide-react";
import { Business, User, ServiceRequest } from "../types";
import { serviceRequestService, apiError } from "../services/serviceRequests";
import { profileService } from "../services/profile";
import { profileToUser } from "../services/auth";
import { categoryColorVar } from "../lib/categoryColor";
import ContactFields, { ContactValue, contactProblem, inputClass, labelClass } from "./ContactFields";
import { RequestProgress } from "./ServiceRequestStatusBadge";

interface Props {
  business: Business;
  user: User;
  onClose: () => void;
  /** Tras completar teléfono y zona aquí mismo, la app actualiza la cuenta en sesión. */
  onUserUpdated: (user: User) => void;
  onViewMine: () => void;
}

const MIN_MESSAGE = 10;
const MAX_MESSAGE = 1000;

function todayIso(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/** Pedir un servicio a una tienda desde su ficha (specs/003, US2). */
export default function ServiceRequestModal({ business, user, onClose, onUserUpdated, onViewMine }: Props) {
  const catalog = business.services.filter((s) => s.id);
  const [chosen, setChosen] = useState<string[]>(catalog.length === 1 ? [catalog[0].id!] : []);
  const [message, setMessage] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const needsContact = !user.hasContactData;
  const [contact, setContact] = useState<ContactValue>({
    phone: user.phone ?? "", zone: user.zone ?? "", address: user.address ?? "",
  });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [duplicate, setDuplicate] = useState(false);
  const [sent, setSent] = useState<ServiceRequest | null>(null);
  const color = categoryColorVar(business.category);

  const toggle = (id: string) =>
    setChosen((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setDuplicate(false);
    const text = message.trim();
    const problem =
      catalog.length > 0 && chosen.length === 0 ? "Elige al menos un servicio."
        : text.length < MIN_MESSAGE ? `Cuéntale a la tienda qué necesitas (al menos ${MIN_MESSAGE} caracteres).`
        : needsContact ? contactProblem(contact) : null;
    if (problem) {
      setError(problem);
      return;
    }
    setSending(true);
    setError("");
    try {
      if (needsContact) {
        const profile = await profileService.updateContact({ displayName: user.displayName, ...contact });
        onUserUpdated(profileToUser(profile));
      }
      const created = await serviceRequestService.create(business.id, {
        serviceIds: chosen,
        message: text,
        preferredDate: preferredDate || undefined,
      });
      setSent(created);
    } catch (err: any) {
      if (err?.response?.status === 409) {
        setDuplicate(true);
      }
      setError(apiError(err, "No se pudo enviar la solicitud. Intenta de nuevo."));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-ink/50 flex items-center justify-center p-4 z-50 overflow-y-auto" id="service-request-overlay">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="bg-surface w-full max-w-lg rounded-3xl shadow-xl overflow-hidden"
        id="service-request-modal"
      >
        <div className="p-6 relative border-b border-rule" style={{ borderTop: `6px solid ${color}` }}>
          <button type="button" onClick={onClose} className="absolute top-5 right-5 text-ink-soft hover:text-ink" aria-label="Cerrar">
            <X className="w-4.5 h-4.5" />
          </button>
          <h2 className="text-xl font-extrabold text-ink pr-8">Pedir a {business.name}</h2>
          <p className="text-[13px] text-ink-soft mt-1">
            {business.ownerName} recibe tu pedido con tus datos de contacto y te responde por aquí.
          </p>
        </div>

        {sent ? (
          <div className="p-6 space-y-5" id="service-request-sent">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-good shrink-0" />
              <div>
                <p className="text-[15px] font-bold text-ink">Tu pedido llegó a {business.name}</p>
                <p className="text-[13px] text-ink-soft mt-0.5">
                  Cuando lo acepten o lo rechacen lo verás en Mis solicitudes.
                </p>
              </div>
            </div>
            <RequestProgress status={sent.status} />
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={onClose}
                className="rounded-xl border border-rule text-ink font-medium py-2.5 px-4 text-[13px] hover:bg-page transition-colors">
                Seguir explorando
              </button>
              <button type="button" onClick={onViewMine}
                className="bg-brand hover:bg-brand-hover text-white rounded-xl font-semibold py-2.5 px-5 text-[13px] transition-colors">
                Ver mis solicitudes
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={send} className="p-6 space-y-5">
            {error && (
              <div className="bg-danger-soft text-danger text-[13px] px-4 py-3 rounded-xl border border-danger/30 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
                <span>
                  {error}{" "}
                  {duplicate && (
                    <button type="button" onClick={onViewMine} className="underline underline-offset-2 font-semibold">
                      Verla en Mis solicitudes
                    </button>
                  )}
                </span>
              </div>
            )}

            <fieldset>
              <legend className={labelClass}>¿Qué necesitas?</legend>
              {catalog.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {catalog.map((s) => {
                    const on = chosen.includes(s.id!);
                    return (
                      <label key={s.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 cursor-pointer transition-colors ${
                          on ? "border-brand bg-brand-soft" : "border-rule hover:bg-page"
                        }`}>
                        <span className="flex items-center gap-2.5 min-w-0">
                          <input type="checkbox" checked={on} onChange={() => toggle(s.id!)} className="accent-brand w-4 h-4 shrink-0" />
                          <span className="text-sm text-ink font-medium truncate">{s.name}</span>
                        </span>
                        {s.price && <span className="text-[13px] text-ink-soft shrink-0">{s.price}</span>}
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[13px] text-ink-soft bg-page rounded-xl px-3.5 py-2.5">
                  Esta tienda no tiene servicios publicados: tu pedido llega como consulta general.
                </p>
              )}
            </fieldset>

            <div>
              <label className={labelClass} htmlFor="request-message">Cuéntale qué necesitas</label>
              <textarea
                id="request-message"
                rows={4}
                maxLength={MAX_MESSAGE}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Por ejemplo: necesito 2 kilos de pan para el sábado en la mañana."
                className={`${inputClass} resize-y`}
              />
              <span className="block text-right text-[11px] text-ink-faint mt-1">{message.trim().length}/{MAX_MESSAGE}</span>
            </div>

            <div className="sm:w-1/2">
              <label className={labelClass} htmlFor="request-date">
                Fecha que te acomoda <span className="text-ink-faint font-normal">(opcional)</span>
              </label>
              <input id="request-date" type="date" min={todayIso()} value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)} className={inputClass} />
            </div>

            {needsContact && (
              <div className="rounded-2xl border border-gold/40 bg-gold-soft/50 p-4 space-y-3">
                <p className="text-[13px] text-ink font-semibold">
                  Falta cómo contactarte. Lo guardamos en tu cuenta para tus próximos pedidos.
                </p>
                <ContactFields value={contact} onChange={setContact} />
              </div>
            )}

            <div className="flex gap-2 justify-end pt-1">
              <button type="button" onClick={onClose}
                className="rounded-xl border border-rule text-ink font-medium py-2.5 px-4 text-[13px] hover:bg-page transition-colors">
                Cancelar
              </button>
              <button type="submit" disabled={sending}
                className="bg-brand hover:bg-brand-hover text-white rounded-xl font-semibold py-2.5 px-5 text-[13px] transition-colors disabled:opacity-50"
                id="send-service-request">
                {sending ? "Enviando..." : "Enviar pedido"}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
