import React, { useEffect, useState } from "react";
import { categoryService } from "../services/categories";

export interface ContactValue {
  phone: string;
  zone: string;
  address: string;
}

export const inputClass =
  "w-full bg-page rounded-xl border border-rule py-2.5 px-3.5 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:border-brand";
export const labelClass = "block text-[12px] font-medium text-ink-soft mb-1.5";

/** Mismas reglas que el backend (ContactDataValidator): solo para avisar antes de enviar. */
export function contactProblem(value: ContactValue): string | null {
  const phone = value.phone.trim();
  const digits = phone.replace(/\D/g, "").length;
  if (!phone) return "Ingresa tu teléfono o WhatsApp.";
  if (!/^\+?[0-9 ()-]+$/.test(phone) || digits < 8 || digits > 15) return "Ingresa un teléfono válido (8 a 15 dígitos).";
  if (!value.zone) return "Elige tu zona.";
  if (value.address.trim().length > 300) return "La dirección no puede superar los 300 caracteres.";
  return null;
}

/**
 * Teléfono, zona y dirección (specs/003). Se usa en el registro, en "Mis datos" y al solicitar un
 * servicio sin tener los datos completos.
 */
export default function ContactFields({ value, onChange }: { value: ContactValue; onChange: (v: ContactValue) => void }) {
  const [zones, setZones] = useState<string[]>([]);

  useEffect(() => {
    categoryService.getZones()
      .then((list) => setZones(list.filter((z) => z !== "Todas")))
      .catch(() => setZones(["Zona Centro", "Zona Norte", "Zona Sur", "Zona Este", "Zona Oeste"]));
  }, []);

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className={labelClass} htmlFor="contact-phone">Teléfono o WhatsApp</label>
          <input
            id="contact-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            placeholder="+56 9 1234 5678"
            value={value.phone}
            onChange={(e) => onChange({ ...value, phone: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="contact-zone">Tu zona</label>
          <select
            id="contact-zone"
            required
            value={value.zone}
            onChange={(e) => onChange({ ...value, zone: e.target.value })}
            className={inputClass}
          >
            <option value="">Elige una zona</option>
            {zones.map((z) => <option key={z} value={z}>{z}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className={labelClass} htmlFor="contact-address">
          Dirección <span className="text-ink-faint font-normal">(opcional, para servicios a domicilio)</span>
        </label>
        <input
          id="contact-address"
          type="text"
          autoComplete="street-address"
          placeholder="Calle, número y comuna"
          value={value.address}
          onChange={(e) => onChange({ ...value, address: e.target.value })}
          className={inputClass}
        />
      </div>
      <p className="text-[12px] text-ink-faint leading-relaxed">
        Solo los ve la tienda a la que le pides un servicio, y solo en esa solicitud.
      </p>
    </div>
  );
}
