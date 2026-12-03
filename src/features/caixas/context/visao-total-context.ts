import { createContext } from 'react'

/**
 * Ligado, as telas abaixo dele mostram o Total e todas as metas, ignorando o caixa de `?caixa=` (que continua na URL
 * para as outras telas). Usado em Economias, que é uma página só para todas as contas.
 */
export const VisaoTotalContext = createContext(false)
