// Textos e formatos dos chamados, separados dos componentes (um arquivo que
// exporta componente E constante quebra o fast refresh).
import type { Chamado, EtapaChamado, StatusChamado } from '../../services/chamados.service'

/** O mesmo rótulo para os dois lados da conversa: diz de quem é a vez. */
export const STATUS_LABEL: Record<StatusChamado, string> = {
  aberto: 'Aguardando suporte',
  respondido: 'Respondido',
  encerrado: 'Encerrado',
  cancelado: 'Cancelado',
}

// Encerrado e cancelado têm cores diferentes: os dois ficam lado a lado na aba
// "Finalizados", e o que interessa ali é qual foi resolvido e qual foi desfeito.
export const STATUS_VARIANT: Record<StatusChamado, 'caution' | 'success' | 'info' | 'muted'> = {
  aberto: 'caution',
  respondido: 'success',
  encerrado: 'info',
  cancelado: 'muted',
}

/** A conversa terminou (encerrada pelo suporte ou cancelada). */
export function finalizado(status: StatusChamado): boolean {
  return status === 'encerrado' || status === 'cancelado'
}

/** Iniciais de quem abriu o chamado, para o avatar ("Ricardino Junior" → "RJ").
 *  Sem nome, cai no e-mail. */
export function iniciais(nome: string | null | undefined, email?: string | null): string {
  const base = (nome || (email || '').split('@')[0] || '').trim()
  const partes = base.split(/[\s._-]+/).filter(Boolean)
  if (partes.length === 0) return '?'
  const letras = partes.length >= 2
    ? partes[0][0] + partes[partes.length - 1][0]
    : partes[0].slice(0, 2)
  return letras.toUpperCase()
}

export const ASSUNTO_MAX = 120
export const MENSAGEM_MAX = 4000

/** Hora da mensagem: só `HH:MM` no dia, `dd/mm HH:MM` nos anteriores. Numa
 *  conversa a data completa em toda linha pesaria mais que o texto. */
export function quando(iso: string | null | undefined): string {
  if (!iso) return ''
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return ''
  const dois = (n: number) => String(n).padStart(2, '0')
  const hora = `${dois(dt.getHours())}:${dois(dt.getMinutes())}`
  const hoje = new Date()
  const mesmoDia = dt.getFullYear() === hoje.getFullYear()
    && dt.getMonth() === hoje.getMonth() && dt.getDate() === hoje.getDate()
  if (mesmoDia) return hora
  const dia = `${dois(dt.getDate())}/${dois(dt.getMonth() + 1)}`
  return dt.getFullYear() === hoje.getFullYear()
    ? `${dia} ${hora}`
    : `${dia}/${dt.getFullYear()} ${hora}`
}

// ── Anexos ──────────────────────────────────────────────────────────────────

/** Mesmos limites do servidor (schemas.ANEXOS_MAX, TIPOS_ANEXO, MAX_BYTES). */
export const ANEXOS_MAX = 5
export const ANEXO_MB_MAX = 25
export const ANEXOS_ACEITOS = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.heic', '.heif', '.pdf',
  '.txt', '.csv', '.xls', '.xlsm', '.xlsx', '.doc', '.docx', '.msg'] as const

/** "340 KB", "1,2 MB". */
export function tamanho(bytes: number): string {
  const kb = bytes / 1024
  if (kb < 1000) return `${Math.max(1, Math.round(kb))} KB`
  return `${(kb / 1024).toFixed(1).replace('.', ',')} MB`
}

// ── Quadro de quem atende ───────────────────────────────────────────────────

export const ETAPAS: ReadonlyArray<{ id: EtapaChamado; nome: string; vazia: string }> = [
  { id: 'recebido', nome: 'Recebido', vazia: 'Nada novo' },
  { id: 'em_andamento', nome: 'Em andamento', vazia: 'Nada em andamento' },
  { id: 'feito', nome: 'Feito', vazia: 'Nada à espera de liberação' },
  { id: 'liberado', nome: 'Liberado', vazia: 'Nada esperando nota' },
]

export const etapaDe = (c: Chamado): EtapaChamado => c.etapa ?? 'recebido'

/** O que quem abriu lê: "Em andamento". Nada quando a etapa não quer dizer nada: o
 *  chamado foi cancelado, ou era dúvida respondida sem trabalho a fazer. */
export function etapaParaQuemAbriu(c: Chamado): string | null {
  if (!c.etapa || c.status === 'cancelado') return null
  if (c.status === 'encerrado' && c.etapa === 'recebido') return null
  return ETAPAS.find((e) => e.id === c.etapa)?.nome ?? null
}

const DIAS_NO_LIBERADO = 30

/** O chamado aparece no quadro? Cancelado, não. Encerrado sem ter saído de
 *  "Recebido" era dúvida respondida, sem trabalho a fazer. Liberado que já saiu
 *  em nota terminou: publicar o encerra e ele sai (26/12/2026). O resto do
 *  Liberado sai depois de 30 dias, para a coluna não crescer sem fim. */
export function noQuadro(c: Chamado): boolean {
  if (c.status === 'cancelado') return false
  const etapa = etapaDe(c)
  if (etapa === 'recebido') return c.status !== 'encerrado'
  if (etapa !== 'liberado') return true
  if (c.status === 'encerrado' && c.nota_id) return false
  const desde = new Date(c.etapa_em ?? c.atualizado_em).getTime()
  return Date.now() - desde < DIAS_NO_LIBERADO * 86_400_000
}

/** "Hoje, 14:30" ou "16/12, 09:05": quando uma nota foi publicada. */
export function dataDaNota(iso: string | null | undefined): string {
  const q = quando(iso)
  if (!q) return ''
  return q.includes(' ') ? q.replace(' ', ', ') : `Hoje, ${q}`
}
