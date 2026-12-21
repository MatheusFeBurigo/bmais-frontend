// Réplicas das telas de Operação, usadas nos "como fazer" da Ajuda.
//
// Sempre que a tela real é montada por um componente puro, a réplica usa ESSE
// componente com dados fictícios (StatusBadge, KanbanCard, KanbanFiltros,
// FormularioEnvio, ResultadoEnvio, ListaPacientes, Alerta). O que é página com
// busca de dados embutida (a tabela do painel, o drawer) é redesenhado aqui com
// as mesmas classes do design-system. Mudou a tela? Confira a réplica.
//
// Os nomes são inventados: nenhum dado real de paciente entra na documentação.
import { Fragment, useMemo, type ReactNode } from 'react'
import type {
  Hospital, KanbanTarefa, Operadora, PacienteGravado, ResponsavelCard, UploadCensoResult,
} from '../../types/api'
import { StatusBadge, LeitoTag, rowFlagClass, MedicoChip, AutorChip } from '../StatusBadge'
import { OpAvatar } from '../ui'
import { DiasRatio, Permanencia } from '../internados/cells'
import StatusAtualizacao from '../dashboard/StatusAtualizacao'
import { AUTO_REFRESH_MS } from '../../lib/autoRefresh'
import { KanbanCard } from '../kanban/KanbanCard'
import { KanbanFiltros } from '../kanban/KanbanFiltros'
import { localStyles as kanbanStyles } from '../kanban/kanban.styles'
import { COLUNAS_CENSO, COLUNAS_PACIENTE } from '../kanban/colunas'
import { contarChips } from '../kanban/prioridade'
import { FormularioEnvio, formularioStyles } from '../upload/FormularioEnvio'
import { ResultadoEnvio, estilosResultado } from '../upload/ResultadoEnvio'
import { ListaPacientes } from '../upload/ListaPacientes'
import { Alerta, alertaStyles } from '../Alerta'
import { estilosCids } from '../paciente/CardCids'
import { ColunaInfo } from '../kanban/ColunaInfo'
import Tabs from '../Tabs'
import { Dropdown } from '../Dropdown'
import { BlocoOpcional } from '../paciente/relatorio/BlocoOpcional'
import { GrupoRecolhivel } from '../paciente/relatorio/GrupoRecolhivel'
import { estilosRelatorio } from '../paciente/relatorio/relatorio.styles'
import { Alvo, ModalReplica } from './replica'

const nada = () => {}

/** Envolve `node` num <Alvo> quando a marca foi pedida; senão devolve como está. */
function marcar(n: number | undefined, node: ReactNode, bloco = false) {
  return n ? <Alvo n={n} bloco={bloco}>{node}</Alvo> : node
}

/** Cabeçalho de página (o `.topbar` real é sticky e ocupa a largura do app). */
export function Topo({ titulo, sub, acoes }: { titulo: string; sub?: string; acoes?: ReactNode }) {
  return (
    <div className="topbar" style={{
      position: 'static', margin: '0 0 16px', padding: '10px 16px', minHeight: 0,
      border: '1px solid var(--border)', borderRadius: 'var(--r-sm)',
    }}>
      <div className="tb-title">
        <div style={{ fontSize: 'var(--t-lg)', fontWeight: 600, letterSpacing: '-.01em', color: 'var(--ink)' }}>{titulo}</div>
        {sub && <div style={{ fontSize: 'var(--t-sm)', color: 'var(--muted)', marginTop: 1 }}>{sub}</div>}
      </div>
      <div className="tb-spacer" />
      {acoes}
    </div>
  )
}

const IcoMais = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg>
)

// ── Painel Operacional ────────────────────────────────────────────────────────

interface LinhaPainel {
  id: number
  sr: string
  op: string
  opNome: string
  hospital: string
  nome: string
  atend: string
  leito: string
  entrada: string
  /** Data da alta: só nas linhas de quem já saiu. */
  alta?: string
  ultima: string | null
  semRel: number
  janela: number
  dias: number
  gatilho: number
  longa10?: boolean
  longa30?: boolean
}

const LINHAS_PAINEL: LinhaPainel[] = [
  { id: 1, sr: 'SEM_RELATORIO', op: 'careplus', opNome: 'CarePlus', hospital: 'Hospital Santa Clara',
    nome: 'Ana Beatriz Moura', atend: '771204', leito: 'UTI', entrada: '09/09/2026', ultima: null,
    semRel: 16, janela: 7, dias: 16, gatilho: 10, longa10: true },
  { id: 2, sr: 'VENCIDO', op: 'porto', opNome: 'Porto Seguro', hospital: 'Hospital São Lucas',
    nome: 'Carlos Eduardo Lima', atend: '552318', leito: 'APARTAMENTO', entrada: '12/09/2026', ultima: '15/09/2026',
    semRel: 10, janela: 7, dias: 13, gatilho: 10, longa10: true },
  { id: 3, sr: 'PROXIMO_VENCER', op: 'careplus', opNome: 'CarePlus', hospital: 'Hospital Santa Clara',
    nome: 'Helena Duarte', atend: '771388', leito: 'ENFERMARIA', entrada: '18/09/2026', ultima: '20/09/2026',
    semRel: 5, janela: 7, dias: 7, gatilho: 10 },
  { id: 4, sr: 'EM_DIA', op: 'sulamerica', opNome: 'SulAmérica', hospital: 'Hospital Vila Nova',
    nome: 'Roberto Nunes', atend: '190547', leito: 'APARTAMENTO', entrada: '21/09/2026', ultima: '24/09/2026',
    semRel: 1, janela: 7, dias: 4, gatilho: 10 },
]

// Quem já saiu só entra na lista de internados pela busca (prop `busca`).
const ALTAS_PAINEL: LinhaPainel[] = [
  { id: 5, sr: 'ALTA_OK', op: 'careplus', opNome: 'CarePlus', hospital: 'Hospital Santa Clara',
    nome: 'Helena Prado Ribeiro', atend: '770951', leito: 'APARTAMENTO', entrada: '02/09/2026', alta: '11/09/2026',
    ultima: '08/09/2026', semRel: 17, janela: 7, dias: 9, gatilho: 5 },
]

// Área do técnico da réplica no filtro "Todos os pacientes": as linhas dos
// outros hospitais ganham a etiqueta "Fora da sua área".
const AREA_PAINEL = new Set(['Hospital Santa Clara'])

// Hora fictícia do indicador "Atualizado" do topo.
const ATUALIZADO_EM = new Date(2026, 8, 25, 9, 41, 12).getTime()

type MarcaPainel = 'operadora' | 'kpi' | 'hospital' | 'filtros' | 'busca' | 'linha' | 'hospitalLink'
  | 'exportar' | 'adicionar' | 'alta' | 'escopo' | 'foraDaArea'

/** Um Dropdown do Painel, fechado. */
const CampoFechado = ({ texto, ligado, classe }: { texto: string; ligado?: boolean; classe?: string }) => (
  <Dropdown rotulo={texto} classe={classe} ligado={ligado} valor="" opcoes={[{ valor: '', texto }]} onMudar={nada} />
)

