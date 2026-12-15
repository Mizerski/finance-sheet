import { CATEGORIA_DESCONHECIDA, type Categoria } from '@/features/categorias/model/categoria'
import { PontoCor } from '@/shared/components/PontoCor'
import { formatarDiaMes } from '@/shared/lib/datas'
import { formatarBRL } from '@/shared/lib/dinheiro'
import { CAMPO_SELECT } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Checkbox } from '@/shared/ui/checkbox'
import { ChevronDown } from '@/shared/ui/icones'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import type { LinhaDoExtrato } from '../utils/analise'

/** Valor do select para "sem categoria" (o Radix não aceita valor vazio). */
const NENHUMA = 'nenhuma'

interface LinhaDaRevisaoProps {
  linha: LinhaDoExtrato
  /** As categorias do tipo da linha (entrada ou saída). */
  categorias: Categoria[]
  /** A categoria desta linha está sendo escolhida: só ela monta o select, para a lista longa continuar leve. */
  escolhendo: boolean
  onEscolher: (escolhendo: boolean) => void
  onMarcar: (marcada: boolean) => void
  onCategoria: (categoriaId: string) => void
}

/** Um movimento do extrato na revisão: marcar, data, descrição (com o motivo de vir desmarcado), categoria e valor. */
export function LinhaDaRevisao({ linha, categorias, escolhendo, onEscolher, onMarcar, onCategoria }: LinhaDaRevisaoProps) {
  const categoria = categorias.find((c) => c.id === linha.categoriaId)
  const apagada = !linha.marcada && 'opacity-60'

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-border px-3 py-2 last:border-b-0">
      <Checkbox
        checked={linha.marcada}
        onCheckedChange={(v) => onMarcar(v === true)}
        aria-label={`Importar ${linha.descricao} de ${formatarDiaMes(linha.data)}`}
      />
      <span className={cn('w-11 shrink-0 text-xs text-muted-foreground tabular-nums', apagada)}>{formatarDiaMes(linha.data)}</span>
      <span className="flex min-w-0 flex-1 basis-20 flex-col sm:basis-40">
        <span className={cn('text-sm font-medium [overflow-wrap:anywhere]', apagada)}>{linha.descricao}</span>
        {linha.fora && <span className="text-xs text-muted-foreground">{linha.fora.texto}</span>}
      </span>
      <span className={cn('order-last w-44 shrink-0 max-sm:ml-[5.375rem] max-sm:w-auto max-sm:flex-1 sm:order-none', apagada)}>
        {escolhendo ? (
          <Select
            defaultOpen
            value={linha.categoriaId || NENHUMA}
            onValueChange={(v) => onCategoria(v === NENHUMA ? '' : v)}
            onOpenChange={(aberto) => !aberto && onEscolher(false)}
          >
            <SelectTrigger aria-label={`Categoria de ${linha.descricao}`} className={cn(CAMPO_SELECT, 'text-xs data-[size=default]:h-8')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value={NENHUMA}>
                <PontoCor cor={CATEGORIA_DESCONHECIDA.cor} />
                {CATEGORIA_DESCONHECIDA.nome}
              </SelectItem>
              {categorias.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  <PontoCor cor={c.cor} />
                  {c.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <button
            type="button"
            onClick={() => onEscolher(true)}
            aria-label={`Categoria de ${linha.descricao}: ${categoria?.nome ?? CATEGORIA_DESCONHECIDA.nome}. Mudar`}
            className="group flex h-8 w-full items-center gap-2 border-2 border-input bg-card px-2 text-left text-xs transition-colors duration-100 outline-none hover:bg-amarelo hover:text-tinta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <PontoCor cor={categoria?.cor ?? CATEGORIA_DESCONHECIDA.cor} />
            <span className={cn('min-w-0 flex-1 truncate', !categoria && 'text-muted-foreground group-hover:text-tinta')}>
              {categoria?.nome ?? CATEGORIA_DESCONHECIDA.nome}
            </span>
            <ChevronDown className="size-3 shrink-0" />
          </button>
        )}
      </span>
      <span
        className={cn(
          'shrink-0 text-right whitespace-nowrap sm:w-24 text-sm font-semibold tabular-nums',
          linha.tipo === 'entrada' ? 'text-entrada' : 'text-saida',
          apagada,
        )}
      >
        {linha.tipo === 'saida' && '−'}
        {formatarBRL(linha.valorCentavos)}
      </span>
    </li>
  )
}
