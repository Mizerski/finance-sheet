import { formatarBRL } from '@/shared/lib/dinheiro'
import { cn } from '@/shared/lib/utils'
import type { OrcamentoDoMes } from '../utils/orcamento'

/** Largura mínima de um trecho com valor, para ele não sumir na barra. */
const FIO = '3px'

/**
 * O limite de uma categoria no mês: o que já saiu em vermelho, o que ainda está previsto no vermelho suave e o resto
 * livre. Passou do limite, a barra cresce até o total e um traço marca onde o limite ficava.
 */
export function BarraOrcamento({ orcamento: o, className }: { orcamento: OrcamentoDoMes; className?: string }) {
  const total = o.gastoCentavos + o.previstoCentavos
  const escala = Math.max(o.limiteCentavos, total)
  const parte = (centavos: number) => `max(${(centavos / escala) * 100}%, ${FIO})`
  return (
    <span
      role="meter"
      aria-label={`Limite de ${o.nome}`}
      aria-valuemin={0}
      aria-valuemax={o.limiteCentavos}
      aria-valuenow={Math.min(total, o.limiteCentavos)}
      aria-valuetext={`${formatarBRL(o.gastoCentavos)} já saíram e ${formatarBRL(o.previstoCentavos)} ainda vêm, de ${formatarBRL(o.limiteCentavos)}`}
      className={cn('relative flex h-3 w-full overflow-hidden border-[1.5px] border-contorno bg-muted', className)}
    >
      {o.gastoCentavos > 0 && <span className="h-full shrink-0 bg-vermelho" style={{ width: parte(o.gastoCentavos) }} />}
      {o.previstoCentavos > 0 && (
        <span
          className={cn('h-full shrink-0 bg-saida-suave', o.gastoCentavos > 0 && 'border-l-[1.5px] border-contorno')}
          style={{ width: parte(o.previstoCentavos) }}
        />
      )}
      {total > o.limiteCentavos && (
        <span aria-hidden className="absolute inset-y-0 w-0.5 bg-contorno" style={{ left: `${(o.limiteCentavos / escala) * 100}%` }} />
      )}
      {total > 0 && total < o.limiteCentavos && <span aria-hidden className="h-full w-0 border-l-[1.5px] border-contorno" />}
    </span>
  )
}
