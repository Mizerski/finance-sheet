import type { Caixa } from '@/features/caixas/model/caixa'
import type { Categoria } from '@/features/categorias/model/categoria'
import type { MetaEconomia } from '@/features/economias/model/meta'
import { LIMITE_ATIVIDADES, type Atividade, type DetalheAtividade } from '@/features/historico/model/atividade'
import type { Lancamento } from '@/features/lancamentos/model/lancamento'
import type { Pasta } from '@/features/pastas/model/pasta'
import type { Tag } from '@/features/tags/model/tag'
import { paraDataISO, type DataISO } from '@/shared/lib/datas'
import { atualizarDados, VERSAO_DADOS, type DadosFinancas, type DadosFinancasSalvos } from '@/store/model/dados'

const APP = 'projecao-financeira'

/** Os mesmos dados do arquivo local, com a identificação do app. */
export interface Backup {
  /** Data em que o backup foi exportado. */
  exportadoEm: DataISO
  dados: DadosFinancas
}

export function nomeDoBackup(hoje: Date): string {
  return `${APP}-backup-${paraDataISO(hoje)}.json`
}

/** O histórico de atividade vai junto: num computador novo, a pessoa continua sabendo o que fez. */
export function gerarBackup(
  { caixas, categorias, lancamentos, metas, tags, pastas, atividades, tarefas }: DadosFinancas,
  agora: Date,
): string {
  const dados: DadosFinancas = { caixas, categorias, lancamentos, metas, tags, pastas, atividades, tarefas }
  return JSON.stringify({ app: APP, versao: VERSAO_DADOS, exportadoEm: paraDataISO(agora), dados }, null, 2)
}

type Objeto = Record<string, unknown>

const ehObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v)
const ehTexto = (v: unknown): v is string => typeof v === 'string'
const ehData = (v: unknown): v is DataISO => ehTexto(v) && /^\d{4}-\d{2}-\d{2}$/.test(v)
const ehCentavos = (v: unknown): v is number => Number.isSafeInteger(v)
const ehTipo = (v: unknown) => v === 'entrada' || v === 'saida'
/** A partir da versão 7, o lançamento também pode ser uma transferência. */
const ehTipoLancamento = (v: unknown) => ehTipo(v) || v === 'transferencia'
const ehCor = (v: unknown) => ehTexto(v) && /^#[0-9a-f]{6}$/i.test(v)

function ehRecorrencia(r: unknown): boolean {
  if (!ehObjeto(r)) return false
  switch (r.tipo) {
    case 'unica':
      return ehData(r.data)
    case 'semanal':
      return (
        Array.isArray(r.diasDaSemana) &&
        r.diasDaSemana.length > 0 &&
        r.diasDaSemana.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)
      )
    case 'mensal':
      return Number.isInteger(r.diaDoMes) && (r.diaDoMes as number) >= 1 && (r.diaDoMes as number) <= 31
    case 'diaria':
      return typeof r.apenasDiasUteis === 'boolean'
    default:
      return false
  }
}

function ehCaixa(c: unknown): c is Caixa {
  return (
    ehObjeto(c) &&
    ehTexto(c.id) &&
    ehTexto(c.nome) &&
    ehCor(c.cor) &&
    (c.tipo === 'conta' || c.tipo === 'beneficio' || (c.tipo === 'cartao' && ehCiclo(c.cartao))) &&
    ehCentavos(c.saldoInicialCentavos) &&
    ehData(c.dataSaldoInicial) &&
    typeof c.saldoDefinido === 'boolean' &&
    typeof c.entraNoTotal === 'boolean' &&
    Number.isInteger(c.ordem) &&
    (c.arquivado === undefined || typeof c.arquivado === 'boolean') &&
    (c.investimento === undefined || (typeof c.investimento === 'boolean' && (!c.investimento || c.tipo === 'conta'))) &&
    ehListaDeDatas(c.faturasPagas)
  )
}

/** Datas já pagas da lista "A pagar" (a partir da versão 15); ausente vale. */
function ehListaDeDatas(d: unknown): boolean {
  return d === undefined || (Array.isArray(d) && d.every(ehData))
}

