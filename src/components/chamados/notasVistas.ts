// Até qual nota de atualização esta pessoa já viu, neste navegador. É só para o
// aviso não repetir; a lista completa está sempre na Ajuda.
const chave = (usuario: string | null) => `bmais_nota_vista:${usuario ?? ''}`

export function notaVistaAte(usuario: string | null): string {
  try { return localStorage.getItem(chave(usuario)) ?? '' } catch { return '' }
}

export function marcarNotaVista(usuario: string | null, publicadaEm: string): void {
  try {
    if (publicadaEm > notaVistaAte(usuario)) localStorage.setItem(chave(usuario), publicadaEm)
  } catch {
    /* sem armazenamento: o aviso volta na próxima visita */
  }
}
