import { descreverRecorrencia, ROTULO_NATUREZA, ROTULO_TIPO } from '@/features/lancamentos/constants/textos'
import { ehTransferencia, type Lancamento } from '@/features/lancamentos/model/lancamento'
import { formatarData } from '@/shared/lib/datas'
import type { DadosFinancas } from '@/store/model/dados'
import { dinheiro, montarCsv, type Celula } from './csv'

/**
 * Os lançamentos como estão cadastrados, um por linha (o recorrente aparece uma vez, com a repetição escrita).
 * `totais` traz a coluna do total no período da tela ("Total em 2026"), quando a lista o mostra.
 */
export function csvDosLancamentos(
  lancamentos: readonly Lancamento[],
  dados: DadosFinancas,
  totais?: { rotulo: string; porLancamento: Map<string, number> },
): string {
  const nome = (lista: readonly { id: string; nome: string }[], id: string | undefined) =>
    (id && lista.find((item) => item.id === id)?.nome) || ''
  const cabecalho: Celula[] = [
    'Descrição',
    'Tipo',
    'Valor',
    'Categoria',
    'Tag',
    'Pasta',
    'Caixa',
    'Vai para',
    'Natureza',
    'Repetição',
    'Começa em',
    'Termina em',
    ...(totais ? [totais.rotulo] : []),
    'Nota',
  ]
  const linhas = lancamentos.map((l): Celula[] => [
    l.descricao,
    ROTULO_TIPO[l.tipo],
    dinheiro(l.valorCentavos, true),
    nome(dados.categorias, l.categoriaId),
    nome(dados.tags, l.tagId),
    nome(dados.pastas, l.pastaId),
    nome(dados.caixas, l.caixaId),
    ehTransferencia(l) ? nome(dados.caixas, l.caixaDestinoId) : '',
    ROTULO_NATUREZA[l.natureza],
    descreverRecorrencia(l),
    l.inicio ? formatarData(l.inicio) : '',
    l.fim ? formatarData(l.fim) : '',
    ...(totais ? [dinheiro(totais.porLancamento.get(l.id))] : []),
    l.nota ?? '',
  ])
  return montarCsv([cabecalho, ...linhas])
}
