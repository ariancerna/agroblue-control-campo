// Mientras carga una pantalla se mantiene el espacio de la barra superior.
export default function Cargando() {
  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-col">
      <div className="h-[68px] shrink-0 border-b border-border-default bg-bg-surface" />
      <span className="sr-only">Cargando…</span>
    </div>
  );
}
