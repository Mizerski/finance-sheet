import { useState, type FormEvent } from 'react'
import { CampoDinheiro } from '@/shared/components/CampoDinheiro'
import { ControleSegmentado } from '@/shared/components/ControleSegmentado'
import { CabecalhoPassos, LinhaConferir, ListaConferir } from '@/shared/components/Passos'
import { usePassos } from '@/shared/hooks/usePassos'
import { paraDataISO } from '@/shared/lib/datas'
import { formatarBRL } from '@/shared/lib/dinheiro'
import { BOTAO, CAMPO, RODAPE_DIALOG, ROTULO } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { DialogFooter } from '@/shared/ui/dialog'
import { Field, FieldDescription, FieldLabel } from '@/shared/ui/field'
import { ChevronLeft } from '@/shared/ui/icones'
import { Input } from '@/shared/ui/input'
import { NOME_CONTA_PRINCIPAL } from '@/features/caixas/model/caixa'
import { useFinancas } from '@/store/context/financas-context'
import { CONTAS_COMUNS, ENTRADAS_COMUNS, type EntradaComum } from '../constants/contas-comuns'
import { acoesIniciais, contasRespondidas, diaValido, sobraDoMes, type RespostasIniciais } from '../utils/primeiros-dados'

const LISTA = ['conta', 'entrada', 'contas', 'conferir'] as const
type Passo = (typeof LISTA)[number]

const PERGUNTA: Record<Passo, string> = {
  conta: 'Quanto você tem na conta hoje?',
  entrada: 'Quanto entra todo mês?',
  contas: 'Quais contas você paga todo mês?',
  conferir: 'Confira antes de começar',
}

const OPCOES_SINAL = [
  { valor: 'positivo' as const, rotulo: 'No positivo' },
  { valor: 'negativo' as const, rotulo: 'No negativo' },
]

const DIA_DA_ENTRADA = 5
const ID_PERGUNTA = 'boas-vindas-pergunta'

type ContasDigitadas = Record<string, { centavos: number; dia: string }>

interface PassosIniciaisProps {
  /** Volta para a tela de boas-vindas (no primeiro passo). */
  onVoltarAoInicio: () => void
  onConcluir: () => void
}

/**
 * As quatro perguntas de quem começa do zero: saldo de hoje → o que entra todo mês → as contas de todo mês → conferir.
 * Só o saldo é esperado; os outros passos podem ser pulados. Nada é salvo antes do "Começar".
 */
