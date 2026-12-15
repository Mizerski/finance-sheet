import { useMemo, useState, type ReactNode } from 'react'
import { useVisao } from '@/features/caixas/hooks/useVisao'
import type { OrcamentoDoMes } from '@/features/categorias/utils/orcamento'
import { CupomExtrato, LinhaExtrato, ParteExtrato, TopoExtrato } from '@/shared/components/Extrato'
import { PontoCor } from '@/shared/components/PontoCor'
import { useHoje } from '@/shared/hooks/useHoje'
import { formatarMesAno, nomeDoMes, type DataISO } from '@/shared/lib/datas'
import { formatarBRL } from '@/shared/lib/dinheiro'
import { BOTAO, BOTAO_GRUPO, CAMADA, GRUPO, RODAPE_DIALOG, TITULO_DIALOG } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from '@/shared/ui/icones'
import { useFinancas } from '@/store/context/financas-context'
import { fecharMes, mesAnterior, mesSeguinte, type Fechamento, type VariacaoCategoria } from '../utils/fechamento'

/** Quantas categorias aparecem em "Onde foi o dinheiro". */
const MAX_CATEGORIAS = 5

interface DialogFechamentoProps {
  /** O mês que abre (qualquer dia dele). */
  mes: DataISO
  aberto: boolean
  onOpenChange: (aberto: boolean) => void
}

/**
 * Como um mês fechou, lido como uma nota: quanto sobrou, o mês em números com a diferença para o anterior, o que
 * mudou nos gastos, onde foi o dinheiro e os limites combinados. Segue a visão (caixa escolhido ou Total).
 */
