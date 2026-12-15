import { createContext, useContext } from 'react'

export interface ModoExemplo {
  /** A tela mostra os dados de exemplo, que ficam só na memória. */
  ativo: boolean
  /** false onde não há como trocar os dados (a versão web). */
  disponivel: boolean
  entrar: () => void
  sair: () => void
}

const SEM_EXEMPLO: ModoExemplo = { ativo: false, disponivel: false, entrar: () => {}, sair: () => {} }

export const ExemploContext = createContext<ModoExemplo>(SEM_EXEMPLO)

/** O modo de exemplo: o app preenchido com dados inventados, sem tocar nos da pessoa. */
export function useModoExemplo(): ModoExemplo {
  return useContext(ExemploContext)
}
