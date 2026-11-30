import type { Caixa } from '@/features/caixas/model/caixa'
import type { Lancamento } from '@/features/lancamentos/model/lancamento'
import type { DataISO } from '@/shared/lib/datas'

/** Qual vez de qual conta: uma vez de um lançamento (pela data original) ou a fatura de um cartão (pelo fechamento). */
export type RefContaAPagar =
  | { origem: 'lancamento'; lancamentoId: string; data: DataISO }
  | { origem: 'fatura'; cartaoId: string; fechamento: DataISO }

/** Uma vez de uma conta na lista "A pagar". */
export interface ContaAPagar {
  /** Único na lista: `lancamento:<id>:<data>` ou `fatura:<cartão>:<fechamento>`. */
  chave: string
  ref: RefContaAPagar
  descricao: string
  valorCentavos: number
  /** Dia em que vence (o dia na projeção, já com a mudança de dia). */
  vence: DataISO
  /** Conta de onde sai (na fatura, a conta pagadora). */
  caixaId: string
  categoriaId?: string
  pago: boolean
}

export function chaveDaRef(ref: RefContaAPagar): string {
  return ref.origem === 'lancamento' ? `lancamento:${ref.lancamentoId}:${ref.data}` : `fatura:${ref.cartaoId}:${ref.fechamento}`
}

/** Com a data marcada ou desmarcada, em ordem e sem repetir. */
function comData(lista: DataISO[] | undefined, data: DataISO, pago: boolean): DataISO[] {
  const sem = (lista ?? []).filter((d) => d !== data)
  return pago ? [...sem, data].sort() : sem
}

/** O lançamento com a vez marcada como paga (ou não). */
export function lancamentoComPago(l: Lancamento, data: DataISO, pago: boolean): Lancamento {
  const pagos = comData(l.pagos, data, pago)
  if (pagos.length) return { ...l, pagos }
  const { pagos: _, ...sem } = l
  return sem
}

/** O cartão com a fatura marcada como paga (ou não). */
export function cartaoComFaturaPaga(c: Caixa, fechamento: DataISO, pago: boolean): Caixa {
  const faturasPagas = comData(c.faturasPagas, fechamento, pago)
  if (faturasPagas.length) return { ...c, faturasPagas }
  const { faturasPagas: _, ...sem } = c
  return sem
}

/** Se a lista já está como a ação quer (marcar o que já está marcado não muda nada). */
export function jaEsta(lista: DataISO[] | undefined, data: DataISO, pago: boolean): boolean {
  return (lista ?? []).includes(data) === pago
}

/**
 * Se esta vez está na lista "A pagar" e se já foi paga: saída com `lembrarDesde`, na data original de `data` em
 * diante, fora do cartão. null se não entra na lista.
 */
export function pagamentoDaVez(l: Lancamento | undefined, data: DataISO, caixa: Caixa | undefined): { pago: boolean } | null {
  if (!l?.lembrarDesde || l.tipo !== 'saida' || data < l.lembrarDesde || caixa?.tipo === 'cartao') return null
  return { pago: !!l.pagos?.includes(data) }
}
