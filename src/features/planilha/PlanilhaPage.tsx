import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate, useRouterState, useSearch } from '@tanstack/react-router'
import { Landmark } from '@/shared/ui/icones'
import { CardBeneficio } from '@/features/caixas/components/CardBeneficio'
import { CardCartao } from '@/features/caixas/components/CardCartao'
import { DialogConferirFatura } from '@/features/caixas/components/DialogConferirFatura'
import { useVisao } from '@/features/caixas/hooks/useVisao'
import { useGuardadoSeparado } from '@/features/economias/hooks/useGuardado'
import { MenuExportar } from '@/features/exportacao/components/MenuExportar'
import { useImprimindo } from '@/features/exportacao/hooks/useImprimindo'
import { csvDaPlanilha } from '@/features/exportacao/utils/planilha'
import { DialogSaldoInicial } from '@/features/projecao/components/DialogSaldoInicial'
import { SeletorAno } from '@/features/projecao/components/SeletorAno'
import { useAno } from '@/features/projecao/hooks/useAno'
import { DialogExtratoLancamento } from '@/features/lancamentos/components/DialogExtratoLancamento'
import { DialogLancamento } from '@/features/lancamentos/components/DialogLancamento'
import { DialogMudarDia, type MudancaNoDia } from '@/features/lancamentos/components/DialogMudarDia'
import { ExcluirLancamento } from '@/features/lancamentos/components/ExcluirLancamento'
import { ehTransferencia, type Lancamento } from '@/features/lancamentos/model/lancamento'
import { moverDoDia } from '@/features/lancamentos/utils/excecoes'
import { lancamentosNoDia } from '@/features/projecao/utils/projecao'
import { useRisco } from '@/features/risco/hooks/useRisco'
import { Ajuda } from '@/shared/components/Ajuda'
import { AvisoDesfazer, type Aviso } from '@/shared/components/AvisoDesfazer'
import { CabecalhoPagina } from '@/shared/components/CabecalhoPagina'
import { FORMA_PAGINA } from '@/shared/lib/formas'
import { useAtalhos } from '@/shared/hooks/useAtalhos'
import { useMediaQuery } from '@/shared/hooks/useMediaQuery'
import { useMenuLateral } from '@/shared/hooks/useMenuLateral'
import { formatarData, formatarDiaMes, paraDataISO, type DataISO } from '@/shared/lib/datas'
import { formatarBRL } from '@/shared/lib/dinheiro'
import { BOTAO, VALOR_SALDO } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { useFinancas } from '@/store/context/financas-context'
import type { ItemDoDia } from './components/DetalheDia'
import { DialogConferirSaldo } from './components/DialogConferirSaldo'
import { EtiquetaArraste } from './components/EtiquetaArraste'
import { NavegacaoMeses } from './components/NavegacaoMeses'
import { PrimeirosPassos } from './components/PrimeirosPassos'
import { ResumoPlanilha } from './components/ResumoPlanilha'
import { TabelaMes } from './components/TabelaMes'
import { useArrastarDia, type ResumoArraste } from './hooks/useArrastarDia'

/** Larguras da janela (em rem, sem o menu lateral) em que cabem 2 e 3 meses lado a lado. */
const LAYOUT = { doisMeses: 64, tresMeses: 90 }
const LAYOUT_COM_ECONOMIA = { doisMeses: 72, tresMeses: 106 }

/**
 * Sem `lancamento`, o dialog cria um novo na `data` clicada.
 * Os campos continuam guardados ao fechar, para o conteúdo não mudar durante a animação de saída.
 */
interface Edicao {
  aberto: boolean
  lancamento?: Lancamento
  data?: DataISO
}

/** Lançamento aberto pelo dia da planilha (extrato ou exclusão); `data` é a data original da vez clicada. */
interface VezAberta {
  aberto: boolean
  lancamento?: Lancamento
  data?: DataISO
}

const contarLancamentos = (n: number) => `${n} ${n === 1 ? 'lançamento' : 'lançamentos'}`

/** Efeito de um lançamento no saldo da visão: transferência só conta o lado que cai nos caixas dela. */
function efeitoNoSaldo(l: Lancamento, caixas: Set<string>): number {
  if (!ehTransferencia(l)) return l.tipo === 'entrada' ? l.valorCentavos : -l.valorCentavos
  return (caixas.has(l.caixaDestinoId) ? l.valorCentavos : 0) - (caixas.has(l.caixaId) ? l.valorCentavos : 0)
}

