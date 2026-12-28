// Mapeamento de status_relatorio para badge e classe de linha, espelhando
// as macros sr_badge / sr_row do dashboard.html.
import { ehAlta } from '../lib/statusRelatorio'
import { nomeDePessoa } from '../lib/texto'

const BADGE: Record<string, { cls: string; label: string; dot: boolean }> = {
  SEM_RELATORIO: { cls: 'danger', label: 'Sem Rel.', dot: true },
  VENCIDO: { cls: 'warning', label: 'Vencido', dot: true },
  PROXIMO_VENCER: { cls: 'caution', label: 'Próx. Vencer', dot: true },
  EM_DIA: { cls: 'success', label: 'Em Dia', dot: true },
  ALTA_SEM_REL: { cls: 'danger', label: 'Alta s/Rel', dot: true },
  ALTA_REL_VENCIDO: { cls: 'warning', label: 'Alta Venc.', dot: true },
  ALTA_OK: { cls: 'success', label: 'Alta OK', dot: true },
  ALTA_AUTO: { cls: 'muted', label: 'Alta Auto?', dot: false },
}

// Status de paciente que já saiu (`ehAlta`). Na lista do Painel Operacional eles
// viram um único "Alta": ali interessa saber que o paciente saiu, e a pendência
// de relatório aparece na ficha dele, onde há o que fazer a respeito.
const BADGE_ALTA = { cls: 'muted', label: 'Alta', dot: false }

// Relatório esperando o técnico (0046). Não é um status_relatorio: o pendente não
// conta como visita, e os KPIs seguem o status de verdade. É só o que a tela diz
// a quem olha o paciente internado.
const BADGE_APROVACAO = { cls: 'info', label: 'Aguardando aprovação', dot: true }

export function StatusBadge({ sr, resumido = false, emAprovacao = false }: {
  sr: string
  resumido?: boolean
  /** Há relatório do paciente esperando o técnico. */
  emAprovacao?: boolean | null
}) {
  const b = emAprovacao && !ehAlta(sr) ? BADGE_APROVACAO
    : resumido && ehAlta(sr) ? BADGE_ALTA : BADGE[sr]
  if (!b) return <span className="badge muted">{sr}</span>
  return (
    <span className={`badge ${b.cls}`}>
      {b.dot && <span className="bdot" />}
      {b.label}
    </span>
  )
}

export function rowFlagClass(sr: string, resumido = false): string {
  // No modo resumido a alta não pinta a linha: o vermelho é o mesmo aviso que o
  // badge, dito de outro jeito.
  if (resumido && ehAlta(sr)) return ''
  if (sr === 'SEM_RELATORIO' || sr === 'ALTA_SEM_REL') return 'flag-danger'
  if (sr === 'VENCIDO' || sr === 'ALTA_REL_VENCIDO') return 'flag-warning'
  if (sr === 'PROXIMO_VENCER') return 'flag-caution'
  if (sr === 'EM_DIA' || sr === 'ALTA_OK') return 'flag-success'
  return ''
}

export function LeitoTag({ tipo }: { tipo?: string | null }) {
  if (tipo === 'UTI') return <span className="leito UTI">UTI</span>
  if (tipo === 'APARTAMENTO') return <span className="leito APARTAMENTO">APT</span>
  if (tipo === 'ENFERMARIA') return <span className="leito ENFERMARIA">ENF</span>
  if (tipo === 'HOMECARE') return <span className="leito HOMECARE">HOME</span>
  return <span style={{ fontSize: 'var(--t-xs)', color: 'var(--muted-2)' }}>—</span>
}

// ── Cor por papel de quem registrou um relatório ─────────────────────────────
// A timeline colore cada relatório pelo PAPEL do usuário que o adicionou. Cada
// papel tem uma cor sólida (dot/borda) e um fundo suave (chip), reaproveitando
// as variáveis do design-system. Papel ausente/desconhecido = neutro.
export interface RoleVisual {
  label: string
  color: string
  bg: string
}

const ROLE_VISUAL: Record<string, RoleVisual> = {
  admin: { label: 'Admin', color: 'var(--accent-2)', bg: 'var(--accent-soft)' },
  diretor: { label: 'Diretor', color: 'var(--info)', bg: 'var(--info-bg)' },
  gestor: { label: 'Gestor', color: 'var(--caution)', bg: 'var(--caution-bg)' },
  // Técnico e administrativo são os papéis que sobem relatório — cores distintas
  // para diferenciá-los na legenda/chip: técnico verde, administrativo âmbar.
  administrativo: { label: 'Operacional', color: 'var(--caution)', bg: 'var(--caution-bg)' },
  tecnico: { label: 'Técnico', color: 'var(--success)', bg: 'var(--success-bg)' },
  coordenador_tecnico: { label: 'Coordenador técnico', color: 'var(--success)', bg: 'var(--success-bg)' },
  // O auditor externo, que registra pelo App (28/12/2026, pedido da equipe: cor
  // diferente da equipe interna). A mesma cor do card dele na timeline.
  medico: { label: 'Auditor externo', color: 'var(--indigo)', bg: 'var(--indigo-bg)' },
  enfermeiro: { label: 'Auditor externo', color: 'var(--indigo)', bg: 'var(--indigo-bg)' },
  // Alias defensivo: registros históricos com autor_role='analista' que escapem da
  // migration 0012 ainda coloram corretamente (mesmo visual do administrativo).
  analista: { label: 'Operacional', color: 'var(--caution)', bg: 'var(--caution-bg)' },
}

const ROLE_DESCONHECIDO: RoleVisual = {
  label: 'Desconhecido', color: 'var(--muted-2)', bg: 'var(--surface-3)',
}

export function roleVisual(role?: string | null): RoleVisual {
  if (!role) return ROLE_DESCONHECIDO
  return ROLE_VISUAL[role] || { label: role, color: 'var(--muted-2)', bg: 'var(--surface-3)' }
}

// Chip de pessoa na timeline do relatório: só o nome (sem papel nem usuário que
// anexou). Serve para o médico responsável (relatório externo) e para quem fez o
// relatório interno (autor/e-mail) — o `titulo` do tooltip diferencia os dois. A
// bolinha herda a cor do papel de quem registrou, mantendo coerência com o dot.
export function MedicoChip({ nome, role, titulo = 'Médico' }: { nome: string; role?: string | null; titulo?: string }) {
  const v = roleVisual(role)
  return (
    <span
      className="badge"
      style={{ background: 'transparent', color: 'var(--ink-2)', textTransform: 'none', letterSpacing: 0, gap: 5, border: '1px solid var(--border)' }}
      title={`${titulo}: ${nome}`}
    >
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: v.color, flexShrink: 0 }} />
      {nome}
    </span>
  )
}

// Papel + NOME de quem registrou, nunca o e-mail (13/10/2026). `autor` é o
// login; `nome` é o que o backend resolveu do cadastro (`autor_nome`).
export function AutorChip({ role, autor, nome }: {
  role?: string | null
  autor?: string | null
  nome?: string | null
}) {
  const v = roleVisual(role)
  const quem = nomeDePessoa(nome, autor)
  return (
    <span
      className="badge"
      style={{ background: v.bg, color: v.color, textTransform: 'none', letterSpacing: 0, gap: 5 }}
      title={quem ? `${v.label} · ${quem}` : v.label}
    >
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: v.color, flexShrink: 0 }} />
      {v.label}
      {quem && <span style={{ opacity: 0.75 }}>· {quem}</span>}
    </span>
  )
}