export function PassosIniciais({ onVoltarAoInicio, onConcluir }: PassosIniciaisProps) {
  const { estado, dispatch } = useFinancas()
  const passos = usePassos(LISTA, 'conferir')
  const { passo } = passos

  const [nome, setNome] = useState(estado.caixas[0]?.nome ?? NOME_CONTA_PRINCIPAL)
  const [saldo, setSaldo] = useState(0)
  const [sinal, setSinal] = useState<'positivo' | 'negativo'>('positivo')
  const [qual, setQual] = useState<EntradaComum>('salario')
  const [entrada, setEntrada] = useState(0)
  const [diaDaEntrada, setDiaDaEntrada] = useState(String(DIA_DA_ENTRADA))
  const [contas, setContas] = useState<ContasDigitadas>({})
  const [hoje] = useState(() => paraDataISO(new Date()))

  const respostas: RespostasIniciais = {
    nomeDaConta: nome,
    saldoCentavos: sinal === 'negativo' ? -saldo : saldo,
    entrada: { qual, centavos: entrada, dia: diaValido(diaDaEntrada, DIA_DA_ENTRADA) },
    contas: Object.fromEntries(
      CONTAS_COMUNS.map((c) => [c.chave, { centavos: contas[c.chave]?.centavos ?? 0, dia: diaValido(contas[c.chave]?.dia ?? '', c.dia) }]),
    ),
  }
  const respondidas = contasRespondidas(respostas)
  const totalDasContas = respondidas.reduce((total, c) => total + c.centavos, 0)
  const sobra = sobraDoMes(respostas)
  const rotuloDaEntrada = ENTRADAS_COMUNS.find((e) => e.valor === qual)?.rotulo

  function mudarConta(chave: string, mudanca: Partial<ContasDigitadas[string]>, diaPadrao: number) {
    setContas((atual) => ({ ...atual, [chave]: { ...(atual[chave] ?? { centavos: 0, dia: String(diaPadrao) }), ...mudanca } }))
  }

  function continuar(e: FormEvent) {
    e.preventDefault()
    if (!passos.noFim) return passos.seguir()
    for (const acao of acoesIniciais(respostas, estado, hoje)) dispatch(acao)
    onConcluir()
  }

  const vazio = (passo === 'entrada' && entrada === 0) || (passo === 'contas' && respondidas.length === 0)

  return (
    <form noValidate onSubmit={continuar} className="flex flex-col gap-4">
      <CabecalhoPassos indice={passos.indice} total={passos.total} id={ID_PERGUNTA} titulo={passos.titulo}>
        {PERGUNTA[passo]}
      </CabecalhoPassos>

      {passo === 'conta' && (
        <div className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="boas-vindas-saldo">Saldo</FieldLabel>
            <CampoDinheiro
              id="boas-vindas-saldo"
              autoFocus
              centavos={saldo}
              onChange={setSaldo}
              className="h-14 text-2xl font-semibold tabular-nums md:text-2xl"
            />
            <FieldDescription>Olhe no app do banco. Pode ser aproximado: dá para acertar depois.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="boas-vindas-sinal">A conta está</FieldLabel>
            <ControleSegmentado id="boas-vindas-sinal" rotulo="A conta está" valor={sinal} opcoes={OPCOES_SINAL} onChange={setSinal} />
          </Field>
          <Field>
            <FieldLabel htmlFor="boas-vindas-nome">Nome da conta</FieldLabel>
            <Input
              id="boas-vindas-nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Nubank, Itaú, Caixa…"
              className={CAMPO}
            />
          </Field>
        </div>
      )}

      {passo === 'entrada' && (
        <div className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="boas-vindas-qual">O que é</FieldLabel>
            <ControleSegmentado
              id="boas-vindas-qual"
              rotulo="O que é"
              valor={qual}
              opcoes={ENTRADAS_COMUNS.map((e) => ({ valor: e.valor, rotulo: e.rotulo }))}
              onChange={setQual}
            />
          </Field>
          <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-4">
            <Field>
              <FieldLabel htmlFor="boas-vindas-entrada">Valor por mês</FieldLabel>
              <CampoDinheiro
                id="boas-vindas-entrada"
                autoFocus
                centavos={entrada}
                onChange={setEntrada}
                className="h-14 text-2xl font-semibold text-entrada tabular-nums md:text-2xl"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="boas-vindas-dia-entrada">Cai no dia</FieldLabel>
              <Input
                id="boas-vindas-dia-entrada"
                type="number"
                inputMode="numeric"
                min={1}
                max={31}
                value={diaDaEntrada}
                onChange={(e) => setDiaDaEntrada(e.target.value)}
                className={cn(CAMPO, 'h-14 text-2xl font-semibold tabular-nums md:text-2xl')}
              />
            </Field>
          </div>
          <p className="text-sm text-muted-foreground">O valor que cai na conta, já com os descontos. Sem renda certa? Pule.</p>
        </div>
      )}

      {passo === 'contas' && (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">Preencha só as que você paga. As outras você lança depois.</p>
          <div className={cn(ROTULO, 'grid grid-cols-[minmax(0,1fr)_8.5rem_4rem] gap-2 text-muted-foreground')}>
            <span>Conta</span>
            <span>Valor por mês</span>
            <span>Dia</span>
          </div>
          {CONTAS_COMUNS.map((c) => (
            <div key={c.chave} className="grid grid-cols-[minmax(0,1fr)_8.5rem_4rem] items-center gap-2">
              <label htmlFor={`boas-vindas-${c.chave}`} className="text-sm font-medium [overflow-wrap:anywhere]">
                {c.nome}
              </label>
              <CampoDinheiro
                id={`boas-vindas-${c.chave}`}
                centavos={contas[c.chave]?.centavos ?? 0}
                onChange={(centavos) => mudarConta(c.chave, { centavos }, c.dia)}
                className={cn((contas[c.chave]?.centavos ?? 0) > 0 ? 'font-semibold text-saida' : 'text-muted-foreground')}
              />
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={31}
                aria-label={`Dia do mês de ${c.nome}`}
                value={contas[c.chave]?.dia ?? String(c.dia)}
                onChange={(e) => mudarConta(c.chave, { dia: e.target.value }, c.dia)}
                className={cn(CAMPO, 'px-2 tabular-nums')}
              />
            </div>
          ))}
        </div>
      )}

      {passo === 'conferir' && (
        <>
          <ListaConferir>
            <LinhaConferir rotulo="Conta" onMudar={() => passos.mudar('conta')}>
              {respostas.nomeDaConta.trim() || NOME_CONTA_PRINCIPAL}
              <span className="text-muted-foreground"> · hoje com </span>
              <span className={cn('font-semibold tabular-nums', respostas.saldoCentavos < 0 && 'text-negativo')}>
                {formatarBRL(respostas.saldoCentavos)}
              </span>
            </LinhaConferir>
            <LinhaConferir rotulo="Entra" onMudar={() => passos.mudar('entrada')}>
              {entrada > 0 ? (
                <>
                  {rotuloDaEntrada} de <span className="font-semibold text-entrada tabular-nums">{formatarBRL(entrada)}</span>
                  <span className="text-muted-foreground"> · todo dia {respostas.entrada.dia}</span>
                </>
              ) : (
                <span className="text-muted-foreground">Nada por enquanto</span>
              )}
            </LinhaConferir>
            <LinhaConferir rotulo="Contas" onMudar={() => passos.mudar('contas')}>
              {respondidas.length > 0 ? (
                <>
                  {respondidas.map((c) => c.nome).join(', ')}
                  <span className="text-muted-foreground"> · </span>
                  <span className="font-semibold text-saida tabular-nums">{formatarBRL(totalDasContas)}</span>
                  <span className="text-muted-foreground"> por mês</span>
                </>
              ) : (
                <span className="text-muted-foreground">Nenhuma por enquanto</span>
              )}
            </LinhaConferir>
          </ListaConferir>
          {entrada > 0 && respondidas.length > 0 && (
            <p className="text-sm">
              {sobra >= 0 ? (
                <>
                  <strong className="font-semibold">Sobram {formatarBRL(sobra)} por mês</strong> depois dessas contas.
                </>
              ) : (
                <>
                  <strong className="font-semibold text-negativo">Faltam {formatarBRL(-sobra)} por mês:</strong> essas
                  contas passam do que entra.
                </>
              )}
            </p>
          )}
        </>
      )}

      <DialogFooter className={cn(RODAPE_DIALOG, 'flex-row justify-between gap-2 sm:justify-between')}>
        <Button
          type="button"
          variant="outline"
          className={cn(BOTAO, 'pl-2')}
          onClick={passos.indice === 0 ? onVoltarAoInicio : passos.voltar}
        >
          <ChevronLeft className="size-6" />
          Voltar
        </Button>
        <Button type="submit" className={BOTAO}>
          {passos.noFim ? 'Começar' : vazio ? 'Pular' : 'Continuar'}
        </Button>
      </DialogFooter>
    </form>
  )
}
