import type { ReactNode } from 'react'
import { LinhaContaAPagar } from '@/features/a-pagar/components/LinhaContaAPagar'
import { usePainelAPagar } from '@/features/a-pagar/context/a-pagar-context'
import type { APagar } from '@/features/a-pagar/hooks/useAPagar'
import type { ContaAPagar } from '@/features/a-pagar/model/conta-a-pagar'
import { caixasAtivos } from '@/features/caixas/model/caixa'
import { CabecalhoCard } from '@/shared/components/CabecalhoCard'
import { formatarBRL } from '@/shared/lib/dinheiro'
import { BOTAO, CARD, ROTULO } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { useFinancas } from '@/store/context/financas-context'

/** Quantas contas que ainda vão vencer aparecem na tela Hoje; o resto fica na lista. */
const MAX_PROXIMAS = 4

/**
 * O que pede atenção na lista A pagar: atrasadas, as de hoje e as próximas. Marca como pago daqui mesmo; as tarefas
 * anotadas e o resto da lista ficam no painel, a um clique.
 */
export function CardAPagarHoje({ aPagar, className }: { aPagar: APagar; className?: string }) {
  const { estado } = useFinancas()
  const { setAberto } = usePainelAPagar()
  const { lista, tarefas, hoje, marcar } = aPagar
  const variosCaixas = caixasAtivos(estado.caixas).filter((c) => c.tipo !== 'cartao').length >= 2
  const nomes = new Map(estado.caixas.map((c) => [c.id, c.nome]))
  const proximas = lista.proximas.slice(0, MAX_PROXIMAS)
  const escondidas = lista.proximas.length - proximas.length
  const agora = lista.atrasadas.length + lista.hoje.length
  const nadaAberto = !agora && !lista.proximas.length

  const linha = (c: ContaAPagar) => (
    <LinhaContaAPagar
      key={c.chave}
      conta={c}
      hoje={hoje}
      nomeDoCaixa={variosCaixas ? nomes.get(c.caixaId) : undefined}
      onMarcar={(pago) => marcar(c, pago)}
    />
  )

  return (
    <Card className={cn(CARD, 'overflow-hidden', className)}>
      <CabecalhoCard
        titulo="A pagar"
        contagem={agora + tarefas.agora || undefined}
        faixa="bg-vermelho"
        forma={{ forma: 'circulo', cor: 'papel' }}
        destaque={
          lista.faltaCentavos > 0
            ? { rotulo: 'Falta pagar', valor: formatarBRL(lista.faltaCentavos), className: 'text-saida' }
            : undefined
        }
        acoes={
          <Button variant="outline" className={cn(BOTAO, 'h-8 px-3')} onClick={() => setAberto(true)}>
            Abrir lista
          </Button>
        }
      />
      {tarefas.agora > 0 && (
        <p className="border-b-2 border-contorno px-4 py-3 text-sm sm:px-5">
          <strong>{tarefas.agora === 1 ? '1 tarefa anotada' : `${tarefas.agora} tarefas anotadas`}</strong> para hoje ou
          antes. Elas estão na lista.
        </p>
      )}
      {nadaAberto ? (
        <p className="px-4 py-4 text-sm sm:px-5">
          <strong>Nada para pagar</strong> por enquanto.{' '}
          <span className="text-muted-foreground">Novas contas aparecem quando chegar a vez delas.</span>
        </p>
      ) : (
        <>
          <Grupo titulo="Atrasadas" contas={lista.atrasadas} linha={linha} alerta />
          <Grupo titulo="Hoje" contas={lista.hoje} linha={linha} />
          {!agora && (
            <p className="border-b-2 border-contorno px-4 py-3 text-sm sm:px-5">
              <strong>Nada vence hoje.</strong>
            </p>
          )}
          <Grupo titulo="Depois" contas={proximas} linha={linha} total={lista.proximas} />
          {escondidas > 0 && (
            <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground sm:px-5">
              E mais {escondidas} na lista.
            </p>
          )}
        </>
      )}
    </Card>
  )
}

interface GrupoProps {
  titulo: string
  contas: ContaAPagar[]
  linha: (c: ContaAPagar) => ReactNode
  /** Contas somadas no título, quando a lista mostra só as primeiras. */
  total?: ContaAPagar[]
  /** Título em vermelho (atrasadas). */
  alerta?: boolean
}

function Grupo({ titulo, contas, linha, total = contas, alerta }: GrupoProps) {
  if (!contas.length) return null
  return (
    <section className="border-b-2 border-contorno last:border-b-0">
      <h3 className={cn(ROTULO, 'flex items-center justify-between border-b-2 border-contorno bg-muted px-4 py-2 sm:px-5')}>
        <span className={cn(alerta && 'font-semibold text-negativo')}>
          {titulo} · {total.length}
        </span>
        <span className="tabular-nums">{formatarBRL(total.reduce((t, c) => t + c.valorCentavos, 0))}</span>
      </h3>
      <ul>{contas.map(linha)}</ul>
    </section>
  )
}
