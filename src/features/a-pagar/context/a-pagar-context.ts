import { createContext, useContext } from 'react'

export interface PainelAPagar {
  aberto: boolean
  setAberto: (aberto: boolean) => void
}

export const APagarContext = createContext<PainelAPagar | null>(null)

/** Abre e fecha o painel "A pagar" (botão do cabeçalho, atalho P). */
export function usePainelAPagar(): PainelAPagar {
  const valor = useContext(APagarContext)
  if (!valor) throw new Error('usePainelAPagar precisa estar dentro do APagarProvider')
  return valor
}
