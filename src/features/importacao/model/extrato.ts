import type { DataISO } from '@/shared/lib/datas'

/** Uma linha do extrato do banco, como veio no arquivo. */
export interface MovimentoDoExtrato {
  data: DataISO
  descricao: string
  /** Com o sinal do arquivo: em conta, positivo entrou e negativo saiu. */
  centavos: number
}

export interface ExtratoLido {
  formato: 'ofx' | 'csv'
  /** Na ordem do arquivo. */
  movimentos: MovimentoDoExtrato[]
  /** Linhas que não deu para ler (sem data ou sem valor). */
  ignoradas: number
  /** O arquivo parece de fatura em que compra vem com valor positivo (CSV de cartão). */
  positivoEhGasto: boolean
}

/** Acima disso o arquivo é recusado: a revisão linha a linha deixa de fazer sentido. */
export const MAX_MOVIMENTOS = 1000

/** Erro com uma frase pronta para a pessoa (arquivo vazio, formato que o app não entende…). */
export class ErroDeLeitura extends Error {}