/** Ciclo do cartão de crédito (a partir da versão 10). */
function ehCiclo(c: unknown): boolean {
  const ehDia = (d: unknown) => Number.isInteger(d) && (d as number) >= 1 && (d as number) <= 31
  return (
    ehObjeto(c) &&
    ehDia(c.diaFechamento) &&
    ehDia(c.diaVencimento) &&
    ehTexto(c.contaPagadoraId) &&
    (c.limiteCentavos === undefined || (ehCentavos(c.limiteCentavos) && c.limiteCentavos > 0))
  )
}

function ehCategoria(c: unknown): c is Categoria {
  return ehObjeto(c) && ehTexto(c.id) && ehTexto(c.nome) && ehCor(c.cor) && ehTipo(c.tipo)
}

function ehTag(t: unknown): t is Tag {
  return ehObjeto(t) && ehTexto(t.id) && ehTexto(t.nome) && ehCor(t.cor) && typeof t.evitavel === 'boolean'
}

function ehPasta(p: unknown): p is Pasta {
  return ehObjeto(p) && ehTexto(p.id) && ehTexto(p.nome) && ehCor(p.cor)
}

/** A partir da versão 6, todo lançamento e meta tem `caixaId` de um caixa do backup. */
function ehDoCaixa(item: Objeto, versao: number, caixas: Set<string>): boolean {
  if (versao < 6) return true
  return (
    ehTexto(item.caixaId) &&
    caixas.has(item.caixaId) &&
    (item.caixaDestinoId === undefined || (ehTexto(item.caixaDestinoId) && caixas.has(item.caixaDestinoId))) &&
    (item.destinoId === undefined || (ehTexto(item.destinoId) && caixas.has(item.destinoId)))
  )
}

function ehLancamento(l: unknown): l is Omit<Lancamento, 'caixaId'> {
  return (
    ehObjeto(l) &&
    ehTexto(l.id) &&
    ehTexto(l.descricao) &&
    ehTipoLancamento(l.tipo) &&
    (l.tipo !== 'transferencia' || (ehTexto(l.caixaDestinoId) && l.caixaDestinoId !== l.caixaId)) &&
    ehCentavos(l.valorCentavos) &&
    l.valorCentavos >= 0 &&
    ehTexto(l.categoriaId) &&
    (l.tagId === undefined || ehTexto(l.tagId)) &&
    (l.pastaId === undefined || ehTexto(l.pastaId)) &&
    (l.nota === undefined || ehTexto(l.nota)) &&
    (l.natureza === 'fixa' || l.natureza === 'variavel') &&
    ehRecorrencia(l.recorrencia) &&
    (l.inicio === undefined || ehData(l.inicio)) &&
    (l.fim === undefined || ehData(l.fim)) &&
    (l.excecoes === undefined ||
      (ehObjeto(l.excecoes) && Object.entries(l.excecoes).every(([data, v]) => ehData(data) && ehCentavos(v) && v >= 0))) &&
    (l.movidas === undefined || (ehObjeto(l.movidas) && Object.entries(l.movidas).every(([de, para]) => ehData(de) && ehData(para)))) &&
    (l.lembrarDesde === undefined || ehData(l.lembrarDesde)) &&
    ehListaDeDatas(l.pagos)
  )
}

function ehMeta(m: unknown): m is Omit<MetaEconomia, 'caixaId'> {
  return (
    ehObjeto(m) &&
    ehTexto(m.id) &&
    ehTexto(m.nome) &&
    (m.valorAlvoCentavos === undefined || (ehCentavos(m.valorAlvoCentavos) && m.valorAlvoCentavos > 0)) &&
    ehCentavos(m.aporteMensalCentavos) &&
    m.aporteMensalCentavos >= 0 &&
    (m.jaGuardadoCentavos === undefined || (ehCentavos(m.jaGuardadoCentavos) && m.jaGuardadoCentavos > 0)) &&
    Number.isInteger(m.diaDoMes) &&
    (m.diaDoMes as number) >= 1 &&
    (m.diaDoMes as number) <= 31 &&
    ehData(m.inicio) &&
    (m.prazo === undefined || ehData(m.prazo)) &&
    ehObjeto(m.ajustes) &&
    Object.entries(m.ajustes).every(([mes, v]) => /^\d{4}-\d{2}$/.test(mes) && ehCentavos(v) && v >= 0) &&
    (m.resgates === undefined || (Array.isArray(m.resgates) && m.resgates.every(ehResgate))) &&
    (m.encerradaEm === undefined || ehData(m.encerradaEm))
  )
}

