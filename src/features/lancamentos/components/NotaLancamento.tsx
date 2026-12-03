import { cn } from '@/shared/lib/utils'

/** A nota do lançamento como citação: em itálico e entre aspas, logo abaixo da categoria. */
export function NotaLancamento({ nota, className }: { nota?: string; className?: string }) {
  if (!nota) return null
  return (
    <span className={cn('text-[0.7rem] text-muted-foreground italic [overflow-wrap:anywhere]', className)}>
      “{nota}”
    </span>
  )
}
