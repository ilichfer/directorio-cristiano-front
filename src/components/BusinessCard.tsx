import React from "react";
import { Business } from "../types";
import { Star, Award } from "lucide-react";
import ValueBadges from "./ValueBadges";

interface BusinessCardProps {
  business: Business;
  index: number;
  onClick: () => void;
}

export default function BusinessCard({ business, index, onClick }: BusinessCardProps) {
  const entryNumber = String(index + 1).padStart(3, "0");

  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full text-left flex gap-4 py-5 px-1 border-b border-rule/70 hover:bg-card transition-colors relative"
      id={`business-card-${business.id}`}
    >
      <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-accent scale-y-0 group-hover:scale-y-100 origin-top transition-transform" />

      <span className="hidden sm:block shrink-0 self-start text-[11px] font-display italic text-ink-faint tabular-nums pt-1 w-12">
        N.º {entryNumber}
      </span>

      <span className="relative shrink-0 w-16 h-16 sm:w-20 sm:h-20 border border-rule bg-card overflow-hidden">
        <img
          src={business.coverUrl || "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=300"}
          alt={business.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        {business.featured && (
          <span
            className="absolute -top-2 -right-2 w-9 h-9 rounded-full bg-gold-soft border border-gold text-gold flex items-center justify-center rotate-6 shadow-sm"
            title="Negocio destacado"
          >
            <Award className="w-4 h-4" />
          </span>
        )}
      </span>

      <span className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1.5 sm:gap-4">
        <span className="min-w-0 block">
          <span className="flex items-baseline gap-2 flex-wrap">
            <span className="font-display text-lg font-medium text-ink leading-snug group-hover:text-accent transition-colors">
              {business.name}
            </span>
            <span className="text-xs text-ink-faint">— {business.ownerName}</span>
          </span>

          {business.slogan && (
            <span className="block font-display italic text-[13px] text-ink-soft mt-0.5 line-clamp-1">
              &ldquo;{business.slogan}&rdquo;
            </span>
          )}

          <span className="block text-xs text-ink-soft mt-1.5">
            {business.category} · {business.zone} · {business.services.length}{" "}
            {business.services.length === 1 ? "servicio" : "servicios"}
          </span>

          {business.values.length > 0 && (
            <span className="block mt-2">
              <ValueBadges values={business.values.slice(0, 3)} />
            </span>
          )}
        </span>

        <span className="shrink-0 flex sm:flex-col items-center sm:items-end gap-3 sm:gap-1.5">
          <span className="flex items-center gap-1 text-sm font-semibold text-ink">
            <Star className="w-3.5 h-3.5 text-gold fill-gold" />
            {business.rating > 0 ? business.rating.toFixed(1) : "Nuevo"}
          </span>
          <span className="text-xs font-medium text-ink-soft group-hover:text-accent transition-colors">
            Ver ficha
          </span>
        </span>
      </span>
    </button>
  );
}
