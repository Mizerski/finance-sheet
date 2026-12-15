import { useMemo, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { useAPagar, type APagar } from '@/features/a-pagar/hooks/useAPagar'
import { CardBeneficio } from '@/features/caixas/components/CardBeneficio'
import { CardCartao } from '@/features/caixas/components/CardCartao'
import { useVisao } from '@/features/caixas/hooks/useVisao'
import { orcamentosDoMes } from '@/features/categorias/utils/orcamento'
import { CardMetaPrincipal } from '@/features/economias/components/CardMetaPrincipal'
import { useGuardadoSeparado } from '@/features/economias/hooks/useGuardado'
import { resumirMeta } from '@/features/economias/utils/aportes'
import { metaPrincipal, progressoDaMeta } from '@/features/economias/utils/marcos'
import { fecharMes, mesAnterior } from '@/features/fechamento/utils/fechamento'
import { ResumoPlanilha } from '@/features/planilha/components/ResumoPlanilha'
import { diasNoPeriodo } from '@/features/projecao/utils/projecao'
import { DataForte } from '@/features/risco/components/Destaques'
import { useRisco } from '@/features/risco/hooks/useRisco'
import type { RiscoDaVisao } from '@/features/risco/utils/risco-por-conta'
import type { NivelRisco } from '@/features/risco/utils/risco'
import { CabecalhoPagina } from '@/shared/components/CabecalhoPagina'
import { EstadoVazio } from '@/shared/components/EstadoVazio'
import { useHoje } from '@/shared/hooks/useHoje'
import { anoDe, deDataISO, formatarDiaMes, nomeDoDiaDaSemana, nomeDoMes, somarDias, type DataISO } from '@/shared/lib/datas'
import { BOTAO } from '@/shared/lib/estilos'
import { FORMA_PAGINA } from '@/shared/lib/formas'
import { periodoDe } from '@/shared/lib/periodo'
import { Button } from '@/shared/ui/button'
import { useFinancas } from '@/store/context/financas-context'
import { CardAPagarHoje } from './components/CardAPagarHoje'
import { CardMesAteAgora } from './components/CardMesAteAgora'
import { CardProximosDias } from './components/CardProximosDias'
import { DIAS_PELA_FRENTE, mesAteAgora, proximosDias } from './utils/hoje'

/**
 * "Como estou?" numa tela só, a primeira que o app abre: o saldo e o risco, o que falta pagar, os próximos dias, o
 * mês até agora e a meta principal. Não calcula nada novo: junta o que as outras telas já mostram, pela visão
 * (caixa escolhido ou Total); a lista A pagar é sempre de todas as contas.
 */
export function HojePage() {
  const { estado } = useFinancas()
  const visao = useVisao()
  const { projecoes, projecoesDoRelatorio, metas, ehBeneficio, ehCartao } = visao
  const hoje = useHoje()
  const risco = useRisco()
  const separado = useGuardadoSeparado(hoje)
  const aPagar = useAPagar()
  const semRisco = ehBeneficio || ehCartao

  const dias = useMemo(() => proximosDias(projecoes, hoje), [projecoes, hoje])
  const niveis = useMemo(() => {
    const mapa = new Map<DataISO, NivelRisco>()
    if (!risco || semRisco) return mapa
    for (const d of diasNoPeriodo(projecoes, { de: hoje, ate: somarDias(hoje, DIAS_PELA_FRENTE - 1) })) {
      const nivel = risco.nivelDoDia(d)
      if (nivel) mapa.set(d.data, nivel)
    }
    return mapa
  }, [projecoes, hoje, risco, semRisco])
  const mes = useMemo(() => mesAteAgora(projecoes, estado.categorias, hoje), [projecoes, estado.categorias, hoje])
  const estourados = useMemo(
    () =>
      ehBeneficio
        ? []
        : orcamentosDoMes(diasNoPeriodo(projecoesDoRelatorio, periodoDe('mes', hoje)), estado.categorias, hoje).filter(
            (o) => o.estado === 'passou' || o.estado === 'vai-passar',
          ),
    [ehBeneficio, projecoesDoRelatorio, estado.categorias, hoje],
  )
  const anterior = useMemo(() => {
    const antes = fecharMes({ projecoes, categorias: estado.categorias, tags: estado.tags, mes: hoje, hoje })?.anterior
    return (
      antes && {
        mes: nomeDoMes(Number(antes.periodo.ate.slice(5, 7)) - 1),
        dia: Number(antes.periodo.ate.slice(8, 10)),
        saiuCentavos: antes.totais.saiuCentavos,
      }
    )
  }, [projecoes, estado.categorias, estado.tags, hoje])
  const mesPassado = mesAnterior(hoje)
  const principal = useMemo(() => {
    const resumos = new Map(metas.map((m) => [m.id, resumirMeta(m, hoje)]))
    const meta = metaPrincipal(metas, resumos)
    return meta && { meta, resumo: resumos.get(meta.id)!, progresso: progressoDaMeta(meta, hoje) }
  }, [metas, hoje])

  const ano = anoDe(hoje)
  const comRisco = !semRisco && visao.lancamentos.length > 0 ? risco : null
  const titulo = (
    <>
      Hoje{' '}
      <span>
        {nomeDoDiaDaSemana(deDataISO(hoje).getDay(), 'longo')}, {formatarDiaMes(hoje)}
      </span>
    </>
  )

  if (!visao.saldoDefinido && visao.lancamentos.length === 0)
    return (
      <div className="flex flex-col gap-4">
        <CabecalhoPagina forma={FORMA_PAGINA.hoje} titulo={titulo} />
        <EstadoVazio
          titulo="Ainda não há o que mostrar"
          descricao="Diga quanto você tem hoje e lance o que entra e o que sai. Esta tela passa a responder como você está."
          acao={
            <Button asChild className={BOTAO}>
              <Link to="/planilha">Começar pela planilha</Link>
            </Button>
          }
        />
      </div>
    )

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoPagina forma={FORMA_PAGINA.hoje} titulo={titulo} descricao={<Conclusao risco={comRisco} aPagar={aPagar} />} />

      <ResumoPlanilha
        projecoes={projecoes}
        hoje={hoje}
        separado={separado}
        risco={comRisco}
        fimDoAno={{ ano, centavos: projecoes.find((p) => p.ano === ano)?.resumo.saldoFinalCentavos ?? null }}
      />
      {ehBeneficio && visao.caixa && <CardBeneficio caixa={visao.caixa} />}
      {ehCartao && visao.caixa && <CardCartao caixa={visao.caixa} />}

      <div className="grid items-start gap-4 @min-[62rem]:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          <CardAPagarHoje aPagar={aPagar} />
          <CardMesAteAgora
            mes={nomeDoMes(Number(hoje.slice(5, 7)) - 1)}
            resumo={mes}
            estourados={estourados}
            anterior={anterior ?? undefined}
            mesPassado={mesPassado.slice(0, 7) >= visao.dataInicial.slice(0, 7) ? mesPassado : undefined}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <CardProximosDias dias={dias} hoje={hoje} niveis={niveis} />
          {!semRisco && <CardMetaPrincipal principal={principal} totalDeMetas={metas.length} hoje={hoje} />}
        </div>
      </div>
    </div>
  )
}

