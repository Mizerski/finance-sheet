import { useMemo, useState, type ReactNode } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { ChevronDown, Settings2, Wallet } from '@/shared/ui/icones'
import { useProjecoesDosCaixas } from '@/features/projecao/hooks/useProjecoesDosCaixas'
import type { Projecao } from '@/features/projecao/utils/projecao'
import { SeloRisco } from '@/features/risco/components/SeloRisco'
import { NIVEL, type NivelRisco } from '@/features/risco/utils/risco'
import { useRiscosDasContas } from '@/features/risco/hooks/useRisco'
import { Forma } from '@/shared/components/Forma'
import { PontoCor } from '@/shared/components/PontoCor'
import { paraDataISO, type DataISO } from '@/shared/lib/datas'
import { formatarBRL } from '@/shared/lib/dinheiro'
import { CAMADA, ROTULO, VALOR_SALDO } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { NOME_TOTAL, rotuloDoCaixa, somaNoTotal, type Caixa } from '../model/caixa'
import { resumoCurtoBeneficio, resumoCurtoCartao } from '../constants/textos'
import { useBeneficios } from '../hooks/useBeneficio'
import { useCartoes } from '../hooks/useCartao'
import { BarraLimite } from './BarraLimite'
import { useEscolherCaixa, useVisao } from '../hooks/useVisao'

/** A partir deste nível, o risco aparece no próprio botão: alerta fica sempre à vista, o "tudo certo" fica na lista. */
const NIVEL_ALERTA: NivelRisco = 3

/** Uma opção da lista: "Total" (caixa null) ou um caixa. */
interface Opcao {
  caixa: Caixa | null
  nome: string
  /** Linha curta embaixo do nome. */
  detalhe: string
  /** O detalhe é um alerta (benefício que fica sem saldo antes da recarga). */
  alerta: boolean
  saldoCentavos: number | null
  nivel: NivelRisco | null
  /** Só no cartão com limite: o que se deve hoje e o limite, para a barra. */
  limite?: { devendoCentavos: number; limiteCentavos: number }
}

function saldoDoDia(projecoes: Projecao[] | undefined, hoje: DataISO): number | null {
  const ano = Number(hoje.slice(0, 4))
  return projecoes?.find((p) => p.ano === ano)?.dias.find((d) => d.data === hoje)?.saldoCentavos ?? null
}

/**
 * Opções do seletor com o saldo de hoje e o risco, a recarga ou a fatura. O risco do Total é o da conta mais apertada.
 */
function useOpcoes(): { total: Opcao; contas: Opcao[]; beneficios: Opcao[]; cartoes: Opcao[]; noTotal: Caixa[] } {
  const { caixas } = useVisao()
  const { porCaixa, todos } = useProjecoesDosCaixas()
  const riscos = useRiscosDasContas()
  const beneficios = useBeneficios()
  const cartoes = useCartoes()
  const [hoje] = useState(() => paraDataISO(new Date()))

  return useMemo(() => {
    const nivelPorConta = new Map(riscos.map((r) => [r.caixa.id, r.analise.nivel]))
    const noTotal = caixas.filter(somaNoTotal)
    const niveisDoTotal = noTotal.flatMap((c) => nivelPorConta.get(c.id) ?? [])
    const resumoPorBeneficio = new Map(beneficios.map((b) => [b.caixa.id, b.resumo]))
    const resumoPorCartao = new Map(cartoes.map((c) => [c.caixa.id, c.resumo]))

    return {
      noTotal,
      total: {
        caixa: null,
        nome: NOME_TOTAL,
        detalhe: noTotal.length > 0 ? `Soma de ${noTotal.map((c) => c.nome).join(' + ')}` : 'Nenhum caixa soma no total',
        alerta: false,
        saldoCentavos: saldoDoDia(todos, hoje),
        nivel: niveisDoTotal.length > 0 ? (Math.max(...niveisDoTotal) as NivelRisco) : null,
      },
      contas: caixas
        .filter((c) => c.tipo === 'conta')
        .map((c) => ({
          caixa: c,
          nome: c.nome,
          detalhe: somaNoTotal(c) ? rotuloDoCaixa(c) : `${rotuloDoCaixa(c)} · fora do total`,
          alerta: false,
          saldoCentavos: saldoDoDia(porCaixa.get(c.id), hoje),
          nivel: nivelPorConta.get(c.id) ?? null,
        })),
      beneficios: caixas
        .filter((c) => c.tipo === 'beneficio')
        .map((c) => {
          const { texto, alerta } = resumoCurtoBeneficio(c, resumoPorBeneficio.get(c.id) ?? null)
          return { caixa: c, nome: c.nome, detalhe: texto, alerta, saldoCentavos: saldoDoDia(porCaixa.get(c.id), hoje), nivel: null }
        }),
      cartoes: caixas
        .filter((c) => c.tipo === 'cartao')
        .map((c) => {
          const resumo = resumoPorCartao.get(c.id) ?? null
          const { texto, alerta } = resumoCurtoCartao(c, resumo)
          const limiteCentavos = c.cartao?.limiteCentavos
          return {
            caixa: c,
            nome: c.nome,
            detalhe: texto,
            alerta,
            saldoCentavos: saldoDoDia(porCaixa.get(c.id), hoje),
            nivel: null,
            ...(resumo && limiteCentavos !== undefined && { limite: { devendoCentavos: resumo.devendoCentavos, limiteCentavos } }),
          }
        }),
    }
  }, [caixas, porCaixa, todos, riscos, beneficios, cartoes, hoje])
}

