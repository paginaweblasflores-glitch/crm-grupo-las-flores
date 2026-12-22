// Línea de avance pegada al borde superior de la pantalla (como la del
// sistema de Logística): la página sigue a la vista mientras llegan los datos.
// Naranja de la marca: se ve tanto sobre el ingreso oscuro como sobre el menú
// y el fondo claro.
export function BarraCarga({ avance }: { avance: number }) {
  // Un mínimo visible para que se note que empezó.
  const porcentaje = Math.max(8, Math.round(avance * 100));
  return (
    <div
      role="progressbar"
      aria-label="Cargando"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={porcentaje}
      className="no-imprimir fixed inset-x-0 top-0 z-[200] h-[3px]"
    >
      <div
        className="h-full bg-[var(--color-naranja)] shadow-[0_0_8px_rgba(224,138,62,0.9)] transition-[width] duration-300 ease-out"
        style={{ width: `${porcentaje}%` }}
      />
    </div>
  );
}
