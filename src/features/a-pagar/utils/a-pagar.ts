import { ehCartao, type Caixa } from '@/features/caixas/model/caixa'
import type { Lancamento } from '@/features/lancamentos/model/lancamento'
import { diasNoPeriodo, type Projecao } from '@/features/projecao/utils/projecao'
import { diasNoMes, formatarDiaMes, somarDias, type DataISO } from '@/shared/lib/datas'
import { chaveDaRef, type ContaAPagar, type RefContaAPagar } from '../model/conta-a-pagar'

/** Até quantos meses para trás uma conta sem o check continua aparecendo como atrasada. */
const MESES_ATRASO = 2
/** No fim do mês, a lista também mostra o que vence nos próximos dias. */
const DIAS_A_FRENTE = 7

export function inicioDoMes(data: DataISO): DataISO {
  return `${data.slice(0, 7)}-01`
}

export function fimDoMes(data: DataISO): DataISO {
  const ano = Number(data.slice(0, 4))
  const mes = Number(data.slice(5, 7))
  return `${data.slice(0, 7)}-${String(diasNoMes(ano, mes)).padStart(2, '0')}`
}

function mesesAntes(data: DataISO, meses: number): DataISO {
  const ano = Number(data.slice(0, 4))
  const mes = Number(data.slice(5, 7)) - 1 - meses
  const d = new Date(ano, mes, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

/** O período que a lista olha: dos atrasados de até `MESES_ATRASO` meses ao fim do mês (ou uma semana à frente). */
export function janelaAPagar(hoje: DataISO): { de: DataISO; ate: DataISO } {
  const semana = somarDias(hoje, DIAS_A_FRENTE)
  const fim = fimDoMes(hoje)
  return { de: mesesAntes(hoje, MESES_ATRASO), ate: semana > fim ? semana : fim }
}

interface Entrada {
  caixas: Caixa[]
  lancamentos: Lancamento[]
  /** Projeção de cada caixa, pelo id (`useProjecoesDosCaixas`). */
  porCaixa: Map<string, Projecao[]>
  de: DataISO
  ate: DataISO
}

/**
 * As vezes das contas que a pessoa quer conferir, entre `de` e `ate`, pela projeção de cada caixa (com as exceções,
 * os dias pulados e as mudanças de dia). Entram as saídas com `lembrarDesde` (a partir dele, fora do cartão, cujas
 * compras a fatura paga) e as faturas de cartão, no vencimento, pela conta que paga.
 */
export function contasAPagar({ caixas, lancamentos, porCaixa, de, ate }: Entrada): ContaAPagar[] {
  const lembrar = new Map(lancamentos.filter((l) => l.lembrarDesde && l.tipo === 'saida').map((l) => [l.id, l]))
  const cartoes = new Map(caixas.filter(ehCartao).map((c) => [c.id, c]))
  const contas: ContaAPagar[] = []

  const incluir = (ref: RefContaAPagar, resto: Omit<ContaAPagar, 'chave' | 'ref'>) =>
    contas.push({ chave: chaveDaRef(ref), ref, ...resto })

  for (const caixa of caixas) {
    if (ehCartao(caixa)) continue
    for (const dia of diasNoPeriodo(porCaixa.get(caixa.id) ?? [], { de, ate })) {
      for (const o of dia.ocorrencias) {
        const l = lembrar.get(o.lancamentoId)
        const data = o.movidaDe ?? dia.data
        if (!l || data < l.lembrarDesde!) continue
        incluir(
          { origem: 'lancamento', lancamentoId: l.id, data },
          {
            descricao: o.descricao,
            valorCentavos: o.valorCentavos,
            vence: dia.data,
            caixaId: caixa.id,
            categoriaId: o.categoriaId,
            pago: !!l.pagos?.includes(data),
          },
        )
      }
      for (const m of dia.transferencias) {
        if (!m.fatura || m.sentido !== 'saida') continue
        const cartao = cartoes.get(m.fatura.cartaoId)
        if (!cartao) continue
        incluir(
          { origem: 'fatura', cartaoId: cartao.id, fechamento: m.fatura.fechamento },
          {
            descricao: `Fatura ${cartao.nome}`,
            valorCentavos: m.valorCentavos,
            vence: dia.data,
            caixaId: caixa.id,
            pago: !!cartao.faturasPagas?.includes(m.fatura.fechamento),
          },
        )
      }
    }
  }
  return contas.sort((a, b) => a.vence.localeCompare(b.vence) || a.descricao.localeCompare(b.descricao, 'pt-BR'))
}

export interface ListaAPagar {
  /** Venceram antes de hoje e ainda não têm o check. */
  atrasadas: ContaAPagar[]
  hoje: ContaAPagar[]
  /** Ainda este mês (e, no fim do mês, a semana seguinte). */
  proximas: ContaAPagar[]
  /** As do mês (e as de antes) que já têm o check, das mais recentes para as mais antigas. */
  pagas: ContaAPagar[]
  /** Quanto falta pagar: atrasadas, hoje e próximas. */
  faltaCentavos: number
}

/** Separa a lista em atrasadas, hoje, próximas e pagas. Pagas de meses anteriores ficam de fora. */
export function organizarAPagar(contas: ContaAPagar[], hoje: DataISO): ListaAPagar {
  const mes = inicioDoMes(hoje)
  const abertas = contas.filter((c) => !c.pago)
  const atrasadas = abertas.filter((c) => c.vence < hoje)
  const deHoje = abertas.filter((c) => c.vence === hoje)
  const proximas = abertas.filter((c) => c.vence > hoje)
  const pagas = contas.filter((c) => c.pago && c.vence >= mes).reverse()
  const faltaCentavos = abertas.reduce((t, c) => t + c.valorCentavos, 0)
  return { atrasadas, hoje: deHoje, proximas, pagas, faltaCentavos }
}

/** Quantas pedem atenção agora: as atrasadas e as de hoje (o número no botão do cabeçalho). */
export function contarPendentesAgora(lista: ListaAPagar): number {
  return lista.atrasadas.length + lista.hoje.length
}

/** "venceu ontem", "venceu há 3 dias", "vence hoje", "vence amanhã", "vence em 05/12". */
export function quandoVence(vence: DataISO, hoje: DataISO): string {
  const dias = Math.round((Date.parse(vence) - Date.parse(hoje)) / 86_400_000)
  if (dias === 0) return 'vence hoje'
  if (dias === 1) return 'vence amanhã'
  if (dias === -1) return 'venceu ontem'
  if (dias < 0) return `venceu há ${-dias} dias`
  return `vence em ${formatarDiaMes(vence)}`
}

/**
 * Saídas fixas de conta que ainda não estão na lista e continuam valendo (recorrentes sem fim ou com fim neste mês
 * em diante, únicas deste mês em diante): o que o botão "Pôr as fixas na lista" liga de uma vez.
 */
export function fixasForaDaLista(lancamentos: Lancamento[], caixas: Caixa[], hoje: DataISO): Lancamento[] {
  const mes = inicioDoMes(hoje)
  const cartoes = new Set(caixas.filter(ehCartao).map((c) => c.id))
  return lancamentos.filter(
    (l) =>
      l.tipo === 'saida' &&
      l.natureza === 'fixa' &&
      !l.lembrarDesde &&
      !cartoes.has(l.caixaId) &&
      (l.recorrencia.tipo === 'unica' ? l.recorrencia.data >= mes : !l.fim || l.fim >= mes),
  )
}
