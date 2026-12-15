import { addMonths, getDaysInMonth, setDate, startOfMonth } from 'date-fns'
import type { Caixa } from '@/features/caixas/model/caixa'
import type { Categoria } from '@/features/categorias/model/categoria'
import type { MetaEconomia } from '@/features/economias/model/meta'
import type { Lancamento, Natureza, Recorrencia, TipoMovimento } from '@/features/lancamentos/model/lancamento'
import type { Pasta } from '@/features/pastas/model/pasta'
import type { Tag } from '@/features/tags/model/tag'
import { paraDataISO, type DataISO } from '@/shared/lib/datas'
import type { DadosFinancas } from '@/store/model/dados'

interface Opcoes {
  tag?: Tag
  pasta?: Pasta
  natureza?: Natureza
  inicio?: DataISO
  fim?: DataISO
  caixa?: Caixa
  /** Entra na lista "A pagar" (contas com boleto). */
  lembrar?: boolean
}

/**
 * Uma vida financeira inventada para o modo de exemplo: conta, poupança, vale-refeição e cartão, com seis meses de
 * histórico e o que vem pela frente. Todas as datas saem de `agora`, para o exemplo nunca ficar velho.
 * As contas de boleto deste mês que já venceram vêm pagas, menos a internet, para a lista "A pagar" ter o que mostrar.
 */
