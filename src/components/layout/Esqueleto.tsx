// Silueta de la app mientras llegan los datos: el menú y la forma de la
// pantalla aparecen al instante, en vez de una página en blanco.

export function EsqueletoPagina() {
  return (
    <div role="status" aria-label="Cargando datos" className="p-8 space-y-6">
      <div className="space-y-2">
        <div className="esqueleto h-7 w-64" />
        <div className="esqueleto h-4 w-80" />
      </div>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-borde bg-white p-5 shadow-sm space-y-3">
            <div className="esqueleto h-9 w-9" />
            <div className="esqueleto h-7 w-24" />
            <div className="esqueleto h-4 w-32" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-borde bg-white p-5 shadow-sm space-y-4">
        <div className="esqueleto h-5 w-56" />
        {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="esqueleto h-6 w-full" />)}
      </div>
      <span className="sr-only">Cargando datos…</span>
    </div>
  );
}

export function EsqueletoApp() {
  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      <aside aria-hidden className="w-56 shrink-0 h-screen sticky top-0 bg-[var(--color-sidebar)] p-4 space-y-3">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-9 rounded-xl bg-white/[0.07]" />)}
      </aside>
      <div className="flex-1 min-w-0"><EsqueletoPagina /></div>
    </div>
  );
}