function ehResgate(r: unknown): boolean {
  return ehObjeto(r) && ehTexto(r.id) && ehData(r.data) && ehCentavos(r.valorCentavos) && r.valorCentavos > 0
}

const TIPOS_ATIVIDADE = new Set(['lancamento', 'meta', 'caixa', 'organizacao', 'dados'])
const TONS_ATIVIDADE = new Set(['entrada', 'saida', 'economia'])

/** Atividade do histórico (a partir da versão 13). */
function ehAtividade(a: unknown): a is Atividade {
  return (
    ehObjeto(a) &&
    ehTexto(a.id) &&
    ehTexto(a.em) &&
    !Number.isNaN(Date.parse(a.em)) &&
    ehTexto(a.tipo) &&
    TIPOS_ATIVIDADE.has(a.tipo) &&
    ehTexto(a.texto) &&
    a.texto.trim().length > 0 &&
    (a.tom === undefined || (ehTexto(a.tom) && TONS_ATIVIDADE.has(a.tom))) &&
    (a.caixaId === undefined || ehTexto(a.caixaId))
  )
}

/** Linha do extrato de uma atividade: rótulo e valor em texto, com o antes opcional. */
function ehLinhaDetalhe(l: unknown): boolean {
  return ehObjeto(l) && ehTexto(l.rotulo) && ehTexto(l.valor) && (l.antes === undefined || ehTexto(l.antes))
}

/** Extrato de uma atividade (a partir da versão 14); um extrato estranho sai, e a atividade fica só com a frase. */
function ehDetalhe(d: unknown): d is DetalheAtividade {
  if (!ehObjeto(d) || !Array.isArray(d.partes)) return false
  const topoOk =
    d.topo === undefined || (ehObjeto(d.topo) && ehTexto(d.topo.rotulo) && Number.isInteger(d.topo.valorCentavos))
  const nomesOk = d.nomes === undefined || (Array.isArray(d.nomes) && d.nomes.every(ehTexto))
  return topoOk && nomesOk && d.partes.every((p) => ehObjeto(p) && Array.isArray(p.linhas) && p.linhas.every(ehLinhaDetalhe))
}

/**
 * O histórico do backup, só com as atividades válidas e as últimas `LIMITE_ATIVIDADES`.
 * Uma atividade estranha sai sem impedir a importação: o histórico é só para lembrar, não mexe nas contas.
 */
function atividadesDoBackup(d: unknown): Atividade[] {
  if (!ehObjeto(d) || !Array.isArray(d.atividades)) return []
  return d.atividades
    .filter(ehAtividade)
    .map(({ id, em, tipo, texto, tom, caixaId, detalhe }) => ({
      id,
      em,
      tipo,
      texto,
      ...(tom && { tom }),
      ...(caixaId && { caixaId }),
      ...(ehDetalhe(detalhe) && { detalhe }),
    }))
    .slice(-LIMITE_ATIVIDADES)
}

/** Dados da versão 1 (sem metas), da 2 (sem tags e pastas), de 3 a 5 (sem caixas) ou da atual. */
function ehDados(d: unknown, versao: number): d is DadosFinancasSalvos {
  if (!ehObjeto(d)) return false
  const caixas = versao >= 6 && Array.isArray(d.caixas) && d.caixas.every(ehCaixa) ? d.caixas : null
  const idsCaixas = new Set(caixas?.map((c) => c.id))
  return (
    (versao >= 6
      ? caixas !== null && caixas.length > 0
      : ehObjeto(d.config) &&
        ehCentavos(d.config.saldoInicialCentavos) &&
        ehData(d.config.dataSaldoInicial) &&
        typeof d.configDefinida === 'boolean') &&
    Array.isArray(d.categorias) &&
    d.categorias.every(ehCategoria) &&
    Array.isArray(d.lancamentos) &&
    d.lancamentos.every((l) => ehLancamento(l) && ehDoCaixa(l, versao, idsCaixas)) &&
    (versao < 2 || (Array.isArray(d.metas) && d.metas.every((m) => ehMeta(m) && ehDoCaixa(m, versao, idsCaixas)))) &&
    (versao < 3 ||
      (Array.isArray(d.tags) && d.tags.every(ehTag) && Array.isArray(d.pastas) && d.pastas.every(ehPasta)))
  )
}

