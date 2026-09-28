import React from "react";
import { ShieldCheck, Award, HeartHandshake, Scale, Anchor, ThumbsUp } from "lucide-react";

interface BadgesProps {
  values: string[];
  size?: "sm" | "md";
}

function getBadgeIcon(val: string) {
  const raw = val.toLowerCase();
  if (raw.includes("honest") || raw.includes("transpar") || raw.includes("ética") || raw.includes("etica")) {
    return ShieldCheck;
  }
  if (raw.includes("excelencia") || raw.includes("calidad") || raw.includes("profesion")) {
    return Award;
  }
  if (raw.includes("amor") || raw.includes("solidaridad") || raw.includes("fraternal") || raw.includes("comun") || raw.includes("prójimo") || raw.includes("projimo")) {
    return HeartHandshake;
  }
  if (raw.includes("just") || raw.includes("equidad") || raw.includes("responsab") || raw.includes("prec") || raw.includes("mayordom")) {
    return Scale;
  }
  if (raw.includes("fe") || raw.includes("devoc") || raw.includes("adorac")) {
    return Anchor;
  }
  return ThumbsUp;
}

export default function ValueBadges({ values, size = "sm" }: BadgesProps) {
  const textStyle = size === "sm" ? "text-[11px] px-2 py-0.5" : "text-xs px-2.5 py-1";

  return (
    <span className="flex flex-wrap gap-1.5" id="value-badges-container">
      {values.map((val, idx) => {
        const Icon = getBadgeIcon(val);
        return (
          <span
            key={idx}
            className={`inline-flex items-center gap-1 border border-rule text-ink-soft font-medium ${textStyle}`}
            id={`value-badge-${idx}`}
          >
            <Icon className="w-3 h-3 shrink-0" />
            {val}
          </span>
        );
      })}
    </span>
  );
}
