// Textos de valor e de data das contas.
const RE_DIA = /^\d{4}-\d{2}-\d{2}$/

export const reais = (v: number | null | undefined) =>
  v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/** "hoje", "ontem" ou "há 3 dias". */
export function desdeQuando(desde: string | null, hoje: string): string {
  if (!desde || !RE_DIA.test(desde)) return ''
  const n = Math.round((Date.parse(`${hoje}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 864e5)
  return n < 0 ? '' : n === 0 ? 'hoje' : n === 1 ? 'ontem' : `há ${n} dias`
}
