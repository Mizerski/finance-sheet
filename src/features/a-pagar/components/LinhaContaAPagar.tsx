import { formatarBRL } from '@/shared/lib/dinheiro'
import { formatarDiaMes, type DataISO } from '@/shared/lib/datas'
import { cn } from '@/shared/lib/utils'
import { Checkbox } from '@/shared/ui/checkbox'
import type { ContaAPagar } from '../model/conta-a-pagar'
import { quandoVence } from '../utils/a-pagar'

interface LinhaContaAPagarProps {
  conta: ContaAPagar
  hoje: DataISO
  /** Nome da conta de onde sai, só quando há mais de uma. */
  nomeDoCaixa?: string
  onMarcar: (pago: boolean) => void
}

/**
 * Uma conta da lista: a linha toda marca e desmarca (o checkbox é o rótulo dela). A atrasada diz há quantos dias
 * venceu em vermelho; a paga fica riscada.
 */
export function LinhaContaAPagar({ conta, hoje, nomeDoCaixa, onMarcar }: LinhaContaAPagarProps) {
  const id = `a-pagar-${conta.chave}`
  const atrasada = !conta.pago && conta.vence < hoje

  return (
    <li className="border-b border-border last:border-b-0">
      <label
        htmlFor={id}
        className="flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors duration-100 hover:bg-foreground/6"
      >
        <Checkbox id={id} checked={conta.pago} onCheckedChange={(v) => onMarcar(v === true)} className="size-6" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className={cn(
              'text-sm font-semibold [overflow-wrap:anywhere]',
              conta.pago && 'font-normal text-muted-foreground line-through',
            )}
          >
            {conta.descricao}
          </span>
          <span className="text-xs text-muted-foreground">
            <span className={cn(atrasada && 'font-semibold text-negativo')}>
              {conta.pago ? `paga · vencia em ${formatarDiaMes(conta.vence)}` : quandoVence(conta.vence, hoje)}
            </span>
            {conta.ref.origem === 'lancamento' && conta.ref.data !== conta.vence && ` · mudou de ${formatarDiaMes(conta.ref.data)}`}
            {nomeDoCaixa && ` · ${nomeDoCaixa}`}
          </span>
        </span>
        <span
          className={cn(
            'shrink-0 text-sm font-semibold tabular-nums',
            conta.pago ? 'font-normal text-muted-foreground line-through' : 'text-saida',
          )}
        >
          {formatarBRL(conta.valorCentavos)}
        </span>
      </label>
    </li>
  )
}
