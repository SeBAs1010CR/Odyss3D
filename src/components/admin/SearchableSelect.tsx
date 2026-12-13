"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/admin/utils";

export type SearchOption = { value: string; label: string; hint?: string };

type Props = {
  options: SearchOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  emptyLabel?: string;
};

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Selector con búsqueda: escribes y la lista se filtra (sin importar mayúsculas ni tildes). */
export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = "Buscar…",
  emptyLabel = "Sin resultados",
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    const list = q
      ? options.filter((o) => normalize(`${o.label} ${o.hint ?? ""}`).includes(q))
      : options;
    return list.slice(0, 200);
  }, [options, query]);

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    setQuery("");
  };

  return (
    <div className="searchable" ref={ref}>
      <div className="searchable-field">
        <Search size={14} className="searchable-icon" />
        <input
          className="input searchable-input"
          placeholder={placeholder}
          value={open ? query : selected?.label ?? ""}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
        />
        {selected && !open && (
          <button
            type="button"
            className="searchable-clear"
            aria-label="Quitar selección"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pick("")}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {open && (
        <div className="searchable-list">
          {filtered.length === 0 ? (
            <div className="searchable-empty">{emptyLabel}</div>
          ) : (
            filtered.map((o) => (
              <button
                type="button"
                key={o.value}
                className={cn("searchable-item", o.value === value && "active")}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(o.value)}
              >
                <span>{o.label}</span>
                {o.hint && <small>{o.hint}</small>}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
