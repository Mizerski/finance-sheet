import { useEffect, useRef } from 'react'
import { Link, Outlet } from '@tanstack/react-router'
import { BotaoAPagar } from '@/features/a-pagar/components/BotaoAPagar'
import { PainelAPagar } from '@/features/a-pagar/components/PainelAPagar'
import { APagarProvider } from '@/features/a-pagar/context/APagarProvider'
import { usePainelAPagar } from '@/features/a-pagar/context/a-pagar-context'
import { BotaoAssistente } from '@/features/assistente/components/BotaoAssistente'
import { PainelAssistente } from '@/features/assistente/components/PainelAssistente'
import { useAssistente } from '@/features/assistente/context/assistente-context'
import { SeletorCaixa } from '@/features/caixas/components/SeletorCaixa'
import { useAtalhosDeCaixa } from '@/features/caixas/hooks/useAtalhosDeCaixa'
import { useVisao } from '@/features/caixas/hooks/useVisao'
import { BotaoNovoLancamento } from '@/features/lancamentos/components/BotaoNovoLancamento'
import { useLimpezaDoHistorico } from '@/features/historico/hooks/useLimpezaDoHistorico'
import { useAplicarSaldosOcultos } from '@/features/projecao/hooks/useSaldosOcultos'
import { Forma } from '@/shared/components/Forma'
import { Marca } from '@/shared/components/Marca'
import { useMediaQuery } from '@/shared/hooks/useMediaQuery'
import { BLOCO_CABECALHO, BLOCO_SOLTO } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { EH_DESKTOP } from '@/shared/lib/plataforma'
import { AtalhosGlobais } from '../atalhos/AtalhosGlobais'
import { useMemoriaNavegacao } from '../navegacao/memoria-context'
import { MemoriaNavegacaoProvider } from '../navegacao/MemoriaNavegacaoProvider'
import { ITENS_MENU } from './itens-menu'
import { MenuInferior } from './MenuInferior'
import { MenuMais } from './MenuMais'

/**
 * Larguras em que marca, saldos e menu cabem numa linha só; abaixo, o menu desce para uma linha própria.
 * Com o seletor de caixa (2 ou mais caixas), a linha única precisa de mais espaço.
 */
const LINHA_UNICA = {
  normal: {
    cabecalho: 'min-[78rem]:flex-row min-[78rem]:items-center min-[78rem]:justify-between',
    marca: 'min-[78rem]:justify-start',
    menu: 'min-[78rem]:flex-initial',
    aba: 'min-[78rem]:grow-0',
  },
  comCaixas: {
    cabecalho: 'min-[91rem]:flex-row min-[91rem]:items-center min-[91rem]:justify-between',
    marca: 'min-[91rem]:justify-start',
    menu: 'min-[91rem]:flex-initial min-[91rem]:shrink-0',
    aba: 'min-[91rem]:grow-0',
  },
}

/**
 * No desktop, o cabeçalho ainda tem o botão Assistente: a linha única começa mais tarde
 * (88rem sem o seletor de caixa, 101rem com ele), para a página nunca rolar na horizontal.
 */
const LINHA_UNICA_DESKTOP = {
  normal: {
    cabecalho: 'min-[88rem]:flex-row min-[88rem]:items-center min-[88rem]:justify-between',
    marca: 'min-[88rem]:justify-start',
    menu: 'min-[88rem]:flex-initial',
    aba: 'min-[88rem]:grow-0',
  },
  comCaixas: {
    cabecalho: 'min-[101rem]:flex-row min-[101rem]:items-center min-[101rem]:justify-between',
    marca: 'min-[101rem]:justify-start',
    menu: 'min-[101rem]:flex-initial min-[101rem]:shrink-0',
    aba: 'min-[101rem]:grow-0',
  },
}

type LinhaUnica = (typeof LINHA_UNICA)['normal']

