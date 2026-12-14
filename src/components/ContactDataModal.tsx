import React, { useState } from "react";
import { motion } from "motion/react";
import { X, ShieldAlert } from "lucide-react";
import { User } from "../types";
import { profileService } from "../services/profile";
import { profileToUser } from "../services/auth";
import { apiError } from "../services/serviceRequests";
import ContactFields, { ContactValue, contactProblem, inputClass, labelClass } from "./ContactFields";

interface Props {
  user: User;
  onClose: () => void;
  onSaved: (user: User) => void;
}

/** "Mis datos": nombre y datos de contacto de la cuenta (specs/003, FR-005). */
export default function ContactDataModal({ user, onClose, onSaved }: Props) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [contact, setContact] = useState<ContactValue>({
    phone: user.phone ?? "",
    zone: user.zone ?? "",
    address: user.address ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = !displayName.trim() ? "Ingresa tu nombre." : contactProblem(contact);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const profile = await profileService.updateContact({ displayName: displayName.trim(), ...contact });
      onSaved(profileToUser(profile));
    } catch (err) {
      setError(apiError(err, "No se pudieron guardar tus datos. Intenta de nuevo."));
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-ink/50 flex items-center justify-center p-4 z-50 overflow-y-auto" id="contact-data-overlay">
      <motion.form
        onSubmit={save}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="bg-surface w-full max-w-lg rounded-3xl shadow-xl"
        id="contact-data-modal"
      >
        <div className="border-b border-rule p-6 relative">
          <button type="button" onClick={onClose} className="absolute top-5 right-5 text-ink-soft hover:text-ink" aria-label="Cerrar">
            <X className="w-4.5 h-4.5" />
          </button>
          <h2 className="text-xl font-extrabold text-ink pr-8">Mis datos</h2>
          <p className="text-[13px] text-ink-soft mt-1">
            Con estos datos las tiendas te responden cuando les pides un servicio.
          </p>
        </div>

        <div className="p-6 space-y-3.5">
          {error && (
            <div className="bg-danger-soft text-danger text-[13px] px-4 py-3 rounded-xl border border-danger/30 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div>
            <label className={labelClass} htmlFor="contact-name">Nombre completo</label>
            <input id="contact-name" type="text" autoComplete="name" value={displayName}
              onChange={(e) => setDisplayName(e.target.value)} className={inputClass} />
          </div>
          <div>
            <span className={labelClass}>Correo</span>
            <p className="text-sm text-ink">{user.email}</p>
          </div>
          <ContactFields value={contact} onChange={setContact} />
        </div>

        <div className="px-6 pb-6 flex gap-2 justify-end">
          <button type="button" onClick={onClose}
            className="rounded-xl border border-rule text-ink font-medium py-2.5 px-4 text-[13px] hover:bg-page transition-colors">
            Cancelar
          </button>
          <button type="submit" disabled={saving}
            className="bg-brand hover:bg-brand-hover text-white rounded-xl font-semibold py-2.5 px-5 text-[13px] transition-colors disabled:opacity-50">
            {saving ? "Guardando..." : "Guardar mis datos"}
          </button>
        </div>
      </motion.form>
    </div>
  );
}
