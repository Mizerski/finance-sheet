/** Uma conta que quase todo mundo paga todo mês, oferecida nas boas-vindas. */
export interface ContaComum {
  chave: string
  nome: string
  /** Nome de uma das categorias sugeridas de saída. */
  categoria: string
  /** Dia do mês que já vem preenchido. */
  dia: number
  /** false no que é uma média (mercado): não tem boleto, então fica fora da lista "A pagar". */
  fixa: boolean
}

export const CONTAS_COMUNS: readonly ContaComum[] = [
  { chave: 'aluguel', nome: 'Aluguel', categoria: 'Moradia', dia: 10, fixa: true },
  { chave: 'condominio', nome: 'Condomínio', categoria: 'Moradia', dia: 10, fixa: true },
  { chave: 'luz', nome: 'Luz', categoria: 'Contas da casa', dia: 15, fixa: true },
  { chave: 'agua', nome: 'Água', categoria: 'Contas da casa', dia: 15, fixa: true },
  { chave: 'internet', nome: 'Internet', categoria: 'Contas da casa', dia: 20, fixa: true },
  { chave: 'celular', nome: 'Celular', categoria: 'Contas da casa', dia: 20, fixa: true },
  { chave: 'saude', nome: 'Plano de saúde', categoria: 'Saúde', dia: 10, fixa: true },
  { chave: 'mercado', nome: 'Mercado do mês', categoria: 'Mercado', dia: 5, fixa: false },
]

/** O que entra todo mês: o nome vira a descrição do lançamento e escolhe a categoria sugerida. */
export const ENTRADAS_COMUNS = [
  { valor: 'salario', rotulo: 'Salário', categoria: 'Salário' },
  { valor: 'aposentadoria', rotulo: 'Aposentadoria', categoria: 'Aposentadoria' },
  { valor: 'outra', rotulo: 'Outra renda', categoria: 'Outras entradas' },
] as const

export type EntradaComum = (typeof ENTRADAS_COMUNS)[number]['valor']
