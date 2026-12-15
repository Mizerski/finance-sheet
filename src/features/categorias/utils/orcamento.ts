import type { DiaProjetado } from '@/features/projecao/utils/projecao'
import type { DataISO } from '@/shared/lib/datas'
import type { Categoria } from '../model/categoria'

/** `passou`: o que já saiu passa do limite. `vai-passar`: só passa com o que ainda está previsto. `perto`: 80% ou mais. */
export type EstadoOrcamento = 'dentro' | 'perto' | 'vai-passar' | 'passou'

/** A partir de quanto do limite o orçamento avisa que está perto. */
const PERTO = 0.8

/** Uma categoria com limite num mês: o que já saiu, o que ainda está previsto e quanto sobra (negativo = passou). */
export interface OrcamentoDoMes {
  categoriaId: string
  nome: string
  cor: string
  limiteCentavos: number
  /** Saídas do mês até hoje. */
  gastoCentavos: number
  /** Saídas previstas do dia seguinte até o fim do mês. */
  previstoCentavos: number
  sobraCentavos: number
  estado: EstadoOrcamento
}

/** A categoria tem um limite por mês (só as de saída). */
export function temLimite(c: Categoria): c is Categoria & { orcamentoCentavos: number } {
  return c.tipo === 'saida' && (c.orcamentoCentavos ?? 0) > 0
}

function estadoDe(limite: number, gasto: number, previsto: number): EstadoOrcamento {
  if (gasto > limite) return 'passou'
  if (gasto + previsto > limite) return 'vai-passar'
  return gasto + previsto >= limite * PERTO ? 'perto' : 'dentro'
}

/**
 * O orçamento de cada categoria com limite, nos dias de um mês: quem passou primeiro, depois o mais perto do limite.
 * `dias` já vem só com o mês; o que é de depois de `hoje` conta como previsto.
 */
export function orcamentosDoMes(dias: DiaProjetado[], categorias: Categoria[], hoje: DataISO): OrcamentoDoMes[] {
  const comLimite = categorias.filter(temLimite)
  if (!comLimite.length) return []
  const gasto = new Map<string, number>()
  const previsto = new Map<string, number>()
  for (const d of dias) {
    const soma = d.data <= hoje ? gasto : previsto
    for (const o of d.ocorrencias) {
      if (o.tipo === 'saida') soma.set(o.categoriaId, (soma.get(o.categoriaId) ?? 0) + o.valorCentavos)
    }
  }
  return comLimite
    .map((c) => {
      const gastoCentavos = gasto.get(c.id) ?? 0
      const previstoCentavos = previsto.get(c.id) ?? 0
      return {
        categoriaId: c.id,
        nome: c.nome,
        cor: c.cor,
        limiteCentavos: c.orcamentoCentavos,
        gastoCentavos,
        previstoCentavos,
        sobraCentavos: c.orcamentoCentavos - gastoCentavos - previstoCentavos,
        estado: estadoDe(c.orcamentoCentavos, gastoCentavos, previstoCentavos),
      }
    })
    .sort((a, b) => usoDe(b) - usoDe(a))
}

/** Quanto do limite o mês consome, contando o previsto (1 = o limite todo). */
export function usoDe(o: Pick<OrcamentoDoMes, 'limiteCentavos' | 'gastoCentavos' | 'previstoCentavos'>): number {
  return (o.gastoCentavos + o.previstoCentavos) / o.limiteCentavos
}

/** Soma dos orçamentos do mês, para o número do topo do card. */
export function somarOrcamentos(orcamentos: OrcamentoDoMes[]) {
  const soma = (campo: 'limiteCentavos' | 'gastoCentavos' | 'previstoCentavos') => orcamentos.reduce((t, o) => t + o[campo], 0)
  const limiteCentavos = soma('limiteCentavos')
  const gastoCentavos = soma('gastoCentavos')
  const previstoCentavos = soma('previstoCentavos')
  return {
    limiteCentavos,
    gastoCentavos,
    previstoCentavos,
    sobraCentavos: limiteCentavos - gastoCentavos - previstoCentavos,
    passando: orcamentos.filter((o) => o.estado === 'passou' || o.estado === 'vai-passar').length,
  }
}

/** Média por mês do que saiu numa categoria nos dias dados (meses inteiros), para sugerir um limite; 0 sem gastos. */
export function mediaMensalDaCategoria(dias: DiaProjetado[], categoriaId: string, meses: number): number {
  let total = 0
  for (const d of dias) {
    for (const o of d.ocorrencias) if (o.tipo === 'saida' && o.categoriaId === categoriaId) total += o.valorCentavos
  }
  return meses > 0 ? Math.round(total / meses / 100) * 100 : 0
}
