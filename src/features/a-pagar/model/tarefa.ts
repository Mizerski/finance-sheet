import type { DataISO } from '@/shared/lib/datas'

/** Até quantas letras cabe numa tarefa. */
export const MAX_TAREFA = 120

/** Tarefas feitas há mais dias que isso saem da lista (continuam nos dados). */
export const DIAS_DAS_FEITAS = 30

/**
 * Uma tarefa solta da lista "A pagar": algo para lembrar que não é um lançamento ("ligar para o banco").
 * Não tem valor e não muda saldo nem projeção.
 */
export interface Tarefa {
  id: string
  texto: string
  /** Dia para fazer; ausente = sem data. */
  data?: DataISO
  /** Dia em que foi marcada como feita; ausente = ainda a fazer. */
  feitaEm?: DataISO
  criadaEm: DataISO
}

/** As tarefas da lista, separadas: a fazer (atrasadas, de hoje, com data e sem data, nessa ordem) e feitas há pouco. */
export interface ListaDeTarefas {
  aFazer: Tarefa[]
  feitas: Tarefa[]
  /** Quantas pedem atenção agora: as atrasadas e as de hoje. */
  agora: number
}

const DIA = 86_400_000

/** Organiza as tarefas para o painel; as com data vêm antes, da mais antiga para a mais nova. */
export function organizarTarefas(tarefas: Tarefa[], hoje: DataISO): ListaDeTarefas {
  const aFazer = tarefas
    .filter((t) => !t.feitaEm)
    .sort((a, b) => (a.data ?? '9999').localeCompare(b.data ?? '9999') || a.criadaEm.localeCompare(b.criadaEm))
  const limite = Date.parse(hoje) - DIAS_DAS_FEITAS * DIA
  const feitas = tarefas
    .filter((t) => t.feitaEm && Date.parse(t.feitaEm) >= limite)
    .sort((a, b) => b.feitaEm!.localeCompare(a.feitaEm!))
  return { aFazer, feitas, agora: aFazer.filter((t) => t.data && t.data <= hoje).length }
}

/** A tarefa marcada como feita em `hoje` (ou de volta para a fazer). */
export function tarefaFeita(t: Tarefa, feita: boolean, hoje: DataISO): Tarefa {
  if (feita) return { ...t, feitaEm: hoje }
  const { feitaEm: _, ...aFazer } = t
  return aFazer
}

/** Só as tarefas válidas de um arquivo (backup ou dados antigos). */
export function tarefasValidas(lista: unknown): Tarefa[] {
  if (!Array.isArray(lista)) return []
  const data = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
  return lista
    .filter((t): t is Tarefa => !!t && typeof t === 'object' && typeof t.id === 'string' && typeof t.texto === 'string' && data(t.criadaEm))
    .map((t) => ({
      id: t.id,
      texto: t.texto.slice(0, MAX_TAREFA),
      criadaEm: t.criadaEm,
      ...(data(t.data) ? { data: t.data } : {}),
      ...(data(t.feitaEm) ? { feitaEm: t.feitaEm } : {}),
    }))
}
