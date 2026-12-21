// Motivo da alta. Espelho de `domain/motivo_alta.py` no backend: o banco guarda
// a CHAVE, a tela mostra o rótulo. A ordem é a da modal de alta.
//
// 21/12/2026 (chamado): "Alta médica" virou "Alta Melhorada" e o home care voltou
// a ser motivo, como "Alta com Home Care", para quem sai do hospital para o home
// care. O de quem segue internado continua no relatório (13/11/2026).
export const MOTIVOS_ALTA = [
  { key: 'alta_medica', label: 'Alta Melhorada' },
  { key: 'homecare', label: 'Alta com Home Care' },
  { key: 'transferencia', label: 'Transferência' },
  { key: 'obito', label: 'Óbito' },
  { key: 'a_pedido', label: 'A pedido' },
  { key: 'evasao', label: 'Evasão' },
  { key: 'administrativa', label: 'Administrativa' },
  { key: 'outro', label: 'Outro' },
] as const

export type MotivoAlta = (typeof MOTIVOS_ALTA)[number]['key']

/** Rótulo da chave. Alta sem motivo (a do censo, a inferida e as anteriores a
 *  08/10/2026) não tem rótulo: quem exibe decide o que mostrar no lugar. */
export function rotuloMotivoAlta(key: string | null | undefined): string | null {
  return MOTIVOS_ALTA.find((m) => m.key === key)?.label ?? null
}
