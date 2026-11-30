import { Link } from '@tanstack/react-router'
import { ArrowLeftRight, CalendarDays, Pencil, PiggyBank, Plus, Trash2, Undo2 } from '@/shared/ui/icones'
import { pagamentoDaVez } from '@/features/a-pagar/model/conta-a-pagar'
import { useVisao } from '@/features/caixas/hooks/useVisao'
import { CATEGORIA_DESCONHECIDA, type Categoria } from '@/features/categorias/model/categoria'
import type { Aporte } from '@/features/economias/utils/aportes'
import { semExcecaoNoDia, semMudancaDeDia } from '@/features/lancamentos/utils/excecoes'
import { valorNoDia, type Lancamento } from '@/features/lancamentos/model/lancamento'
import { ocorreEm, type DiaProjetado, type MovimentoTransferencia, type Ocorrencia } from '@/features/projecao/utils/projecao'
import { SeloRisco } from '@/features/risco/components/SeloRisco'
import { NIVEL, type NivelRisco } from '@/features/risco/utils/risco'
import { PontoCor } from '@/shared/components/PontoCor'
import { deDataISO, diaDoCalendario, formatarData, formatarDiaMes, nomeDoDiaDaSemana, type DataISO } from '@/shared/lib/datas'
import { formatarBRL } from '@/shared/lib/dinheiro'
import { BOTAO, VALOR_SALDO } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { PopoverDescription, PopoverHeader, PopoverTitle } from '@/shared/ui/popover'
import { useFinancas } from '@/store/context/financas-context'

/** Item do dia em que a pessoa clicou no calendário; `de` é a data original, se ele veio de outro dia. */
export interface ItemDoDia {
  lancamentoId: string
  de?: DataISO
}

interface DetalheDiaProps {
  dia: DiaProjetado
  categorias: Map<string, Categoria>
  /** Abre a edição do lançamento que gerou a ocorrência. */
  onEditar: (lancamentoId: string) => void
  /** Pede a confirmação para excluir o lançamento que gerou a ocorrência. */
  onExcluir: (lancamentoId: string) => void
  /** Leva lançamentos deste dia para outro (com o item clicado já marcado) ou muda o valor de um recorrente só nele. */
  onMudarDia: (item?: ItemDoDia) => void
  /** Abre um lançamento novo já com a data deste dia. */
  onAdicionar: () => void
  /** Risco do caixa no dia; null sem risco (benefício, dia fora do cálculo). */
  nivel?: NivelRisco | null
}

/**
 * Conteúdo do popover: lançamentos de um dia da planilha.
 * Recorrentes pulados no dia ou levados para outro aparecem riscados, para poder voltar.
 */
