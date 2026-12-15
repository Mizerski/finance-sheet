import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Ajuda } from '@/shared/components/Ajuda'
import { CabecalhoCard } from '@/shared/components/CabecalhoCard'
import { PontoCor } from '@/shared/components/PontoCor'
import { formatarBRL } from '@/shared/lib/dinheiro'
import { BOTAO, CARD, ROTULO } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { ArrowRight, Pencil } from '@/shared/ui/icones'
import { useFinancas } from '@/store/context/financas-context'
import type { Categoria } from '../model/categoria'
import { somarOrcamentos, type OrcamentoDoMes } from '../utils/orcamento'
import { BarraOrcamento } from './BarraOrcamento'
import { DialogCategoria } from './DialogCategoria'

interface CardOrcamentoProps {
  orcamentos: OrcamentoDoMes[]
  /** "dezembro de 2026": o mês dos números. */
  mes: string
  className?: string
}

const FORMA = { forma: 'quarto', cor: 'papel' } as const

/** A conclusão da linha: quanto sobra ou quanto passa, com o alerta em vermelho e escrito. */
function Conclusao({ orcamento: o }: { orcamento: OrcamentoDoMes }) {
  const valor = formatarBRL(Math.abs(o.sobraCentavos))
  if (o.estado === 'passou') return <strong className="font-semibold text-negativo">Passou {valor}</strong>
  if (o.estado === 'vai-passar') return <strong className="font-semibold text-negativo">Vai passar {valor}</strong>
  return (
    <span>
      {o.estado === 'perto' ? 'Sobram só ' : 'Sobram '}
      <strong className="font-semibold">{valor}</strong>
    </span>
  )
}

function LinhaOrcamento({ orcamento: o, onEditar }: { orcamento: OrcamentoDoMes; onEditar: () => void }) {
  return (
    <li className="flex items-center gap-2 border-b border-border py-3 pr-2 pl-4 last:border-b-0 sm:pl-5">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
          <span className="flex min-w-0 items-center gap-2 font-medium">
            <PontoCor cor={o.cor} className="size-2.5" />
            <span className="[overflow-wrap:anywhere]">{o.nome}</span>
          </span>
          <span className="tabular-nums">
            <Conclusao orcamento={o} />
          </span>
        </div>
        <BarraOrcamento orcamento={o} />
        <p className="text-xs text-muted-foreground tabular-nums">
          {formatarBRL(o.gastoCentavos + o.previstoCentavos)} de {formatarBRL(o.limiteCentavos)}
          {o.previstoCentavos > 0 && o.gastoCentavos > 0 && <> · {formatarBRL(o.previstoCentavos)} ainda vêm</>}
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 rounded-full text-muted-foreground print:hidden"
        onClick={onEditar}
        aria-label={`Mudar o limite de ${o.nome}`}
      >
        <Pencil />
      </Button>
    </li>
  )
}

const AJUDA = (
  <Ajuda titulo="Como o orçamento funciona" largo>
    <p>
      O limite é um teto que você combina para uma categoria, por mês. A barra soma o que <strong>já saiu</strong> (vermelho)
      com o que <strong>ainda está lançado</strong> até o fim do mês (vermelho claro).
    </p>
    <p>Por isso o app avisa antes: “vai passar” quer dizer que, com o que já está lançado, o mês fecha acima do limite.</p>
    <p>O limite não muda o saldo nem a projeção. Para combinar ou mudar, edite a categoria.</p>
  </Ajuda>
)

/**
 * Orçamento do mês: cada categoria com limite, o quanto dele já foi e quanto sobra. Sem nenhum limite, uma linha só,
 * com o caminho para combinar o primeiro.
 */
export function CardOrcamento({ orcamentos, mes, className }: CardOrcamentoProps) {
  const { estado } = useFinancas()
  const [edicao, setEdicao] = useState<{ aberto: boolean; categoria?: Categoria }>({ aberto: false })
  const soma = somarOrcamentos(orcamentos)

  const irParaCategorias = (
    <Button asChild variant="outline" className={cn(BOTAO, 'print:hidden')}>
      <Link to="/organizacao">
        Limites
        <ArrowRight />
      </Link>
    </Button>
  )

  if (!orcamentos.length) {
    return (
      <Card className={cn(CARD, 'overflow-hidden', className)}>
        <CabecalhoCard
          titulo="Orçamento"
          faixa="bg-vermelho"
          forma={FORMA}
          descricao="Nenhum limite combinado. Ponha um teto por mês numa categoria e acompanhe aqui."
          acoes={irParaCategorias}
        />
      </Card>
    )
  }

  return (
    <Card className={cn(CARD, 'overflow-hidden', className)}>
      <CabecalhoCard
        titulo={
          <>
            Orçamento <span className="font-light">{mes}</span>
          </>
        }
        faixa="bg-vermelho"
        forma={FORMA}
        ajuda={AJUDA}
        destaque={{
          rotulo: soma.sobraCentavos < 0 ? 'Passa dos limites' : 'Sobra nos limites',
          valor: formatarBRL(Math.abs(soma.sobraCentavos)),
          className: soma.sobraCentavos < 0 ? 'text-negativo' : undefined,
        }}
        acoes={irParaCategorias}
      />
      <ul className="flex flex-col">
        {orcamentos.map((o) => (
          <LinhaOrcamento
            key={o.categoriaId}
            orcamento={o}
            onEditar={() => setEdicao({ aberto: true, categoria: estado.categorias.find((c) => c.id === o.categoriaId) })}
          />
        ))}
      </ul>
      <p className={cn(ROTULO, 'flex flex-wrap items-center gap-x-4 gap-y-1 border-t-2 border-contorno px-4 py-2 text-muted-foreground sm:px-5')}>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 border-[1.5px] border-contorno bg-vermelho" />
          Já saiu
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 border-[1.5px] border-contorno bg-saida-suave" />
          Ainda vem no mês
        </span>
      </p>
      <DialogCategoria
        aberto={edicao.aberto}
        categoria={edicao.categoria}
        onOpenChange={(aberto) => setEdicao((e) => ({ ...e, aberto }))}
      />
    </Card>
  )
}