export function dadosDeExemplo(agora: Date): DadosFinancas {
  let contador = 0
  const novoId = () => `exemplo-${++contador}`

  const mes = (deslocamento: number, dia: number): DataISO => {
    const alvo = addMonths(startOfMonth(agora), deslocamento)
    return paraDataISO(setDate(alvo, Math.min(dia, getDaysInMonth(alvo))))
  }
  const comeco = mes(-6, 1)
  const esteMes = mes(0, 1)
  const diaDeHoje = agora.getDate()

  const caixa = (nome: string, cor: string, tipo: Caixa['tipo'], reais: number, ordem: number, extra: Partial<Caixa> = {}): Caixa => ({
    id: novoId(),
    nome,
    cor,
    tipo,
    saldoInicialCentavos: Math.round(reais * 100),
    dataSaldoInicial: comeco,
    saldoDefinido: true,
    entraNoTotal: tipo !== 'beneficio',
    ordem,
    ...extra,
  })
  const corrente = caixa('Conta corrente', '#1f45c4', 'conta', 2_400, 0)
  const poupanca = caixa('Poupança', '#f5c518', 'conta', 3_000, 1, { investimento: true, entraNoTotal: false })
  const vale = caixa('Vale-refeição', '#2e8b4e', 'beneficio', 150, 2)
  const hoje = paraDataISO(agora)
  const faturasVencidas = [-6, -5, -4, -3, -2, -1].filter((k) => mes(k + 1, 5) < hoje).map((k) => mes(k, 25))
  const cartao = caixa('Cartão de crédito', '#6c3fb5', 'cartao', -650, 3, {
    cartao: { diaFechamento: 25, diaVencimento: 5, contaPagadoraId: corrente.id, limiteCentavos: 5_000_00 },
    faturasPagas: faturasVencidas,
  })

  const cat = (nome: string, cor: string, tipo: TipoMovimento, limite?: number): Categoria => ({
    id: novoId(),
    nome,
    cor,
    tipo,
    ...(limite ? { orcamentoCentavos: limite * 100 } : {}),
  })
  const C = {
    salario: cat('Salário', '#157a86', 'entrada'),
    beneficio: cat('Benefícios', '#5b9be0', 'entrada'),
    extras: cat('Extras', '#142b6e', 'entrada'),
    moradia: cat('Moradia', '#7a4a26', 'saida'),
    contas: cat('Contas da casa', '#c99a1a', 'saida'),
    mercado: cat('Mercado', '#ee7a1a', 'saida', 1_100),
    transporte: cat('Transporte', '#1f45c4', 'saida'),
    saude: cat('Saúde', '#2e8b4e', 'saida'),
    restaurantes: cat('Restaurantes', '#9e1f1f', 'saida', 300),
    lazer: cat('Lazer', '#c2378f', 'saida', 400),
    compras: cat('Compras', '#f0a3b8', 'saida'),
  }

  const tag = (nome: string, cor: string, evitavel: boolean): Tag => ({ id: novoId(), nome, cor, evitavel })
  const T = {
    necessario: tag('Necessário', '#556b2f', false),
    superficial: tag('Superficial', '#c99a1a', true),
    impulso: tag('Impulso', '#ee7a1a', true),
    emergencia: tag('Emergência', '#9e1f1f', false),
  }

  const pasta = (nome: string, cor: string): Pasta => ({ id: novoId(), nome, cor })
  const P = {
    casa: pasta('Casa', '#d7322a'),
    carro: pasta('Carro', '#1d1c1a'),
    pessoal: pasta('Pessoal', '#f5c518'),
  }

  const mensal = (diaDoMes: number): Recorrencia => ({ tipo: 'mensal', diaDoMes })
  const semanal = (...diasDaSemana: number[]): Recorrencia => ({ tipo: 'semanal', diasDaSemana })
  const unica = (data: DataISO): Recorrencia => ({ tipo: 'unica', data })
  const diasUteis: Recorrencia = { tipo: 'diaria', apenasDiasUteis: true }

  const lancamentos: Lancamento[] = []
  function lancar(tipo: TipoMovimento, descricao: string, reais: number, categoria: Categoria, recorrencia: Recorrencia, o: Opcoes = {}) {
    const jaVenceu = recorrencia.tipo === 'mensal' && recorrencia.diaDoMes < diaDeHoje && descricao !== 'Internet'
    lancamentos.push({
      id: novoId(),
      caixaId: (o.caixa ?? corrente).id,
      descricao,
      tipo,
      valorCentavos: Math.round(reais * 100),
      categoriaId: categoria.id,
      ...(tipo === 'saida' && o.tag && { tagId: o.tag.id }),
      ...(o.pasta && { pastaId: o.pasta.id }),
      natureza: o.natureza ?? (recorrencia.tipo === 'mensal' ? 'fixa' : 'variavel'),
      recorrencia,
      ...(o.inicio && { inicio: o.inicio }),
      ...(o.fim && { fim: o.fim }),
      ...(o.lembrar && { lembrarDesde: esteMes }),
      ...(o.lembrar && jaVenceu && { pagos: [mes(0, recorrencia.diaDoMes)] }),
    })
  }
  const entrada = (d: string, r: number, c: Categoria, rec: Recorrencia, o?: Opcoes) => lancar('entrada', d, r, c, rec, o)
  const saida = (d: string, r: number, c: Categoria, rec: Recorrencia, o?: Opcoes) => lancar('saida', d, r, c, rec, o)

  entrada('Salário', 6_500, C.salario, mensal(5))
  entrada('Recarga do vale', 800, C.beneficio, mensal(1), { caixa: vale })
  entrada('Rendimento da poupança', 22, C.extras, mensal(1), { caixa: poupanca })
  entrada('Freela: site da padaria', 1_200, C.extras, unica(mes(-2, 18)))
  entrada('Freela: loja online', 2_400, C.extras, unica(mes(2, 12)))

  saida('Aluguel', 1_900, C.moradia, mensal(10), { tag: T.necessario, pasta: P.casa, lembrar: true })
  saida('Condomínio', 450, C.moradia, mensal(10), { tag: T.necessario, pasta: P.casa, lembrar: true })
  saida('Luz', 180, C.contas, mensal(15), { tag: T.necessario, pasta: P.casa, lembrar: true })
  saida('Água', 80, C.contas, mensal(15), { tag: T.necessario, pasta: P.casa, lembrar: true })
  saida('Internet', 110, C.contas, mensal(20), { tag: T.necessario, pasta: P.casa, lembrar: true })
  saida('Celular', 60, C.contas, mensal(20), { tag: T.necessario, pasta: P.pessoal, lembrar: true })
  saida('Plano de saúde', 380, C.saude, mensal(8), { tag: T.necessario, pasta: P.pessoal, lembrar: true })
  saida('Academia', 110, C.saude, mensal(5), { tag: T.necessario, pasta: P.pessoal, lembrar: true })
  saida('Mercado da semana', 240, C.mercado, semanal(6), { tag: T.necessario, pasta: P.casa })
  saida('Feira', 45, C.mercado, semanal(3), { tag: T.necessario, pasta: P.casa, caixa: vale })
  saida('Almoço no trabalho', 26, C.restaurantes, diasUteis, { tag: T.necessario, caixa: vale })
  saida('Combustível', 120, C.transporte, semanal(1), { tag: T.necessario, pasta: P.carro })
  saida('Barzinho com amigos', 90, C.lazer, semanal(6), { tag: T.superficial, pasta: P.pessoal })

  saida('Streaming de filmes', 45, C.lazer, mensal(3), { tag: T.superficial, pasta: P.pessoal, caixa: cartao })
  saida('Streaming de música', 22, C.lazer, mensal(3), { tag: T.superficial, pasta: P.pessoal, caixa: cartao })
  saida('Delivery', 60, C.restaurantes, semanal(5), { tag: T.impulso, pasta: P.pessoal, caixa: cartao })
  saida('Tênis de corrida', 150, C.compras, mensal(12), {
    tag: T.impulso,
    pasta: P.pessoal,
    caixa: cartao,
    natureza: 'variavel',
    inicio: mes(-1, 12),
    fim: mes(1, 12),
  })

  saida('Conserto da geladeira', 780, C.contas, unica(mes(-3, 7)), { tag: T.emergencia, pasta: P.casa })
  saida('IPVA', 1_650, C.transporte, unica(mes(1, 20)), { tag: T.necessario, pasta: P.carro, natureza: 'fixa', lembrar: true })
  saida('Revisão do carro', 900, C.transporte, unica(mes(3, 9)), { tag: T.necessario, pasta: P.carro })
  saida('Seguro do carro', 1_400, C.transporte, unica(mes(5, 10)), { tag: T.necessario, pasta: P.carro, natureza: 'fixa' })

  const metas: MetaEconomia[] = [
    {
      id: novoId(),
      caixaId: corrente.id,
      destinoId: poupanca.id,
      nome: 'Reserva de emergência',
      valorAlvoCentavos: 18_000_00,
      aporteMensalCentavos: 400_00,
      diaDoMes: 6,
      inicio: comeco,
      ajustes: {},
    },
    {
      id: novoId(),
      caixaId: corrente.id,
      nome: 'Notebook novo',
      valorAlvoCentavos: 5_000_00,
      aporteMensalCentavos: 300_00,
      diaDoMes: 15,
      inicio: mes(-4, 1),
      prazo: mes(12, 28),
      ajustes: {},
    },
  ]

  return {
    caixas: [corrente, poupanca, vale, cartao],
    categorias: Object.values(C),
    lancamentos,
    metas,
    tags: Object.values(T),
    pastas: Object.values(P),
    atividades: [],
    tarefas: [
      { id: novoId(), texto: 'Pedir a segunda via do boleto do condomínio', data: hoje, criadaEm: hoje },
      { id: novoId(), texto: 'Ligar para o banco sobre a tarifa da conta', criadaEm: hoje },
    ],
  }
}