interface SeletorCaixaProps {
  className?: string
  /** Só a bolinha (menu lateral recolhido); o nome fica no `title` e no rótulo. */
  compacto?: boolean
  /** De que lado a lista abre: embaixo (cabeçalho do celular) ou à direita (menu lateral). */
  lado?: 'bottom' | 'right'
}

/**
 * Escolha do caixa das telas: no cabeçalho do celular e no menu lateral recolhido. Só com 2 ou mais caixas ativos.
 * Alerta de outro caixa também aparece no botão, num triângulo vermelho.
 * Em Economias, que mostra todas as contas juntas, vira um bloco parado dizendo isso (o caixa escolhido volta nas
 * outras telas).
 */
export function SeletorCaixa({ className, compacto = false, lado = 'bottom' }: SeletorCaixaProps) {
  const { caixas, caixa } = useVisao()
  const [aberto, setAberto] = useState(false)
  const { total, contas, beneficios, cartoes, noTotal } = useOpcoes()
  const emEconomias = useEmEconomias()
  if (caixas.length < 2) return null
  if (emEconomias) {
    return <TodasAsContas caixas={contas.flatMap((o) => o.caixa ?? [])} compacto={compacto} className={className} />
  }

  const opcoes = [total, ...contas, ...beneficios, ...cartoes]
  const atual = opcoes.find((o) => o.caixa?.id === caixa?.id) ?? total
  const alertasDeOutros = temAlerta(atual) ? [] : opcoes.filter((o) => o !== atual && o.caixa && temAlerta(o))
  const avisoOutros = alertasDeOutros.map((o) => `${o.nome}: ${o.alerta ? o.detalhe.toLowerCase() : NIVEL[o.nivel!].nome}`).join(' · ')

  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger
        className={cn(
          'flex h-9 min-w-0 shrink items-center gap-2 border-2 border-contorno bg-card px-2.5 text-xs font-semibold tracking-[0.06em] uppercase shadow-bloco-sm transition-[background-color,box-shadow,translate] duration-100 outline-none hover:bg-amarelo hover:text-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:shadow-none motion-safe:active:translate-x-[2px] motion-safe:active:translate-y-[2px]',
          'data-[state=open]:bg-amarelo data-[state=open]:text-tinta data-[state=open]:shadow-none motion-safe:data-[state=open]:translate-x-[2px] motion-safe:data-[state=open]:translate-y-[2px]',
          compacto && 'relative h-14 flex-col justify-center gap-1 px-1 text-[0.625rem] leading-none font-semibold tracking-normal normal-case',
          className,
        )}
        aria-label={`Caixa exibido: ${atual.nome}. Trocar de caixa`}
        title={avisoOutros ? `${atual.nome} · atenção em ${avisoOutros}` : `${atual.nome} · trocar de caixa (Alt+0…9)`}
      >
        {compacto ? (
          <span className="relative">
            <Wallet className="size-6" />
            <span className="absolute -right-1.5 -bottom-1 flex">
              {atual.caixa ? <PontoCor cor={atual.caixa.cor} className="size-2.5 rounded-full" /> : <PontosDoTotal caixas={noTotal} />}
            </span>
          </span>
        ) : atual.caixa ? (
          <PontoCor cor={atual.caixa.cor} className="size-3 rounded-full" />
        ) : (
          <PontosDoTotal caixas={noTotal} />
        )}
        <span className="max-w-full truncate">{atual.nome}</span>
        {!compacto && atual.nivel && atual.nivel >= NIVEL_ALERTA && <SeloRisco nivel={atual.nivel} curto />}
        {atual.alerta && (
          <Badge className="border-contorno bg-vermelho text-sobre-bloco">{atual.caixa?.tipo === 'cartao' ? 'Limite' : 'Falta'}</Badge>
        )}
        {alertasDeOutros.length > 0 && (
          <>
            <Forma forma="triangulo" cor="vermelho" className={cn('size-3', compacto && 'absolute top-1 right-1')} />
            <span className="sr-only">Atenção em {avisoOutros}</span>
          </>
        )}
        {!compacto && <ChevronDown aria-hidden strokeWidth={2.5} className="size-3 shrink-0" />}
      </PopoverTrigger>

      <PopoverContent
        side={lado}
        align="start"
        className={cn(CAMADA, 'w-[22rem] max-w-[calc(100vw-2rem)] gap-0 p-0')}
      >
        <p className={cn(ROTULO, 'border-b-2 border-contorno px-3 py-2 font-semibold')}>Ver o caixa</p>
        <ListaCaixas onEscolhido={() => setAberto(false)} />
        <div className="flex items-center justify-between gap-3 border-t-2 border-contorno px-3 py-2">
          <LinkGerenciarCaixas onClick={() => setAberto(false)} />
          <span className="text-[0.7rem] text-muted-foreground">Alt + número troca</span>
        </div>
      </PopoverContent>
    </Popover>
  )
}

