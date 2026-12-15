import { useMemo, useRef, useState, type ChangeEvent } from 'react'
import { CampoCaixa } from '@/features/caixas/components/CampoCaixa'
import { useVisao } from '@/features/caixas/hooks/useVisao'
import { caixasAtivos, primeiraConta } from '@/features/caixas/model/caixa'
import type { Lancamento } from '@/features/lancamentos/model/lancamento'
import { MaisDetalhes } from '@/shared/components/MaisDetalhes'
import { formatarData } from '@/shared/lib/datas'
import { formatarBRL } from '@/shared/lib/dinheiro'
import { traduzirErro } from '@/shared/lib/erros'
import { BOTAO, CAMADA, RODAPE_DIALOG, ROTULO, TITULO_DIALOG, VALOR_DESTAQUE } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Check, ChevronLeft, Undo2, Upload } from '@/shared/ui/icones'
import { useFinancas } from '@/store/context/financas-context'
import { ErroDeLeitura, type ExtratoLido } from '../model/extrato'
import { analisarExtrato, comCategoria, lancamentosDoExtrato, type LinhaDoExtrato, type MotivoFora } from '../utils/analise'
import { decodificar, lerExtrato } from '../utils/arquivo'
import { LinhaDaRevisao } from './LinhaDaRevisao'

interface DialogImportarExtratoProps {
  aberto: boolean
  onOpenChange: (aberto: boolean) => void
}

