import { chaveDe } from '@/features/lancamentos/utils/conhecidos'
import { ErroDeLeitura, type ExtratoLido, type MovimentoDoExtrato } from '../model/extrato'
import { lerData, lerDinheiro, limparDescricao } from './valores'

const SEPARADORES = [';', ',', '\t', '|'] as const

/** Nomes de coluna que os bancos usam, já sem acento e em minúsculas, do mais certo ao mais vago. */
const NOMES = {
  data: ['data', 'date', 'data lancamento', 'data do lancamento', 'data movimento', 'data da compra', 'data mov', 'dt'],
  descricao: ['descricao', 'title', 'titulo', 'estabelecimento', 'historico', 'lancamento', 'detalhes', 'description', 'memo'],
  valor: ['valor', 'amount', 'valor (r$)', 'valor r$', 'valor em r$', 'quantia', 'montante'],
  saida: ['debito', 'saida', 'saidas', 'debito (r$)'],
  entrada: ['credito', 'entrada', 'entradas', 'credito (r$)'],
}

/** Separa uma linha respeitando aspas ("a;b" é uma célula só, "" é uma aspa). */
function celulas(linha: string, separador: string): string[] {
  const saida: string[] = []
  let atual = ''
  let entreAspas = false
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i]
    if (c === '"') {
      if (entreAspas && linha[i + 1] === '"') {
        atual += '"'
        i++
      } else entreAspas = !entreAspas
    } else if (c === separador && !entreAspas) {
      saida.push(atual.trim())
      atual = ''
    } else atual += c
  }
  saida.push(atual.trim())
  return saida
}

/** O separador que mais divide as linhas em três colunas ou mais. */
function acharSeparador(linhas: string[]): string {
  const amostra = linhas.slice(0, 30)
  const pontos = SEPARADORES.map((s) => amostra.filter((l) => celulas(l, s).length >= 3).length)
  return SEPARADORES[pontos.indexOf(Math.max(...pontos))]
}

function colunaChamada(cabecalho: string[], nomes: string[]): number {
  for (const nome of nomes) {
    const i = cabecalho.indexOf(nome)
    if (i >= 0) return i
  }
  return -1
}

interface Colunas {
  data: number
  descricoes: number[]
  /** O banco separa o tipo ("Pix enviado") de quem ("Fulano"): as duas colunas viram uma descrição só. */
  juntar: boolean
  valor: number
  saida: number
  entrada: number
  /** Linha do cabeçalho; os movimentos começam depois dela (-1 = sem cabeçalho). */
  linha: number
  positivoEhGasto: boolean
}

/** Procura o cabeçalho nas primeiras linhas (alguns bancos põem o nome da conta e o período antes dele). */
function colunasPeloCabecalho(tabela: string[][]): Colunas | null {
  for (let linha = 0; linha < Math.min(tabela.length, 20); linha++) {
    const cabecalho = tabela[linha].map(chaveDe)
    const data = colunaChamada(cabecalho, NOMES.data)
    const valor = colunaChamada(cabecalho, NOMES.valor)
    const saida = colunaChamada(cabecalho, NOMES.saida)
    const entrada = colunaChamada(cabecalho, NOMES.entrada)
    if (data < 0 || (valor < 0 && saida < 0 && entrada < 0)) continue
    const historico = cabecalho.indexOf('historico')
    const descricao = cabecalho.indexOf('descricao')
    const juntar = historico >= 0 && descricao >= 0
    const descricoes = juntar ? [historico, descricao] : NOMES.descricao.map((n) => cabecalho.indexOf(n)).filter((i) => i >= 0)
    const positivoEhGasto = cabecalho.includes('title') && cabecalho.includes('amount')
    return { data, descricoes, juntar, valor, saida, entrada, linha, positivoEhGasto }
  }
  return null
}

/** Sem cabeçalho: a data é a coluna que mais parece data, o valor a que mais parece dinheiro e a descrição a de texto mais longo. */
function colunasPeloConteudo(tabela: string[][]): Colunas | null {
  const largura = Math.max(...tabela.map((l) => l.length))
  const quantos = (coluna: number, teste: (c: string) => boolean) => tabela.filter((l) => teste(l[coluna] ?? '')).length
  const indices = Array.from({ length: largura }, (_, i) => i)
  const minimo = tabela.length * 0.7
  const data = indices.find((i) => quantos(i, (c) => lerData(c) !== null) >= minimo)
  if (data === undefined) return null
  const valor = indices.find((i) => i !== data && quantos(i, (c) => /[.,]\d{2}\D*$/.test(c) && lerDinheiro(c) !== null) >= minimo)
  if (valor === undefined) return null
  const texto = indices
    .filter((i) => i !== data && i !== valor)
    .map((i) => ({ i, letras: tabela.reduce((total, l) => total + (l[i] ?? '').replace(/[^a-z]/gi, '').length, 0) }))
    .sort((a, b) => b.letras - a.letras)[0]
  const descricoes = texto && texto.letras > 0 ? [texto.i] : []
  return { data, descricoes, juntar: false, valor, saida: -1, entrada: -1, linha: -1, positivoEhGasto: false }
}

/**
 * Lê um extrato em CSV de qualquer banco: acha o separador, o cabeçalho (ou as colunas pelo conteúdo) e monta os
 * movimentos. Aceita uma coluna de valor com sinal ou duas (débito e crédito). Linhas sem data ou sem valor são
 * contadas em `ignoradas` (saldo do dia, totais, rodapé).
 */
export function lerCsv(texto: string): ExtratoLido {
  const linhas = texto.split(/\r\n|\n|\r/).filter((l) => l.trim())
  if (linhas.length === 0) throw new ErroDeLeitura('O arquivo está vazio.')
  const separador = acharSeparador(linhas)
  const tabela = linhas.map((l) => celulas(l, separador))
  const colunas = colunasPeloCabecalho(tabela) ?? colunasPeloConteudo(tabela)
  if (!colunas) {
    throw new ErroDeLeitura('Não achei as colunas de data e de valor neste arquivo. Se o banco oferecer, baixe o extrato em OFX.')
  }

  const movimentos: MovimentoDoExtrato[] = []
  let ignoradas = 0
  for (const linha of tabela.slice(colunas.linha + 1)) {
    const data = lerData(linha[colunas.data] ?? '')
    const saida = colunas.saida >= 0 ? lerDinheiro(linha[colunas.saida] ?? '') : null
    const entrada = colunas.entrada >= 0 ? lerDinheiro(linha[colunas.entrada] ?? '') : null
    const valor = colunas.valor >= 0 ? lerDinheiro(linha[colunas.valor] ?? '') : null
    const centavos = valor || (entrada ? Math.abs(entrada) : 0) - (saida ? Math.abs(saida) : 0)
    if (!data || !centavos) {
      ignoradas++
      continue
    }
    const textos = colunas.descricoes.map((i) => linha[i] ?? '').filter((c) => c.trim())
    const descricao = colunas.juntar ? [...new Set(textos)].join(' - ') : (textos[0] ?? '')
    movimentos.push({ data, descricao: limparDescricao(descricao) || 'Sem descrição', centavos })
  }
  if (movimentos.length === 0) throw new ErroDeLeitura('Não achei nenhum movimento com data e valor neste arquivo.')
  return { formato: 'csv', movimentos, ignoradas, positivoEhGasto: colunas.positivoEhGasto }
}