export function DetalheDia({ dia, categorias, onEditar, onExcluir, onMudarDia, onAdicionar, nivel = null }: DetalheDiaProps) {
  const { lancamentos } = useVisao()
  const { estado, dispatch } = useFinancas()
  const caixas = new Map(estado.caixas.map((c) => [c.id, c]))
  const porId = new Map(lancamentos.map((l) => [l.id, l]))
  const calendario = diaDoCalendario(deDataISO(dia.data))
  const pulados = lancamentos.filter((l) => l.excecoes?.[dia.data] === 0 && ocorreEm(l, calendario))
  const levados = lancamentos.filter((l) => l.movidas?.[dia.data] && ocorreEm(l, calendario))
  const quantidade =
    dia.ocorrencias.length + dia.transferencias.length + dia.aportes.length + pulados.length + levados.length
  const lancados = dia.ocorrencias.length + dia.transferencias.filter((m) => !m.fatura && !m.metaId).length

  return (
    <>
      <PopoverHeader className="shrink-0">
        <PopoverTitle className="first-letter:uppercase">
          {nomeDoDiaDaSemana(dia.diaDaSemana, 'longo')}, {formatarData(dia.data)}
        </PopoverTitle>
        {quantidade > 5 && (
          <PopoverDescription className="text-xs tabular-nums">{quantidade} lançamentos neste dia</PopoverDescription>
        )}
      </PopoverHeader>

      {!dia.noCalculo ? (
        <p className="text-muted-foreground">Antes da data do saldo inicial, fora do cálculo.</p>
      ) : quantidade === 0 ? (
        <p className="text-muted-foreground">Nenhum lançamento neste dia.</p>
      ) : (
        <ul
          className={cn(
            '-mx-2 flex flex-col overflow-y-auto overscroll-contain',
            quantidade > 3 && 'min-h-24 border-y border-border',
          )}
        >
          {dia.ocorrencias.map((o) => {
            const l = porId.get(o.lancamentoId)
            const data = o.movidaDe ?? dia.data
            const pagamento = pagamentoDaVez(l, data, l && caixas.get(l.caixaId))
            return (
              <ItemOcorrencia
                key={`${o.lancamentoId}-${o.movidaDe ?? ''}`}
                ocorrencia={o}
                pagamento={
                  pagamento && {
                    ...pagamento,
                    onMarcar: (pago) =>
                      dispatch({ tipo: 'pagamento/marcar', ref: { origem: 'lancamento', lancamentoId: o.lancamentoId, data }, pago }),
                  }
                }
                categoria={categorias.get(o.categoriaId) ?? CATEGORIA_DESCONHECIDA}
                normal={normalDoDia(l, data)}
                onEditar={() => onEditar(o.lancamentoId)}
                onExcluir={() => onExcluir(o.lancamentoId)}
                onMudarDia={() => onMudarDia({ lancamentoId: o.lancamentoId, de: o.movidaDe })}
              />
            )
          })}
          {dia.transferencias.map((m) =>
            m.fatura ? (
              <ItemFatura
                key={m.lancamentoId}
                movimento={m}
                pago={m.sentido === 'saida' ? !!caixas.get(m.fatura.cartaoId)?.faturasPagas?.includes(m.fatura.fechamento) : undefined}
                onMarcar={(pago) =>
                  m.fatura &&
                  dispatch({ tipo: 'pagamento/marcar', ref: { origem: 'fatura', cartaoId: m.fatura.cartaoId, fechamento: m.fatura.fechamento }, pago })
                }
              />
            ) : m.metaId ? (
              <ItemMetaDeOutraConta key={`${m.metaId}-${m.sentido}`} movimento={m} />
            ) : (
              <ItemTransferencia
                key={`${m.lancamentoId}-${m.sentido}-${m.movidaDe ?? ''}`}
                movimento={m}
                normal={normalDoDia(porId.get(m.lancamentoId), m.movidaDe ?? dia.data)}
                onEditar={() => onEditar(m.lancamentoId)}
                onExcluir={() => onExcluir(m.lancamentoId)}
                onMudarDia={() => onMudarDia({ lancamentoId: m.lancamentoId, de: m.movidaDe })}
              />
            ),
          )}
          {dia.aportes.map((a) => (
            <ItemAporte key={a.resgateId ?? a.metaId} aporte={a} />
          ))}
          {pulados.map((l) => (
            <ItemPulado key={l.id} lancamento={l} data={dia.data} />
          ))}
          {levados.map((l) => (
            <ItemLevado key={l.id} lancamento={l} data={dia.data} />
          ))}
        </ul>
      )}

      {dia.saldoCentavos !== null && (
        <div className="flex shrink-0 justify-between border-t-2 border-contorno pt-3 font-semibold">
          <span>Saldo do dia</span>
          <span className={cn('tabular-nums', VALOR_SALDO, dia.saldoCentavos < 0 && 'text-negativo')}>
            {formatarBRL(dia.saldoCentavos)}
          </span>
        </div>
      )}

      {nivel && (
        <p
          className="flex shrink-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground"
          title={NIVEL[nivel].significado}
        >
          Caixa no dia: <SeloRisco nivel={nivel} />{' '}
          {quantidade > 5 ? <span className="sr-only">{NIVEL[nivel].significado}</span> : <span>{NIVEL[nivel].significado}</span>}
        </p>
      )}

      {dia.noCalculo && (
        <div className="mt-1 flex shrink-0 gap-2">
          <Button variant="outline" className={cn(BOTAO, 'flex-1 px-2')} onClick={onAdicionar}>
            <Plus aria-hidden className="size-6" />
            {lancados > 0 ? 'Adicionar' : 'Adicionar lançamento'}
          </Button>
          {lancados > 0 && (
            <Button
              variant="outline"
              className={cn(BOTAO, 'flex-1 px-2')}
              onClick={() => onMudarDia()}
              title="Pagou ou recebeu em outro dia? Leve para o dia certo."
            >
              <CalendarDays aria-hidden className="size-6" />
              Mudar de dia
            </Button>
          )}
        </div>
      )}
    </>
  )
}