const temAlerta = (o: Opcao) => o.alerta || (o.nivel !== null && o.nivel >= NIVEL_ALERTA)

function useEmEconomias() {
  return useRouterState({ select: (s) => s.location.pathname === '/economias' })
}

/**
 * Total, contas, benefícios e cartões com o saldo de hoje, o risco, a recarga ou a fatura; clicar troca o caixa das
 * telas. Fica na lista do seletor e, com o menu lateral aberto, à vista no próprio menu. Em Economias, nenhum fica
 * marcado (a tela mostra todas as contas), mas escolher vale para as outras telas.
 */
export function ListaCaixas({ onEscolhido }: { onEscolhido?: () => void }) {
  const { caixas, caixa } = useVisao()
  const escolher = useEscolherCaixa()
  const { total, contas, beneficios, cartoes, noTotal } = useOpcoes()
  const emEconomias = useEmEconomias()

  const opcoes = [total, ...contas, ...beneficios, ...cartoes]
  const atual = emEconomias ? null : (opcoes.find((o) => o.caixa?.id === caixa?.id) ?? total)
  const tecla = (c: Caixa | null) => (c ? caixas.indexOf(c) + 1 : 0)
  const item = (o: Opcao) => (
    <ItemCaixa
      key={o.caixa?.id ?? 'total'}
      opcao={o}
      tecla={tecla(o.caixa)}
      ativo={o === atual}
      onEscolher={() => {
        escolher(o.caixa?.id ?? null)
        onEscolhido?.()
      }}
    >
      {o.caixa ? <PontoCor cor={o.caixa.cor} className="rounded-full" /> : <PontosDoTotal caixas={noTotal} />}
    </ItemCaixa>
  )

  return (
    <>
      <ul className="flex flex-col py-1">{item(total)}</ul>
      {(beneficios.length > 0 || cartoes.length > 0) && <TituloGrupo>Contas</TituloGrupo>}
      <ul className="flex flex-col py-1">{contas.map(item)}</ul>
      {beneficios.length > 0 && (
        <>
          <TituloGrupo>Benefícios · fora do total</TituloGrupo>
          <ul className="flex flex-col py-1">{beneficios.map(item)}</ul>
        </>
      )}
      {cartoes.length > 0 && (
        <>
          <TituloGrupo>Cartões de crédito</TituloGrupo>
          <ul className="flex flex-col py-1">{cartoes.map(item)}</ul>
        </>
      )}
    </>
  )
}

/** "Gerenciar caixas": abre a aba Caixas de Organização. */
export function LinkGerenciarCaixas({ onClick, className }: { onClick?: () => void; className?: string }) {
  return (
    <Link
      to="/organizacao"
      search={{ aba: 'caixas' }}
      onClick={onClick}
      className={cn(
        ROTULO,
        '-mx-1 flex items-center gap-1.5 px-1 py-1 font-semibold transition-colors duration-100 outline-none hover:bg-amarelo hover:text-tinta focus-visible:outline-2 focus-visible:outline-ring',
        className,
      )}
    >
      <Settings2 aria-hidden className="size-3" />
      Gerenciar caixas
    </Link>
  )
}

