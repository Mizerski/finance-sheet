import { Link } from '@tanstack/react-router'
import { COR_RISCO } from '@/features/risco/constants/cores'
import type { NivelRisco } from '@/features/risco/utils/risco'
import { CabecalhoCard } from '@/shared/components/CabecalhoCard'
import { deDataISO, formatarDiaMes, nomeDoDiaDaSemana, somarDias, type DataISO } from '@/shared/lib/datas'
import { formatarBRL } from '@/shared/lib/dinheiro'
import { BOTAO, CARD, ROTULO, VALOR_SALDO } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { DIAS_PELA_FRENTE, type DiaPelaFrente, type ItemDoDia, type TomDoItem } from '../utils/hoje'

const COR_DO_TOM: Record<TomDoItem, string> = {
  entrada: 'text-entrada',
  saida: 'text-saida',
  economia: 'text-economia',
  transferencia: 'text-foreground',
}

interface CardProximosDiasProps {
  dias: DiaPelaFrente[]
  hoje: DataISO
  /** Nível do risco em cada dia (a cor do saldo, como na planilha); sem ele, o saldo fica neutro. */
  niveis: Map<DataISO, NivelRisco>
  className?: string
}

/** Os dias com movimento nas próximas duas semanas, com o que entra e sai e o saldo depois de cada um. */
export function CardProximosDias({ dias, hoje, niveis, className }: CardProximosDiasProps) {
  return (
    <Card className={cn(CARD, 'overflow-hidden', className)}>
      <CabecalhoCard
        titulo={`Próximos ${DIAS_PELA_FRENTE} dias`}
        faixa="bg-tinta"
        forma={{ forma: 'quarto', cor: 'vermelho' }}
        descricao="O saldo depois de cada dia"
        acoes={
          <Button asChild variant="outline" className={cn(BOTAO, 'h-8 px-3')}>
            <Link to="/planilha">Planilha</Link>
          </Button>
        }
      />
      {dias.length === 0 ? (
        <p className="px-4 py-4 text-sm sm:px-5">
          <strong>Nada lançado</strong> para os próximos {DIAS_PELA_FRENTE} dias.
        </p>
      ) : (
        <ul>
          {dias.map((d) => (
            <Dia key={d.data} dia={d} hoje={hoje} nivel={niveis.get(d.data)} />
          ))}
        </ul>
      )}
    </Card>
  )
}

function rotuloDoDia(data: DataISO, hoje: DataISO): string {
  if (data === hoje) return 'Hoje'
  if (data === somarDias(hoje, 1)) return 'Amanhã'
  return nomeDoDiaDaSemana(deDataISO(data).getDay())
}

function Dia({ dia, hoje, nivel }: { dia: DiaPelaFrente; hoje: DataISO; nivel?: NivelRisco }) {
  const negativo = dia.saldoCentavos !== null && dia.saldoCentavos < 0
  return (
    <li className="grid grid-cols-[4.75rem_minmax(0,1fr)_auto] items-stretch border-b border-border last:border-b-0">
      <span className="flex flex-col justify-center gap-0.5 border-r-2 border-contorno px-3 py-2">
        <span className={cn(ROTULO, dia.data === hoje ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
          {rotuloDoDia(dia.data, hoje)}
        </span>
        <span className="text-sm font-semibold tabular-nums">{formatarDiaMes(dia.data)}</span>
      </span>
      <ul className="flex min-w-0 flex-col justify-center gap-1 px-3 py-2">
        {dia.itens.map((item) => (
          <Item key={item.chave} item={item} />
        ))}
      </ul>
      <span
        className={cn(
          'relative flex min-w-[6.5rem] flex-col items-end justify-center gap-0.5 border-l border-border px-3 py-2',
          nivel ? cn(COR_RISCO[nivel].suave, COR_RISCO[nivel].marca) : 'bg-saldo-suave',
        )}
      >
        <span className={cn(ROTULO, 'text-muted-foreground')}>Saldo</span>
        <span className={cn('text-sm font-semibold tabular-nums', VALOR_SALDO, negativo ? 'text-negativo' : 'text-saldo')}>
          {dia.saldoCentavos === null ? '—' : formatarBRL(dia.saldoCentavos)}
        </span>
      </span>
    </li>
  )
}

function Item({ item }: { item: ItemDoDia }) {
  return (
    <li className="flex items-baseline justify-between gap-3 text-sm">
      <span className="min-w-0 [overflow-wrap:anywhere]">{item.nome}</span>
      <span className={cn('shrink-0 font-medium tabular-nums', COR_DO_TOM[item.tom])}>
        {item.centavos > 0 && item.tom !== 'transferencia' ? '+' : ''}
        {formatarBRL(item.centavos)}
      </span>
    </li>
  )
}