/**
 * Os meses são contados desde o ano zero, para a janela atravessar a virada do ano; na URL, `mes` é o primeiro mês
 * visível e `ano`, o ano dele. As setas só valem com a planilha na tela.
 */
export function PlanilhaPage() {
  const { estado, dispatch } = useFinancas()
  const visao = useVisao()
  const { projecoes } = visao
  const { ano, anoAtual, intervalo } = useAno()
  const risco = useRisco()
  const search = useSearch({ from: '/planilha' })
  const navigate = useNavigate({ from: '/planilha' })
  const [edicao, setEdicao] = useState<Edicao>({ aberto: false })
  const [exclusao, setExclusao] = useState<VezAberta>({ aberto: false })
  const [extrato, setExtrato] = useState<VezAberta>({ aberto: false })
  const [mudancaNoDia, setMudancaNoDia] = useState<MudancaNoDia>({ aberto: false })
  const [editandoSaldo, setEditandoSaldo] = useState(false)
  const [conferindo, setConferindo] = useState(false)
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const fecharAviso = useCallback(() => setAviso(null), [])

  const comEconomia = visao.metas.length > 0
  const layout = comEconomia ? LAYOUT_COM_ECONOMIA : LAYOUT
  const { larguraRem: menu } = useMenuLateral()
  const telaGrande = useMediaQuery(`(min-width: ${layout.tresMeses + menu}rem)`)
  const telaMedia = useMediaQuery(`(min-width: ${layout.doisMeses + menu}rem)`)
  const naTela = telaGrande ? 3 : telaMedia ? 2 : 1
  const imprimindo = useImprimindo()
  const [quantidade, setQuantidade] = useState(naTela)
  if (!imprimindo && quantidade !== naTela) setQuantidade(naTela)
  const [hoje] = useState(() => paraDataISO(new Date()))
  const separado = useGuardadoSeparado(hoje)
  const mesDeHoje = hoje.startsWith(String(ano)) ? Number(hoje.slice(5, 7)) - 1 : 0

  const primeiro = intervalo.min * 12
  const ultimo = intervalo.max * 12 + 11 - (quantidade - 1)
  const inicio = Math.min(Math.max(ano * 12 + (search.mes ?? mesDeHoje + 1) - 1, primeiro), ultimo)
  const visiveis = Array.from({ length: quantidade }, (_, i) => {
    const projecao = projecoes[Math.floor((inicio + i) / 12) - intervalo.min]
    return { projecao, resumo: projecao.meses[(inicio + i) % 12] }
  })
  const abertura = visiveis[0].projecao.resumo.saldoInicial

  const categorias = useMemo(
    () => new Map(estado.categorias.map((c) => [c.id, c])),
    [estado.categorias],
  )

  /** Clicar num lançamento do dia abre o extrato dele; editar fica no botão do extrato. */
  const editar = (lancamentoId: string, data?: DataISO) => {
    const lancamento = estado.lancamentos.find((l) => l.id === lancamentoId)
    if (lancamento) setExtrato({ aberto: true, lancamento, data })
  }

  const excluir = (lancamentoId: string, data?: DataISO) => {
    const lancamento = estado.lancamentos.find((l) => l.id === lancamentoId)
    if (lancamento) setExclusao({ aberto: true, lancamento, data })
  }

  const mudarDia = (data: DataISO, item?: ItemDoDia) => setMudancaNoDia({ aberto: true, data, ...item })

  const adicionar = (data: DataISO) => setEdicao({ aberto: true, data })

  /** O que o dia levaria ao ser arrastado: os lançamentos dele (nunca fatura nem metas), com o efeito no saldo. */
  const resumirDia = (data: DataISO): ResumoArraste | null => {
    const doDia = lancamentosNoDia(visao.lancamentos, data)
    if (doDia.length === 0) return null
    const caixas = new Set(visao.caixasDaVisao.map((c) => c.id))
    return { quantos: doDia.length, centavos: doDia.reduce((total, l) => total + efeitoNoSaldo(l, caixas), 0) }
  }

  /** Leva tudo o que acontece em `de` para `para` numa só gravação, com "Desfazer". */
  const levarDia = (de: DataISO, para: DataISO) => {
    const vezes = lancamentosNoDia(visao.lancamentos, de).map((l) => ({ lancamentoId: l.id, de: l.movidaDe ?? de }))
    const { alterados, anteriores } = moverDoDia(estado.lancamentos, vezes, para)
    if (alterados.length === 0) return
    dispatch({ tipo: 'lancamento/salvarVarios', lancamentos: alterados })
    setAviso({
      id: Date.now(),
      mensagem: `${contarLancamentos(vezes.length)} ${vezes.length === 1 ? 'levado' : 'levados'} de ${formatarDiaMes(de)} para ${formatarDiaMes(para)}.`,
      onDesfazer: () => {
        dispatch({ tipo: 'lancamento/salvarVarios', lancamentos: anteriores })
        setAviso({ id: Date.now(), mensagem: 'Pronto, voltou como estava.' })
      },
    })
  }

  const { arraste, iniciar: segurarDia, area: areaDasTabelas } = useArrastarDia({ resumir: resumirDia, aoSoltar: levarDia })

  const irPara = (absoluto: number) => {
    const novoAno = Math.floor(absoluto / 12)
    navigate({
      search: { mes: (absoluto % 12) + 1, ano: novoAno === anoAtual ? undefined : novoAno },
      replace: true,
    })
  }

  const irParaHoje = () => navigate({ search: { ano: undefined }, replace: true })

  const naPlanilha = useRouterState({ select: (s) => s.location.pathname === '/' })
  useAtalhos(
    {
      ArrowLeft: () => inicio > primeiro && irPara(inicio - 1),
      ArrowRight: () => inicio < ultimo && irPara(inicio + 1),
      t: irParaHoje,
    },
    naPlanilha,
  )

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoPagina
        forma={FORMA_PAGINA.planilha}
        titulo={
          <>
            Planilha <span className="text-muted-foreground">{ano}</span>
          </>
        }
        descricao={
          abertura ? (
            <>
              Saldo inicial de{' '}
              <span className={`font-medium text-foreground ${VALOR_SALDO}`}>{formatarBRL(abertura.valorCentavos)}</span>{' '}
              em {formatarData(abertura.data)} · <BotaoSaldoInicial onClick={() => setEditandoSaldo(true)} />
              <Separado centavos={separado} />
            </>
          ) : (
            <>
              Sem dados antes de {formatarData(visao.dataInicial)} ·{' '}
              <BotaoSaldoInicial onClick={() => setEditandoSaldo(true)} />
            </>
          )
        }
        ajuda={
          <Ajuda titulo="Como usar a planilha">
            <p>
              <strong className="font-semibold">Clique em um dia</strong> para ver ou adicionar lançamentos.
            </p>
            <p>
              <strong className="font-semibold">Segure um dia e arraste</strong> até outro para levar tudo o que está
              nele para lá (nos que se repetem, só aquela vez).
            </p>
            <p>
              No teclado, <kbd className="font-semibold">←</kbd> e <kbd className="font-semibold">→</kbd> trocam de mês
              e <kbd className="font-semibold">T</kbd> volta para hoje.
            </p>
          </Ajuda>
        }
        acoes={
          <div className="flex flex-wrap items-center gap-2 md:shrink-0 md:flex-nowrap">
            <SeletorAno />
            <NavegacaoMeses
              className="order-last w-full md:order-none md:w-auto"
              meses={visiveis.map(({ projecao, resumo }) => ({ ano: projecao.ano, mes: resumo.mes }))}
              temAnterior={inicio > primeiro}
              temProximo={inicio < ultimo}
              onAnterior={() => irPara(inicio - 1)}
              onProximo={() => irPara(inicio + 1)}
            />
            <Button
              variant="outline"
              className={cn(BOTAO, 'ml-auto md:ml-0')}
              title="Voltar para hoje (atalho T)"
              onClick={irParaHoje}
            >
              Hoje
            </Button>
            <Button variant="outline" className={BOTAO} onClick={() => setConferindo(true)}>
              <Landmark aria-hidden />
              <span className="sm:hidden">Conferir</span>
              <span className="hidden sm:inline">{visao.ehCartao ? 'Conferir fatura' : 'Conferir saldo'}</span>
            </Button>
            <MenuExportar
              arquivos={[
                {
                  rotulo: `Planilha de ${ano}`,
                  detalhe: 'Um dia por linha, com o saldo de cada dia',
                  nome: `planilha-${ano}.csv`,
                  conteudo: () => csvDaPlanilha(projecoes[ano - intervalo.min].dias, comEconomia),
                },
              ]}
              detalheDaImpressao={quantidade === 1 ? 'O mês que está na tela' : 'Os meses que estão na tela, um por página'}
            />
          </div>
        }
      />

      <PrimeirosPassos
        saldoDefinido={visao.saldoDefinido}
        temCategorias={estado.categorias.length > 0}
        temLancamentos={visao.lancamentos.length > 0}
        onDefinirSaldo={() => setEditandoSaldo(true)}
      />

      {visao.saldoDefinido && (
        <ResumoPlanilha
          projecoes={projecoes}
          hoje={hoje}
          separado={separado}
          risco={visao.lancamentos.length > 0 ? risco : null}
          fimDoAno={{ ano, centavos: projecoes[ano - intervalo.min].resumo.saldoFinalCentavos }}
        />
      )}
      {visao.ehBeneficio && visao.caixa && <CardBeneficio caixa={visao.caixa} />}
      {visao.ehCartao && visao.caixa && <CardCartao caixa={visao.caixa} />}

      <div
        ref={areaDasTabelas}
        className="grid items-start gap-4 print:grid-cols-1!"
        style={{ gridTemplateColumns: `repeat(${quantidade}, minmax(0, 1fr))` }}
      >
        {visiveis.map(({ projecao, resumo }) => (
          <TabelaMes
            key={`${projecao.ano}-${resumo.mes}`}
            ano={projecao.ano}
            resumo={resumo}
            dias={projecao.dias.filter((d) => d.mes === resumo.mes)}
            hoje={hoje}
            categorias={categorias}
            onEditar={editar}
            onExcluir={excluir}
            onMudarDia={mudarDia}
            onAdicionar={adicionar}
            comEconomia={comEconomia}
            divida={visao.ehCartao}
            nivelDoDia={risco?.nivelDoDia ?? null}
            arraste={arraste}
            onSegurar={segurarDia}
          />
        ))}
      </div>

      <DialogLancamento
        aberto={edicao.aberto}
        lancamento={edicao.lancamento}
        dataInicial={edicao.data}
        onOpenChange={(aberto) => setEdicao((e) => ({ ...e, aberto }))}
      />

      <DialogExtratoLancamento
        aberto={extrato.aberto}
        lancamento={extrato.lancamento}
        onOpenChange={(aberto) => setExtrato((e) => ({ ...e, aberto }))}
        onEditar={(lancamento) => {
          setExtrato((e) => ({ ...e, aberto: false }))
          setEdicao({ aberto: true, lancamento })
        }}
        onExcluir={(lancamento) => {
          setExtrato((e) => ({ ...e, aberto: false }))
          setExclusao({ aberto: true, lancamento, data: extrato.data })
        }}
      />

      <ExcluirLancamento
        aberto={exclusao.aberto}
        lancamento={exclusao.lancamento}
        data={exclusao.data}
        onOpenChange={(aberto) => setExclusao((e) => ({ ...e, aberto }))}
      />

      <DialogMudarDia
        mudanca={mudancaNoDia}
        hoje={hoje}
        onOpenChange={(aberto) => setMudancaNoDia((m) => ({ ...m, aberto }))}
      />

      {arraste?.fase === 'arrastando' && <EtiquetaArraste arraste={arraste} />}
      <AvisoDesfazer aviso={aviso} onFechar={fecharAviso} />

      <DialogSaldoInicial aberto={editandoSaldo} onOpenChange={setEditandoSaldo} />

      {visao.ehCartao && visao.caixa ? (
        <DialogConferirFatura aberto={conferindo} onOpenChange={setConferindo} cartao={visao.caixa} />
      ) : (
        <DialogConferirSaldo aberto={conferindo} onOpenChange={setConferindo} />
      )}
    </div>
  )
}

/** Dinheiro separado nas metas hoje: está na conta, mas fora do saldo da planilha (que é o disponível). */
function Separado({ centavos }: { centavos: number }) {
  if (centavos <= 0) return null
  return (
    <>
      {' · '}
      <Link
        to="/economias"
        className="underline decoration-amarelo decoration-2 underline-offset-4 outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className={`font-medium text-foreground ${VALOR_SALDO}`}>{formatarBRL(centavos)}</span> separados nas metas
      </Link>
    </>
  )
}

function BotaoSaldoInicial({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-foreground underline decoration-foreground/30 decoration-2 underline-offset-4 outline-none transition-colors hover:decoration-vermelho focus-visible:outline-2 focus-visible:outline-ring"
    >
      alterar saldo inicial
    </button>
  )
}