/** No lugar do seletor, em Economias: todas as contas juntas, sem escolha. */
function TodasAsContas({ caixas, compacto, className }: { caixas: Caixa[]; compacto?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'flex h-9 min-w-0 shrink items-center gap-2 border-2 border-contorno bg-muted px-2.5 text-xs font-semibold tracking-[0.06em] uppercase',
        compacto && 'h-14 flex-col justify-center gap-1 px-1 text-[0.625rem] leading-none tracking-normal normal-case',
        className,
      )}
      title="Economias mostra todas as contas juntas. O caixa escolhido volta nas outras telas."
    >
      {compacto ? <Wallet className="size-6" /> : <PontosDoTotal caixas={caixas} />}
      <span className="max-w-full truncate">{compacto ? 'Todas' : 'Todas as contas'}</span>
    </span>
  )
}

function TituloGrupo({ children }: { children: ReactNode }) {
  return <p className={cn(ROTULO, 'border-t border-border px-3 pt-2.5 pb-0.5 text-muted-foreground')}>{children}</p>
}

/** Bolinhas sobrepostas dos caixas que somam no Total (até 3). */
function PontosDoTotal({ caixas }: { caixas: Caixa[] }) {
  return (
    <span aria-hidden className="flex shrink-0 -space-x-1">
      {caixas.slice(0, 3).map((c) => (
        <PontoCor key={c.id} cor={c.cor} className="size-3 rounded-full" />
      ))}
    </span>
  )
}

interface ItemCaixaProps {
  opcao: Opcao
  /** Número do atalho (Alt+n); acima de 9, sem atalho. */
  tecla: number
  ativo: boolean
  onEscolher: () => void
  /** Bolinha da cor. */
  children: ReactNode
}

/** Linha da lista: número do atalho em bloco (preto no escolhido), nome, detalhe, saldo de hoje e risco. */
function ItemCaixa({ opcao, tecla, ativo, onEscolher, children }: ItemCaixaProps) {
  const { nome, detalhe, alerta, saldoCentavos, nivel, limite } = opcao
  return (
    <li>
      <button
        type="button"
        aria-current={ativo || undefined}
        onClick={onEscolher}
        className="grid w-full grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-x-2.5 px-3 py-2 text-left transition-colors duration-100 outline-none hover:bg-amarelo dark:hover:bg-selecao-forte focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <span
          aria-hidden
          className={cn(
            'flex size-5 items-center justify-center border-[1.5px] border-contorno text-[0.65rem] font-semibold tabular-nums',
            ativo ? 'bg-foreground text-background' : 'bg-card',
          )}
        >
          {tecla <= 9 ? tecla : ''}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className={cn('flex items-center gap-1.5 text-[0.8125rem]', ativo && 'font-semibold')}>
            {children}
            <span className="truncate">{nome}</span>
          </span>
          <span className={cn('truncate text-[0.7rem]', alerta ? 'font-semibold text-negativo' : 'text-muted-foreground')}>
            {detalhe}
          </span>
          {limite && <LimiteDoCartao {...limite} />}
        </span>
        <span className="flex flex-col items-end gap-1">
          <span
            className={cn(
              'text-[0.8125rem] font-semibold tabular-nums',
              VALOR_SALDO,
              saldoCentavos !== null && saldoCentavos < 0 && 'text-negativo',
            )}
          >
            {saldoCentavos === null ? '—' : formatarBRL(saldoCentavos)}
          </span>
          {nivel && <SeloRisco nivel={nivel} curto />}
        </span>
      </button>
    </li>
  )
}

/** Barra do limite do cartão na lista, com quanto ainda está livre (ou quanto passou). */
function LimiteDoCartao({ devendoCentavos, limiteCentavos }: { devendoCentavos: number; limiteCentavos: number }) {
  const livre = limiteCentavos - devendoCentavos
  return (
    <span className="mt-0.5 flex items-center gap-2">
      <BarraLimite devendoCentavos={devendoCentavos} limiteCentavos={limiteCentavos} className="flex-1" />
      <span className={cn('shrink-0 text-[0.7rem] tabular-nums', livre < 0 ? 'font-semibold text-negativo' : 'text-muted-foreground')}>
        <span className={VALOR_SALDO}>{formatarBRL(Math.abs(livre))}</span> {livre < 0 ? 'a mais' : 'livre'}
      </span>
    </span>
  )
}