/** Valor normal de um recorrente quando neste dia ele tem outro; undefined se o dia está no valor normal. */
function normalDoDia(l: Lancamento | undefined, data: DataISO): number | undefined {
  return l?.excecoes?.[data] !== undefined ? l.valorCentavos : undefined
}

/** Valor do item; quando foi mudado só neste dia, com o normal embaixo, em letra pequena. */
function ValorDoItem({ texto, normal, className }: { texto: string; normal?: number; className?: string }) {
  return (
    <span className="flex flex-col items-end">
      <span className={cn('tabular-nums', className)}>{texto}</span>
      {normal !== undefined && (
        <span className="flex flex-col items-end text-[0.65rem] whitespace-nowrap text-muted-foreground tabular-nums">
          <span>só neste dia</span>
          <span>normal {formatarBRL(normal)}</span>
        </span>
      )}
    </span>
  )
}

/** Botões da direita do item: mudar de dia (ou o valor só neste dia) e excluir. */
function AcoesItem({
  descricao,
  tituloExcluir,
  onMudarDia,
  onExcluir,
}: {
  descricao: string
  tituloExcluir: string
  onMudarDia: () => void
  onExcluir: () => void
}) {
  return (
    <span className="mx-0.5 mt-0.5 flex shrink-0">
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-full text-muted-foreground"
        onClick={onMudarDia}
        aria-label={`Mudar de dia ou o valor só neste dia: ${descricao}`}
        title="Mudar de dia (ou o valor só neste dia)"
      >
        <CalendarDays className="size-3" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-full text-muted-foreground hover:text-destructive"
        onClick={onExcluir}
        aria-label={`Excluir ${descricao}`}
        title={tituloExcluir}
      >
        <Trash2 className="size-3" />
      </Button>
    </span>
  )
}

/** Recorrente pulado neste dia: valor riscado e o botão de voltar ao normal. */
function ItemPulado({ lancamento: l, data }: { lancamento: Lancamento; data: DataISO }) {
  const { dispatch } = useFinancas()
  return (
    <li className="flex items-start text-muted-foreground">
      <span className="flex min-w-0 flex-1 items-start justify-between gap-3 py-1.5 pl-2">
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate font-semibold">{l.descricao}</span>
          <span className="text-xs">Pulado neste dia</span>
        </span>
        <span className="shrink-0 tabular-nums line-through">{formatarBRL(l.valorCentavos)}</span>
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        className="mx-0.5 mt-0.5 shrink-0 rounded-full text-muted-foreground"
        onClick={() => dispatch({ tipo: 'lancamento/salvar', lancamento: semExcecaoNoDia(l, data) })}
        aria-label={`Voltar ${l.descricao} neste dia`}
        title="Voltar neste dia"
      >
        <Undo2 className="size-3" />
      </Button>
    </li>
  )
}

/** Recorrente levado deste dia para outro: valor riscado, o dia em que aconteceu e o botão de trazer de volta. */
function ItemLevado({ lancamento: l, data }: { lancamento: Lancamento; data: DataISO }) {
  const { dispatch } = useFinancas()
  const para = l.movidas?.[data]
  return (
    <li className="flex items-start text-muted-foreground">
      <span className="flex min-w-0 flex-1 items-start justify-between gap-3 py-1.5 pl-2">
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate font-semibold">{l.descricao}</span>
          <span className="text-xs">Foi em {para && formatarDiaMes(para)}</span>
        </span>
        <span className="shrink-0 tabular-nums line-through">{formatarBRL(valorNoDia(l, data))}</span>
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        className="mx-0.5 mt-0.5 shrink-0 rounded-full text-muted-foreground"
        onClick={() => dispatch({ tipo: 'lancamento/salvar', lancamento: semMudancaDeDia(l, data) })}
        aria-label={`Trazer ${l.descricao} de volta para este dia`}
        title="Trazer de volta para este dia"
      >
        <Undo2 className="size-3" />
      </Button>
    </li>
  )
}

