"use client";

/**
 * Error inesperado de cualquier pantalla: el mismo estado de error que el resto de la web, en vez de
 * la página en inglés de Next. El detalle queda en los logs del servidor, nunca acá (L-007).
 */

import { Estados } from "../componentes/Estados";

export default function ErrorInesperado({ reset }: { error: Error; reset: () => void }) {
  return <Estados tipo="error" mensaje="Algo salió mal." onReintentar={reset} />;
}
