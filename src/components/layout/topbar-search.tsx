"use client";

import { useEffect, useRef, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

/** A dónde lleva cada búsqueda: por código directo al registro; si no, al historial filtrado. */
function destinoDeBusqueda(texto: string): string {
  const q = texto.trim();
  const atencion = q.match(/^at-?(\d+)$/i);
  if (atencion) return `/historial?atencion=AT-${atencion[1].padStart(4, "0")}`;
  const ticket = q.match(/^#?t-?(\d+)$/i);
  if (ticket) return `/mesa-de-ayuda/${encodeURIComponent(`#T-${ticket[1].padStart(4, "0")}`)}`;
  const insumo = q.match(/^ins-?(\d+)$/i);
  if (insumo) return `/stock?q=${encodeURIComponent(`INS-${insumo[1].padStart(3, "0")}`)}`;
  return `/historial?q=${encodeURIComponent(q)}`;
}

export function TopbarSearch() {
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const buscar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const texto = inputRef.current?.value ?? "";
    if (!texto.trim()) return;
    router.push(destinoDeBusqueda(texto));
    inputRef.current?.blur();
  };

  return (
    <form role="search" onSubmit={buscar} className="hidden shrink-0 md:block">
      <label className="flex w-[310px] cursor-text items-center gap-2 rounded-md bg-bg-canvas px-3 py-2 focus-within:shadow-focus">
        <Search size={16} className="shrink-0 text-text-muted" aria-hidden />
        <input
          ref={inputRef}
          type="search"
          aria-label="Buscar atención, insumo o ticket"
          placeholder="Buscar atención, insumo o ticket…"
          className="min-w-0 flex-1 bg-transparent text-small-regular text-text-primary outline-none placeholder:text-text-muted [&::-webkit-search-cancel-button]:appearance-none"
        />
        <kbd className="shrink-0 rounded-[4px] border border-border-default bg-bg-surface px-1.5 py-px font-sans text-caption text-text-muted">
          Ctrl K
        </kbd>
      </label>
    </form>
  );
}
