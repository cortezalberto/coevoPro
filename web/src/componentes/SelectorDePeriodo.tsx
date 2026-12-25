"use client";

/** El mes que muestra la pantalla (6c): vive en la dirección (`?periodo=AAAA-MM`), así se puede
 * compartir y "atrás" vuelve al mes anterior. */

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef } from "react";

/** Un mes completo. Al tipear el año, el campo pasa por `0002`, `0020`...: esos no se piden. */
const _MES = /^2[0-9]{3}-(0[1-9]|1[0-2])$/;

export function SelectorDePeriodo({ ruta, periodo }: { ruta: string; periodo: string }) {
  const router = useRouter();
  const id = useId();
  const campoRef = useRef<HTMLInputElement>(null);

  function pedir(elegido: string | undefined) {
    if (elegido && _MES.test(elegido) && elegido !== periodo) {
      router.push(`${ruta}?periodo=${elegido}`);
    }
  }

  // Un mes elegido antes de que la página termine de cargar no dispara `onChange`: se pide al montar.
  // biome-ignore lint/correctness/useExhaustiveDependencies: sólo al montar; después alcanza `onChange`.
  useEffect(() => pedir(campoRef.current?.value), []);

  return (
    <div className="campo selector-de-periodo">
      <label htmlFor={id}>Período</label>
      <input
        ref={campoRef}
        id={id}
        type="month"
        autoComplete="off"
        defaultValue={periodo}
        onChange={(evento) => pedir(evento.target.value)}
      />
    </div>
  );
}
