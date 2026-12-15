import { Link } from '@tanstack/react-router'
import type { OrcamentoDoMes } from '@/features/categorias/utils/orcamento'
import { BotaoFechamento } from '@/features/fechamento/components/BotaoFechamento'
import { CabecalhoCard } from '@/shared/components/CabecalhoCard'
import { PontoCor } from '@/shared/components/PontoCor'
import { nomeDoMes, type DataISO } from '@/shared/lib/datas'
import { formatarBRL } from '@/shared/lib/dinheiro'
import { BOTAO, CARD, ROTULO, VALOR_DESTAQUE } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import type { MesAteAgora } from '../utils/hoje'

interface CardMesAteAgoraProps {
  /** Nome do mês de hoje ("dezembro"). */
  mes: string
  resumo: MesAteAgora
  /** Categorias que passaram ou vão passar do limite combinado: alerta, sempre à vista. */
  estourados: OrcamentoDoMes[]
  /** Quanto tinha saído no mês anterior até o mesmo dia; ausente se o mês anterior não está inteiro no cálculo. */
  anterior?: { mes: string; dia: number; saiuCentavos: number }
  /** Um dia do mês passado, para abrir o fechamento dele; ausente se o app ainda não tinha dados nele. */
  mesPassado?: DataISO
  className?: string
}

/** O mês até hoje em três números lado a lado, onde mais se gastou e os limites de categoria que estouraram. */
export function CardMesAteAgora({ mes, resumo, estourados, anterior, mesPassado, className }: CardMesAteAgoraProps) {
  const diferenca = anterior ? resumo.saiuCentavos - anterior.saiuCentavos : 0
  return (
    <Card className={cn(CARD, '@container overflow-hidden', className)}>
      <CabecalhoCard
        titulo={`${mes} até agora`}
        faixa="bg-azul"
        forma={{ forma: 'quadrado', cor: 'vermelho' }}
        acoes={
          <Button asChild variant="outline" className={cn(BOTAO, 'h-8 px-3')}>
            <Link to="/dashboard">Dashboard</Link>
          </Button>
        }
      />
      <div className="grid grid-cols-3 border-b-2 border-contorno">
        <Numero rotulo="Entrou" centavos={resumo.entrouCentavos} cor="text-entrada" />
        <Numero rotulo="Saiu" centavos={resumo.saiuCentavos} cor="text-saida" />
        <Numero
          rotulo="Sobrou"
          centavos={resumo.sobrouCentavos}
          cor={resumo.sobrouCentavos < 0 ? 'text-negativo' : 'text-foreground'}
        />
      </div>
      <div className="flex flex-col gap-3 px-4 py-3 sm:px-5">
        {resumo.guardouCentavos > 0 && (
          <p className="text-xs text-muted-foreground">
            Já tirando <span className="font-semibold text-economia tabular-nums">{formatarBRL(resumo.guardouCentavos)}</span>{' '}
            que foram para as metas.
          </p>
        )}
        {estourados.map((o) => (
          <p key={o.categoriaId} className="flex items-baseline gap-2 text-sm">
            <PontoCor cor={o.cor} className="translate-y-px" />
            <span>
              <strong className="text-negativo">
                {o.nome} {o.estado === 'passou' ? 'passou do limite' : 'vai passar do limite'}
              </strong>{' '}
              em <span className="font-semibold tabular-nums">{formatarBRL(-o.sobraCentavos)}</span>.
            </span>
          </p>
        ))}
        {resumo.maiores.length > 0 ? (
          <div className="flex flex-col gap-1.5">
            <span className={cn(ROTULO, 'text-muted-foreground')}>Onde mais gastou</span>
            <ul className="flex flex-col gap-1">
              {resumo.maiores.map((c) => (
                <li key={c.categoriaId} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-baseline gap-2">
                    <PontoCor cor={c.cor} className="translate-y-px" />
                    <span className="truncate">{c.nome}</span>
                  </span>
                  <span className="shrink-0 font-medium text-saida tabular-nums">{formatarBRL(c.totalCentavos)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Nenhum gasto lançado neste mês ainda.</p>
        )}
        {anterior && diferenca !== 0 && (
          <p className="text-sm">
            <strong>
              Saiu {formatarBRL(Math.abs(diferenca))} {diferenca > 0 ? 'a mais' : 'a menos'}
            </strong>{' '}
            <span className="text-muted-foreground">
              que em {anterior.mes} até o dia {anterior.dia}.
            </span>
          </p>
        )}
        {mesPassado && (
          <BotaoFechamento mes={mesPassado} className="h-8 self-start px-3">
            Como {nomeDoMes(Number(mesPassado.slice(5, 7)) - 1)} fechou
          </BotaoFechamento>
        )}
      </div>
    </Card>
  )
}

function Numero({ rotulo, centavos, cor }: { rotulo: string; centavos: number; cor: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 border-r-2 border-contorno px-3 py-3 last:border-r-0 sm:px-5">
      <span className={cn(ROTULO, 'text-muted-foreground')}>{rotulo}</span>
      <span className={cn(VALOR_DESTAQUE, 'text-[clamp(0.9375rem,5.4cqw,1.5rem)] whitespace-nowrap', cor)}>
        {formatarBRL(centavos)}
      </span>
    </div>
  )
}
