/** Uma célula do arquivo: texto, ou dinheiro em centavos (vira número, para o Excel somar). */
export type Celula = string | { centavos: number } | null | undefined

/** Dinheiro em centavos como célula numérica. Zero fica em branco, como na planilha do app. */
export function dinheiro(centavos: number | null | undefined, comZero = false): Celula {
  if (centavos === null || centavos === undefined) return null
  return centavos === 0 && !comZero ? null : { centavos }
}

function texto(celula: Celula): string {
  if (celula === null || celula === undefined) return ''
  if (typeof celula === 'object') return (celula.centavos / 100).toFixed(2).replace('.', ',')
  const limpo = /^[=+\-@\t\r]/.test(celula) ? `'${celula}` : celula
  return /[";\r\n]/.test(limpo) ? `"${limpo.replace(/"/g, '""')}"` : limpo
}

/**
 * Monta um CSV que o Excel e o Google Planilhas em português abrem direto: ponto e vírgula entre as colunas,
 * vírgula nos centavos e a marca de UTF-8 no começo (sem ela, o Excel troca os acentos). Texto que começa com
 * "=", "+", "-" ou "@" ganha um apóstrofo, para a planilha não o ler como fórmula.
 */
export function montarCsv(linhas: Celula[][]): string {
  return `﻿${linhas.map((linha) => linha.map(texto).join(';')).join('\r\n')}\r\n`
}
