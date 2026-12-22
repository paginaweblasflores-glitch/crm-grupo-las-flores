import Image from "next/image";

// Pantalla de carga (al iniciar sesión o recargar), como la de WhatsApp Web:
// logo, barra con el avance real y, al terminar, entra directo al sistema.
export function PantallaCarga({ avance }: { avance: number }) {
  // Un mínimo visible para que la barra no parezca detenida al empezar.
  const porcentaje = Math.max(6, Math.round(avance * 100));
  return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[var(--background)] px-6">
      <div className="w-20 h-20 rounded-full bg-white border border-borde shadow-md flex items-center justify-center overflow-hidden">
        <Image src="/logo.png" alt="Grupo Las Flores" width={72} height={72} className="w-full h-full rounded-full object-cover" priority />
      </div>
      <p className="mt-5 text-lg font-bold text-[var(--color-gris)]">CRM Consorcio Las Flores</p>
      <div
        role="progressbar"
        aria-label="Cargando el sistema"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={porcentaje}
        className="mt-5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[var(--color-crema-oscuro)]"
      >
        <div
          className="h-full rounded-full bg-[var(--color-terracota)] transition-[width] duration-300 ease-out"
          style={{ width: `${porcentaje}%` }}
        />
      </div>
      <p className="cifra mt-3 text-xs text-[var(--color-gris-medio)]">Cargando tus datos… {porcentaje} %</p>
    </div>
  );
}
