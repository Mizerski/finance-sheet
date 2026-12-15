import { ErroDeLeitura, type ExtratoLido, type MovimentoDoExtrato } from '../model/extrato'
import { lerData, lerDinheiro, limparDescricao } from './valores'

const ENTIDADES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" }

/** Valor de uma tag dentro de um bloco; no OFX antigo (SGML) a tag não fecha, então vale até o próximo `<` ou a quebra de linha. */
function campo(bloco: string, tag: string): string {
  const achado = new RegExp(`<${tag}>([^<\\r\\n]*)`, 'i').exec(bloco)
  return (achado?.[1] ?? '').replace(/&(amp|lt|gt|quot|apos);/g, (e) => ENTIDADES[e]).trim()
}

/** O arquivo é OFX (o "Money" dos bancos)? */
export function pareceOfx(texto: string): boolean {
  return /<OFX>|<STMTTRN>/i.test(texto)
}

/**
 * Lê os movimentos (`STMTTRN`) de um OFX de conta ou de cartão. O valor já vem com sinal (negativo saiu); alguns
 * bancos mandam o débito positivo com `TRNTYPE` DEBIT, e aí o sinal é trocado. A descrição é o MEMO ou, sem ele, o NAME.
 */
export function lerOfx(texto: string): ExtratoLido {
  const blocos = texto.match(/<STMTTRN>[\s\S]*?(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>|$)/gi) ?? []
  if (blocos.length === 0) throw new ErroDeLeitura('Este arquivo OFX não tem nenhum movimento.')

  const movimentos: MovimentoDoExtrato[] = []
  let ignoradas = 0
  for (const bloco of blocos) {
    const data = lerData(campo(bloco, 'DTPOSTED'))
    const valor = lerDinheiro(campo(bloco, 'TRNAMT'))
    if (!data || !valor) {
      ignoradas++
      continue
    }
    const debitoPositivo = valor > 0 && /^DEBIT$/i.test(campo(bloco, 'TRNTYPE'))
    movimentos.push({
      data,
      descricao: limparDescricao(campo(bloco, 'MEMO') || campo(bloco, 'NAME')) || 'Sem descrição',
      centavos: debitoPositivo ? -valor : valor,
    })
  }
  return { formato: 'ofx', movimentos, ignoradas, positivoEhGasto: false }
}
