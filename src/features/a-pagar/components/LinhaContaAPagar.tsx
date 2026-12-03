import { useState } from 'react'
import { formatarBRL } from '@/shared/lib/dinheiro'
import { formatarDiaMes, type DataISO } from '@/shared/lib/datas'
import { cn } from '@/shared/lib/utils'
import { Checkbox } from '@/shared/ui/checkbox'
import type { ContaAPagar } from '../model/conta-a-pagar'
import { quandoVence } from '../utils/a-pagar'

/** Tempo da saída ao marcar como paga: riscar (`duration-300`) e, depois, recolher a linha (`delay-300`). */
const TEMPO_SAIDA = 600

interface LinhaContaAPagarProps {
  conta: ContaAPagar
  hoje: DataISO
  /** Nome da conta de onde sai, só quando há mais de uma. */
  nomeDoCaixa?: string
  onMarcar: (pago: boolean) => void
}

/**
 * Uma conta da lista: a linha toda marca e desmarca (o checkbox é o rótulo dela). A atrasada diz há quantos dias
 * venceu em vermelho; a paga fica riscada. Ao marcar, a linha é riscada e recolhe antes de ir para as pagas
 * (com movimento reduzido, vai direto).
 */
export function LinhaContaAPagar({ conta, hoje, nomeDoCaixa, onMarcar }: LinhaContaAPagarProps) {
  const id = `a-pagar-${conta.chave}`
  const [saindo, setSaindo] = useState(false)
  const pago = conta.pago || saindo
  const atrasada = !pago && conta.vence < hoje

  const marcar = (marcado: boolean) => {
    if (saindo) return
    if (!marcado || conta.pago || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      return onMarcar(marcado)
    setSaindo(true)
    window.setTimeout(() => onMarcar(true), TEMPO_SAIDA)
  }

  return (
    <li
      className={cn(
        'grid grid-rows-[1fr] border-b border-border transition-[grid-template-rows,opacity] duration-300 ease-in last:border-b-0',
        saindo && 'grid-rows-[0fr] opacity-0 delay-300',
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <label
          htmlFor={id}
          className="flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors duration-100 hover:bg-foreground/6"
        >
          <Checkbox id={id} checked={pago} onCheckedChange={(v) => marcar(v === true)} className="size-6" />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span
              className={cn(
                'relative self-start text-sm font-semibold [overflow-wrap:anywhere]',
                conta.pago && 'font-normal text-muted-foreground line-through',
                saindo && 'text-muted-foreground',
              )}
            >
              {conta.descricao}
              <Risco ativo={saindo} />
            </span>
            <span className="text-xs text-muted-foreground">
              <span className={cn(atrasada && 'font-semibold text-negativo')}>
                {pago ? `paga · vencia em ${formatarDiaMes(conta.vence)}` : quandoVence(conta.vence, hoje)}
              </span>
              {conta.ref.origem === 'lancamento' &&
                conta.ref.data !== conta.vence &&
                ` · mudou de ${formatarDiaMes(conta.ref.data)}`}
              {nomeDoCaixa && ` · ${nomeDoCaixa}`}
            </span>
          </span>
          <span
            className={cn(
              'relative shrink-0 text-sm font-semibold tabular-nums',
              conta.pago
                ? 'font-normal text-muted-foreground line-through'
                : saindo
                  ? 'text-muted-foreground'
                  : 'text-saida',
            )}
          >
            {formatarBRL(conta.valorCentavos)}
            <Risco ativo={saindo} />
          </span>
        </label>
      </div>
    </li>
  )
}

/** O traço que risca o texto da esquerda para a direita ao marcar como paga. */
function Risco({ ativo }: { ativo: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'pointer-events-none absolute inset-x-0 top-1/2 h-0.5 origin-left -translate-y-1/2 bg-current transition-transform duration-300 ease-out',
        ativo ? 'scale-x-100' : 'scale-x-0',
      )}
    />
  )
}
