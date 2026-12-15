import { addMonths, getDaysInMonth, parseISO, setDate, startOfMonth } from 'date-fns'
import { CATEGORIAS_SUGERIDAS, type Categoria } from '@/features/categorias/model/categoria'
import type { Lancamento, TipoMovimento } from '@/features/lancamentos/model/lancamento'
import { paraDataISO, type DataISO } from '@/shared/lib/datas'
import type { DadosFinancas } from '@/store/model/dados'
import type { AcaoFinancas } from '@/store/reducer/financas-reducer'
import { CONTAS_COMUNS, ENTRADAS_COMUNS, type EntradaComum } from '../constants/contas-comuns'

/** O que a pessoa respondeu nas boas-vindas. Valor zero = não respondeu (o passo foi pulado). */
export interface RespostasIniciais {
  nomeDaConta: string
  /** Já com o sinal: negativo se a conta está no cheque especial. */
  saldoCentavos: number
  entrada: { qual: EntradaComum; centavos: number; dia: number }
  /** Por `chave` de `CONTAS_COMUNS`. */
  contas: Record<string, { centavos: number; dia: number }>
}

/** Dia do mês válido (1 a 31), ou o padrão se o campo ficou vazio ou errado. */
export function diaValido(texto: string, padrao: number): number {
  const dia = Number(texto)
  return Number.isInteger(dia) && dia >= 1 && dia <= 31 ? dia : padrao
}

/** A próxima vez do dia do mês, de hoje em diante (em mês curto, o último dia). */
export function proximaVez(hoje: DataISO, dia: number): DataISO {
  const base = parseISO(hoje)
  const noMes = (mes: Date) => setDate(mes, Math.min(dia, getDaysInMonth(mes)))
  const esteMes = noMes(base)
  return paraDataISO(esteMes < base ? noMes(addMonths(startOfMonth(base), 1)) : esteMes)
}

/** As contas respondidas (valor acima de zero), na ordem da lista. */
export function contasRespondidas(respostas: RespostasIniciais) {
  return CONTAS_COMUNS.flatMap((conta) => {
    const resposta = respostas.contas[conta.chave]
    return resposta && resposta.centavos > 0 ? [{ ...conta, ...resposta }] : []
  })
}

/** Entra menos sai, por mês, só com o que foi respondido. */
export function sobraDoMes(respostas: RespostasIniciais): number {
  return respostas.entrada.centavos - contasRespondidas(respostas).reduce((total, c) => total + c.centavos, 0)
}

/**
 * Transforma as respostas nas ações que montam a conta: o saldo de hoje, as categorias usadas (as sugeridas, só as que
 * faltam) e um lançamento mensal por resposta. Cada lançamento começa na próxima vez do dia dele, porque o saldo
 * informado já inclui o que entrou e saiu até hoje; as contas fixas entram na lista "A pagar".
 */
export function acoesIniciais(
  respostas: RespostasIniciais,
  dados: DadosFinancas,
  hoje: DataISO,
  novoId: () => string = () => crypto.randomUUID(),
): AcaoFinancas[] {
  const conta = dados.caixas[0]
  if (!conta) return []

  const acoes: AcaoFinancas[] = [
    {
      tipo: 'caixa/salvar',
      caixa: {
        ...conta,
        nome: respostas.nomeDaConta.trim() || conta.nome,
        saldoInicialCentavos: respostas.saldoCentavos,
        dataSaldoInicial: hoje,
        saldoDefinido: true,
      },
    },
  ]

  const categorias = [...dados.categorias]
  function categoriaDe(tipo: TipoMovimento, nome: string): Categoria {
    const existente = categorias.find((c) => c.tipo === tipo && c.nome.toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR'))
    if (existente) return existente
    const sugerida = CATEGORIAS_SUGERIDAS[tipo].find((c) => c.nome === nome) ?? CATEGORIAS_SUGERIDAS[tipo][0]
    const nova: Categoria = { ...sugerida, tipo, id: novoId() }
    categorias.push(nova)
    acoes.push({ tipo: 'categoria/salvar', categoria: nova })
    return nova
  }

  function mensal(tipo: TipoMovimento, descricao: string, categoria: string, centavos: number, dia: number, fixa: boolean): Lancamento {
    return {
      id: novoId(),
      caixaId: conta.id,
      descricao,
      tipo,
      valorCentavos: centavos,
      categoriaId: categoriaDe(tipo, categoria).id,
      natureza: fixa ? 'fixa' : 'variavel',
      recorrencia: { tipo: 'mensal', diaDoMes: dia },
      inicio: proximaVez(hoje, dia),
      ...(tipo === 'saida' && fixa && { lembrarDesde: `${hoje.slice(0, 7)}-01` }),
    }
  }

  const { entrada } = respostas
  if (entrada.centavos > 0) {
    const comum = ENTRADAS_COMUNS.find((e) => e.valor === entrada.qual) ?? ENTRADAS_COMUNS[0]
    acoes.push({
      tipo: 'lancamento/salvar',
      lancamento: mensal('entrada', comum.rotulo, comum.categoria, entrada.centavos, entrada.dia, true),
    })
  }
  for (const c of contasRespondidas(respostas)) {
    acoes.push({ tipo: 'lancamento/salvar', lancamento: mensal('saida', c.nome, c.categoria, c.centavos, c.dia, c.fixa) })
  }
  return acoes
}
