// Como a negociação do evento adverso terminou (29/12/2026, chamados #30 e #32).
// Espelho de `RESULTADOS` em domain/negociacao_ocorrencia.py.
import type { ResultadoEvento } from '../types/api'
import { lerValor, reais } from './valor'

export const RESULTADOS_EVENTO: { key: ResultadoEvento; label: string; opcao: string }[] = [
  { key: 'com_desconto', label: 'Com desconto / glosa', opcao: 'Finalizada com desconto / glosa' },
  { key: 'sem_desconto', label: 'Sem desconto', opcao: 'Finalizada sem desconto' },
  { key: 'descartado', label: 'Evento descartado', opcao: 'Evento descartado' },
]

/** O que o campo Negociação guarda: '' = em aberto; 'finalizada' = finalizada antes
 *  de 29/12/2026, quando não se dizia o resultado. */
export type NegociacaoEvento = '' | 'finalizada' | ResultadoEvento

export const negociacaoDoEvento = (finalizada?: boolean, resultado?: ResultadoEvento | null): NegociacaoEvento =>
  finalizada ? resultado ?? 'finalizada' : ''

export const rotuloNegociacaoEvento = (n: NegociacaoEvento): string =>
  n === '' ? 'Em aberto' : RESULTADOS_EVENTO.find((r) => r.key === n)?.opcao ?? 'Finalizada'

/** A finalizada com desconto ou glosa é a única que tem valor. */
export const temValor = (n: NegociacaoEvento): boolean => n === 'com_desconto'
export const rotuloValor = (valor?: number | null): string => valor == null ? 'Valor não informado' : reais(valor)

const VALOR_MAX = 999_999_999.99
/** O que está errado no valor escrito; vazio pode, é valor não informado. */
export function erroNoValor(texto: string): string | null {
  const v = lerValor(texto)
  if (v === null) return null
  return v > 0 && v <= VALOR_MAX ? null : 'Escreva o valor em reais, como 1.500,00.'
}

/** O resultado que vai para o servidor; a finalizada sem resultado segue sem ele. */
export const resultadoDe = (n: NegociacaoEvento): ResultadoEvento | undefined =>
  n === '' || n === 'finalizada' ? undefined : n
