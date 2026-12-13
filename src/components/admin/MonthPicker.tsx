"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/admin/utils";

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

type Props = {
  /** Valor actual: "m:YYYY-MM" para un mes, o cualquier otro valor (rango) */
  value: string;
  onChange: (value: string) => void;
};

/** Calendario de meses: navega por años y elige un mes (sin límite hacia atrás). */
export function MonthPicker({ value, onChange }: Props) {
  const now = new Date();
  const selected = value.startsWith("m:") ? value.slice(2).split("-").map(Number) : null;
  const [year, setYear] = useState(selected ? selected[0] : now.getFullYear());

  const isFuture = (m: number) => year > now.getFullYear() || (year === now.getFullYear() && m > now.getMonth());

  return (
    <div className="month-picker">
      <div className="month-picker-head">
        <button type="button" className="month-picker-nav" onClick={() => setYear((y) => y - 1)} aria-label="Año anterior">
          <ChevronLeft size={16} />
        </button>
        <strong>{year}</strong>
        <button
          type="button"
          className="month-picker-nav"
          onClick={() => setYear((y) => y + 1)}
          disabled={year >= now.getFullYear()}
          aria-label="Año siguiente"
        >
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="month-picker-grid">
        {MONTHS.map((label, m) => {
          const isSelected = selected !== null && selected[0] === year && selected[1] === m + 1;
          return (
            <button
              key={label}
              type="button"
              disabled={isFuture(m)}
              className={cn("month-picker-btn", isSelected && "active")}
              onClick={() => onChange(`m:${year}-${String(m + 1).padStart(2, "0")}`)}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