/** Importar o extrato do banco (OFX ou CSV): escolher o arquivo → revisar linha a linha → lançar, com "Desfazer". */
export function DialogImportarExtrato({ aberto, onOpenChange }: DialogImportarExtratoProps) {
  return (
    <Dialog open={aberto} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(CAMADA, 'max-h-[calc(100svh-2rem)] gap-4 overflow-y-auto sm:max-w-3xl')}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <Importacao onFechar={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

interface Arquivo {
  nome: string
  extrato: ExtratoLido
}

const MOTIVO: Record<MotivoFora, [um: string, varios: string]> = {
  repetido: ['parece já lançado', 'parecem já lançados'],
  antes: ['é de antes do começo da conta', 'são de antes do começo da conta'],
  fatura: ['é pagamento de fatura', 'são pagamentos de fatura'],
}

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** O conteúdo fica num componente à parte para recomeçar do zero cada vez que a janela abre. */
function Importacao({ onFechar }: { onFechar: () => void }) {
  const { estado, dispatch } = useFinancas()
  const visao = useVisao()
  const campoArquivo = useRef<HTMLInputElement>(null)
  const [caixaId, setCaixaId] = useState(() => visao.caixa?.id ?? primeiraConta(estado.caixas)?.id ?? caixasAtivos(estado.caixas)[0]?.id ?? '')
  const [arquivo, setArquivo] = useState<Arquivo | null>(null)
  const [inverter, setInverter] = useState(false)
  const [linhas, setLinhas] = useState<LinhaDoExtrato[]>([])
  const [escolhendo, setEscolhendo] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [importados, setImportados] = useState<Lancamento[] | null>(null)
  const [desfeito, setDesfeito] = useState(false)

  const caixa = estado.caixas.find((c) => c.id === caixaId)
  const categorias = useMemo(
    () => ({
      entrada: estado.categorias.filter((c) => c.tipo === 'entrada'),
      saida: estado.categorias.filter((c) => c.tipo === 'saida'),
    }),
    [estado.categorias],
  )

  async function aoEscolher(e: ChangeEvent<HTMLInputElement>) {
    const escolhido = e.target.files?.[0]
    e.target.value = ''
    if (!escolhido || !caixa) return
    setErro(null)
    try {
      const extrato = lerExtrato(decodificar(await escolhido.arrayBuffer()))
      const positivos = extrato.movimentos.filter((m) => m.centavos > 0).length
      const cartaoEmCsv = caixa.tipo === 'cartao' && extrato.formato === 'csv' && positivos > extrato.movimentos.length / 2
      const comInversao = extrato.positivoEhGasto || cartaoEmCsv
      setArquivo({ nome: escolhido.name, extrato })
      setInverter(comInversao)
      setLinhas(analisarExtrato(extrato.movimentos, caixa, estado, comInversao))
    } catch (falha) {
      setErro(falha instanceof ErroDeLeitura ? falha.message : `Não consegui ler este arquivo. ${traduzirErro(falha)}`)
    }
  }

  function trocarSinal(novo: boolean) {
    if (!arquivo || !caixa) return
    setInverter(novo)
    setLinhas(analisarExtrato(arquivo.extrato.movimentos, caixa, estado, novo))
  }

  function importar() {
    const novos = lancamentosDoExtrato(linhas, caixaId)
    if (novos.length === 0) return
    dispatch({ tipo: 'lancamento/salvarVarios', lancamentos: novos })
    setImportados(novos)
  }

  function desfazer() {
    if (!importados) return
    dispatch({ tipo: 'lancamento/excluirVarios', ids: importados.map((l) => l.id) })
    setDesfeito(true)
  }

  const marcadas = linhas.filter((l) => l.marcada)
  const soma = (tipo: LinhaDoExtrato['tipo']) => marcadas.reduce((total, l) => (l.tipo === tipo ? total + l.valorCentavos : total), 0)
  const todas = marcadas.length === linhas.length ? true : marcadas.length === 0 ? false : 'indeterminate'
  const foraPorMotivo = (['repetido', 'antes', 'fatura'] as const)
    .map((motivo) => ({ motivo, n: linhas.filter((l) => !l.marcada && l.fora?.motivo === motivo).length }))
    .filter((f) => f.n > 0)

  if (importados) {
    const semCategoria = importados.filter((l) => !l.categoriaId).length
    return (
      <>
        <DialogHeader>
          <DialogTitle className={TITULO_DIALOG}>{desfeito ? 'Importação desfeita' : 'Extrato importado'}</DialogTitle>
          <DialogDescription>
            {desfeito ? 'Pronto, voltou como estava.' : `Em ${caixa?.nome ?? 'sua conta'}, de ${arquivo?.nome}.`}
          </DialogDescription>
        </DialogHeader>
        {!desfeito && (
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center border-2 border-contorno bg-foreground text-background">
              <Check className="size-6" strokeWidth={3} />
            </span>
            <p className="text-sm">
              <strong className="font-semibold">{contar(importados.length, 'lançamento entrou', 'lançamentos entraram')}.</strong>{' '}
              {semCategoria > 0 && (
                <span className="text-muted-foreground">
                  {contar(semCategoria, 'ficou', 'ficaram')} sem categoria: dá para escolher depois em Lançamentos, vários de uma vez.
                </span>
              )}
            </p>
          </div>
        )}
        <DialogFooter className={cn(RODAPE_DIALOG, 'flex-row justify-between gap-2 sm:justify-between')}>
          {desfeito ? (
            <span />
          ) : (
            <Button type="button" variant="outline" className={BOTAO} onClick={desfazer}>
              <Undo2 />
              Desfazer
            </Button>
          )}
          <Button type="button" className={BOTAO} onClick={onFechar}>
            Fechar
          </Button>
        </DialogFooter>
      </>
    )
  }

  if (!arquivo) {
    return (
      <>
        <DialogHeader>
          <DialogTitle className={TITULO_DIALOG}>Importar extrato</DialogTitle>
          <DialogDescription>Traga o extrato do banco em vez de digitar tudo. Você confere cada linha antes de entrar.</DialogDescription>
        </DialogHeader>
        <CampoCaixa id="importar-caixa" rotulo="De onde é o extrato?" valor={caixaId} onChange={setCaixaId} />
        <input ref={campoArquivo} type="file" accept=".ofx,.qfx,.csv,.txt" className="sr-only" tabIndex={-1} aria-hidden onChange={aoEscolher} />
        <div className="flex flex-col items-start gap-2">
          <Button type="button" className={BOTAO} onClick={() => campoArquivo.current?.click()}>
            <Upload />
            Escolher arquivo
          </Button>
          <p className="text-sm text-muted-foreground">Arquivo OFX ou CSV, baixado no site ou no app do banco.</p>
        </div>
        {erro && (
          <p role="alert" className="text-sm font-medium text-negativo">
            {erro}
          </p>
        )}
        <MaisDetalhes rotulo="Onde acho esse arquivo?" rotuloAberto="Esconder" className="border-t-2 border-contorno pt-3">
          <p className="text-sm text-muted-foreground">
            No site ou app do banco, abra o extrato da conta (ou a fatura do cartão) e procure{' '}
            <strong className="font-semibold text-foreground">Exportar</strong>,{' '}
            <strong className="font-semibold text-foreground">Salvar</strong> ou{' '}
            <strong className="font-semibold text-foreground">Baixar</strong>. Se der para escolher, prefira{' '}
            <strong className="font-semibold text-foreground">OFX</strong>: todo banco preenche do mesmo jeito.
          </p>
        </MaisDetalhes>
      </>
    )
  }

  const { movimentos, ignoradas, formato } = arquivo.extrato
  const datas = movimentos.map((m) => m.data).sort()

  return (
    <>
      <DialogHeader>
        <DialogTitle className={TITULO_DIALOG}>Confira o extrato</DialogTitle>
        <DialogDescription>
          {arquivo.nome} · {contar(movimentos.length, 'movimento', 'movimentos')} de {formatarData(datas[0])} a{' '}
          {formatarData(datas[datas.length - 1])} · entra em <strong className="font-semibold text-foreground">{caixa?.nome}</strong>
        </DialogDescription>
      </DialogHeader>

      <dl className="grid grid-cols-3 border-2 border-contorno">
        <Numero rotulo="Marcados" valor={`${marcadas.length} de ${linhas.length}`} />
        <Numero rotulo="Entradas" valor={formatarBRL(soma('entrada'))} cor="text-entrada" />
        <Numero rotulo="Saídas" valor={formatarBRL(soma('saida'))} cor="text-saida" />
      </dl>

      {(foraPorMotivo.length > 0 || ignoradas > 0) && (
        <p className="text-sm text-muted-foreground">
          {foraPorMotivo.length > 0 && (
            <>
              <strong className="font-semibold text-foreground">Vieram desmarcados:</strong>{' '}
              {foraPorMotivo.map((f) => `${f.n} ${MOTIVO[f.motivo][f.n === 1 ? 0 : 1]}`).join(', ')}.{' '}
            </>
          )}
          {ignoradas > 0 && `${contar(ignoradas, 'linha', 'linhas')} sem data ou valor ${ignoradas === 1 ? 'ficou' : 'ficaram'} de fora.`}
        </p>
      )}

      {formato === 'csv' && (
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={inverter} onCheckedChange={(v) => trocarSinal(v === true)} />
          Neste arquivo, valor positivo é gasto (fatura de cartão)
        </label>
      )}

      <div className="flex flex-col border-2 border-contorno">
        <label className={cn(ROTULO, 'flex items-center gap-3 border-b-2 border-contorno bg-muted px-3 py-2')}>
          <Checkbox checked={todas} onCheckedChange={(v) => setLinhas((atuais) => atuais.map((l) => ({ ...l, marcada: v === true })))} />
          Marcar todos
        </label>
        <ul className="max-h-[45svh] overflow-y-auto">
          {linhas.map((linha) => (
            <LinhaDaRevisao
              key={linha.id}
              linha={linha}
              categorias={categorias[linha.tipo]}
              escolhendo={escolhendo === linha.id}
              onEscolher={(sim) => setEscolhendo(sim ? linha.id : null)}
              onMarcar={(marcada) => setLinhas((atuais) => atuais.map((l) => (l.id === linha.id ? { ...l, marcada } : l)))}
              onCategoria={(categoriaId) => setLinhas((atuais) => comCategoria(atuais, linha.id, categoriaId))}
            />
          ))}
        </ul>
      </div>

      <DialogFooter className={cn(RODAPE_DIALOG, 'flex-row justify-between gap-2 sm:justify-between')}>
        <Button type="button" variant="outline" className={cn(BOTAO, 'pl-2')} onClick={() => setArquivo(null)}>
          <ChevronLeft className="size-6" />
          Outro<span className="max-sm:hidden">arquivo</span>
        </Button>
        <Button type="button" className={BOTAO} disabled={marcadas.length === 0} onClick={importar}>
          Importar {marcadas.length}
          <span className="max-sm:hidden">{marcadas.length === 1 ? 'lançamento' : 'lançamentos'}</span>
        </Button>
      </DialogFooter>
    </>
  )
}

function Numero({ rotulo, valor, cor }: { rotulo: string; valor: string; cor?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 border-contorno px-3 py-2 not-last:border-r-2">
      <dt className={cn(ROTULO, 'text-muted-foreground')}>{rotulo}</dt>
      <dd className={cn(VALOR_DESTAQUE, 'text-base sm:text-xl', cor)}>{valor}</dd>
    </div>
  )
}
