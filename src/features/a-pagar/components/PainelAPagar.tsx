import { useEffect, useRef, type ReactNode } from 'react'
import { caixasAtivos } from '@/features/caixas/model/caixa'
import { CaixaDestaque } from '@/shared/components/CaixaDestaque'
import { CaixaSugestao } from '@/shared/components/CaixaSugestao'
import { EstadoVazio } from '@/shared/components/EstadoVazio'
import { Forma } from '@/shared/components/Forma'
import { MaisDetalhes } from '@/shared/components/MaisDetalhes'
import { formatarBRL } from '@/shared/lib/dinheiro'
import { BOTAO, ROTULO, TITULO_CARD, VALOR_DESTAQUE } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { X } from '@/shared/ui/icones'
import { useFinancas } from '@/store/context/financas-context'
import { usePainelAPagar } from '../context/a-pagar-context'
import { useAPagar, type APagar } from '../hooks/useAPagar'
import type { ContaAPagar } from '../model/conta-a-pagar'
import { fixasForaDaLista, inicioDoMes } from '../utils/a-pagar'
import { LinhaContaAPagar } from './LinhaContaAPagar'
import { GrupoTarefas, NovaTarefa } from './TarefasAPagar'

/**
 * Painel lateral "A pagar", não modal como o do assistente: as contas marcadas para lembrar, do mês e as atrasadas,
 * para conferir com um clique o que já foi pago, e as tarefas soltas que a pessoa anota. Esc fecha e o foco volta
 * para onde estava.
 */
export function PainelAPagar() {
  const { aberto, setAberto } = usePainelAPagar()
  const anterior = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!aberto) return
    anterior.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    return () => anterior.current?.focus()
  }, [aberto])

  if (!aberto) return null

  return (
    <aside
      aria-label="A pagar"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.defaultPrevented) setAberto(false)
      }}
      className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l-2 border-contorno bg-background shadow-bloco-lg duration-150 min-[34rem]:w-[28rem] motion-safe:animate-in motion-safe:slide-in-from-right-8 motion-safe:fade-in-0"
    >
      <span
        aria-hidden
        className="h-1.5 shrink-0 bg-[linear-gradient(to_right,var(--vermelho)_0_33.34%,var(--azul)_33.34%_66.67%,var(--amarelo)_66.67%)] dark:bg-[linear-gradient(to_right,var(--vermelho)_0_calc(33.34%_-_1px),var(--contorno)_0_calc(33.34%_+_1px),var(--azul)_0_calc(66.67%_-_1px),var(--contorno)_0_calc(66.67%_+_1px),var(--amarelo)_0)]"
      />
      <Conteudo onFechar={() => setAberto(false)} />
    </aside>
  )
}

function Conteudo({ onFechar }: { onFechar: () => void }) {
  const aPagar = useAPagar()
  const { lista, tarefas } = aPagar
  const semContas = !lista.atrasadas.length && !lista.hoje.length && !lista.proximas.length && !lista.pagas.length
  const semTarefas = !tarefas.aFazer.length && !tarefas.feitas.length
  const vazia = semContas && semTarefas

  return (
    <>
      <header className="flex items-stretch border-b-2 border-contorno">
        <span aria-hidden className="flex w-12 shrink-0 items-center justify-center border-r-2 border-contorno bg-vermelho">
          <Forma forma="circulo" cor="papel" className="size-4" />
        </span>
        <div className="flex min-w-0 flex-1 items-center justify-between gap-2 py-2 pr-2 pl-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className={TITULO_CARD}>A pagar</h2>
            <p className="truncate text-xs text-muted-foreground">Marque o que você já pagou ou fez</p>
          </div>
          <Button variant="ghost" size="icon" className="rounded-full" onClick={onFechar} aria-label="Fechar a lista A pagar" title="Fechar (Esc)">
            <X />
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {!semContas && <Resumo aPagar={aPagar} />}
        <NovaTarefa hoje={aPagar.hoje} />
        <SugestaoFixas hoje={aPagar.hoje} vazia={vazia} />
        {vazia ? (
          <EstadoVazio
            titulo="Nada para conferir"
            descricao="Ao lançar uma saída, deixe marcado “Lembrar de pagar”. As fixas já vêm marcadas, e a fatura do cartão entra sozinha. Tarefas soltas você anota aqui em cima."
          />
        ) : (
          <Grupos aPagar={aPagar} semContas={semContas} />
        )}
      </div>
    </>
  )
}

/** Quanto falta e quantas já foram pagas, lado a lado. */
function Resumo({ aPagar }: { aPagar: APagar }) {
  const { lista } = aPagar
  const abertas = lista.atrasadas.length + lista.hoje.length + lista.proximas.length
  return (
    <div className="grid grid-cols-2 border-b-2 border-contorno">
      <div className="flex flex-col gap-1.5 border-r-2 border-contorno px-4 py-3">
        <span className={cn(ROTULO, 'text-muted-foreground')}>Falta pagar</span>
        <span className={cn(VALOR_DESTAQUE, 'text-[1.75rem]', abertas ? 'text-saida' : 'text-foreground')}>
          {formatarBRL(lista.faltaCentavos)}
        </span>
      </div>
      <div className="flex flex-col gap-1.5 px-4 py-3">
        <span className={cn(ROTULO, 'text-muted-foreground')}>Já pagas</span>
        <span className={cn(VALOR_DESTAQUE, 'text-[1.75rem]')}>
          {lista.pagas.length}
          <span className="text-base font-light text-muted-foreground"> de {lista.pagas.length + abertas}</span>
        </span>
      </div>
    </div>
  )
}

