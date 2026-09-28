import React from "react";
import { Business } from "../types";
import { Star, Award } from "lucide-react";
import ValueBadges from "./ValueBadges";
import { categoryColorVar } from "../lib/categoryColor";

interface BusinessCardProps {
  business: Business;
  onClick: () => void;
}

export default function BusinessCard({ business, onClick }: BusinessCardProps) {
  const catColor = categoryColorVar(business.category);

  return (
    <div
      onClick={onClick}
      className="group rounded-card bg-surface border border-rule overflow-hidden flex flex-col h-full cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-1"
      id={`business-card-${business.id}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-page">
        <img
          src={business.coverUrl || "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=600"}
          alt={business.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        <span
          className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-chip pl-1.5 pr-2.5 py-1 text-[11px] font-semibold text-ink border"
          style={{
            background: `color-mix(in srgb, ${catColor} 16%, white)`,
            borderColor: `color-mix(in srgb, ${catColor} 40%, white)`,
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: catColor }} />
          {business.category}
        </span>

        {business.featured && (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 bg-gold text-white text-[11px] font-bold px-2.5 py-1 rounded-chip shadow-sm">
            <Award className="w-3 h-3" />
            Destacado
          </span>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1 gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold text-ink text-base leading-snug line-clamp-1 group-hover:text-brand transition-colors">
            {business.name}
          </h3>
          <span className="flex items-center gap-1 text-sm font-bold text-ink shrink-0">
            <Star className="w-4 h-4 text-gold fill-gold" />
            {business.rating > 0 ? business.rating.toFixed(1) : "—"}
          </span>
        </div>

        <p className="text-xs text-ink-faint">
          {business.ownerName} · {business.zone}
        </p>

        <p className="text-sm text-ink-soft line-clamp-2 flex-1">
          {business.description}
        </p>

        {business.values.length > 0 && (
          <ValueBadges values={business.values.slice(0, 2)} />
        )}

        <div className="pt-3 mt-1 border-t border-rule flex items-center justify-between text-xs">
          <span className="text-ink-faint">
            {business.services.length} {business.services.length === 1 ? "servicio" : "servicios"}
          </span>
          <span className="font-semibold text-brand group-hover:text-brand-hover transition-colors">
            Ver ficha
          </span>
        </div>
      </div>
    </div>
  );
}
