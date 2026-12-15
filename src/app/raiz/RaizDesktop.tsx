import { useMemo, useState } from 'react'
import { RouterProvider } from '@tanstack/react-router'
import { AssistenteProvider } from '@/features/assistente/context/AssistenteProvider'
import { AvisoAtualizacao } from '@/features/atualizacao/components/AvisoAtualizacao'
import { ExemploContext, type ModoExemplo } from '@/features/boas-vindas/context/exemplo-context'
import { dadosDeExemplo } from '@/features/boas-vindas/utils/dados-de-exemplo'
import { criarArmazenamentoLocal } from '@/store/repositorio/armazenamento-local'
import { criarArmazenamentoEmMemoria } from '@/store/repositorio/armazenamento-memoria'
import { FinancasProvider } from '@/store/context/FinancasProvider'
import { router } from '../router'

const armazenamentoLocal = criarArmazenamentoLocal()
const criarArmazenamentoDeExemplo = () => criarArmazenamentoEmMemoria(dadosDeExemplo(new Date()))

/**
 * Desktop: sem login, dados num arquivo no computador, e o assistente com IA local.
 * No modo de exemplo, os dados vêm da memória e o arquivo da pessoa não é lido nem gravado; a `key` recomeça o estado
 * ao entrar e ao sair, para nada do exemplo vazar para os dados de verdade.
 */
export function RaizDesktop() {
  const [exemplo, setExemplo] = useState(false)
  const armazenamento = useMemo(
    () => (exemplo ? criarArmazenamentoDeExemplo() : armazenamentoLocal),
    [exemplo],
  )
  const modo = useMemo<ModoExemplo>(
    () => ({ ativo: exemplo, disponivel: true, entrar: () => setExemplo(true), sair: () => setExemplo(false) }),
    [exemplo],
  )

  return (
    <ExemploContext value={modo}>
      <FinancasProvider key={exemplo ? 'exemplo' : 'meus'} armazenamento={armazenamento}>
        <AssistenteProvider>
          <RouterProvider router={router} />
          <AvisoAtualizacao />
        </AssistenteProvider>
      </FinancasProvider>
    </ExemploContext>
  )
}
