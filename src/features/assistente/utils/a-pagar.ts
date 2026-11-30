import type { ContaAPagar } from '@/features/a-pagar/model/conta-a-pagar'
import { contasAPagar, janelaAPagar, organizarAPagar, type ListaAPagar } from '@/features/a-pagar/utils/a-pagar'
import { formatarData } from '@/shared/lib/datas'
import { formatarBRL } from '@/shared/lib/dinheiro'
import type { EntradaRetrato } from './retrato'

/** A lista "A pagar" de hoje, a mesma do painel. */
export function listaAPagar(e: Pick<EntradaRetrato, 'hoje' | 'caixas' | 'lancamentos' | 'porCaixa'>): ListaAPagar {
  const { de, ate } = janelaAPagar(e.hoje)
  return organizarAPagar(contasAPagar({ caixas: e.caixas, lancamentos: e.lancamentos, porCaixa: e.porCaixa, de, ate }), e.hoje)
}

function linha(c: ContaAPagar): string {
  return `- ${formatarData(c.vence)}: ${c.descricao}, ${formatarBRL(c.valorCentavos)}.`
}

function grupo(titulo: string, contas: ContaAPagar[], max: number): string[] {
  if (!contas.length) return []
  const total = contas.reduce((t, c) => t + c.valorCentavos, 0)
  const linhas = [`${titulo} (${contas.length}, somando ${formatarBRL(total)}):`, ...contas.slice(0, max).map(linha)]
  if (contas.length > max) linhas.push(`- E mais ${contas.length - max}.`)
  return linhas
}

/**
 * A lista "A pagar" em texto para o modelo, já somada: atrasadas, hoje, próximas e quantas foram pagas.
 * Vazia (ninguém marcou "Lembrar de pagar" e não há fatura no período), devolve null.
 */
export function textoAPagar(lista: ListaAPagar, max: number, comPagas = false): string | null {
  const abertas = lista.atrasadas.length + lista.hoje.length + lista.proximas.length
  if (!abertas && !lista.pagas.length) return null
  const linhas = [
    abertas
      ? `- Falta pagar ${formatarBRL(lista.faltaCentavos)} em ${abertas} conta${abertas > 1 ? 's' : ''}; ${lista.pagas.length} já marcada${lista.pagas.length === 1 ? '' : 's'} como paga${lista.pagas.length === 1 ? '' : 's'} neste mês.`
      : `- Tudo pago: as ${lista.pagas.length} contas do mês já estão marcadas como pagas.`,
    ...grupo('Atrasadas, sem o check', lista.atrasadas, max),
    ...grupo('Vencem hoje', lista.hoje, max),
    ...grupo('Ainda vão vencer', lista.proximas, max),
    ...(comPagas ? grupo('Já pagas', lista.pagas, max) : []),
  ]
  return linhas.join('\n')
}
