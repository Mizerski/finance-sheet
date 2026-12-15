import type { Categoria } from '@/features/categorias/model/categoria'
import { diasNoPeriodo, gastosPorCategoria, type GastoCategoria, type Projecao } from '@/features/projecao/utils/projecao'
import { somarDias, type DataISO } from '@/shared/lib/datas'

/** Quantos dias a tela Hoje olha para a frente, contando hoje. */
export const DIAS_PELA_FRENTE = 14

/** Quantas categorias aparecem em "Onde mais gastou". */
const MAX_CATEGORIAS = 3

/** Cor do valor: entrada azul, saída vermelha, aporte de meta ocre; transferência sem cor. */
export type TomDoItem = 'entrada' | 'saida' | 'economia' | 'transferencia'

export interface ItemDoDia {
  chave: string
  nome: string
  /** Com sinal: positivo entra, negativo sai. */
  centavos: number
  tom: TomDoItem
}

/** Um dia com movimento nos próximos dias, com o saldo depois dele. */
export interface DiaPelaFrente {
  data: DataISO
  itens: ItemDoDia[]
  saldoCentavos: number | null
}

/** Os dias com movimento de hoje em diante (`dias` dias), com o que acontece em cada um e o saldo no fim dele. */
export function proximosDias(projecoes: Projecao[], hoje: DataISO, dias = DIAS_PELA_FRENTE): DiaPelaFrente[] {
  return diasNoPeriodo(projecoes, { de: hoje, ate: somarDias(hoje, dias - 1) })
    .filter((d) => d.noCalculo)
    .map((d) => ({
      data: d.data,
      saldoCentavos: d.saldoCentavos,
      itens: [
        ...d.ocorrencias.map((o, i): ItemDoDia => ({
          chave: `o:${o.lancamentoId}:${i}`,
          nome: o.descricao,
          centavos: o.tipo === 'entrada' ? o.valorCentavos : -o.valorCentavos,
          tom: o.tipo,
        })),
        ...d.transferencias.map((t, i): ItemDoDia => ({
          chave: `t:${t.lancamentoId}:${t.sentido}:${i}`,
          nome: t.descricao,
          centavos: t.sentido === 'entrada' ? t.valorCentavos : -t.valorCentavos,
          tom: 'transferencia',
        })),
        ...d.aportes.map((a, i): ItemDoDia => ({
          chave: `a:${a.metaId}:${i}`,
          nome: a.valorCentavos < 0 ? `Usou da meta ${a.nome}` : `Meta ${a.nome}`,
          centavos: -a.valorCentavos,
          tom: 'economia',
        })),
      ],
    }))
    .filter((d) => d.itens.length > 0)
}

/** O mês de hoje, do dia 1º até hoje: quanto entrou, saiu, foi para as metas e sobrou, e onde mais se gastou. */
export interface MesAteAgora {
  entrouCentavos: number
  saiuCentavos: number
  guardouCentavos: number
  sobrouCentavos: number
  maiores: GastoCategoria[]
}

export function mesAteAgora(projecoes: Projecao[], categorias: Categoria[], hoje: DataISO): MesAteAgora {
  const dias = diasNoPeriodo(projecoes, { de: `${hoje.slice(0, 7)}-01`, ate: hoje }).filter((d) => d.noCalculo)
  const soma = (valor: (d: (typeof dias)[number]) => number) => dias.reduce((t, d) => t + valor(d), 0)
  const entrouCentavos = soma((d) => d.entradasCentavos)
  const saiuCentavos = soma((d) => d.saidasFixasCentavos + d.saidasVariaveisCentavos)
  const guardouCentavos = soma((d) => d.economiaCentavos)
  return {
    entrouCentavos,
    saiuCentavos,
    guardouCentavos,
    sobrouCentavos: entrouCentavos - saiuCentavos - guardouCentavos,
    maiores: gastosPorCategoria(dias, categorias).slice(0, MAX_CATEGORIAS),
  }
}