/**
 * Lê o conteúdo de um arquivo de backup. Lança um erro com a explicação se ele não puder ser importado.
 * Backups de versões anteriores continuam valendo e são convertidos para o formato atual.
 */
export function lerBackup(texto: string): Backup {
  let arquivo: unknown
  try {
    arquivo = JSON.parse(texto)
  } catch {
    throw new Error('O arquivo não é um backup válido.')
  }
  if (!ehObjeto(arquivo) || arquivo.app !== APP) {
    throw new Error('Este arquivo não é um backup da Projeção Financeira.')
  }
  if (typeof arquivo.versao === 'number' && arquivo.versao > VERSAO_DADOS) {
    throw new Error('Este backup foi feito numa versão mais nova do app. Atualize o app para importá-lo.')
  }

  const versao = arquivo.versao
  const d = arquivo.dados
  if (
    typeof versao !== 'number' ||
    !Number.isInteger(versao) ||
    versao < 1 ||
    !ehData(arquivo.exportadoEm) ||
    !ehDados(d, versao)
  ) {
    throw new Error('O backup está incompleto ou foi alterado e não pode ser importado.')
  }

  const atual = atualizarDados(d)
  return {
    exportadoEm: arquivo.exportadoEm,
    dados: {
      caixas: atual.caixas.map(
        ({
          id,
          nome,
          cor,
          tipo,
          saldoInicialCentavos,
          dataSaldoInicial,
          saldoDefinido,
          entraNoTotal,
          ordem,
          arquivado,
          cartao,
          investimento,
        }) => ({
          id,
          nome,
          cor,
          tipo,
          saldoInicialCentavos,
          dataSaldoInicial,
          saldoDefinido,
          entraNoTotal,
          ordem,
          ...(arquivado && { arquivado: true }),
          ...(cartao && {
            cartao: {
              diaFechamento: cartao.diaFechamento,
              diaVencimento: cartao.diaVencimento,
              contaPagadoraId: cartao.contaPagadoraId,
              ...(cartao.limiteCentavos !== undefined && { limiteCentavos: cartao.limiteCentavos }),
            },
          }),
          ...(investimento && { investimento: true }),
        }),
      ),
      categorias: atual.categorias.map(({ id, nome, cor, tipo }) => ({ id, nome, cor, tipo })),
      lancamentos: atual.lancamentos,
      metas: atual.metas.map(
        ({
          id,
          caixaId,
          destinoId,
          nome,
          valorAlvoCentavos,
          aporteMensalCentavos,
          jaGuardadoCentavos,
          diaDoMes,
          inicio,
          prazo,
          ajustes,
          resgates,
          encerradaEm,
        }) => ({
          id,
          caixaId,
          ...(destinoId && { destinoId }),
          nome,
          ...(valorAlvoCentavos !== undefined && { valorAlvoCentavos }),
          aporteMensalCentavos,
          ...(jaGuardadoCentavos && { jaGuardadoCentavos }),
          diaDoMes,
          inicio,
          ...(prazo && { prazo }),
          ajustes: { ...ajustes },
          ...(resgates?.length && { resgates: resgates.map(({ id, data, valorCentavos }) => ({ id, data, valorCentavos })) }),
          ...(encerradaEm && { encerradaEm }),
        }),
      ),
      tags: atual.tags.map(({ id, nome, cor, evitavel }) => ({ id, nome, cor, evitavel })),
      pastas: atual.pastas.map(({ id, nome, cor }) => ({ id, nome, cor })),
      atividades: atividadesDoBackup(d),
      tarefas: atual.tarefas,
    },
  }
}
