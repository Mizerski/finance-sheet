import type { DadosFinancas } from '../model/dados'
import type { Armazenamento } from './armazenamento'

/** Dados que vivem só na memória (os de exemplo): nada é gravado, e fechar o app ou sair do exemplo apaga tudo. */
export function criarArmazenamentoEmMemoria(dados: DadosFinancas): Armazenamento {
  return {
    carregar: async () => dados,
    gravacao: () => null,
  }
}