/** Aporte (ou dinheiro usado) de uma meta: leva à tela Economias, onde a meta é editada. */
function ItemAporte({ aporte }: { aporte: Aporte }) {
  const usado = !!aporte.resgateId
  return (
    <li className="group/item flex items-start transition-colors hover:bg-selecao-forte">
      <Link
        to="/economias"
        className="flex min-w-0 flex-1 items-start justify-between gap-3 py-1.5 pl-2 text-left outline-none focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate font-semibold">{aporte.nome}</span>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <PiggyBank aria-hidden className="size-3 text-economia" />
            {usado ? 'Dinheiro usado da meta' : `Meta de economia${aporte.ajustado ? ' · valor ajustado' : ''}`}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <Pencil
            aria-hidden
            className="size-3 text-muted-foreground opacity-0 transition-opacity group-hover/item:opacity-100 group-focus-visible/item:opacity-100"
          />
          <span className="text-economia tabular-nums">
            {usado ? '+' : '−'} {formatarBRL(Math.abs(aporte.valorCentavos))}
          </span>
        </span>
      </Link>
      <span aria-hidden className="mx-0.5 size-7 shrink-0" />
    </li>
  )
}

/** Transferência entre contas: entra ou sai da conta, mas não é entrada nem gasto (valor em preto). */
function ItemTransferencia({
  movimento: m,
  normal,
  onEditar,
  onExcluir,
  onMudarDia,
}: {
  movimento: MovimentoTransferencia
  normal?: number
  onEditar: () => void
  onExcluir: () => void
  onMudarDia: () => void
}) {
  const { estado } = useFinancas()
  const outro = estado.caixas.find((c) => c.id === m.outroCaixaId)?.nome ?? 'outra conta'
  const entrada = m.sentido === 'entrada'

  return (
    <li className="group/item flex items-start transition-colors hover:bg-selecao-forte">
      <button
        type="button"
        onClick={onEditar}
        className="flex min-w-0 flex-1 items-start justify-between gap-3 py-1.5 pl-2 text-left outline-none focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate font-semibold">
            <span className="sr-only">Ver o extrato de </span>
            {m.descricao}
          </span>
          <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <ArrowLeftRight aria-hidden className="size-3 text-foreground" />
            {entrada ? `Transferência de ${outro}` : `Transferência para ${outro}`}
            {m.movidaDe && <span>· era dia {formatarDiaMes(m.movidaDe)}</span>}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <Pencil
            aria-hidden
            className="size-3 text-muted-foreground opacity-0 transition-opacity group-hover/item:opacity-100 group-focus-visible/item:opacity-100"
          />
          <ValorDoItem texto={`${entrada ? '+' : '−'} ${formatarBRL(m.valorCentavos)}`} normal={normal} />
        </span>
      </button>
      <AcoesItem descricao={m.descricao} tituloExcluir="Excluir transferência" onMudarDia={onMudarDia} onExcluir={onExcluir} />
    </li>
  )
}

/**
 * Pagamento da fatura de um cartão, que o app cria sozinho no vencimento: sai da conta pagadora e entra no cartão.
 * Não é um lançamento, então não se edita nem se exclui aqui (o valor vem das compras do cartão).
 */
function ItemFatura({
  movimento: m,
  pago,
  onMarcar,
}: {
  movimento: MovimentoTransferencia
  /** Só do lado da conta que paga: se a fatura já tem o check da lista "A pagar". */
  pago?: boolean
  onMarcar: (pago: boolean) => void
}) {
  const { estado } = useFinancas()
  const outro = estado.caixas.find((c) => c.id === m.outroCaixaId)?.nome ?? 'outra conta'
  const entrada = m.sentido === 'entrada'
  const fechou = m.fatura ? formatarData(m.fatura.fechamento) : ''

  return (
    <li className="flex items-start">
      {pago !== undefined && <MarcaPago descricao={m.descricao} pago={pago} onMarcar={onMarcar} />}
      <span className="flex min-w-0 flex-1 items-start justify-between gap-3 py-1.5 pl-2">
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate font-semibold">{m.descricao}</span>
          <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <ArrowLeftRight aria-hidden className="size-3 text-foreground" />
            {entrada ? `Paga por ${outro}` : 'Fatura do cartão'} · fechou em {fechou}
            {pago !== undefined && <SituacaoPagamento pago={pago} />}
          </span>
        </span>
        <span className="shrink-0 tabular-nums">
          {entrada ? '+' : '−'} {formatarBRL(m.valorCentavos)}
        </span>
      </span>
      <span aria-hidden className="mx-0.5 size-7 shrink-0" />
    </li>
  )
}