function Grupos({ aPagar, semContas }: { aPagar: APagar; semContas: boolean }) {
  const { estado } = useFinancas()
  const { lista, tarefas, hoje, marcar, marcarTodas } = aPagar
  const variosCaixas = caixasAtivos(estado.caixas).filter((c) => c.tipo !== 'cartao').length >= 2
  const nomes = new Map(estado.caixas.map((c) => [c.id, c.nome]))
  const linha = (c: ContaAPagar) => (
    <LinhaContaAPagar
      key={c.chave}
      conta={c}
      hoje={hoje}
      nomeDoCaixa={variosCaixas ? nomes.get(c.caixaId) : undefined}
      onMarcar={(pago) => marcar(c, pago)}
    />
  )
  const tudoPago = !lista.atrasadas.length && !lista.hoje.length && !lista.proximas.length

  return (
    <div className="flex flex-col gap-4 p-4">
      {lista.atrasadas.length > 0 && (
        <CaixaDestaque fundo="bg-negativo-suave" faixa="border-l-vermelho" className="flex flex-col gap-2 text-sm">
          <p>
            <strong>{lista.atrasadas.length === 1 ? '1 conta venceu' : `${lista.atrasadas.length} contas venceram`}</strong>{' '}
            sem o check. Se já pagou, marque; se não, ainda dá tempo.
          </p>
          {lista.atrasadas.length > 1 && (
            <Button variant="outline" className={cn(BOTAO, 'h-8 self-start px-3')} onClick={() => marcarTodas(lista.atrasadas)}>
              Já paguei todas
            </Button>
          )}
        </CaixaDestaque>
      )}
      <GrupoTarefas tarefas={tarefas} hoje={hoje} />
      <Grupo titulo="Atrasadas" contas={lista.atrasadas} linha={linha} />
      <Grupo titulo="Hoje" contas={lista.hoje} linha={linha} />
      <Grupo titulo={proximasTitulo(hoje, lista.proximas)} contas={lista.proximas} linha={linha} />
      {tudoPago && !semContas && (
        <p className="text-sm">
          <strong>Tudo pago</strong> até aqui. Novas contas aparecem quando chegar a vez delas.
        </p>
      )}
      {lista.pagas.length > 0 && (
        <MaisDetalhes rotulo={`Ver as pagas (${lista.pagas.length})`} rotuloAberto="Esconder as pagas">
          <Grupo titulo="Pagas" contas={lista.pagas} linha={linha} />
        </MaisDetalhes>
      )}
    </div>
  )
}

/** "Ainda este mês" ou, quando a lista já passa para o mês seguinte, "Próximos dias". */
function proximasTitulo(hoje: string, proximas: ContaAPagar[]): string {
  const mes = inicioDoMes(hoje)
  return proximas.some((c) => inicioDoMes(c.vence) !== mes) ? 'Próximos dias' : 'Ainda este mês'
}

function Grupo({ titulo, contas, linha }: { titulo: string; contas: ContaAPagar[]; linha: (c: ContaAPagar) => ReactNode }) {
  if (!contas.length) return null
  const total = contas.reduce((t, c) => t + c.valorCentavos, 0)
  return (
    <section className="border-2 border-contorno bg-card shadow-bloco-sm">
      <h3 className={cn(ROTULO, 'flex items-center justify-between border-b-2 border-contorno bg-muted px-4 py-2')}>
        <span>
          {titulo} · {contas.length}
        </span>
        <span className="tabular-nums">{formatarBRL(total)}</span>
      </h3>
      <ul>{contas.map(linha)}</ul>
    </section>
  )
}

/**
 * Atalho para quem já tinha contas fixas antes da lista: põe todas de uma vez, a partir deste mês. Só aparece
 * enquanto nenhuma conta está na lista, para não insistir com quem tirou alguma de propósito.
 */
function SugestaoFixas({ hoje, vazia }: { hoje: string; vazia: boolean }) {
  const { estado, dispatch } = useFinancas()
  const fixas = fixasForaDaLista(estado.lancamentos, estado.caixas, hoje)
  if (!fixas.length || estado.lancamentos.some((l) => l.lembrarDesde)) return null
  const desde = inicioDoMes(hoje)
  return (
    <CaixaSugestao
      titulo="Contas fixas fora da lista"
      rotuloUsar="Pôr na lista"
      className={cn('mx-4 mt-4', vazia && 'mb-0')}
      onUsar={() => dispatch({ tipo: 'lancamento/salvarVarios', lancamentos: fixas.map((l) => ({ ...l, lembrarDesde: desde })) })}
    >
      {fixas.length === 1 ? (
        <>
          <strong>{fixas[0].descricao}</strong> é uma saída fixa e ainda não está aqui.
        </>
      ) : (
        <>
          Você tem <strong>{fixas.length} saídas fixas</strong> (como {fixas[0].descricao}) que ainda não estão aqui.
        </>
      )}
    </CaixaSugestao>
  )
}
