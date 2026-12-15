import type { DataISO } from '@/shared/lib/datas'

/** Uma novidade, dita para quem usa o app: o que é (em negrito na tela) e o que dá para fazer com ela. */
export interface Novidade {
  titulo: string
  texto: string
}

/** O que mudou numa versão. A data fica de fora enquanto a versão não foi publicada. */
export interface NovidadesDaVersao {
  versao: string
  data?: DataISO
  itens: Novidade[]
}

/**
 * O que mudou em cada versão, da mais nova para a mais antiga, em linguagem de quem usa (sem termos técnicos).
 * Ao publicar uma versão, acrescente a entrada dela no topo; correções pequenas podem entrar na versão seguinte.
 * Só aparecem as versões até a instalada, então a próxima pode ser escrita antes de publicar.
 */
export const NOVIDADES: NovidadesDaVersao[] = [
  {
    versao: '0.11.0',
    data: '2026-12-14',
    itens: [
      {
        titulo: 'Tela Hoje',
        texto: 'O app agora abre numa tela que resume o dia: quanto você tem, o que falta pagar, os próximos 14 dias, o mês até agora e a meta principal. A Planilha continua no menu, com o atalho 1; a Hoje abre com a tecla H.',
      },
      {
        titulo: 'Fechamento do mês',
        texto: 'Veja como cada mês fechou e o que mudou em relação ao anterior: quanto sobrou, quais categorias gastaram mais ou menos e se os limites foram cumpridos. Abre pela tela Hoje ou pelo Dashboard.',
      },
      {
        titulo: 'Tarefas no A pagar',
        texto: 'Anote no painel A pagar o que não é conta, como “ligar para o banco”, com ou sem dia marcado, e risque quando fizer.',
      },
      {
        titulo: 'Orçamento por categoria',
        texto: 'Combine um limite por mês para uma categoria (ao editar a categoria). O Dashboard mostra quanto já foi e avisa antes de o mês passar do limite.',
      },
    ],
  },
  {
    versao: '0.10.0',
    data: '2026-12-14',
    itens: [
      {
        titulo: 'Importar extrato',
        texto: 'Traga o extrato do banco (OFX ou CSV) na tela Lançamentos, em vez de digitar tudo. Você confere cada linha antes de entrar.',
      },
      {
        titulo: 'Menu lateral',
        texto: 'As telas, os caixas com o saldo de hoje, A pagar e o Assistente ficam à esquerda. Dá para recolher.',
      },
      {
        titulo: 'Dados de exemplo',
        texto: 'Em Mais, veja o app preenchido com dados inventados, para conhecer as telas. Nada do exemplo fica salvo.',
      },
      {
        titulo: 'Boas-vindas',
        texto: 'Quem abre o app pela primeira vez começa com quatro perguntas rápidas.',
      },
      {
        titulo: 'Exportar e imprimir',
        texto: 'Na Planilha e em Lançamentos, o botão Exportar salva um arquivo para o Excel ou imprime em PDF.',
      },
      {
        titulo: 'Ícone novo',
        texto: 'O app e o instalador ganharam as quatro formas da marca.',
      },
      {
        titulo: 'Novidades e Sobre',
        texto: 'Esta janela aparece depois de cada atualização. Em Mais → Sobre ficam a versão e todas as novidades.',
      },
    ],
  },
  {
    versao: '0.9.0',
    data: '2026-12-03',
    itens: [
      {
        titulo: 'Nota no lançamento',
        texto: 'Escreva uma observação livre, como "jantar de aniversário". Ela aparece na lista, e a busca também procura nela.',
      },
      {
        titulo: 'Limite do cartão',
        texto: 'Uma barra mostra quanto do limite já foi usado e quanto ainda está livre.',
      },
    ],
  },
  {
    versao: '0.8.2',
    data: '2026-12-03',
    itens: [
      {
        titulo: 'Economias numa página só',
        texto: 'Todas as contas aparecem juntas, com a divisão por conta na própria tela.',
      },
      {
        titulo: 'Excluir só uma vez',
        texto: 'Num lançamento que se repete, dá para apagar só aquela vez, de hoje em diante ou todas.',
      },
      {
        titulo: 'Correções',
        texto: 'Conta paga adiantada na lista A pagar e edição de lançamentos que se repetem.',
      },
    ],
  },
  {
    versao: '0.8.0',
    data: '2026-11-30',
    itens: [
      {
        titulo: 'A pagar',
        texto: 'Uma lista do que falta pagar no mês, para marcar conforme paga. O lembrete diário avisa das atrasadas e das de hoje.',
      },
    ],
  },
  {
    versao: '0.7.1',
    data: '2026-11-01',
    itens: [
      {
        titulo: 'Histórico com detalhes',
        texto: 'Clique num registro do Histórico para ver o que mudou, com o valor de antes e o de depois.',
      },
      {
        titulo: 'Espaço do histórico',
        texto: 'Veja quanto ele ocupa e escolha apagar sozinho os registros antigos.',
      },
    ],
  },
  {
    versao: '0.7.0',
    data: '2026-10-31',
    itens: [
      {
        titulo: 'Mudar de dia',
        texto: 'Pagou ou recebeu em outro dia? Mude só aquela vez, sem mexer nas próximas.',
      },
      {
        titulo: 'Arrastar um dia',
        texto: 'Na Planilha, segure um dia e arraste para levar tudo o que está nele para outro.',
      },
      {
        titulo: 'Histórico',
        texto: 'Em Organização, um registro de tudo o que você fez no app.',
      },
    ],
  },
  {
    versao: '0.6.0',
    data: '2026-10-06',
    itens: [
      {
        titulo: 'Modo simples',
        texto: 'Lançamento, meta e caixa novos com uma pergunta de cada vez. Ligue em Mais.',
      },
      {
        titulo: 'Economias repaginada',
        texto: 'O resumo no topo e o resto em seções que abrem e fecham.',
      },
    ],
  },
  {
    versao: '0.5.7',
    data: '2026-10-04',
    itens: [
      {
        titulo: 'Assistente',
        texto: 'Tire dúvidas sobre o seu dinheiro com uma IA que roda no seu computador, sem enviar nada para fora.',
      },
      {
        titulo: 'Cartão de crédito',
        texto: 'As compras somam sozinhas na fatura, que é descontada da conta no vencimento. Dá para conferir a fatura com o banco.',
      },
      {
        titulo: 'Compras parceladas',
        texto: 'Diga em quantas vezes e se o valor é o total ou de cada parcela.',
      },
      {
        titulo: 'Transferências e conta de investimento',
        texto: 'Leve dinheiro de uma conta para outra e ligue uma meta à conta em que ele fica guardado.',
      },
    ],
  },
]