/** Na tela larga, o botão de criar diz só "Novo" até sobrar espaço para o nome inteiro (108rem). */
const NOVO_CURTO = 'max-[108rem]:hidden'

/**
 * A partir de 64rem, o menu fica no cabeçalho; abaixo, as telas vão para a barra de baixo (`MenuInferior`), a marca
 * divide a linha com o Assistente e o "Mais", e o caixa e o "Novo lançamento" (largo) ficam na linha de baixo.
 * Os saldos ficam no resumo da Planilha, em números grandes.
 */
export function AppLayout() {
  useAtalhosDeCaixa()
  useAplicarSaldosOcultos()
  useLimpezaDoHistorico()
  const { caixas } = useVisao()
  const larguras = EH_DESKTOP ? LINHA_UNICA_DESKTOP : LINHA_UNICA
  const linha = caixas.length >= 2 ? larguras.comCaixas : larguras.normal
  const telaLarga = useMediaQuery('(min-width: 64rem)')

  return (
    <MemoriaNavegacaoProvider>
      <APagarProvider>
        <div className="min-h-svh bg-background">
          <header className="sticky top-0 z-40 border-b-2 border-contorno bg-background">
            <div className={cn('flex flex-col gap-3 px-4 py-3', linha.cabecalho)}>
              <div className={cn('flex min-w-0 items-center justify-between gap-2 sm:gap-6', linha.marca)}>
                <Marca />
                {telaLarga ? (
                  <SeletorCaixa className="max-w-48" />
                ) : (
                  <div className="flex items-center gap-1">
                    {EH_DESKTOP && <BotaoAssistente />}
                    <BotaoAPagar />
                    <MenuMais />
                  </div>
                )}
              </div>
              {telaLarga ? (
                <div className="flex min-w-0 items-center gap-1">
                  <Menu linha={linha} />
                  <BotaoNovoLancamento className="mb-[3px] ml-1" classeComplemento={NOVO_CURTO} />
                  <BotaoAPagar />
                  {EH_DESKTOP && <BotaoAssistente />}
                  <MenuMais />
                </div>
              ) : (
                <div className="flex min-w-0 items-center gap-2">
                  <SeletorCaixa className="mb-[3px] max-w-[11rem]" />
                  <BotaoNovoLancamento className="mb-[3px] flex-1" />
                </div>
              )}
            </div>
          </header>

          <main className="px-4 pt-5 pb-8 max-lg:pb-24">
            <Outlet />
          </main>
          <MenuInferior />

          <AtalhosGlobais />
          <PainelAPagar />
          {EH_DESKTOP && <PainelAssistente />}
          {EH_DESKTOP && <UmPainelPorVez />}
        </div>
      </APagarProvider>
    </MemoriaNavegacaoProvider>
  )
}

/**
 * Abas em blocos com contorno e sombra dura, que afundam ao clicar como os botões; a ativa fica afundada, em preto.
 * Cada aba abre a tela como o usuário a deixou.
 */
function Menu({ linha }: { linha: LinhaUnica }) {
  const { buscaPara } = useMemoriaNavegacao()

  return (
    <nav className={cn('flex min-w-0 flex-1 gap-1.5 overflow-x-auto pr-[3px] pb-[3px] [scrollbar-width:none]', linha.menu)}>
      {ITENS_MENU.map(({ to, rotulo, forma }, i) => (
        <Link
          key={to}
          to={to}
          title={`${rotulo} (atalho ${i + 1})`}
          search={buscaPara(to)}
          activeOptions={{ exact: true, includeSearch: false }}
          className={cn(BLOCO_CABECALHO, 'grow justify-center', linha.aba)}
          inactiveProps={{ className: BLOCO_SOLTO }}
          activeProps={{ className: 'bg-foreground text-background motion-safe:translate-x-[2px] motion-safe:translate-y-[2px]' }}
        >
          <Forma {...forma} className="size-3" />
          {rotulo}
        </Link>
      ))}
    </nav>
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
