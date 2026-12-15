import { useCallback, useMemo } from 'react'
import { useProjecoesDosCaixas } from '@/features/projecao/hooks/useProjecoesDosCaixas'
import { useHoje } from '@/shared/hooks/useHoje'
import type { DataISO } from '@/shared/lib/datas'
import { useFinancas } from '@/store/context/financas-context'
import type { ContaAPagar } from '../model/conta-a-pagar'
import { organizarTarefas, type ListaDeTarefas } from '../model/tarefa'
import { contasAPagar, janelaAPagar, organizarAPagar, type ListaAPagar } from '../utils/a-pagar'

export interface APagar {
  lista: ListaAPagar
  /** As tarefas soltas, que não são lançamentos. */
  tarefas: ListaDeTarefas
  hoje: DataISO
  /** Marca (ou desmarca) uma conta como paga. */
  marcar: (conta: ContaAPagar, pago: boolean) => void
  /** Marca várias de uma vez ("Já paguei todas as atrasadas"). */
  marcarTodas: (contas: ContaAPagar[]) => void
}

/** A lista "A pagar" de hoje, de todos os caixas (independe do caixa e do ano da tela). */
export function useAPagar(): APagar {
  const { estado, dispatch } = useFinancas()
  const { porCaixa } = useProjecoesDosCaixas()
  const hoje = useHoje()
  const { caixas, lancamentos } = estado

  const lista = useMemo(() => {
    const { de, ate } = janelaAPagar(hoje)
    return organizarAPagar(contasAPagar({ caixas, lancamentos, porCaixa, de, ate }), hoje)
  }, [caixas, lancamentos, porCaixa, hoje])

  const tarefas = useMemo(() => organizarTarefas(estado.tarefas, hoje), [estado.tarefas, hoje])

  const marcar = useCallback(
    (conta: ContaAPagar, pago: boolean) => dispatch({ tipo: 'pagamento/marcar', ref: conta.ref, pago }),
    [dispatch],
  )
  const marcarTodas = useCallback(
    (contas: ContaAPagar[]) => contas.forEach((c) => dispatch({ tipo: 'pagamento/marcar', ref: c.ref, pago: true })),
    [dispatch],
  )

  return { lista, tarefas, hoje, marcar, marcarTodas }
}
