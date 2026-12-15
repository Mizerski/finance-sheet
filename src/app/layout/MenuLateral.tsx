import { forwardRef, useState, type ComponentPropsWithoutRef, type ComponentType, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { usePainelAPagar } from '@/features/a-pagar/context/a-pagar-context'
import { useAPagar } from '@/features/a-pagar/hooks/useAPagar'
import { contarPendentesAgora } from '@/features/a-pagar/utils/a-pagar'
import { useAssistente } from '@/features/assistente/context/assistente-context'
import { LinkGerenciarCaixas, ListaCaixas, SeletorCaixa } from '@/features/caixas/components/SeletorCaixa'
import { useVisao } from '@/features/caixas/hooks/useVisao'
import { DialogLancamento } from '@/features/lancamentos/components/DialogLancamento'
import { Forma } from '@/shared/components/Forma'
import { useMenuLateral } from '@/shared/hooks/useMenuLateral'
import { ROTULO } from '@/shared/lib/estilos'
import { EH_DESKTOP } from '@/shared/lib/plataforma'
import { cn } from '@/shared/lib/utils'
import { Bot, ChevronLeft, ChevronRight, Menu, Plus, SquareCheck } from '@/shared/ui/icones'
import { useMemoriaNavegacao } from '../navegacao/memoria-context'
import { ITENS_MENU } from './itens-menu'
import { MenuMais } from './MenuMais'

/** Item do menu: aberto, ícone e nome numa linha; recolhido, o nome pequeno embaixo do ícone, para nunca ficar só o desenho. */
const ITEM = {
  aberto: 'h-9 flex-row gap-2.5 px-2 text-sm',
  recolhido: 'h-14 flex-col justify-center gap-1 px-1 text-[0.625rem] leading-none',
}

/** Botão em bloco do menu (Novo, A pagar, Assistente, Mais): contorno, sombra dura, afunda ao clicar e quando aberto. */
const BLOCO =
  'flex w-full items-center border-2 border-contorno font-semibold shadow-bloco-sm transition-[color,background-color,box-shadow,translate] duration-100 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:shadow-none motion-safe:active:translate-x-[2px] motion-safe:active:translate-y-[2px] data-[state=open]:bg-amarelo data-[state=open]:text-tinta data-[state=open]:shadow-none motion-safe:data-[state=open]:translate-x-[2px] motion-safe:data-[state=open]:translate-y-[2px]'

/**
 * A partir de 64rem, tudo o que não é a tela em si fica numa coluna presa à esquerda: marca, "+ Novo lançamento",
 * as telas com o ícone e o número do atalho, os caixas com o saldo de hoje (com 2 ou mais) e, embaixo, A pagar,
 * Assistente e Mais, com a tecla de atalho. Recolhido (ou abaixo de 80rem), cada item mostra o ícone com o nome
 * pequeno embaixo, e o caixa vira um botão que abre a lista ao lado.
 */
export function MenuLateral() {
  const { recolhido, podeAbrir, alternar } = useMenuLateral()
  const { caixas } = useVisao()
  const item = recolhido ? ITEM.recolhido : ITEM.aberto

  return (
    <aside
      aria-label="Menu"
      className="sticky top-0 z-40 flex h-svh w-(--largura-menu) print:hidden shrink-0 flex-col overflow-y-auto border-r-2 border-contorno bg-card [scrollbar-width:none]"
    >
      <div className={cn('flex h-16 shrink-0 items-center border-b-2 border-contorno', recolhido ? 'justify-center' : 'px-4')}>
        <MarcaDoMenu recolhido={recolhido} />
      </div>

      <div className={cn('shrink-0 pt-3 pb-1', recolhido ? 'px-1.5' : 'px-3')}>
        <BotaoNovo classeItem={item} recolhido={recolhido} />
      </div>

      <Secao titulo="Telas" recolhido={recolhido}>
        <Telas classeItem={item} recolhido={recolhido} />
      </Secao>

      {caixas.length >= 2 &&
        (recolhido ? (
          <div className="shrink-0 px-1.5 pt-3">
            <SeletorCaixa compacto lado="right" className="w-full" />
          </div>
        ) : (
          <Secao
            titulo="Caixas"
            recolhido={false}
            acao={<LinkGerenciarCaixas className="mx-0 normal-case tracking-normal" />}
            className="flex min-h-0 flex-col"
          >
            <div className="-mx-3 min-h-24 overflow-y-auto border-t-2 border-contorno">
              <ListaCaixas />
            </div>
          </Secao>
        ))}

      <div className={cn('mt-auto flex shrink-0 flex-col gap-2 border-t-2 border-contorno pt-3 pb-3', recolhido ? 'px-1.5' : 'px-3')}>
        <BotaoAPagarDoMenu classeItem={item} recolhido={recolhido} />
        {EH_DESKTOP && <BotaoAssistenteDoMenu classeItem={item} recolhido={recolhido} />}
        <MenuMais
          lado="right"
          gatilho={
            <BotaoDoMenu icone={Menu} nome="Mais" classeItem={item} recolhido={recolhido} className="bg-card hover:bg-amarelo hover:text-tinta" />
          }
        />
        {podeAbrir && (
          <button
            type="button"
            onClick={alternar}
            aria-label={recolhido ? 'Abrir o menu' : 'Recolher o menu'}
            title={recolhido ? 'Abrir o menu, com os nomes' : 'Recolher o menu'}
            className={cn(
              ROTULO,
              'flex h-8 items-center gap-1.5 font-semibold text-muted-foreground transition-colors duration-100 outline-none hover:bg-amarelo hover:text-tinta focus-visible:outline-2 focus-visible:outline-ring',
              recolhido ? 'justify-center' : 'px-1',
            )}
          >
            {recolhido ? <ChevronRight className="size-3" /> : <ChevronLeft className="size-3" />}
            {recolhido ? 'Abrir' : 'Recolher'}
          </button>
        )}
      </div>
    </aside>
  )
}

/** Marca do menu: as quatro formas num quadrado 2×2 e o nome em duas linhas (recolhido, só as formas). */
function MarcaDoMenu({ recolhido }: { recolhido: boolean }) {
  return (
    <span className="flex items-center gap-3" role="img" aria-label="Projeção Financeira">
      <span aria-hidden className="grid grid-cols-2 gap-[3px]">
        <Forma forma="quadrado" cor="vermelho" className="size-4" />
        <Forma forma="circulo" cor="azul" className="size-4" />
        <Forma forma="triangulo" cor="amarelo" className="size-4" />
        <Forma forma="quarto" cor="tinta" className="size-4" />
      </span>
      {!recolhido && (
        <span aria-hidden className="flex flex-col font-heading text-[0.95rem] leading-[1.05] tracking-[0.01em] uppercase">
          <span className="font-extrabold">Projeção</span>
          <span className="font-light">Financeira</span>
        </span>
      )}
    </span>
  )
}

interface SecaoProps {
  titulo: string
  recolhido: boolean
  /** À direita do título (ex.: "Gerenciar caixas"). */
  acao?: ReactNode
  className?: string
  children: ReactNode
}

/** Bloco do menu com o título em rótulo; recolhido, o título vira só leitura de tela. */
function Secao({ titulo, recolhido, acao, className, children }: SecaoProps) {
  return (
    <section className={cn('shrink-0 pt-3', recolhido ? 'px-1.5' : 'px-3', className)}>
      <div className={cn('flex items-center justify-between gap-2 pb-1.5', recolhido && 'sr-only')}>
        <h2 className={cn(ROTULO, 'px-1 font-semibold text-muted-foreground')}>{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  )
}

/** Tecla de atalho ao lado do nome, num quadradinho com contorno (só no menu aberto). */
function Tecla({ children }: { children: ReactNode }) {
  return (
    <kbd className="ml-auto flex h-[18px] min-w-[18px] items-center justify-center border-[1.5px] border-current px-1 font-sans text-[0.625rem] leading-none font-semibold opacity-80">
      {children}
    </kbd>
  )
}

/**
 * As telas, uma por linha, com o ícone e o número do atalho; a aberta fica em bloco preto, afundada.
 * Cada uma abre como o usuário a deixou.
 */
function Telas({ classeItem, recolhido }: { classeItem: string; recolhido: boolean }) {
  const { buscaPara } = useMemoriaNavegacao()

  return (
    <nav aria-label="Telas" className="flex flex-col gap-1">
      {ITENS_MENU.map(({ to, rotulo, tecla, icone: Icone }) => (
        <Link
          key={to}
          to={to}
          title={`${rotulo} (atalho ${tecla})`}
          search={buscaPara(to)}
          activeOptions={{ exact: true, includeSearch: false }}
          className={cn(
            'flex items-center border-2 font-semibold transition-[color,background-color,translate] duration-100 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:active:translate-x-[2px] motion-safe:active:translate-y-[2px]',
            classeItem,
          )}
          inactiveProps={{ className: 'border-transparent hover:bg-amarelo hover:text-tinta' }}
          activeProps={{
            className: 'border-contorno bg-foreground text-background motion-safe:translate-x-[2px] motion-safe:translate-y-[2px]',
          }}
        >
          <Icone className="size-6 shrink-0" />
          <span className={cn('max-w-full truncate', !recolhido && 'flex-1')}>{rotulo}</span>
          {!recolhido && <Tecla>{tecla}</Tecla>}
        </Link>
      ))}
    </nav>
  )
}

interface BotaoDoMenuProps extends ComponentPropsWithoutRef<'button'> {
  icone: ComponentType<{ className?: string }>
  nome: string
  /** Nome mais curto para o menu recolhido. */
  nomeCurto?: string
  tecla?: string
  classeItem: string
  recolhido: boolean
  /** Ao lado do nome (a quantidade do A pagar). */
  extra?: ReactNode
}

/** Botão em bloco do rodapé e do "Novo": ícone, nome e tecla; recolhido, o nome curto embaixo do ícone. */
const BotaoDoMenu = forwardRef<HTMLButtonElement, BotaoDoMenuProps>(function BotaoDoMenu(
  { icone: Icone, nome, nomeCurto, tecla, classeItem, recolhido, extra, className, title, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      title={title ?? (tecla ? `${nome} (atalho ${tecla})` : nome)}
      className={cn(BLOCO, classeItem, 'relative', !recolhido && 'text-xs tracking-[0.06em] uppercase', className)}
      {...props}
    >
      <Icone className="size-6 shrink-0" />
      <span className={cn('max-w-full truncate', !recolhido && 'text-left')}>{recolhido ? (nomeCurto ?? nome) : nome}</span>
      {extra}
      {!recolhido && tecla && <Tecla>{tecla}</Tecla>}
    </button>
  )
})

/** "+ Novo lançamento": botão principal (preto com sombra vermelha), o mesmo dialog da tecla N. */
function BotaoNovo({ classeItem, recolhido }: { classeItem: string; recolhido: boolean }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <BotaoDoMenu
        icone={Plus}
        nome="Novo lançamento"
        nomeCurto="Novo"
        tecla="N"
        classeItem={classeItem}
        recolhido={recolhido}
        onClick={() => setAberto(true)}
        className="bg-foreground text-background shadow-[3px_3px_0_0_var(--vermelho)] hover:bg-foreground/85"
      />
      <DialogLancamento aberto={aberto} onOpenChange={setAberto} />
    </>
  )
}

/** Abre o painel A pagar (tecla P), com a quantidade de atrasadas e de hoje num bloco vermelho. */
function BotaoAPagarDoMenu({ classeItem, recolhido }: { classeItem: string; recolhido: boolean }) {
  const { aberto, setAberto } = usePainelAPagar()
  const { lista, tarefas } = useAPagar()
  const pendentes = contarPendentesAgora(lista) + tarefas.agora

  return (
    <BotaoDoMenu
      icone={SquareCheck}
      nome="A pagar"
      tecla="P"
      classeItem={classeItem}
      recolhido={recolhido}
      onClick={() => setAberto(!aberto)}
      aria-expanded={aberto}
      data-state={aberto ? 'open' : 'closed'}
      aria-label={pendentes > 0 ? `A pagar, ${pendentes} atrasada${pendentes > 1 ? 's' : ''} ou de hoje` : 'A pagar'}
      className="bg-card hover:bg-amarelo hover:text-tinta"
      extra={
        pendentes > 0 && (
          <span
            aria-hidden
            className={cn(
              'flex h-5 min-w-5 items-center justify-center border-2 border-contorno bg-vermelho px-1 text-[0.68rem] leading-none text-sobre-bloco tabular-nums',
              recolhido && 'absolute -top-2 -right-2',
            )}
          >
            {pendentes}
          </span>
        )
      }
    />
  )
}

/** Abre o painel do assistente (tecla A): bloco preto, como a identidade dele; aberto, afundado em amarelo. */
function BotaoAssistenteDoMenu({ classeItem, recolhido }: { classeItem: string; recolhido: boolean }) {
  const { aberto, setAberto, fase } = useAssistente()
  const baixando = fase.tipo === 'baixando'

  return (
    <BotaoDoMenu
      icone={Bot}
      nome="Assistente"
      tecla="A"
      classeItem={classeItem}
      recolhido={recolhido}
      onClick={() => setAberto(!aberto)}
      aria-expanded={aberto}
      data-state={aberto ? 'open' : 'closed'}
      title={baixando ? 'Assistente (baixando o modelo)' : 'Assistente (atalho A)'}
      className="bg-tinta text-papel hover:bg-amarelo hover:text-tinta"
      extra={
        baixando && (
          <span aria-hidden className="absolute -top-1 -right-1 size-2.5 border border-contorno bg-amarelo motion-safe:animate-pulse" />
        )
      }
    />
  )
}
