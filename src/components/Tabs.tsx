// Abas simples controladas, no padrão de abas do portal (01/12/2026, pedido do usuário: "utilize essa
// padronização de abas pro nosso sistema em geral"): a navegação sublinhada (.ops-nav), a mesma do Gestor,
// de Equipe e de Tarefas. Seção é aba sublinhada; filtro continua controle segmentado (ver Equipe.tsx).
// Usado em Aprovações, Movimentações e nas réplicas da Ajuda.
//
// O número fica vermelho quando passa de zero, como antes: é trabalho a fazer. Onde ele só conta (um
// total, não uma pendência), passe `alerta: false` e ele fica neutro, como em Tarefas.

export interface TabDef {
  key: string
  label: string
  count?: number
  /** false = o número só conta, não é trabalho a fazer: fica neutro. Padrão: vermelho quando passa de zero. */
  alerta?: boolean
}

interface Props {
  tabs: TabDef[]
  active: string
  onChange: (key: string) => void
}

export default function Tabs({ tabs, active, onChange }: Props) {
  return (
    // Sem a margem de baixo do .ops-nav: quem usa já dá o espaço (o mesmo de quando eram pílulas).
    <nav className="ops-nav" style={{ marginBottom: 0 }}>
      {tabs.map((t) => (
        <button
          key={t.key}
          className={`ops-nav-btn${t.key === active ? ' active' : ''}`}
          aria-current={t.key === active ? 'page' : undefined}
          onClick={() => onChange(t.key)}
          type="button"
        >
          {t.label}
          {t.count != null && (
            <span className={`ops-nav-count${t.alerta !== false && t.count > 0 ? ' alerta' : ''}`}>{t.count}</span>
          )}
        </button>
      ))}
    </nav>
  )
}
