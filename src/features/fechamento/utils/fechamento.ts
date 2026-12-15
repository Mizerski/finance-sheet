import type { Categoria } from '@/features/categorias/model/categoria'
import { orcamentosDoMes, type OrcamentoDoMes } from '@/features/categorias/utils/orcamento'
import {
  diasNoPeriodo,
  gastosPorCategoria,
  gastosPorTag,
  totalEvitavel,
  type DiaProjetado,
  type GastoCategoria,
  type Projecao,
} from '@/features/projecao/utils/projecao'
import type { Tag } from '@/features/tags/model/tag'
import type { DataISO } from '@/shared/lib/datas'
import { deslocar, diasDoPeriodo, periodoDe, type Periodo } from '@/shared/lib/periodo'

/** Diferença mínima para uma categoria entrar em "o que mudou": abaixo disso é ruído. */
const MINIMO_DA_VARIACAO = 1000

/** Quantas categorias aparecem em cada lado de "o que mudou" (subiram e caíram). */
const MAX_VARIACOES = 3

export interface Totais {
  entrouCentavos: number
  saiuCentavos: number
  /** O que foi para as metas. */
  guardouCentavos: number
  /** Entrou − saiu − metas. */
  sobrouCentavos: number
}

/** Uma categoria que gastou mais ou menos que no mês anterior. */
export interface VariacaoCategoria {
  categoriaId: string
  nome: string
  cor: string
  atualCentavos: number
  anteriorCentavos: number
  /** Positivo = gastou mais agora. */
  diferencaCentavos: number
}

/**
 * Como um mês fechou (ou está até hoje) e a comparação com o anterior. Num mês em andamento, o anterior vai só até
 * o mesmo dia, para comparar o mesmo pedaço.
 */
export interface Fechamento {
  /** Do dia 1º ao fim do mês ou, no mês de hoje, até hoje. */
  periodo: Periodo
  fechado: boolean
  totais: Totais
  saldoFinalCentavos: number | null
  /** null quando o mês anterior não está inteiro no cálculo. */
  anterior: { periodo: Periodo; totais: Totais } | null
  /** Gastos por categoria, do maior para o menor. */
  categorias: GastoCategoria[]
  subiram: VariacaoCategoria[]
  cairam: VariacaoCategoria[]
  /** Gastos com tag evitável; null se não há tag evitável cadastrada. */
  evitavelCentavos: number | null
  orcamentos: OrcamentoDoMes[]
}

export function totaisDosDias(dias: DiaProjetado[]): Totais {
  const soma = (valor: (d: DiaProjetado) => number) => dias.reduce((t, d) => t + valor(d), 0)
  const entrouCentavos = soma((d) => d.entradasCentavos)
  const saiuCentavos = soma((d) => d.saidasFixasCentavos + d.saidasVariaveisCentavos)
  const guardouCentavos = soma((d) => d.economiaCentavos)
  return { entrouCentavos, saiuCentavos, guardouCentavos, sobrouCentavos: entrouCentavos - saiuCentavos - guardouCentavos }
}

/** O mesmo pedaço do mês anterior: inteiro se o mês fechou, senão até o mesmo dia (ou o último, se o mês é mais curto). */
function pedacoAnterior(mes: Periodo, ate: DataISO): Periodo {
  const anterior = deslocar(mes, -1)
  if (ate === mes.ate) return anterior
  const dia = `${anterior.de.slice(0, 8)}${ate.slice(8, 10)}`
  return { de: anterior.de, ate: dia < anterior.ate ? dia : anterior.ate }
}

function variacoes(atual: GastoCategoria[], anterior: GastoCategoria[]): VariacaoCategoria[] {
  const antes = new Map(anterior.map((g) => [g.categoriaId, g]))
  const agora = new Map(atual.map((g) => [g.categoriaId, g]))
  return [...new Set([...agora.keys(), ...antes.keys()])]
    .map((id) => {
      const base = agora.get(id) ?? antes.get(id)!
      const atualCentavos = agora.get(id)?.totalCentavos ?? 0
      const anteriorCentavos = antes.get(id)?.totalCentavos ?? 0
      return { categoriaId: id, nome: base.nome, cor: base.cor, atualCentavos, anteriorCentavos, diferencaCentavos: atualCentavos - anteriorCentavos }
    })
    .filter((v) => Math.abs(v.diferencaCentavos) >= MINIMO_DA_VARIACAO)
}

interface Entrada {
  projecoes: Projecao[]
  categorias: Categoria[]
  tags: Tag[]
  /** Qualquer dia do mês que se quer ver. */
  mes: DataISO
  hoje: DataISO
}

/** O fechamento de um mês; null se o mês é futuro ou nenhum dia dele está no cálculo. */
export function fecharMes({ projecoes, categorias, tags, mes, hoje }: Entrada): Fechamento | null {
  const inteiro = periodoDe('mes', mes)
  if (inteiro.de > hoje) return null
  const fechado = inteiro.ate < hoje
  const periodo = { de: inteiro.de, ate: fechado ? inteiro.ate : hoje }
  const dias = diasNoPeriodo(projecoes, periodo).filter((d) => d.noCalculo)
  if (!dias.length) return null

  const periodoAnterior = pedacoAnterior(inteiro, periodo.ate)
  const diasAnteriores = diasNoPeriodo(projecoes, periodoAnterior)
  const comparavel = diasAnteriores.length === diasDoPeriodo(periodoAnterior) && diasAnteriores.every((d) => d.noCalculo)
  const porCategoria = gastosPorCategoria(dias, categorias)
  const mudou = comparavel ? variacoes(porCategoria, gastosPorCategoria(diasAnteriores, categorias)) : []

  return {
    periodo,
    fechado,
    totais: totaisDosDias(dias),
    saldoFinalCentavos: dias.at(-1)?.saldoCentavos ?? null,
    anterior: comparavel ? { periodo: periodoAnterior, totais: totaisDosDias(diasAnteriores) } : null,
    categorias: porCategoria,
    subiram: mudou
      .filter((v) => v.diferencaCentavos > 0)
      .sort((a, b) => b.diferencaCentavos - a.diferencaCentavos)
      .slice(0, MAX_VARIACOES),
    cairam: mudou
      .filter((v) => v.diferencaCentavos < 0)
      .sort((a, b) => a.diferencaCentavos - b.diferencaCentavos)
      .slice(0, MAX_VARIACOES),
    evitavelCentavos: tags.some((t) => t.evitavel) ? totalEvitavel(gastosPorTag(dias, tags)) : null,
    orcamentos: orcamentosDoMes(dias, categorias, hoje),
  }
}

/** O primeiro dia do mês anterior ao de `data`. */
export function mesAnterior(data: DataISO): DataISO {
  return deslocar(periodoDe('mes', data), -1).de
}

/** O primeiro dia do mês seguinte ao de `data`. */
export function mesSeguinte(data: DataISO): DataISO {
  return deslocar(periodoDe('mes', data), 1).de
}
