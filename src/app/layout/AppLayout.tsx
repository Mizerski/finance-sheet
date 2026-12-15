import { useEffect, useRef, type CSSProperties } from 'react'
import { Outlet } from '@tanstack/react-router'
import { BotaoAPagar } from '@/features/a-pagar/components/BotaoAPagar'
import { PainelAPagar } from '@/features/a-pagar/components/PainelAPagar'
import { APagarProvider } from '@/features/a-pagar/context/APagarProvider'
import { usePainelAPagar } from '@/features/a-pagar/context/a-pagar-context'
import { BotaoAssistente } from '@/features/assistente/components/BotaoAssistente'
import { PainelAssistente } from '@/features/assistente/components/PainelAssistente'
import { useAssistente } from '@/features/assistente/context/assistente-context'
import { BoasVindas } from '@/features/boas-vindas/components/BoasVindas'
import { FaixaExemplo } from '@/features/boas-vindas/components/FaixaExemplo'
import { SeletorCaixa } from '@/features/caixas/components/SeletorCaixa'
import { useAtalhosDeCaixa } from '@/features/caixas/hooks/useAtalhosDeCaixa'
import { BotaoNovoLancamento } from '@/features/lancamentos/components/BotaoNovoLancamento'
import { NovidadesAoAtualizar } from '@/features/novidades/components/NovidadesAoAtualizar'
import { useImpressaoClara } from '@/features/exportacao/hooks/useImpressaoClara'
import { useLimpezaDoHistorico } from '@/features/historico/hooks/useLimpezaDoHistorico'
import { useAplicarSaldosOcultos } from '@/features/projecao/hooks/useSaldosOcultos'
import { Marca } from '@/shared/components/Marca'
import { useMenuLateral } from '@/shared/hooks/useMenuLateral'
import { EH_DESKTOP } from '@/shared/lib/plataforma'
import { AtalhosGlobais } from '../atalhos/AtalhosGlobais'
import { MemoriaNavegacaoProvider } from '../navegacao/MemoriaNavegacaoProvider'
import { MenuInferior } from './MenuInferior'
import { MenuLateral } from './MenuLateral'
import { MenuMais } from './MenuMais'

/**
 * A partir de 64rem, o menu fica numa coluna à esquerda (`MenuLateral`) e a tela ocupa o resto, sem cabeçalho.
 * Abaixo, as telas vão para a barra de baixo (`MenuInferior`) e o cabeçalho fica com a marca, Assistente, A pagar e
 * Mais, e o caixa e o "Novo lançamento" (largo) na linha de baixo.
 * `--largura-menu` diz quanto o menu ocupa, para o que fica preso na tela não passar por cima dele.
 * O `<main>` é um container: as grades das telas se ajustam à largura que sobra, não à da janela.
 */
export function AppLayout() {
  useAtalhosDeCaixa()
  useAplicarSaldosOcultos()
  useLimpezaDoHistorico()
  useImpressaoClara()
  const { temMenu, larguraRem } = useMenuLateral()

  return (
    <MemoriaNavegacaoProvider>
      <APagarProvider>
        <div className="min-h-svh bg-background lg:flex" style={{ '--largura-menu': `${larguraRem}rem` } as CSSProperties}>
          {temMenu ? <MenuLateral /> : <CabecalhoCelular />}

          <main className="@container min-w-0 flex-1 px-4 pt-5 pb-8 max-lg:pb-24">
            <FaixaExemplo />
            <Outlet />
          </main>
          <MenuInferior />

          <AtalhosGlobais />
          <BoasVindas />
          <NovidadesAoAtualizar />
          <PainelAPagar />
          {EH_DESKTOP && <PainelAssistente />}
          {EH_DESKTOP && <UmPainelPorVez />}
        </div>
      </APagarProvider>
    </MemoriaNavegacaoProvider>
  )
}

/** Abaixo de 64rem: marca com Assistente, A pagar e Mais; embaixo, o caixa e o "Novo lançamento". */
function CabecalhoCelular() {
  return (
    <header className="sticky top-0 z-40 print:hidden border-b-2 border-contorno bg-background">
      <div className="flex flex-col gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center justify-between gap-2 sm:gap-6">
          <Marca />
          <div className="flex items-center gap-1">
            {EH_DESKTOP && <BotaoAssistente />}
            <BotaoAPagar />
            <MenuMais />
          </div>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <SeletorCaixa className="mb-[3px] max-w-[11rem]" />
          <BotaoNovoLancamento className="mb-[3px] flex-1" />
        </div>
      </div>
    </header>
  )
}

/** Desktop: o painel "A pagar" e o do assistente ocupam o mesmo lugar; abrir um fecha o outro. */
function UmPainelPorVez() {
  const aPagar = usePainelAPagar()
  const assistente = useAssistente()
  const ultimo = useRef({ aPagar: aPagar.aberto, assistente: assistente.aberto })

  useEffect(() => {
    const abriuAPagar = aPagar.aberto && !ultimo.current.aPagar
    const abriuAssistente = assistente.aberto && !ultimo.current.assistente
    ultimo.current = { aPagar: aPagar.aberto, assistente: assistente.aberto }
    if (abriuAPagar && assistente.aberto) assistente.setAberto(false)
    else if (abriuAssistente && aPagar.aberto) aPagar.setAberto(false)
  }, [aPagar, assistente])

  return null
}
