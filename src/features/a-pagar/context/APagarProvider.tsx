import { useMemo, useState, type ReactNode } from 'react'
import { APagarContext } from './a-pagar-context'

/** Guarda se o painel "A pagar" está aberto, para o botão, o atalho e o painel. */
export function APagarProvider({ children }: { children: ReactNode }) {
  const [aberto, setAberto] = useState(false)
  const valor = useMemo(() => ({ aberto, setAberto }), [aberto])
  return <APagarContext value={valor}>{children}</APagarContext>
}
