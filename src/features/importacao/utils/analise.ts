import { lancamentosDoCaixa, type Caixa } from '@/features/caixas/model/caixa'
import type { Lancamento, TipoMovimento } from '@/features/lancamentos/model/lancamento'
import { chaveDe, lugaresConhecidos, type Conhecido } from '@/features/lancamentos/utils/conhecidos'
import { lancamentosNoDia, type LancamentoDoDia } from '@/features/projecao/utils/projecao'
import { formatarData, formatarDiaMes, somarDias, type DataISO } from '@/shared/lib/datas'
import type { DadosFinancas } from '@/store/model/dados'
import type { MovimentoDoExtrato } from '../model/extrato'

/** Por que a linha vem desmarcada: a pessoa ainda pode marcar, mas o app acha que não deve entrar. */
export type MotivoFora = 'repetido' | 'antes' | 'fatura'

/** Uma linha da revisão: o movimento do banco já como entrada ou saída, com a categoria sugerida. */
export interface LinhaDoExtrato {
  id: string
  data: DataISO
  descricao: string
  tipo: TipoMovimento
  /** Sempre positivo. */
  valorCentavos: number
  /** '' = sem categoria. */
  categoriaId: string
  /** Só em saídas; '' = sem tag. */
  tagId: string
  /** A linha começa marcada para entrar. */
  marcada: boolean
  fora?: { motivo: MotivoFora; texto: string }
}

/** Quantos dias antes ou depois o mesmo valor ainda conta como o mesmo lançamento (o banco compensa em outro dia). */
const FOLGA_DIAS = 2

const PAGAMENTO_DE_FATURA = /\b(pagamento|pagto|pgto|pag)\b.*\b(fatura|cartao)\b|pagamento recebido|pagamento efetuado/

/** A direção de um lançamento que já existe, vista do caixa (a transferência sai da origem e entra no destino). */
function direcaoNoCaixa(l: Lancamento, caixaId: string): TipoMovimento {
  if (l.tipo !== 'transferencia') return l.tipo
  return l.caixaId === caixaId ? 'saida' : 'entrada'
}

/** O lugar conhecido que combina com a descrição do banco: o mesmo nome ou o mais usado que aparece dentro dela. */
function conhecidoDe(conhecidos: Conhecido[], chave: string, tipo: TipoMovimento): Conhecido | undefined {
  const doTipo = conhecidos.filter((c) => c.tipo === tipo && c.categoriaId)
  return doTipo.find((c) => c.chave === chave) ?? doTipo.find((c) => c.chave.length >= 4 && chave.includes(c.chave))
}

/**
 * Prepara os movimentos do banco para a revisão, no caixa escolhido:
 * - o sinal vira entrada ou saída (`inverter` para arquivo de cartão em que compra vem positiva);
 * - a categoria e a tag vêm do lançamento parecido que a pessoa já fez (lugares conhecidos);
 * - vem desmarcado o que já parece lançado (mesmo valor e direção até 2 dias de distância; cada lançamento existente
 *   só casa com uma linha), o que é de antes do começo do caixa (não mudaria o saldo) e o pagamento de fatura quando
 *   há cartão cadastrado (o app já desconta a fatura sozinho).
 */
export function analisarExtrato(
  movimentos: readonly MovimentoDoExtrato[],
  caixa: Caixa,
  dados: DadosFinancas,
  inverter: boolean,
): LinhaDoExtrato[] {
  const doCaixa = lancamentosDoCaixa(dados.lancamentos, caixa.id)
  const conhecidos = lugaresConhecidos(dados.lancamentos)
  const temCartao = dados.caixas.some((c) => c.tipo === 'cartao' && !c.arquivado)
  const porDia = new Map<DataISO, LancamentoDoDia[]>()
  const noDia = (data: DataISO) => {
    if (!porDia.has(data)) porDia.set(data, lancamentosNoDia(doCaixa, data))
    return porDia.get(data)!
  }
  const usados = new Set<string>()

  function jaLancado(data: DataISO, tipo: TipoMovimento, valorCentavos: number): { l: LancamentoDoDia; data: DataISO } | null {
    const distancias = [0, ...Array.from({ length: FOLGA_DIAS }, (_, i) => [i + 1, -(i + 1)]).flat()]
    for (const distancia of distancias) {
      const dia = somarDias(data, distancia)
      const achado = noDia(dia).find(
        (l) => l.valorCentavos === valorCentavos && direcaoNoCaixa(l, caixa.id) === tipo && !usados.has(`${l.id}|${dia}`),
      )
      if (achado) {
        usados.add(`${achado.id}|${dia}`)
        return { l: achado, data: dia }
      }
    }
    return null
  }

  return movimentos.map((m, i) => {
    const centavos = inverter ? -m.centavos : m.centavos
    const tipo: TipoMovimento = centavos > 0 ? 'entrada' : 'saida'
    const valorCentavos = Math.abs(centavos)
    const chave = chaveDe(m.descricao)
    const conhecido = conhecidoDe(conhecidos, chave, tipo)
    const base = {
      id: String(i),
      data: m.data,
      descricao: m.descricao,
      tipo,
      valorCentavos,
      categoriaId: conhecido?.categoriaId ?? '',
      tagId: tipo === 'saida' ? (conhecido?.tagId ?? '') : '',
    }

    if (m.data < caixa.dataSaldoInicial) {
      const texto = `Antes do começo de ${caixa.nome} (${formatarData(caixa.dataSaldoInicial)}): não muda o saldo`
      return { ...base, marcada: false, fora: { motivo: 'antes' as const, texto } }
    }
    const repetido = jaLancado(m.data, tipo, valorCentavos)
    if (repetido) {
      const texto = `Parece já lançado: ${repetido.l.descricao} em ${formatarDiaMes(repetido.data)}`
      return { ...base, marcada: false, fora: { motivo: 'repetido' as const, texto } }
    }
    if (temCartao && PAGAMENTO_DE_FATURA.test(chave)) {
      return { ...base, marcada: false, fora: { motivo: 'fatura' as const, texto: 'Pagamento de fatura: o app já desconta sozinho' } }
    }
    return { ...base, marcada: true }
  })
}

/** Os lançamentos (únicos, variáveis) das linhas marcadas, prontos para salvar no caixa. */
export function lancamentosDoExtrato(
  linhas: readonly LinhaDoExtrato[],
  caixaId: string,
  novoId: () => string = () => crypto.randomUUID(),
): Lancamento[] {
  return linhas
    .filter((l) => l.marcada)
    .map((l) => ({
      id: novoId(),
      caixaId,
      descricao: l.descricao,
      tipo: l.tipo,
      valorCentavos: l.valorCentavos,
      categoriaId: l.categoriaId,
      ...(l.tipo === 'saida' && l.tagId && { tagId: l.tagId }),
      natureza: 'variavel' as const,
      recorrencia: { tipo: 'unica' as const, data: l.data },
    }))
}

/** Dá a categoria a uma linha e às outras de mesma descrição e tipo que ainda estão sem, para não repetir a escolha. */
export function comCategoria(linhas: readonly LinhaDoExtrato[], id: string, categoriaId: string): LinhaDoExtrato[] {
  const alvo = linhas.find((l) => l.id === id)
  if (!alvo) return [...linhas]
  const chave = chaveDe(alvo.descricao)
  return linhas.map((l) => {
    if (l.id === id) return { ...l, categoriaId }
    const irma = categoriaId && !l.categoriaId && l.tipo === alvo.tipo && chaveDe(l.descricao) === chave
    return irma ? { ...l, categoriaId } : l
  })
}
