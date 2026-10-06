import React, { useState } from "react";
import { motion } from "motion/react";
import { ShieldAlert, ShieldCheck, X } from "lucide-react";
import { User } from "../types";
import { profileToUser } from "../services/auth";
import { profileService } from "../services/profile";

interface EntrepreneurAgreementModalProps {
  onClose: () => void;
  onActivated: (user: User) => void;
}

/** Activa el perfil de emprendedor en la cuenta actual tras aceptar el acuerdo (FR-002). */
export default function EntrepreneurAgreementModal({ onClose, onActivated }: EntrepreneurAgreementModalProps) {
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleActivate = async () => {
    setError("");
    setLoading(true);
    try {
      const profile = await profileService.activateEntrepreneur();
      onActivated(profileToUser(profile));
    } catch (err: any) {
      setError(err.response?.data?.error || "No se pudo activar tu perfil. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-ink/50 flex items-center justify-center p-4 z-50 overflow-y-auto"
      id="agreement-modal-overlay"
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 14 }}
        transition={{ duration: 0.2 }}
        className="bg-surface w-full max-w-md relative rounded-3xl overflow-hidden shadow-xl"
        id="agreement-modal-content"
      >
        <div className="border-b border-rule p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-ink-soft hover:text-ink"
            id="close-agreement-modal"
          >
            <X className="w-4.5 h-4.5" />
          </button>
          <h2 className="text-xl font-extrabold text-ink pr-8">Publicar tu negocio</h2>
          <p className="text-[13px] text-ink-soft mt-1">
            Tu cuenta sigue siendo la misma: podrás seguir buscando y dejando testimonios como cliente.
          </p>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="bg-danger-soft text-danger text-[13px] px-4 py-3 rounded-xl border border-danger/30 flex items-start gap-2" id="agreement-error">
              <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="bg-good-soft border border-good/20 rounded-2xl p-4">
            <div className="flex items-center gap-1.5 mb-2">
              <ShieldCheck className="w-4 h-4 text-good shrink-0" />
              <h3 className="text-sm font-bold text-ink">Acuerdo de honestidad y trato justo</h3>
            </div>
            <ul className="text-[12px] text-ink-soft leading-relaxed space-y-1.5 list-disc pl-4">
              <li>Trato con rectitud y respeto a quienes me contacten.</li>
              <li>Informo mis precios con transparencia y cobro lo acordado.</li>
              <li>La información de mi negocio es real y la mantengo al día.</li>
              <li>
                Antes de aparecer en el directorio, mi negocio y sus cambios importantes los revisa un
                moderador.
              </li>
            </ul>
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer" id="agreement-accept-label">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-0.5 accent-brand"
              id="agreement-accept-checkbox"
            />
            <span className="text-[13px] text-ink">Acepto el acuerdo de honestidad y trato justo.</span>
          </label>

          <button
            type="button"
            onClick={handleActivate}
            disabled={!accepted || loading}
            className="w-full bg-brand hover:bg-brand-hover text-white text-sm font-semibold rounded-xl py-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            id="agreement-activate-button"
          >
            {loading ? "Activando…" : "Activar mi perfil de emprendedor"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
