import { formatarBRL } from '@/shared/lib/dinheiro'
import { cn } from '@/shared/lib/utils'

interface BarraLimiteProps {
  /** O que se deve hoje no cartão. */
  devendoCentavos: number
  limiteCentavos: number
  className?: string
}

/**
 * Quanto do limite do cartão já está usado: a parte usada em vermelho (é dívida), a livre no fundo neutro.
 * Passou do limite, a barra fica toda vermelha. Só desenha; o número vem escrito ao lado por quem usa.
 */
export function BarraLimite({ devendoCentavos, limiteCentavos, className }: BarraLimiteProps) {
  const usado = limiteCentavos > 0 ? Math.min(1, devendoCentavos / limiteCentavos) : devendoCentavos > 0 ? 1 : 0
  const percentual = Math.round(usado * 100)
  return (
    <span
      role="meter"
      aria-label="Limite usado"
      aria-valuemin={0}
      aria-valuemax={limiteCentavos}
      aria-valuenow={Math.min(devendoCentavos, limiteCentavos)}
      aria-valuetext={`${formatarBRL(devendoCentavos)} usados de ${formatarBRL(limiteCentavos)}`}
      className={cn('flex h-2.5 w-full min-w-12 overflow-hidden border-[1.5px] border-contorno bg-muted', className)}
    >
      {usado > 0 && (
        <span
          className={cn('h-full bg-vermelho', usado < 1 && 'border-r-[1.5px] border-contorno')}
          style={{ width: `max(${percentual}%, 3px)` }}
        />
      )}
    </span>
  )
}