/** Meta de outra conta que manda o dinheiro para esta: o aporte chega e o dinheiro usado sai. Edita em Economias. */
function ItemMetaDeOutraConta({ movimento: m }: { movimento: MovimentoTransferencia }) {
  const { estado } = useFinancas()
  const outra = estado.caixas.find((c) => c.id === m.outroCaixaId)?.nome ?? 'outra conta'
  const entrada = m.sentido === 'entrada'

  return (
    <li className="group/item flex items-start transition-colors hover:bg-selecao-forte">
      <Link
        to="/economias"
        className="flex min-w-0 flex-1 items-start justify-between gap-3 py-1.5 pl-2 text-left outline-none focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate font-semibold">{m.descricao}</span>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <PiggyBank aria-hidden className="size-3 text-economia" />
            {entrada ? `Meta de economia, de ${outra}` : `Dinheiro usado, volta para ${outra}`}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <Pencil
            aria-hidden
            className="size-3 text-muted-foreground opacity-0 transition-opacity group-hover/item:opacity-100 group-focus-visible/item:opacity-100"
          />
          <span className="tabular-nums">
            {entrada ? '+' : '−'} {formatarBRL(m.valorCentavos)}
          </span>
        </span>
      </Link>
      <span aria-hidden className="mx-0.5 size-7 shrink-0" />
    </li>
  )
}

function ItemOcorrencia({
  ocorrencia,
  categoria,
  pagamento,
  normal,
  onEditar,
  onExcluir,
  onMudarDia,
}: {
  ocorrencia: Ocorrencia
  categoria: Pick<Categoria, 'nome' | 'cor'>
  /** Na lista "A pagar": se já foi paga e como marcar. Ausente = fora da lista. */
  pagamento?: { pago: boolean; onMarcar: (pago: boolean) => void } | null
  normal?: number
  onEditar: () => void
  onExcluir: () => void
  onMudarDia: () => void
}) {
  const entrada = ocorrencia.tipo === 'entrada'

  return (
    <li className="group/item flex items-start transition-colors hover:bg-selecao-forte">
      {pagamento && <MarcaPago descricao={ocorrencia.descricao} pago={pagamento.pago} onMarcar={pagamento.onMarcar} />}
      <button
        type="button"
        onClick={onEditar}
        className="flex min-w-0 flex-1 items-start justify-between gap-3 py-1.5 pl-2 text-left outline-none focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate font-semibold">
            <span className="sr-only">Ver o extrato de </span>
            {ocorrencia.descricao}
          </span>
          <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <PontoCor cor={categoria.cor} />
            {categoria.nome}
            {!entrada && (
              <Badge variant="outline" className="h-4 px-1 text-[0.6rem]">
                {ocorrencia.natureza === 'fixa' ? 'fixa' : 'variável'}
              </Badge>
            )}
            {ocorrencia.movidaDe && <span>· era dia {formatarDiaMes(ocorrencia.movidaDe)}</span>}
            {pagamento && <SituacaoPagamento pago={pagamento.pago} />}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <Pencil
            aria-hidden
            className="size-3 text-muted-foreground opacity-0 transition-opacity group-hover/item:opacity-100 group-focus-visible/item:opacity-100"
          />
          <ValorDoItem
            texto={`${entrada ? '+' : '−'} ${formatarBRL(ocorrencia.valorCentavos)}`}
            normal={normal}
            className={entrada ? 'text-entrada' : 'text-saida'}
          />
        </span>
      </button>
      <AcoesItem
        descricao={ocorrencia.descricao}
        tituloExcluir="Excluir lançamento"
        onMudarDia={onMudarDia}
        onExcluir={onExcluir}
      />
    </li>
  )
}

/** Checkbox da lista "A pagar" à esquerda do item: marca a vez como paga sem abrir nada. */
function MarcaPago({ descricao, pago, onMarcar }: { descricao: string; pago: boolean; onMarcar: (pago: boolean) => void }) {
  return (
    <span className="flex shrink-0 py-2 pl-2">
      <Checkbox
        checked={pago}
        onCheckedChange={(v) => onMarcar(v === true)}
        aria-label={pago ? `${descricao}: paga (desmarcar)` : `Marcar ${descricao} como paga`}
        title={pago ? 'Paga. Clique para desmarcar.' : 'Já pagou? Marque aqui.'}
      />
    </span>
  )
}

/** "pago" ou "a pagar" na linha de baixo do item. */
function SituacaoPagamento({ pago }: { pago: boolean }) {
  return <span className={cn(pago ? 'font-semibold text-foreground' : '')}>· {pago ? 'pago' : 'a pagar'}</span>
}