/** O Painel Operacional como ele abre: operadora, cartões, filtros e a lista. */
export function ReplicaPainel({ marcas = {}, kpiAtivo, uti, busca, verTodos }: {
  marcas?: Partial<Record<MarcaPainel, number>>
  /** Técnico no filtro "Todos os pacientes": o seletor ligado, o aviso, a
   *  etiqueta nas linhas de fora da área e sem Exportar nem Adicionar. */
  verTodos?: boolean
  /** Cartão já clicado (filtro ligado). */
  kpiAtivo?: 'sem_relatorio' | 'vencido' | 'proximo' | 'em_dia'
  /** "UTI / CTI" escolhido no campo do leito. */
  uti?: boolean
  /** Texto digitado na busca: recorta pelo nome e traz as altas no fim. */
  busca?: string
}) {
  const kpis: Array<[string, number, string, string, string]> = [
    ['sem_relatorio', 12, 'danger', 'Sem Relatório', 'nunca registrado'],
    ['vencido', 8, 'warning', 'Atrasado', 'passou da janela'],
    ['proximo', 5, 'caution', 'Próx. Vencer', 'vence em 1–3 dias'],
    ['em_dia', 61, 'success', 'Em Dia', 'sem relatório devido'],
    ['todos', 86, 'neutral', 'Total Ativos', '31 em monitoramento'],
  ]
  const filtroKpi = kpiAtivo === 'sem_relatorio' ? 'SEM_RELATORIO'
    : kpiAtivo === 'vencido' ? 'VENCIDO'
      : kpiAtivo === 'proximo' ? 'PROXIMO_VENCER'
        : kpiAtivo === 'em_dia' ? 'EM_DIA' : null
  const q = (busca ?? '').toLowerCase()
  const casa = (l: LinhaPainel) => !q || l.nome.toLowerCase().includes(q)
  const linhas = [
    ...LINHAS_PAINEL.filter((l) => !filtroKpi || l.sr === filtroKpi),
    ...(q.length >= 2 && !filtroKpi ? ALTAS_PAINEL : []),
  ]
    .filter((l) => !uti || l.leito === 'UTI')
    .filter(casa)
  const marcaAlta = linhas.find((l) => l.alta)?.id
  const foraDaArea = (l: LinhaPainel) => Boolean(verTodos) && !AREA_PAINEL.has(l.hospital)
  const marcaFora = linhas.find(foraDaArea)?.id

  const gradeKpis = (
    <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(5,1fr)' }}>
      {kpis.map(([k, v, cls, lbl, meta]) => (
        <div key={k} className={`kpi ${cls} kpi-clickable${kpiAtivo === k ? ' active-filter' : ''}`}>
          <div className="kpi-bar" />
          <div className="kpi-label">{lbl}</div>
          <div className="kpi-value">{v}</div>
          <div className="kpi-meta">{meta}</div>
        </div>
      ))}
    </div>
  )

  return (
    <>
      <Topo titulo="Painel Operacional"
        acoes={(
          <div className="row" style={{ gap: 12 }}>
            <StatusAtualizacao atualizadoEm={ATUALIZADO_EM} sincronizando={false} intervaloMs={AUTO_REFRESH_MS} />
            <button className="btn btn-outline btn-sm">Atualizar</button>
          </div>
        )} />

      {marcar(marcas.operadora, (
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="op-av todas" style={{ width: 26, height: 26, borderRadius: 7, fontSize: 10 }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>
          </span>
          <select className="bm-input bm-select" style={{ width: 'auto', minWidth: 220 }} value="" onChange={nada}>
            <option value="">Todas as operadoras</option>
          </select>
          {verTodos && (
            <span style={{ marginLeft: 'auto' }}>
              {marcar(marcas.escopo, (
                <span className="ops-seg">
                  <button type="button" className="ops-seg-btn">Minha área</button>
                  <button type="button" className="ops-seg-btn active">Todos os pacientes</button>
                </span>
              ))}
            </span>
          )}
        </div>
      ))}
      {verTodos && (
        <div style={{ fontSize: 'var(--t-sm)', color: 'var(--muted)', margin: '6px 0 2px' }}>
          Mostrando os pacientes de todos os hospitais. Os de fora da sua área vêm marcados e abrem
          só para leitura; suas tarefas continuam sendo as da sua área.
        </div>
      )}

      <div className="section-label">Controle de Relatórios de Auditoria</div>
      {marcar(marcas.kpi, gradeKpis, true)}

      <div className="section-label" style={{ marginTop: 18 }}>Hospital: 14 unidades cadastradas em 3 operadoras</div>
      <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
        {marcar(marcas.hospital, (
          <select className="bm-input bm-select" style={{ width: 380 }} value="" onChange={nada}>
            <option value="">Todos os hospitais (86 internados)</option>
          </select>
        ))}
        <div className="row" style={{ gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 'var(--t-sm)', color: 'var(--muted)' }}>Internação de</span>
          <input type="date" className="bm-input" style={{ width: 'auto' }} readOnly value="" />
          <span style={{ fontSize: 'var(--t-sm)', color: 'var(--muted)' }}>até</span>
          <input type="date" className="bm-input" style={{ width: 'auto' }} readOnly value="" />
        </div>
      </div>

      <div className="quick-filters fl">
        <div className="fl-linha">
          {marcar(marcas.filtros, (
            <div className="fl-campos">
              <CampoFechado texto="Internados" />
              <CampoFechado texto={uti ? 'UTI / CTI' : 'Leito: todos'} ligado={uti} />
              <CampoFechado texto="Permanência: todas" />
              <CampoFechado texto="Relatório: todos" />
              <CampoFechado texto="Ocorrências: todas" />
            </div>
          ), true)}
          <div className="fl-ferramentas">
            {marcas.busca == null && <CampoFechado texto="Ordenar: padrão" classe="fl-ordem" />}
            {/* A busca real abre de uma lupa (BuscaExpansivel), no lugar do Ordenar. */}
            {marcar(marcas.busca, (
              <span className="row" style={{ gap: 8, alignItems: 'center' }}>
                <span style={{ width: 40, height: 40, flexShrink: 0, borderRadius: 99, border: '1px solid var(--border-strong)', display: 'grid', placeItems: 'center', color: 'var(--ink)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7.5" /><path d="m21 21-4.6-4.6" /></svg>
                </span>
                {marcas.busca != null && <input type="text" className="bm-input" readOnly value={busca ?? ''} placeholder="Buscar segurado, atendimento (e altas)…" />}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 14, overflow: 'visible' }}>
        <div className="card-header" style={{ alignItems: 'center', paddingBottom: 14 }}>
          <div>
            <div className="card-title">Todos os Internados</div>
            <div className="card-sub">
              <span className="mono fw-6">{linhas.length}</span> de <span className="mono fw-6">86</span>
              <span className="dot-sep" />
              {marcaAlta != null ? <span className="filtro-tag">Busca inclui altas</span> : 'Clique na linha para detalhes'}
            </div>
          </div>
          {!verTodos && (
            <div className="row" style={{ gap: 12 }}>
              {marcar(marcas.exportar, <button className="btn btn-outline btn-sm">Exportar</button>)}
              {marcar(marcas.adicionar, (
                <button className="btn btn-primary btn-sm" style={{ gap: 6 }}>{IcoMais}Adicionar paciente</button>
              ))}
            </div>
          )}
        </div>
        <table className="bmais-table">
          <thead>
            <tr>
              <th style={{ width: 104 }}>Relatório</th>
              <th style={{ width: 118 }}>Operadora</th>
              <th>Hospital</th>
              <th>Segurado</th>
              <th style={{ width: 86 }}>Atend.</th>
              <th style={{ width: 60 }}>Leito</th>
              <th style={{ width: 96 }}>Internação</th>
              <th>Última Visita</th>
              <th className="t-right" style={{ width: 96 }}>Sem relatório</th>
              <th className="t-right" style={{ width: 88 }}>Dias internado</th>
              <th className="t-right" style={{ width: 78 }}>Permanência</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l, i) => {
              const primeira = i === 0
              const alta = Boolean(l.alta)
              const tomSemRel = l.sr === 'SEM_RELATORIO' ? 'danger' : l.sr === 'VENCIDO' ? 'warning' : 'neutral'
              return (
                <tr key={l.id} className={rowFlagClass(l.sr, alta)}>
                  <td>
                    {/* No filtro "Todos os pacientes" o clique que interessa é o
                        do paciente de fora da área. */}
                    {marcar((verTodos ? l.id === marcaFora : primeira) ? marcas.linha
                      : l.id === marcaAlta ? marcas.alta : undefined,
                      <StatusBadge sr={l.sr} resumido={alta} />)}
                    {l.alta && (
                      <div className="mono" style={{ fontSize: 'var(--t-xs)', color: 'var(--muted)', marginTop: 2 }}>{l.alta}</div>
                    )}
                  </td>
                  <td>
                    <span className="row" style={{ gap: 6 }}>
                      <OpAvatar opKey={l.op} size={18} />
                      <span className="truncate" style={{ fontSize: 'var(--t-sm)' }}>{l.opNome}</span>
                    </span>
                  </td>
                  <td>
                    {marcar(primeira ? marcas.hospitalLink : undefined, (
                      <span className="link-cell" style={{ fontSize: 'var(--t-sm)', whiteSpace: 'nowrap' }}>{l.hospital}</span>
                    ))}
                    {foraDaArea(l) && (
                      <div style={{ marginTop: 3 }}>
                        {marcar(l.id === marcaFora ? marcas.foraDaArea : undefined,
                          <span className="badge muted">Fora da sua área</span>)}
                      </div>
                    )}
                  </td>
                  <td><div className="fw-5" style={{ whiteSpace: 'nowrap' }}>{l.nome}</div></td>
                  <td><span className="mono t-muted" style={{ fontSize: 'var(--t-sm)' }}>{l.atend}</span></td>
                  <td><LeitoTag tipo={l.leito} /></td>
                  <td><span className="mono" style={{ fontSize: 'var(--t-sm)' }}>{l.entrada}</span></td>
                  <td><span className="mono" style={{ fontSize: 'var(--t-sm)' }}>{l.ultima || '—'}</span></td>
                  <td className="t-right"><DiasRatio value={l.semRel} limit={l.janela} tone={alta ? 'neutral' : tomSemRel} /></td>
                  <td className="t-right">
                    <DiasRatio value={l.dias} limit={l.gatilho} tone={l.longa30 ? 'danger' : l.longa10 ? 'warning' : 'neutral'} />
                  </td>
                  <td className="t-right">
                    <Permanencia longa10={l.longa10} longa30={l.longa30} limiteLonga={10} limiteAvancada={30} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

// ── Ficha rápida (drawer) ─────────────────────────────────────────────────────

type MarcaFicha = 'cabecalho' | 'hospital' | 'detalhes' | 'indicadores' | 'timeline'
  | 'dataVisita' | 'medico' | 'cid' | 'obs' | 'registrar'
  | 'agendaData' | 'agendaHora' | 'agendaMedico' | 'agendar' | 'agendaResumo' | 'cancelar'
  | 'alta'

/** O painel lateral que abre ao clicar num paciente. `agendada` mostra o estado
 *  depois de marcar a visita (o bloco vira um resumo com "Cancelar"). */
export function ReplicaFichaRapida({ marcas = {}, agendada, atrasada, preenchido, esconderRelatorio, esconderAgenda }: {
  marcas?: Partial<Record<MarcaFicha, number>>
  agendada?: boolean
  /** Visita marcada cujo horário já passou sem relatório. */
  atrasada?: boolean
  /** Formulário já preenchido, como fica logo antes de clicar no botão. */
  preenchido?: boolean
  esconderRelatorio?: boolean
  esconderAgenda?: boolean
}) {
  // Futura, a visita fica acima de "Hoje"; atrasada, abaixo: a timeline vai do
  // mais recente para o mais antigo, como na tela.
  const visitaNaTimeline = (
    <div className="tl-item tl-card tp-visita-agendada">
      <div className="tl-dot tp-visita-agendada" />
      <div className="tl-date">{atrasada ? '24/09/2026' : '26/09/2026'}<span className="tl-hora"> às {atrasada ? '10:30' : '14:00'}</span></div>
      <div className="tl-label">Visita agendada
        <span style={{ marginLeft: 8 }}><MedicoChip nome={atrasada ? 'Dra. Renata Alves' : 'Dr. Paulo Mendes'} role="tecnico" titulo="Responsável" /></span>
      </div>
    </div>
  )

  return (
    <div className="aj-drawer-palco">
      <div className="aj-drawer-fundo" aria-hidden>
        {Array.from({ length: 9 }, (_, i) => <i key={i} style={{ width: `${55 + ((i * 17) % 40)}%` }} />)}
      </div>
      <div className="aj-drawer">
        <div className="aj-drawer-head">
          {marcar(marcas.cabecalho, <StatusBadge sr="SEM_RELATORIO" />)}
          <div className="flex-1" style={{ minWidth: 0 }}>
            <div style={{ fontSize: 'var(--t-lg)', fontWeight: 600, letterSpacing: '-.01em' }}>Ana Beatriz Moura</div>
            <div style={{ fontSize: 'var(--t-sm)', color: 'var(--muted)' }}>
              Atend. <span className="mono">771204</span> ·{' '}
              {marcar(marcas.hospital, <span className="link-cell">Hospital Santa Clara</span>)}
            </div>
          </div>
          {marcar(marcas.detalhes, (
            <span className="btn btn-primary btn-sm" style={{ gap: 6 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>
              Detalhes
            </span>
          ))}
          <span className="btn btn-ghost btn-sm" style={{ padding: 6 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </span>
        </div>

        <div className="aj-drawer-body">
          {marcar(marcas.indicadores, (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
              <div className="dk">
                <div className="dk-label">Dias internado</div>
                <div className="dk-value">16</div>
                <div className="dk-meta">desde 09/09/2026</div>
              </div>
              <div className="dk" style={{ background: 'var(--danger-bg)', borderColor: 'rgba(200,36,60,.2)' }}>
                <div className="dk-bar" style={{ background: 'var(--danger)' }} />
                <div className="dk-label" style={{ color: 'var(--danger)' }}>Sem relatório</div>
                <div className="dk-value" style={{ color: 'var(--danger)' }}>16d</div>
                <div className="dk-meta">Janela: 7d</div>
              </div>
              <div className="dk">
                <div className="dk-label">Leito</div>
                <div style={{ marginTop: 6 }}><LeitoTag tipo="UTI" /></div>
                <div className="dk-meta">Gatilho: 10d</div>
              </div>
            </div>
          ), true)}

          <div className="section-label" style={{ margin: '20px 0 12px' }}>Timeline da internação</div>
          {marcar(marcas.timeline, (
            <div className="tl">
              {agendada && !atrasada && visitaNaTimeline}
              <div className="tl-item tl-card tp-pendente">
                <div className="tl-dot tp-pendente" />
                <div className="tl-date">Hoje</div>
                <div className="tl-label" style={{ color: 'var(--danger)' }}>Pendente</div>
                <div className="tl-desc">16d sem relatório</div>
              </div>
              {atrasada && visitaNaTimeline}
              <div className="tl-item tl-card tp-troca-hospital">
                <div className="tl-dot tp-troca-hospital" />
                <div className="tl-date">11/09/2026</div>
                <div className="tl-label">Mudança de leito
                  <span style={{ marginLeft: 8 }}><AutorChip role="administrativo" autor="marina" /></span>
                </div>
                <div className="tl-desc">Passou a ocupar o leito UTI-04.</div>
              </div>
              <div className="tl-item tl-card tp-admissao">
                <div className="tl-dot tp-admissao" />
                <div className="tl-date">09/09/2026</div>
                <div className="tl-label">Admissão</div>
                <div className="tl-desc">Hospital: Hospital Santa Clara</div>
              </div>
            </div>
          ), true)}

          {!esconderRelatorio && (
            <>
              <div className="section-label" style={{ marginTop: 20 }}>Registrar relatório</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {marcar(marcas.dataVisita, (
                  <div>
                    <div className="aj-campo-lbl">Data da visita realizada *</div>
                    <input className="bm-input" readOnly value={preenchido ? '25/09/2026' : ''} placeholder="Escolher data" />
                  </div>
                ), true)}
                {marcar(marcas.medico, (
                  <div>
                    <div className="aj-campo-lbl">Médico auditor</div>
                    <input className="bm-input" readOnly value={preenchido ? 'Dr. Paulo Mendes' : ''} placeholder="Buscar médico…" />
                  </div>
                ), true)}
              </div>
              <div style={{ marginTop: 10 }}>
                {marcar(marcas.cid, (
                  <div style={{ width: '100%' }}>
                    <div className="aj-campo-lbl">CID <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(opcional)</span></div>
                    <input className="bm-input bm-select" readOnly placeholder="Código (ex.: J18.9) ou nome da doença" />
                    {preenchido && (
                      <div style={{ marginTop: 8 }}>
                        <span className="aj-cid-tag"><b>J18.9</b>Pneumonia não especificada<em>Novo no paciente</em></span>
                      </div>
                    )}
                  </div>
                ), true)}
              </div>
              <div style={{ marginTop: 10 }}>
                {marcar(marcas.obs, (
                  <div style={{ width: '100%' }}>
                    <div className="aj-campo-lbl">Observação</div>
                    <textarea className="bm-input" rows={2} readOnly style={{ resize: 'none', fontFamily: 'inherit' }}
                      placeholder="Observações técnicas do auditor…"
                      value={preenchido ? 'Paciente estável, previsão de alta da UTI em 48h.' : ''} />
                  </div>
                ), true)}
              </div>
              <div style={{ marginTop: 10 }}>
                {marcar(marcas.registrar, <span className="btn btn-outline">Registrar relatório</span>)}
              </div>
            </>
          )}

          {!esconderAgenda && (
            <>
              <div className="section-label" style={{ marginTop: 20 }}>Agendar visita</div>
              {agendada || atrasada ? (
                <div className="dk" style={{ display: 'flex', alignItems: 'center', gap: 10, ...(atrasada ? { background: 'var(--danger-bg)', borderColor: 'var(--danger)' } : {}) }}>
                  {marcar(marcas.agendaResumo, (
                    <div style={{ minWidth: 0 }}>
                      {/* Como o bloco de verdade (BlocoAgendarVisita, 27/11/2026): passou a visita sem relatório = alerta. */}
                      {atrasada && <div style={{ fontSize: 'var(--t-sm)', fontWeight: 700, color: 'var(--danger-2)' }}>Relatório não registrado</div>}
                      <div style={{ fontSize: 'var(--t-md)', color: 'var(--ink-2)' }}>
                        {atrasada ? 'Visita agendada para 24/09/2026 às 10:30' : 'Visita marcada para 26/09/2026 às 14:00'}
                      </div>
                      <div className="dk-meta">Responsável: {atrasada ? 'Dra. Renata Alves' : 'Dr. Paulo Mendes'}</div>
                    </div>
                  ))}
                  <div className="flex-1" />
                  {marcar(marcas.cancelar, <span className="btn btn-outline btn-sm">Cancelar</span>)}
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {marcar(marcas.agendaData, (
                      <div style={{ flex: 1 }}>
                        <div className="aj-campo-lbl">Data da visita</div>
                        <input className="bm-input" readOnly value={preenchido ? '26/09/2026' : ''} placeholder="Escolher data" />
                      </div>
                    ), true)}
                    <div style={{ width: 110 }}>
                      {marcar(marcas.agendaHora, (
                        <div style={{ width: '100%' }}>
                          <div className="aj-campo-lbl">Horário</div>
                          <input className="bm-input" readOnly value={preenchido ? '14:00' : ''} placeholder="--:--" />
                        </div>
                      ), true)}
                    </div>
                  </div>
                  <div style={{ marginTop: 12 }}>
                    {marcar(marcas.agendaMedico, (
                      <div>
                        <div className="aj-campo-lbl">Médico responsável</div>
                        <input className="bm-input" readOnly value={preenchido ? 'Dr. Paulo Mendes' : ''} placeholder="Buscar médico…" />
                      </div>
                    ), true)}
                  </div>
                  <div style={{ marginTop: 10 }}>
                    {marcar(marcas.agendar, <span className="btn btn-outline">Agendar visita</span>)}
                  </div>
                </>
              )}
            </>
          )}
        </div>
        <div className="aj-drawer-foot">
          <div style={{ marginRight: 'auto' }}>
            {marcar(marcas.alta, (
              <span className="btn btn-outline" style={{ gap: 6, color: 'var(--success)', borderColor: 'color-mix(in srgb,var(--success) 45%,transparent)', fontWeight: 600 }}>
                {IcoAlta}Alta
              </span>
            ))}
          </div>
          <span className="btn btn-outline">Fechar</span>
        </div>
      </div>
    </div>
  )
}

const IcoAlta = (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></svg>
)

/** A janela "Alta", aberta pelo botão do rodapé da ficha rápida (ou do topo da
 *  ficha completa). Redesenhada: a real (AcaoAlta) é um Modal com portal. */
export function ReplicaModalAlta({ marcas = {} }: {
  marcas?: Partial<Record<'motivo' | 'data' | 'hora' | 'confirmar', number>>
}) {
  return (
    <ModalReplica
      titulo="Alta"
      largura={460}
      rodape={
        <>
          <span className="btn btn-outline btn-sm">Cancelar</span>
          {marcar(marcas.confirmar, <span className="btn btn-success btn-sm">Confirmar alta</span>)}
        </>
      }
    >
      <div style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', border: '1px solid var(--border)', borderRadius: 10, background: 'var(--surface-2)' }}>
          <span style={{ width: 34, height: 34, borderRadius: 9, display: 'grid', placeItems: 'center', flexShrink: 0, background: 'var(--success-bg)', color: 'var(--success)' }}>{IcoAlta}</span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 'var(--t-md)', fontWeight: 600, color: 'var(--ink)' }}>Carlos Eduardo Lima</div>
            <div style={{ fontSize: 'var(--t-sm)', color: 'var(--muted)', marginTop: 2 }}>Internado desde 12/09/2026 · 13d</div>
          </div>
        </div>
        {marcar(marcas.motivo, (
          <div style={{ width: '100%' }}>
            <div className="aj-campo-lbl">Motivo da alta *</div>
            <input className="bm-input bm-select" readOnly value="Alta Melhorada" />
          </div>
        ), true)}
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ flex: 1 }}>
            {marcar(marcas.data, (
              <div style={{ width: '100%' }}>
                <div className="aj-campo-lbl">Data da alta *</div>
                <input className="bm-input" readOnly value="24/09/2026" />
              </div>
            ), true)}
          </div>
          <div style={{ width: 130 }}>
            {marcar(marcas.hora, (
              <div style={{ width: '100%' }}>
                <div className="aj-campo-lbl">Horário (opcional)</div>
                <input className="bm-input" readOnly value="16:20" />
              </div>
            ), true)}
          </div>
        </div>
      </div>
    </ModalReplica>
  )
}

// ── Relatório da visita (modal da ficha completa) ─────────────────────────────
// As seções são o GrupoRecolhivel e o BlocoOpcional reais, com os estilos da
// modal (relatorio.styles). O miolo de cada seção é redesenhado: o real lê o
// formulário e os catálogos.

const IcoPdf = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" />
    <path d="M12 18v-6" /><path d="m9 15 3 3 3-3" />
  </svg>
)

const TEXTO_RELATORIO = 'Paciente internado por pneumonia comunitária, em antibioticoterapia intravenosa '
  + 'desde a admissão. Evolui afebril há 48 horas, com melhora da saturação. Plano: manter o '
  + 'antibiótico até completar 7 dias e reavaliar a alta.'

/** O roteiro que a modal mostra acima do texto (SecoesPrincipais). */
const ROTEIRO = [
  'Motivo da internação', 'Antecedentes e comorbidades relevantes', 'Procedimentos realizados',
  'Evolução atual', 'Plano terapêutico',
]

const OPCIONAL = (
  <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0, color: 'var(--muted)' }}>(opcional)</span>
)

/** O alto da modal: o paciente, só leitura. */
function PacienteDoRelatorio() {
  return (
    <div className="rr-ctx">
      <div className="rr-ctx-nome">Carlos Eduardo Lima</div>
      <div className="rr-ctx-linha">Porto Seguro · Hospital São Lucas</div>
      <div className="rr-ctx-fatos">
        <span><b>Internado desde</b>12/09/2026, 08:40 (13 dias)</span>
        <span><b>Nascimento</b>03/05/1961 (65 anos)</span>
        <span><b>Sexo</b>Masculino</span>
      </div>
    </div>
  )
}

/** A modal "Registrar relatório" a meio caminho: o Relatório de visita já
 *  concluído no OK, o Quadro clínico aberto e as seções opcionais fechadas. Com
 *  `corrigindo`, é a mesma janela aberta por quem aprova ("Corrigir relatório").
 *  O OK do Quadro clínico se marca por `destaques` ('.rr-grupo.aberto .rr-grupo-okbtn'). */
export function ReplicaModalRelatorio({ marcas = {}, corrigindo }: {
  marcas?: Partial<Record<'visita' | 'texto' | 'opcionais' | 'salvar' | 'registrar', number>>
  corrigindo?: boolean
}) {
  return (
    <ModalReplica
      titulo={corrigindo ? 'Corrigir relatório' : 'Registrar relatório'}
      largura={860}
      rodape={
        <>
          <span className="btn btn-outline">Cancelar</span>
          {!corrigindo && (
            <span className="btn btn-outline" style={{ gap: 6, color: 'var(--success)', borderColor: 'color-mix(in srgb,var(--success) 45%,transparent)', fontWeight: 600 }}>
              {IcoAlta}Alta
            </span>
          )}
          {corrigindo && marcar(marcas.salvar, <span className="btn btn-outline">Salvar</span>)}
          {marcar(marcas.registrar, (
            <span className="btn btn-primary">{corrigindo ? 'Salvar e aprovar' : 'Registrar relatório'}</span>
          ))}
        </>
      }
    >
      <style>{estilosRelatorio}</style>
      <div className="rr-raiz">
        <PacienteDoRelatorio />
        <div className="rr-grupos">
          {marcar(marcas.visita, (
            <GrupoRecolhivel titulo="Relatório de visita" concluida
              resumo="20/10/2026 · Dr. Paulo Mendes · Ana Souza">{null}</GrupoRecolhivel>
          ), true)}
          <GrupoRecolhivel titulo="Quadro clínico" aberto onOk={nada} proxima="Quadro de internação">
            <div className="rr-pilha">
              <div className="rr-g2 rr-g-topo">
                <div className="rr-campo">
                  <span className="form-lbl">Diagnóstico principal {OPCIONAL}</span>
                  <input className="bm-input" readOnly value="J18.9 Pneumonia não especificada" />
                </div>
                <div className="rr-campo">
                  <span className="form-lbl">Diagnóstico secundário {OPCIONAL}</span>
                  <input className="bm-input bm-select" readOnly placeholder="Código (ex.: J18.9) ou nome da doença" />
                </div>
              </div>
              <div className="rr-roteiro">
                <span className="rr-roteiro-tit">O relatório deve trazer</span>
                <ol>{ROTEIRO.map((t) => <li key={t}>{t}</li>)}</ol>
              </div>
              {marcar(marcas.texto, (
                <label className="rr-campo">
                  <span className="form-lbl">Relatório<span className="req">*</span></span>
                  <textarea className="bm-input" rows={4} readOnly value={TEXTO_RELATORIO}
                    style={{ resize: 'none', fontFamily: 'inherit' }} />
                </label>
              ), true)}
            </div>
          </GrupoRecolhivel>
          {marcar(marcas.opcionais, (
            <div>
              <GrupoRecolhivel titulo="Quadro de internação" nota="Como no último relatório"
                resumo="Urgência · Clínica geral · Apartamento (atual)">{null}</GrupoRecolhivel>
              <GrupoRecolhivel titulo="No período" resumo="Nada marcado">{null}</GrupoRecolhivel>
              <GrupoRecolhivel titulo="Prorrogação"
                resumo={corrigindo ? 'Pedida: 4 diárias' : 'Não pedida'}>{null}</GrupoRecolhivel>
            </div>
          ), true)}
        </div>
      </div>
    </ModalReplica>
  )
}

/** A seção Prorrogação aberta, com "Prorrogar" marcado, dois períodos, o
 *  seguinte já sugerido na linha de entrada, a justificativa e o botão que gera
 *  o formulário da Porto. O "Prorrogar" se marca por `destaques` ('.rr-bloco-tg'). */
export function ReplicaProrrogacaoRelatorio({ marcas = {} }: {
  marcas?: Partial<Record<'periodos' | 'justificativa' | 'porto', number>>
}) {
  // Mesmas colunas da lista real (SecoesListas): acomodação, início, fim e botão.
  const grade = { gridTemplateColumns: 'minmax(0,1fr) 150px 150px 96px' }
  const periodo = (aco: string, de: string, ate: string, dias: string) => (
    <div className="rr-lista-linha" style={grade}>
      <span className="rr-cel">{aco} <span className="rr-cel-nota">{dias}</span></span>
      <span className="rr-cel">{de}</span><span className="rr-cel">{ate}</span>
      <span className="rr-acoes">
        <span className="rr-x" title="Editar">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
        </span>
        <span className="rr-x" title="Remover">✕</span>
      </span>
    </div>
  )
  return (
    <div className="card" style={{ padding: '4px 18px 0' }}>
      <style>{estilosRelatorio}</style>
      <div className="rr-raiz">
        <GrupoRecolhivel titulo="Prorrogação" aberto onOk={nada}>
          <BlocoOpcional titulo="Prorrogar" marcado onMarcar={nada} extra="4 diárias">
            <div className="rr-pilha">
              {marcar(marcas.periodos, (
                <div className="rr-lista-wrap">
                  <div className="rr-lista-entrada" style={grade}>
                    <label className="rr-campo">
                      <span className="form-lbl">Acomodação<span className="req">*</span></span>
                      <input className="bm-input bm-select" readOnly value="Apartamento" />
                    </label>
                    <label className="rr-campo">
                      <span className="form-lbl">Início<span className="req">*</span></span>
                      <input className="bm-input" readOnly value="25/10/2026" />
                    </label>
                    <label className="rr-campo">
                      <span className="form-lbl">Fim<span className="req">*</span></span>
                      <input className="bm-input" readOnly placeholder="dd/mm/aaaa" />
                    </label>
                    <span className="btn btn-outline btn-sm rr-lista-add">Adicionar</span>
                  </div>
                  <div className="rr-lista">
                    {periodo('UTI', '21/10/2026', '23/10/2026', '2 diárias')}
                    {periodo('Apartamento', '23/10/2026', '25/10/2026', '2 diárias')}
                  </div>
                </div>
              ), true)}
              {marcar(marcas.justificativa, (
                <label className="rr-campo">
                  <span className="form-lbl">Justificativa<span className="req">*</span></span>
                  <input className="bm-input bm-select" readOnly value="Antibioticoterapia intravenosa" />
                </label>
              ), true)}
              <label className="rr-campo">
                <span className="form-lbl">Complemento</span>
                <input className="bm-input" readOnly value="" />
              </label>
              {marcar(marcas.porto, (
                <div className="rr-campo">
                  <span className="form-lbl">Formulário de prorrogação da Porto</span>
                  <p className="rr-bloco-dica rr-porto-dica">
                    Gera o PDF no modelo da Porto, preenchido com o paciente e com o que está nesta janela.
                    Envie junto do pedido de prorrogação.
                  </p>
                  <div className="rr-porto-acao">
                    <span className="btn btn-outline btn-sm" style={{ gap: 6 }}>{IcoPdf}Gerar PDF</span>
                  </div>
                </div>
              ), true)}
            </div>
          </BlocoOpcional>
        </GrupoRecolhivel>
      </div>
    </div>
  )
}

/** A ficha de um relatório do operacional esperando aprovação, aberta pelo card
 *  de Tarefas: o rodapé de quem aprova. Redesenhada: a real (FichaRelatorio) lê
 *  a lista de relatórios da internação. */
export function ReplicaFichaRelatorioPendente({ marcas = {} }: {
  marcas?: Partial<Record<'editar' | 'aprovar', number>>
}) {
  const secao = (titulo: string, corpo: ReactNode) => (
    <div style={{ marginTop: 18 }}>
      <div style={{ fontSize: 'var(--t-lg)', fontWeight: 600, color: 'var(--ink)', marginBottom: 10 }}>{titulo}</div>
      {corpo}
    </div>
  )
  return (
    <ModalReplica
      titulo="Relatório de 20/10/2026"
      largura={720}
      rodape={
        <>
          <span className="btn btn-outline">Fechar</span>
          <span className="btn btn-outline" style={{ marginRight: 'auto' }}>Imprimir ou PDF</span>
          <span className="btn btn-outline">Recusar</span>
          {marcar(marcas.editar, <span className="btn btn-outline">Editar</span>)}
          {marcar(marcas.aprovar, <span className="btn btn-success">Aprovar</span>)}
        </>
      }
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 'var(--t-sm)', color: 'var(--muted)' }}>
        <AutorChip role="administrativo" autor="marina.costa@bmais.com" nome="Marina Costa" />
        <span>Registrado em 20/10/2026 14:32</span>
        <span className="badge info">Aguardando aprovação</span>
      </div>
      {secao('Relatório de visita', (
        <div style={{ display: 'flex', gap: 32, fontSize: 'var(--t-sm)', color: 'var(--ink)' }}>
          <span><span className="aj-campo-lbl">Data da visita</span>20/10/2026</span>
          <span><span className="aj-campo-lbl">Médico auditor</span>Dr. Paulo Mendes</span>
        </div>
      ))}
      {secao('Quadro clínico', (
        <div style={{ fontSize: 'var(--t-sm)', color: 'var(--ink-2)', lineHeight: 1.6, padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, background: 'var(--surface-2)' }}>
          {TEXTO_RELATORIO}
        </div>
      ))}
    </ModalReplica>
  )
}

// ── CIDs do paciente (card da ficha completa) ─────────────────────────────────

const CIDS_EXEMPLO: { codigo: string; nome: string; hier: [string, string, string][]; por: string; em: string }[] = [
  { codigo: 'J18.9', nome: 'Pneumonia não especificada', por: 'Juliana Prado', em: '23/09/2026 10:12',
    hier: [['Categoria', 'J18', 'Pneumonia por microorganismo não especificada'], ['Capítulo', 'X', 'Doenças do aparelho respiratório']] },
  { codigo: 'I10', nome: 'Hipertensão essencial (primária)', por: 'Juliana Prado', em: '23/09/2026 10:13',
    hier: [['Capítulo', 'IX', 'Doenças do aparelho circulatório']] },
]

/** O card "CID" da ficha completa, como o técnico o vê: campo de adicionar em
 *  cima (aberto com a lista de sugestões) e os CIDs já vinculados embaixo.
 *  Redesenhado com as classes da tela: o CardCids real busca o catálogo. */
export function ReplicaCidsPaciente({ marcas = {} }: {
  marcas?: Partial<Record<'campo' | 'opcao' | 'lista' | 'remover', number>>
}) {
  return (
    <div className="card" style={{ overflow: 'visible' }}>
      <style>{estilosCids}</style>
      <div className="card-header">
        <div className="card-title">CID</div>
        <span className="badge muted">{CIDS_EXEMPLO.length}</span>
      </div>
      <div className="card-body">
        <div style={{ marginBottom: 14 }}>
          <div className="cid-rotulo">Adicionar CID</div>
          {marcar(marcas.campo, (
            <input className="bm-input bm-select cid-campo" readOnly value="pneumonia" />
          ), true)}
          <div className="cid-menu" style={{ position: 'static', marginTop: 4, boxShadow: 'none' }}>
            {marcar(marcas.opcao, (
              <div className="cid-opt active"><span className="cid-opt-cod">J15.9</span><span>Pneumonia bacteriana não especificada</span></div>
            ), true)}
            <div className="cid-opt"><span className="cid-opt-cod">J18.0</span><span>Broncopneumonia não especificada</span></div>
            <div className="cid-opt off"><span className="cid-opt-cod">J18.9</span><span>Pneumonia não especificada</span><span className="cid-opt-ja">Já adicionado</span></div>
          </div>
        </div>
        {marcar(marcas.lista, (
          <div className="cid-lista">
            {CIDS_EXEMPLO.map((c, i) => (
              <div key={c.codigo} className="cid-item">
                <div className="flex-1" style={{ minWidth: 0 }}>
                  <div className="cid-titulo">
                    <span className="cid-cod">{c.codigo}</span>
                    <span className="cid-nome">{c.nome}</span>
                  </div>
                  <div className="cid-hier">
                    {c.hier.map(([rot, cod, desc]) => (
                      <Fragment key={rot}><span>{rot}</span><span><b>{cod}</b> {desc}</span></Fragment>
                    ))}
                  </div>
                  <div className="cid-meta">Adicionado por {c.por} em {c.em}</div>
                </div>
                {marcar(i === 0 ? marcas.remover : undefined, (
                  <span className="cid-lixeira" title="Remover">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /></svg>
                  </span>
                ))}
              </div>
            ))}
          </div>
        ), true)}
      </div>
    </div>
  )
}

// ── Ficha completa (página do paciente) ──────────────────────────────────────

/** O card "Dados do paciente" da ficha completa, em leitura ou em edição. */
export function ReplicaDadosPaciente({ marcas = {}, editando }: {
  marcas?: Partial<Record<'aviso' | 'editar' | 'campo' | 'salvar', number>>
  editando?: boolean
}) {
  const campo = (rotulo: string, valor: string, opts: { span?: number; falta?: boolean; mono?: boolean } = {}) => {
    const { span = 1, falta, mono } = opts
    return (
      <div style={{ gridColumn: `span ${span}` }}>
        <div className="uppercase t-muted" style={{ fontSize: 10, letterSpacing: '.08em', fontWeight: 700, marginBottom: 5 }}>{rotulo}</div>
        {editando ? (
          <input className={`bm-input${mono ? ' mono' : ''}`} readOnly value={valor === '—' ? '' : valor} />
        ) : (
          <div className={mono ? 'mono' : undefined} style={{
            border: `1px solid ${falta ? 'var(--warning)' : 'var(--border-strong)'}`, borderRadius: 8,
            padding: '7px 11px', fontSize: 'var(--t-base)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            color: falta ? 'var(--warning-2)' : valor === '—' ? 'var(--muted-2)' : 'var(--ink)',
            background: falta ? 'var(--warning-bg)' : 'var(--surface)',
          }}>{valor}</div>
        )}
      </div>
    )
  }
  return (
    <>
      <style>{alertaStyles}</style>
      {!editando && marcar(marcas.aviso, (
        <div style={{ marginBottom: 14 }}>
          <Alerta nivel="atencao"><b>Leito / código</b> não veio no censo. É como a equipe localiza o paciente na visita ao hospital.</Alerta>
        </div>
      ), true)}
      <div className="card" style={{ overflow: 'visible' }}>
        <div className="card-header">
          <div>
            <div className="card-title">Dados do Paciente</div>
            <div className="card-sub">Internação ativa</div>
          </div>
          {editando ? (
            <div style={{ display: 'flex', gap: 8 }}>
              <span className="btn btn-outline btn-sm">Cancelar</span>
              {marcar(marcas.salvar, <span className="btn btn-primary btn-sm">Salvar</span>)}
            </div>
          ) : marcar(marcas.editar, (
            <span className="btn btn-outline btn-sm" style={{ gap: 6 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
              Editar
            </span>
          ))}
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
            {campo('Nome do segurado', 'Ana Beatriz Moura', { span: 2 })}
            {campo('Senha de autorização', '88213409', { mono: true })}
            {campo('Status', 'INTERNADO')}
            {campo('Atendimento', '771204', { mono: true })}
            {campo('Carteirinha', '0 042 881203 00 7', { mono: true })}
            {campo('Tipo de leito', 'UTI')}
            {marcar(marcas.campo, campo('Leito / código', editando ? 'UTI-04' : '—', { falta: !editando }), true)}
          </div>
        </div>
      </div>
    </>
  )
}

// ── Quadro de Tarefas ─────────────────────────────────────────────────────────

const TAREFAS: KanbanTarefa[] = [
  { id: 't1', coluna: 'sem_relatorio', titulo: 'ANA BEATRIZ MOURA', hospital_nome: 'Hospital Santa Clara',
    operadora_key: 'careplus', internacao_id: 1, dias_sem_relatorio: 16, tipo_leito: 'UTI', leito_codigo: 'UTI-04',
    longa_10: true, limite_longa: 10, data_ultima_visita: null, atendimento: '771204', dias: 16,
    data_entrada: '2026-09-09', convenio: 'CAREPLUS EXECUTIVO', medico: 'Dra. Renata Alves' },
  { id: 't2', coluna: 'sem_relatorio', titulo: 'HELENA DUARTE', hospital_nome: 'Hospital Vila Nova',
    operadora_key: 'sulamerica', internacao_id: 3, dias_sem_relatorio: 5, tipo_leito: 'ENFERMARIA',
    leito_codigo: '312B', data_ultima_visita: '2026-09-20', atendimento: '190511', dias: 7 },
  { id: 't3', coluna: 'aguardando_visita', titulo: 'CARLOS EDUARDO LIMA', hospital_nome: 'Hospital São Lucas',
    operadora_key: 'porto', internacao_id: 2, dias_sem_relatorio: 10, tipo_leito: 'APARTAMENTO', leito_codigo: '507',
    data_ultima_visita: '2026-09-15', visita_agendada: true, visita_agendada_em: '2026-09-26',
    visita_agendada_hora: '14:00', visita_agendada_medico: 'Dr. Paulo Mendes' },
  { id: 't4', coluna: 'visitas_atrasadas', titulo: 'JOSÉ ROBERTO FARIAS', hospital_nome: 'Hospital Santa Clara',
    operadora_key: 'careplus', internacao_id: 5, dias_sem_relatorio: 9, tipo_leito: 'APARTAMENTO', leito_codigo: '221',
    data_ultima_visita: '2026-09-16', visita_agendada: true, visita_agendada_vencida: true,
    visita_agendada_em: '2026-09-24', visita_agendada_hora: '10:30', visita_agendada_medico: 'Dra. Renata Alves' },
]

/** Dia local a `delta` dias de hoje, em ISO. O card de censo diz "Hoje" e
 *  "Ontem" pela data de quem lê, então a réplica conta a partir dela. */
function diaISO(delta: number): string {
  const d = new Date()
  d.setDate(d.getDate() + delta)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Quem responde pelos cards de censo: o operacional da operadora e a
// coordenadora do grupo. O último card fica sem ninguém ("Sem responsável").
const MARINA: ResponsavelCard = { user_id: 'r1', nome: 'Marina Souza', papel: 'administrativo' }
const RAFAEL: ResponsavelCard = { user_id: 'r2', nome: 'Rafael Costa', papel: 'administrativo' }
const LUCIA: ResponsavelCard = { user_id: 'r3', nome: 'Lúcia Prado', papel: 'coordenador_administrativo' }

// Um hospital por coluna do fluxo de censos, com as datas contadas a partir de hoje.
function tarefasCenso(): KanbanTarefa[] {
  return [
    { id: 'c1', coluna: 'censos_atrasados', estado_censo: 'censos_atrasados', titulo: 'HOSPITAL SÃO LUCAS',
      hospital_key: 'sao_lucas', operadora_key: 'porto', operadora_nome: 'Porto Seguro', data_ref: diaISO(-3),
      ultimo_censo: diaISO(-4), dias_sem_censo: 4, responsaveis: [RAFAEL, LUCIA] },
    { id: 'c2', coluna: 'aguardando_retorno', estado_censo: 'aguardando_retorno', titulo: 'HOSPITAL VILA NOVA',
      hospital_key: 'vila_nova', operadora_key: 'careplus', operadora_nome: 'CarePlus', data_ref: diaISO(-1),
      ultimo_censo: diaISO(-2), dias_sem_censo: 2, cobrado_em: `${diaISO(0)}T09:40:00`, cobrado_por: 'Marina Souza',
      responsaveis: [MARINA, LUCIA] },
    { id: 'c3', coluna: 'aguardando_censo', estado_censo: 'aguardando_censo', titulo: 'HOSPITAL SANTA CLARA',
      hospital_key: 'santa_clara', operadora_key: 'careplus', operadora_nome: 'CarePlus', ultimo_censo: diaISO(-1),
      dias_sem_censo: 1, responsaveis: [MARINA, LUCIA] },
    { id: 'c4', coluna: 'censos_processados', estado_censo: 'censos_processados', titulo: 'HOSPITAL BOA VISTA',
      hospital_key: 'boa_vista', operadora_key: 'porto', operadora_nome: 'Porto Seguro', ultimo_censo: diaISO(0),
      dias_sem_censo: 0, responsaveis: [] },
  ]
}

const HOSPITAIS_FILTRO = [
  { key: 'santa_clara', nome: 'Hospital Santa Clara' },
  { key: 'sao_lucas', nome: 'Hospital São Lucas' },
  { key: 'vila_nova', nome: 'Hospital Vila Nova' },
]

/** O quadro do perfil técnico (a fila de pacientes e a aprovação), com a barra de filtros.
 *  `marcas.card` marca o 1º card de "Sem relatório"; `aguardando` e `atrasada`,
 *  a coluna ou o card correspondentes. */
export function ReplicaQuadro({ marcas = {}, chipsAtivos = [] }: {
  marcas?: Partial<Record<'filtros' | 'card' | 'aguardando' | 'atrasada', number>>
  chipsAtivos?: Array<'urgente' | 'uti' | 'longa' | 'nunca_visitado'>
}) {
  const colunas = COLUNAS_PACIENTE
  const contagens = useMemo(() => contarChips(TAREFAS), [])
  return (
    <>
      <style>{kanbanStyles}</style>
      <Topo titulo="Tarefas" sub="4 tarefas pendentes" />
      {marcar(marcas.filtros, (
        <KanbanFiltros
          recorte={{ busca: '', chips: chipsAtivos, hospital: '', ordem: 'prioridade' }}
          onChange={nada} contagens={contagens} hospitais={HOSPITAIS_FILTRO}
          totalVisivel={TAREFAS.length} totalGeral={TAREFAS.length}
        />
      ), true)}
      <div className="kb-board" style={{ gridTemplateColumns: `repeat(${colunas.length}, minmax(240px, 1fr))`, overflow: 'visible' }}>
        {colunas.map((col) => {
          const itens = TAREFAS.filter((t) => t.coluna === col.key)
          const coluna = (
            <section className="kb-col" style={{ ['--kb-cor' as string]: col.cor }}>
              <header className="kb-col-head">
                <div className="kb-col-title-row">
                  <span className="kb-col-title">{col.titulo}</span>
                  <ColunaInfo texto={col.descricao} />
                  <span className="kb-col-count">{itens.length}</span>
                </div>
              </header>
              <div className="kb-col-body">
                {itens.map((t, i) => {
                  const card = (
                    <KanbanCard tarefa={t} corBg={col.corBg} onAbrir={nada} onPrefetch={nada}
                      onCobrar={nada} cobrando={false} />
                  )
                  const n = col.key === 'sem_relatorio' && i === 0 ? marcas.card
                    : col.key === 'visitas_atrasadas' && i === 0 ? marcas.atrasada : undefined
                  return <div key={t.id}>{marcar(n, card, true)}</div>
                })}
              </div>
            </section>
          )
          return (
            <div key={col.key}>
              {col.key === 'aguardando_visita' ? marcar(marcas.aguardando, coluna, true) : coluna}
            </div>
          )
        })}
      </div>
    </>
  )
}

/** O quadro de censos do perfil operacional, com as abas do topo e um hospital
 *  por coluna. `marcas.card` marca o card atrasado (com o botão); `retorno`, a
 *  coluna para onde ele vai depois de cobrado. */
export function ReplicaCobranca({ marcas = {} }: { marcas?: Partial<Record<'card' | 'retorno', number>> }) {
  const tarefas = useMemo(tarefasCenso, [])
  // As abas contam só o que é tarefa: atrasados e aguardando retorno.
  const pendentes = tarefas.filter((t) => t.coluna === 'censos_atrasados' || t.coluna === 'aguardando_retorno').length
  return (
    <>
      <style>{kanbanStyles}</style>
      <Topo titulo="Tarefas" sub={`${pendentes} tarefas pendentes`} />
      <div style={{ marginBottom: 12 }}>
        <Tabs tabs={[{ key: 'censos', label: 'Censos', count: pendentes }, { key: 'pacientes', label: 'Pacientes', count: 3 }]}
          active="censos" onChange={nada} />
      </div>
      <div className="kb-board" style={{ gridTemplateColumns: `repeat(${COLUNAS_CENSO.length}, minmax(220px, 1fr))`, overflow: 'visible' }}>
        {COLUNAS_CENSO.map((col) => {
          const itens = tarefas.filter((t) => t.coluna === col.key)
          const coluna = (
            <section className="kb-col" style={{ ['--kb-cor' as string]: col.cor }}>
              <header className="kb-col-head">
                <div className="kb-col-title-row">
                  <span className="kb-col-title">{col.titulo}</span>
                  <ColunaInfo texto={col.descricao} />
                  <span className="kb-col-count">{itens.length}</span>
                </div>
              </header>
              <div className="kb-col-body">
                {itens.map((t) => {
                  const card = (
                    <KanbanCard tarefa={t} corBg={col.corBg} onAbrir={nada} onPrefetch={nada}
                      onCobrar={nada} onDesfazer={nada} onAtualizar={nada} cobrando={false} />
                  )
                  return <div key={t.id}>{col.key === 'censos_atrasados' ? marcar(marcas.card, card, true) : card}</div>
                })}
              </div>
            </section>
          )
          return (
            <div key={col.key}>
              {col.key === 'aguardando_retorno' ? marcar(marcas.retorno, coluna, true) : coluna}
            </div>
          )
        })}
      </div>
    </>
  )
}

// ── Envio de Censos ───────────────────────────────────────────────────────────

const OPERADORAS: Operadora[] = [
  { key: 'careplus', nome: 'CarePlus' },
  { key: 'porto', nome: 'Porto Seguro' },
  { key: 'sulamerica', nome: 'SulAmérica' },
]

const HOSPITAIS_ENVIO: Hospital[] = [
  { key: 'santa_clara', nome: 'Hospital Santa Clara', internados: 42, urgente: 3, altas: 5 },
  { key: 'vila_nova', nome: 'Hospital Vila Nova', internados: 18, urgente: 0, altas: 2 },
]

/** O formulário do envio, já com operadora, hospital e dois arquivos anexados.
 *  Os números 1, 2 e 3 são os da própria tela. */
export function ReplicaFormularioEnvio({ etapa = 3 }: {
  /** Até que passo o formulário já foi respondido. */
  etapa?: 1 | 2 | 3
}) {
  const arquivos = useMemo(() => [
    new File([''], 'CENSO_SANTA_CLARA_24-09.pdf'),
    new File([''], 'ALTAS_SANTA_CLARA_24-09.pdf'),
  ], [])
  const hospital = etapa >= 2 ? HOSPITAIS_ENVIO[0] : null
  return (
    <>
      <style>{formularioStyles}</style>
      <Topo titulo="Envio de Censos" sub="Escolha o hospital e envie os arquivos do censo (PDF, CSV ou Excel)." />
      <FormularioEnvio
        operadoras={OPERADORAS}
        hospitaisDaOperadora={HOSPITAIS_ENVIO}
        hospitalEscolhido={hospital}
        carregandoHospitais={false}
        operadora="careplus"
        hospital={hospital?.key ?? ''}
        files={etapa >= 3 ? arquivos : []}
        busy={false}
        progresso={null}
        onTrocarOperadora={nada}
        onHospital={nada}
        onFiles={nada}
        onSubmit={(e) => e.preventDefault()}
      />
    </>
  )
}

// `id` distinto por linha: é a key da lista, e com ele presente o lápis e a
// lixeira aparecem como aparecem na tela.
let proximoId = 1
const pac = (p: Partial<PacienteGravado> & Pick<PacienteGravado, 'situacao'>): PacienteGravado => ({ id: proximoId++, ...p })

const EM_LEITO: PacienteGravado[] = [
  pac({ situacao: 'INTERNADO', nome: 'ANA BEATRIZ MOURA', atendimento: '771204', carteirinha: '0042881203007',
    senha: 'K5T2W81', leito_codigo: 'UTI-04', tipo_leito: 'UTI', convenio: 'CAREPLUS EXECUTIVO',
    data_nascimento: '14/03/1958', data_entrada: '09/09/2026', hora_entrada: '22:40',
    medico: 'Rafael Antunes Prado', diagnostico: 'J18.9 PNEUMONIA NÃO ESPECIFICADA' }),
  pac({ situacao: 'INTERNADO', nome: 'MARCOS VINICIUS TEIXEIRA', atendimento: '771422', carteirinha: '0042119054001',
    leito_codigo: '405', convenio: 'SAUDE VIDA PLUS', data_entrada: '23/09/2026', hora_entrada: '08:15',
    problema: { tipo: 'convenio_nao_reconhecido', texto: 'Convênio “SAUDE VIDA PLUS” não homologado. O paciente fica em CarePlus até alguém decidir.' } }),
  pac({ situacao: 'INTERNADO', nome: 'LÚCIA FERRAZ', atendimento: '771430', carteirinha: '0042733981002',
    senha: 'K5T3A07', leito_codigo: '312', tipo_leito: 'APARTAMENTO', convenio: 'CAREPLUS',
    data_entrada: '24/09/2026', hora_entrada: '14:02', medico: 'Helena Prates Vidal' }),
]
const COM_ALTA: PacienteGravado[] = [
  pac({ situacao: 'ALTA', nome: 'PEDRO HENRIQUE SALES', atendimento: '770988', leito_codigo: '208',
    convenio: 'CAREPLUS', data_entrada: '15/09/2026', data_alta: '24/09/2026', hora_alta: '11:30' }),
]

const RESULTADOS: UploadCensoResult[] = [
  { arquivo: 'CENSO_SANTA_CLARA_24-09.pdf', hospital_nome: 'Hospital Santa Clara', total: 38, internados: 38,
    altas: 0, criados: 5, data_censo: '2026-09-24', gravados_detalhe: EM_LEITO,
    convenios_nao_reconhecidos: [{ nome: 'MARCOS VINICIUS TEIXEIRA', atendimento: '771422', convenio: 'SAUDE VIDA PLUS' }] },
  { arquivo: 'ALTAS_SANTA_CLARA_24-09.pdf', hospital_nome: 'Hospital Santa Clara', total: 4, internados: 0,
    altas: 4, criados: 0, data_censo: '2026-09-24', gravados_detalhe: COM_ALTA },
]

/** O resultado de um envio: placar do lote, faixa de pendências, um cartão por
 *  arquivo e o desfazer. É o componente real, com os cartões fechados — como a
 *  tela fica depois de processar, com o assistente já fechado (é aí que surge a
 *  faixa "Completar agora"). */
export function ReplicaResultadoEnvio() {
  return (
    <>
      <style>{estilosResultado}</style>
      <ResultadoEnvio
        resultados={RESULTADOS}
        pendentes={1}
        semHospital={0}
        criados={5}
        atualizados={33}
        podeDesfazer
        desfazendo={false}
        onCompletar={nada}
        onDesfazer={nada}
        onIgnorar={nada}
        operadoras={OPERADORAS}
      />
    </>
  )
}

/** A lista de conferência de um arquivo aberto: seções de internações e altas,
 *  com o alerta na linha e o lápis de editar. A lixeira fica de fora: é só do
 *  administrador, e a Ajuda não o descreve. */
export function ReplicaConferencia() {
  return (
    <>
      <style>{estilosResultado}</style>
      <div className="up-resultado" style={{ animation: 'none' }}>
        <ListaPacientes emLeito={EM_LEITO} comAlta={COM_ALTA} onEditar={nada} />
      </div>
    </>
  )
}

// ── Adicionar pacientes (modal do Painel Operacional) ────────────────────────

const rotulo = { display: 'block', marginBottom: 4, fontSize: 10, letterSpacing: '.1em', fontWeight: 600 } as const

/** Título numerado de cada parte do modal (① ② ③ do AddPacienteModal). */
function ParteModal({ n, titulo, dica }: { n: number; titulo: string; dica?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, letterSpacing: '.1em', fontWeight: 700,
      textTransform: 'uppercase', color: 'var(--ink-2)' }}>
      <span style={{ display: 'inline-grid', placeItems: 'center', width: 20, height: 20, borderRadius: '50%',
        background: 'var(--primary-soft)', color: 'var(--primary)', fontSize: 11, letterSpacing: 0 }}>{n}</span>
      {titulo}
      {dica && <span style={{ fontWeight: 500, letterSpacing: 0, textTransform: 'none', color: 'var(--muted)',
        fontSize: 'var(--t-xs)' }}>· {dica}</span>}
    </div>
  )
}

/** O modal "Adicionar pacientes" (planilha, 24/11/2026), já preenchido, como fica
 *  antes de salvar: dois pacientes do mesmo hospital, um internado e outro só com
 *  a senha e já com alta, mais a linha em branco que o Enter abre. */
export function ReplicaAdicionarPaciente({ marcas = {} }: {
  marcas?: Partial<Record<'local' | 'pacientes' | 'mais' | 'censo' | 'salvar', number>>
}) {
  const grade = {
    display: 'grid', gridTemplateColumns: 'minmax(140px,1fr) 92px 86px 100px 100px 96px 26px 26px',
    columnGap: 6, alignItems: 'center',
  } as const
  const pequeno = { padding: '6px 8px', fontSize: 'var(--t-sm)' } as const
  const ico = (t: string, on = false) => (
    <span style={{ display: 'inline-grid', placeItems: 'center', width: 26, height: 26, borderRadius: 6,
      color: on ? 'var(--primary)' : 'var(--muted)', background: on ? 'var(--primary-soft)' : 'transparent' }}>{t}</span>
  )
  const linhas: { nome: string; senha: string; atend: string; entrada: string; alta: string; leito: string; mais?: boolean }[] = [
    { nome: 'Beatriz Almeida Rocha', senha: '', atend: '771502', entrada: '30/09/2026', alta: '', leito: 'Apartamento', mais: true },
    { nome: '', senha: '84210377', atend: '', entrada: '24/09/2026', alta: '26/09/2026', leito: 'UTI' },
    { nome: '', senha: '', atend: '', entrada: '', alta: '', leito: '—' },
  ]
  return (
    <ModalReplica
      titulo="Adicionar pacientes"
      largura={880}
      rodape={
        <>
          <span className="btn btn-outline">Cancelar</span>
          {marcar(marcas.salvar, <span className="btn btn-primary">Salvar 2 pacientes</span>)}
        </>
      }
    >
      <div style={{ display: 'grid', gap: 18 }}>
        <div style={{ display: 'grid', gap: 8 }}>
          <ParteModal n={1} titulo="Operadora e hospital" />
          {marcar(marcas.local, (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, maxWidth: 560, paddingLeft: 28 }}>
              <div>
                <label className="uppercase t-muted" style={rotulo}>Operadora *</label>
                <select className="bm-input bm-select" value="v" onChange={nada}><option value="v">CarePlus</option></select>
              </div>
              <div>
                <label className="uppercase t-muted" style={rotulo}>Hospital *</label>
                <input className="bm-input" readOnly value="Hospital Santa Clara" />
              </div>
            </div>
          ), true)}
        </div>

        <div style={{ display: 'grid', gap: 8 }}>
          <ParteModal n={2} titulo="Pacientes" dica="informe o nome ou a senha · Enter vai para a próxima linha" />
          <div style={{ paddingLeft: 28, display: 'grid' }}>
            {marcar(marcas.pacientes, (
              <div style={{ display: 'grid' }}>
                <div style={grade}>
                  {['Nome', 'Senha', 'Atendimento', 'Entrada *', 'Alta', 'Leito'].map((c) => (
                    <span key={c} className="uppercase t-muted" style={rotulo}>{c}</span>
                  ))}
                  <span /><span />
                </div>
                {linhas.map((l, i) => (
                  <div key={i} style={{ ...grade, padding: '4px 0', borderTop: i ? '1px dashed var(--border)' : undefined }}>
                    <input className="bm-input" style={pequeno} readOnly value={l.nome} placeholder="Nome completo" />
                    <input className="bm-input" style={pequeno} readOnly value={l.senha} placeholder="Sem nome, obrigatória" />
                    <input className="bm-input" style={pequeno} readOnly value={l.atend} placeholder="Opcional" />
                    <input className="bm-input" style={pequeno} readOnly value={l.entrada} placeholder="dd/mm/aaaa" />
                    <input className="bm-input" style={pequeno} readOnly value={l.alta} placeholder="dd/mm/aaaa" />
                    <select className="bm-input bm-select" style={pequeno} value="v" onChange={nada}><option value="v">{l.leito}</option></select>
                    {i === 0 ? marcar(marcas.mais, ico('⋯', true)) : ico('⋯')}
                    {ico('✕')}
                  </div>
                ))}
              </div>
            ), true)}
            <span style={{ justifySelf: 'start', marginTop: 4, color: 'var(--accent)', fontWeight: 600, fontSize: 'var(--t-sm)' }}>
              + Adicionar outro paciente
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 8 }}>
          <ParteModal n={3} titulo="Censo" />
          <div style={{ paddingLeft: 28 }}>
            {marcar(marcas.censo, (
              <div style={{ display: 'grid', gridTemplateColumns: '16px 1fr', columnGap: 10, rowGap: 2, padding: '10px 12px',
                border: '1px solid var(--accent)', borderRadius: 'var(--r-md)', background: 'var(--accent-soft)' }}>
                <input type="checkbox" checked readOnly style={{ width: 16, height: 16, margin: '2px 0 0', accentColor: 'var(--primary)' }} />
                <span style={{ fontWeight: 600, color: 'var(--ink)', fontSize: 'var(--t-sm)' }}>Hospital Santa Clara já atualizou o censo de hoje</span>
                <span />
                <span style={{ color: 'var(--muted)', fontSize: 'var(--t-xs)' }}>
                  Ao salvar, o censo de CarePlus neste hospital vai para “Censos atualizados” na aba Tarefas.
                </span>
              </div>
            ), true)}
          </div>
        </div>
      </div>
    </ModalReplica>
  )
}
