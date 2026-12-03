import { ehCartao } from '@/features/caixas/model/caixa'
import { lembraDePagar, type AlterarRascunho, type RascunhoLancamento } from '@/features/lancamentos/utils/formulario'
import { Checkbox } from '@/shared/ui/checkbox'
import { useFinancas } from '@/store/context/financas-context'

interface CampoLembrarDePagarProps {
  id: string
  rascunho: RascunhoLancamento
  alterar: AlterarRascunho
}

/**
 * "Lembrar de pagar": a saída entra na lista "A pagar" até ser marcada como paga. Vem marcado nas fixas e nas de
 * data futura.
 * Não aparece em entradas, transferências nem compras no cartão (essas a fatura paga).
 */
export function CampoLembrarDePagar({ id, rascunho, alterar }: CampoLembrarDePagarProps) {
  const { estado } = useFinancas()
  const caixa = estado.caixas.find((c) => c.id === rascunho.caixaId)
  if (rascunho.tipo !== 'saida' || (caixa && ehCartao(caixa))) return null

  const marcado = lembraDePagar(rascunho)
  return (
    <div className="flex items-start gap-3 border-2 border-contorno bg-card px-3 py-2.5">
      <Checkbox id={id} checked={marcado} onCheckedChange={(v) => alterar('lembrarDePagar', v === true)} className="mt-0.5" />
      <label htmlFor={id} className="flex cursor-pointer flex-col gap-0.5">
        <span className="text-sm font-semibold">Lembrar de pagar</span>
        <span className="text-xs text-muted-foreground">
          {marcado ? 'Fica na lista A pagar até você marcar como pago.' : 'Marque para conferir na lista A pagar quando pagar.'}
        </span>
      </label>
    </div>
  )
}