export function DialogFechamento({ mes, aberto, onOpenChange }: DialogFechamentoProps) {
  return (
    <Dialog open={aberto} onOpenChange={onOpenChange}>
      <DialogContent className={cn(CAMADA, 'max-h-[calc(100svh-2rem)] gap-4 overflow-y-auto sm:max-w-md')}>
        {aberto && <Conteudo mesInicial={mes} onFechar={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

const nomeDe = (data: DataISO) => nomeDoMes(Number(data.slice(5, 7)) - 1)

function Conteudo({ mesInicial, onFechar }: { mesInicial: DataISO; onFechar: () => void }) {
  const { estado } = useFinancas()
  const { projecoes, dataInicial } = useVisao()
  const hoje = useHoje()
  const [mes, setMes] = useState(mesInicial)
  const fechamento = useMemo(
    () => fecharMes({ projecoes, categorias: estado.categorias, tags: estado.tags, mes, hoje }),
    [projecoes, estado.categorias, estado.tags, mes, hoje],
  )
  const temAntes = mes.slice(0, 7) > dataInicial.slice(0, 7)
  const temDepois = mes.slice(0, 7) < hoje.slice(0, 7)

  return (
    <>
      <DialogHeader>
        <DialogTitle className={TITULO_DIALOG}>Fechamento do mês</DialogTitle>
        <DialogDescription>{fechamento ? <Conclusao fechamento={fechamento} /> : 'Sem dados neste mês.'}</DialogDescription>
      </DialogHeader>

      <div className={cn(GRUPO, 'self-start')}>
        <Button
          variant="ghost"
          className={BOTAO_GRUPO}
          disabled={!temAntes}
          onClick={() => setMes(mesAnterior(mes))}
          aria-label="Mês anterior"
        >
          <ChevronLeft />
        </Button>
        <span className="flex min-w-44 items-center justify-center border-x-2 border-contorno px-3 font-heading text-sm font-bold uppercase">
          {formatarMesAno(mes)}
        </span>
        <Button
          variant="ghost"
          className={BOTAO_GRUPO}
          disabled={!temDepois}
          onClick={() => setMes(mesSeguinte(mes))}
          aria-label="Próximo mês"
        >
          <ChevronRight />
        </Button>
      </div>

      {fechamento && <Cupom fechamento={fechamento} />}

      <DialogFooter className={RODAPE_DIALOG}>
        <Button variant="outline" className={BOTAO} onClick={onFechar}>
          Fechar
        </Button>
      </DialogFooter>
    </>
  )
}

/** A conclusão do mês numa frase, com o que importa em negrito. */
function Conclusao({ fechamento }: { fechamento: Fechamento }) {
  const { totais, fechado, periodo } = fechamento
  const mes = nomeDe(periodo.de)
  if (totais.sobrouCentavos < 0)
    return (
      <>
        <strong className="text-negativo">Saiu mais do que entrou</strong> em {mes}
        {!fechado && ' até agora'}.
      </>
    )
  return (
    <>
      <strong className="text-foreground">{fechado ? `Sobrou dinheiro em ${mes}.` : `${mes.charAt(0).toUpperCase()}${mes.slice(1)} ainda não fechou.`}</strong>
      {!fechado && ' Os números vão até hoje.'}
    </>
  )
}

/** "que em outubro" ou, no mês em andamento, "que em novembro até o dia 14". */
function comQuem(fechamento: Fechamento): string {
  if (!fechamento.anterior) return ''
  const { ate } = fechamento.anterior.periodo
  return `que em ${nomeDe(ate)}${fechamento.fechado ? '' : ` até o dia ${Number(ate.slice(8, 10))}`}`
}

function Cupom({ fechamento }: { fechamento: Fechamento }) {
  const { totais, anterior, fechado, periodo, categorias, subiram, cairam, evitavelCentavos, orcamentos } = fechamento
  const antes = anterior?.totais
  const diferenca = antes ? totais.sobrouCentavos - antes.sobrouCentavos : 0

  return (
    <CupomExtrato>
      <TopoExtrato
        rotulo={fechado ? `Sobrou em ${nomeDe(periodo.de)}` : 'Sobrou até agora'}
        valor={formatarBRL(totais.sobrouCentavos)}
        cor={totais.sobrouCentavos < 0 ? 'text-negativo' : undefined}
      >
        {antes &&
          (diferenca === 0
            ? `O mesmo ${comQuem(fechamento)}`
            : `${formatarBRL(Math.abs(diferenca))} ${diferenca > 0 ? 'a mais' : 'a menos'} ${comQuem(fechamento)}`)}
      </TopoExtrato>

      <ParteExtrato titulo="O mês em números">
        <LinhaTotal rotulo="Entrou" centavos={totais.entrouCentavos} antes={antes?.entrouCentavos} cor="text-entrada" />
        <LinhaTotal rotulo="Saiu" centavos={totais.saiuCentavos} antes={antes?.saiuCentavos} cor="text-saida" />
        {(totais.guardouCentavos !== 0 || (antes?.guardouCentavos ?? 0) !== 0) && (
          <LinhaTotal rotulo="Foi para as metas" centavos={totais.guardouCentavos} antes={antes?.guardouCentavos} cor="text-economia" />
        )}
        {evitavelCentavos !== null && evitavelCentavos > 0 && (
          <LinhaExtrato rotulo="Gastos evitáveis">
            <span className="tabular-nums">{formatarBRL(evitavelCentavos)}</span>
          </LinhaExtrato>
        )}
        {fechamento.saldoFinalCentavos !== null && (
          <LinhaExtrato rotulo={fechado ? 'Saldo no fim do mês' : 'Saldo hoje'} total>
            <span className={cn('tabular-nums', fechamento.saldoFinalCentavos < 0 && 'text-negativo')}>
              {formatarBRL(fechamento.saldoFinalCentavos)}
            </span>
          </LinhaExtrato>
        )}
      </ParteExtrato>

      {(subiram.length > 0 || cairam.length > 0) && (
        <ParteExtrato titulo={`O que mudou nos gastos (${comQuem(fechamento).replace('que em ', 'contra ')})`}>
          {subiram.map((v) => (
            <LinhaVariacao key={v.categoriaId} variacao={v} />
          ))}
          {cairam.map((v) => (
            <LinhaVariacao key={v.categoriaId} variacao={v} />
          ))}
        </ParteExtrato>
      )}

      {categorias.length > 0 && (
        <ParteExtrato titulo="Onde foi o dinheiro">
          {categorias.slice(0, MAX_CATEGORIAS).map((c) => (
            <LinhaExtrato key={c.categoriaId} rotulo={<Nome cor={c.cor}>{c.nome}</Nome>}>
              <span className="text-saida tabular-nums">{formatarBRL(c.totalCentavos)}</span>
            </LinhaExtrato>
          ))}
          {categorias.length > MAX_CATEGORIAS && (
            <LinhaExtrato rotulo={`Outras ${categorias.length - MAX_CATEGORIAS}`}>
              <span className="text-saida tabular-nums">
                {formatarBRL(categorias.slice(MAX_CATEGORIAS).reduce((t, c) => t + c.totalCentavos, 0))}
              </span>
            </LinhaExtrato>
          )}
        </ParteExtrato>
      )}

      {orcamentos.length > 0 && (
        <ParteExtrato titulo="Limites combinados">
          {orcamentos.map((o) => (
            <LinhaExtrato key={o.categoriaId} rotulo={<Nome cor={o.cor}>{o.nome}</Nome>}>
              <ResultadoDoLimite orcamento={o} fechado={fechado} />
            </LinhaExtrato>
          ))}
        </ParteExtrato>
      )}
    </CupomExtrato>
  )
}

function Nome({ cor, children }: { cor: string; children: ReactNode }) {
  return (
    <span className="flex items-baseline gap-2 text-foreground">
      <PontoCor cor={cor} className="translate-y-px" />
      {children}
    </span>
  )
}

interface LinhaTotalProps {
  rotulo: string
  centavos: number
  /** O mesmo número no mês anterior; ausente = sem comparação. */
  antes?: number
  cor: string
}

/** Um total do mês e, embaixo, quanto mudou em relação ao anterior. */
function LinhaTotal({ rotulo, centavos, antes, cor }: LinhaTotalProps) {
  const diferenca = antes === undefined ? 0 : centavos - antes
  return (
    <LinhaExtrato rotulo={rotulo}>
      <span className="flex flex-col items-end">
        <span className={cn('font-medium tabular-nums', cor)}>{formatarBRL(centavos)}</span>
        {antes !== undefined && diferenca !== 0 && (
          <span className="text-xs text-muted-foreground tabular-nums">
            {formatarBRL(Math.abs(diferenca))} {diferenca > 0 ? 'a mais' : 'a menos'}
          </span>
        )}
      </span>
    </LinhaExtrato>
  )
}

/** Uma categoria que gastou mais (seta para cima) ou menos (para baixo), com a diferença escrita. */
function LinhaVariacao({ variacao }: { variacao: VariacaoCategoria }) {
  const subiu = variacao.diferencaCentavos > 0
  const Seta = subiu ? ArrowUp : ArrowDown
  return (
    <LinhaExtrato rotulo={<Nome cor={variacao.cor}>{variacao.nome}</Nome>}>
      <span className="inline-flex items-center gap-1 font-medium tabular-nums">
        <Seta className="size-3" />
        {formatarBRL(Math.abs(variacao.diferencaCentavos))} {subiu ? 'a mais' : 'a menos'}
      </span>
    </LinhaExtrato>
  )
}

function ResultadoDoLimite({ orcamento, fechado }: { orcamento: OrcamentoDoMes; fechado: boolean }) {
  const passou = orcamento.sobraCentavos < 0
  if (passou)
    return (
      <span className="font-semibold text-negativo tabular-nums">
        {orcamento.estado === 'passou' || fechado ? 'Passou' : 'Vai passar'} {formatarBRL(-orcamento.sobraCentavos)}
      </span>
    )
  return (
    <span className="tabular-nums">
      {fechado ? 'Sobraram' : 'Sobram'} {formatarBRL(orcamento.sobraCentavos)}
    </span>
  )
}
