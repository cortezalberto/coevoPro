"""En qué período entra lo que se aprueba o se carga tarde (P36, D-141; R14 y R22).

Un período emitido no se reabre: el gasto, el cargo particular o la nota de crédito que llega
después entra en el primer período que todavía no se emitió. Quien implementa el puerto es
`liquidacion`, por el libro; `gastos` no la importa: se lo inyecta la ruta.
"""

from collections.abc import Callable
from datetime import date
from uuid import UUID

from sqlalchemy.orm import Session

PeriodoEmitidoFn = Callable[[Session, UUID, date], bool]


def nada_esta_emitido_todavia(_sesion: Session, _complejo_id: UUID, _periodo: date) -> bool:
    return False


def _primer_dia_del_mes_siguiente(periodo: date) -> date:
    if periodo.month == 12:
        return date(periodo.year + 1, 1, 1)
    return date(periodo.year, periodo.month + 1, 1)


def primer_periodo_no_emitido(
    sesion: Session, complejo_id: UUID, periodo: date, es_periodo_emitido: PeriodoEmitidoFn
) -> date:
    """Se llama con el candado del edificio ya tomado (`cargar_complejo(..., bloquear=True)`): el
    mismo que toma emitir, así el período no se emite entre la lectura y la escritura."""
    candidato = periodo
    while es_periodo_emitido(sesion, complejo_id, candidato):
        candidato = _primer_dia_del_mes_siguiente(candidato)
    return candidato
