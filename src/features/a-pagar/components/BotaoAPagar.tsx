import { BLOCO_CABECALHO, BLOCO_SOLTO } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Check } from '@/shared/ui/icones'
import { usePainelAPagar } from '../context/a-pagar-context'
import { useAPagar } from '../hooks/useAPagar'
import { contarPendentesAgora } from '../utils/a-pagar'

/**
 * Abre e fecha o painel "A pagar" (atalho P): bloco como o "Mais", com um quadradinho de check e, quando há conta
 * atrasada ou vencendo hoje (ou tarefa com o dia chegado), a quantidade num bloco vermelho. Aberto, fica afundado em amarelo.
 * Na janela estreita, só o quadradinho e a quantidade.
 */
export function BotaoAPagar({ className }: { className?: string }) {
  const { aberto, setAberto } = usePainelAPagar()
  const { lista, tarefas } = useAPagar()
  const pendentes = contarPendentesAgora(lista) + tarefas.agora
  const atrasadas = lista.atrasadas.length

  return (
    <button
      type="button"
      onClick={() => setAberto(!aberto)}
      aria-expanded={aberto}
      data-state={aberto ? 'open' : 'closed'}
      title="A pagar (atalho P)"
      className={cn(BLOCO_CABECALHO, BLOCO_SOLTO, 'relative mb-[3px] ml-1 gap-1.5 px-2', className)}
    >
      <span aria-hidden className="flex size-4 items-center justify-center border-2 border-current">
        <Check strokeWidth={3} className="size-3" />
      </span>
      <span className="max-[30rem]:sr-only">A pagar</span>
      {pendentes > 0 && (
        <span className="-mr-0.5 flex h-5 min-w-5 items-center justify-center border-2 border-contorno bg-vermelho px-1 text-[0.68rem] leading-none text-sobre-bloco tabular-nums">
          {pendentes}
        </span>
      )}
      {pendentes > 0 && (
        <span className="sr-only">
          {atrasadas ? `, ${atrasadas} atrasada${atrasadas > 1 ? 's' : ''}` : ''}
          {lista.hoje.length ? `, ${lista.hoje.length} vence${lista.hoje.length > 1 ? 'm' : ''} hoje` : ''}
          {tarefas.agora ? `, ${tarefas.agora} tarefa${tarefas.agora > 1 ? 's' : ''} para fazer` : ''}
        </span>
      )}
    </button>
  )
}