/** A conclusão do dia numa frase: o alerta mais grave primeiro (falta dinheiro), depois o que vence, senão "tudo em dia". */
function Conclusao({ risco, aPagar }: { risco: RiscoDaVisao | null; aPagar: APagar }): ReactNode {
  const { lista, tarefas } = aPagar
  const atrasadas = lista.atrasadas.length
  const deHoje = lista.hoje.length
  if (risco?.primeiroNegativo)
    return (
      <>
        <strong className="text-negativo">Vai faltar dinheiro</strong> em <DataForte data={risco.primeiroNegativo} />.
      </>
    )
  if (atrasadas > 0)
    return (
      <>
        <strong className="text-negativo">{atrasadas === 1 ? '1 conta atrasada' : `${atrasadas} contas atrasadas`}</strong>
        {deHoje > 0 && <> e {deHoje === 1 ? '1 vence hoje' : `${deHoje} vencem hoje`}</>}.
      </>
    )
  if (deHoje > 0)
    return (
      <>
        <strong className="text-foreground">{deHoje === 1 ? '1 conta vence hoje' : `${deHoje} contas vencem hoje`}</strong>.
      </>
    )
  if (tarefas.agora > 0)
    return (
      <>
        <strong className="text-foreground">
          {tarefas.agora === 1 ? '1 tarefa para hoje' : `${tarefas.agora} tarefas para hoje`}
        </strong>
        ; nenhuma conta vencendo.
      </>
    )
  return (
    <>
      <strong className="text-foreground">Tudo em dia.</strong> Nenhuma conta vencendo hoje.
    </>
  )
}
