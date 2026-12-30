// Dinheiro num campo de texto e na tela (29/12/2026, valor negociado do evento adverso).

/** 1234.5 → "R$ 1.234,50". */
export const reais = (v: number): string => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/** 1234.5 → "1.234,50", para o campo; sem valor, vazio. */
export const valorNoCampo = (v: number | null | undefined): string =>
  v == null ? '' : v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** "1.234,56", "1234,5", "1234.56" ou "1.500" (mil e quinhentos) → número; vazio = null; o resto = NaN. */
export function lerValor(texto: string): number | null {
  const t = texto.replace(/R\$|\s/g, '')
  if (!t) return null
  if (/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(t)) return Number(t.replace(/\./g, '').replace(',', '.'))
  return /^\d+\.\d{1,2}$/.test(t) ? Number(t) : NaN
}
