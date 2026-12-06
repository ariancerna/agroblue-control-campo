import type { FiltrosHistorial } from "@/lib/data/historial";

/** Arma la URL del historial con los filtros (sin los valores vacíos). */
export function urlHistorial(pathname: string, f: Partial<FiltrosHistorial> & { atencion?: string }) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.desde && f.hasta) {
    p.set("desde", f.desde);
    p.set("hasta", f.hasta);
  } else p.set("periodo", "todo");
  if (f.sector) p.set("sector", f.sector);
  if (f.tipo) p.set("tipo", f.tipo);
  if (f.estado) p.set("estado", f.estado);
  if (f.responsable) p.set("responsable", f.responsable);
  if (f.origen) p.set("origen", f.origen);
  if (f.pagina && f.pagina > 1) p.set("pagina", String(f.pagina));
  if (f.atencion) p.set("atencion", f.atencion);
  return `${pathname}?${p.toString()}`;
}
