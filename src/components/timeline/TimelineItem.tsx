// Um evento da timeline da internação. Componente único da ficha do paciente e
// do drawer: a regra do que cada evento mostra está em `apresentacaoDoEvento`
// (lib/timeline), e aqui só se desenha.
import { Link } from 'react-router-dom'
import { AutorChip, MedicoChip, roleVisual } from '../StatusBadge'
import { dataBR } from '../../lib/datas'
import { apresentacaoDoEvento } from '../../lib/timeline'
import type { TimelineEvento } from '../../types/api'
import { AnexoAnotacao } from './AnexoAnotacao'

/** Eventos que abrem a ficha do relatório ao clicar (08/10/2026). */
const ABREM_RELATORIO = new Set(['RELATORIO', 'TROCA_ACOMODACAO'])

const Lixeira = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
       strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" />
  </svg>
)

export function TimelineItem({ ev, onDesvincular, onAbrirRelatorio, onExcluirAnotacao }: {
  ev: TimelineEvento
  /** Presente só na ficha, para quem pode: o "Não é este paciente" na admissão
   *  de outra internação ligada a esta pessoa. */
  onDesvincular?: (internacaoId: number) => void
  /** Abre a ficha do relatório do evento. O relatório de OUTRA internação da
   *  pessoa não abre aqui (a lista é da internação aberta). */
  onAbrirRelatorio?: (ev: TimelineEvento) => void
  /** Presente só na ficha: a lixeira da anotação que quem abriu pode excluir
   *  (o servidor diz qual, em `pode_excluir`). */
  onExcluirAnotacao?: (eventoId: number) => void
}) {
  const { relatorio, cancelada, cardClass, dotClass, hora, chip } = apresentacaoDoEvento(ev)
  // Relatório: marcador na cor do papel de quem registrou, a mesma do chip.
  const dotStyle = relatorio ? { background: roleVisual(ev.autor_role).color } : undefined
  const labelStyle = ev.variante === 'danger' ? { color: 'var(--danger)' } : undefined
  const classes = ['tl-item', cardClass, cancelada ? 'tl-cancelada' : '',
    ev.outra_internacao ? 'tl-outra' : ''].filter(Boolean).join(' ')
  // Só a admissão carrega as ações da outra internação: repeti-las em cada
  // relatório de lá encheria a timeline de links iguais.
  const acoesDaOutra = ev.outra_internacao && ev.tipo === 'ADMISSAO' && ev.internacao_id != null
  const abre = Boolean(onAbrirRelatorio) && ABREM_RELATORIO.has(ev.tipo) && !ev.outra_internacao

  return (
    <div
      className={abre ? `${classes} tl-clicavel` : classes}
      {...(abre ? {
        role: 'button',
        tabIndex: 0,
        title: 'Abrir o relatório',
        onClick: () => onAbrirRelatorio!(ev),
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onAbrirRelatorio!(ev) }
        },
      } : {})}
    >
      {/* Cancelada troca o marcador redondo por um X: o card já muda de cor
          (cinza), mas o X deixa o estado "não vai mais acontecer" legível sem
          depender só da cor. */}
      {cancelada ? (
        <span className="tl-dot-x" aria-hidden>
          <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </span>
      ) : (
        <div className={`tl-dot ${dotClass}`} style={dotStyle} />
      )}
      {onExcluirAnotacao && ev.pode_excluir && ev.evento_id != null && (
        <button type="button" className="tl-excluir" title="Excluir anotação" aria-label="Excluir anotação"
                onClick={() => onExcluirAnotacao(ev.evento_id!)}>
          <Lixeira />
        </button>
      )}
      <div className="tl-date">
        {ev.hoje ? 'Hoje' : dataBR(ev.data) || '—'}
        {hora && <span className="tl-hora"> às {hora}</span>}
      </div>
      <div className="tl-label" style={labelStyle}>
        <span className={cancelada ? 'tl-label-riscado' : undefined}>{ev.titulo}</span>
        {chip && (
          <span style={{ marginLeft: 8, verticalAlign: 'middle' }}>
            {chip.tipo === 'medico'
              ? <MedicoChip nome={chip.nome} role={ev.autor_role} titulo={chip.titulo} />
              : <AutorChip role={ev.autor_role} autor={chip.autor} nome={ev.autor_nome} />}
          </span>
        )}
      </div>
      {ev.descricao && <div className="tl-desc">{ev.descricao}</div>}
      {ev.anexo_nome && ev.evento_id != null && <AnexoAnotacao eventoId={ev.evento_id} nome={ev.anexo_nome} />}
      {ev.outra_internacao && ev.tipo !== 'ADMISSAO' && ev.hospital_nome && (
        <div className="tl-hosp">{ev.hospital_nome}</div>
      )}
      {acoesDaOutra && (ev.acessivel || onDesvincular) && (
        <div className="tl-hosp">
          {ev.acessivel && <Link to={`/paciente/${ev.internacao_id}`}>Abrir esta internação</Link>}
          {onDesvincular && (
            <button type="button" onClick={() => onDesvincular(ev.internacao_id!)}>Não é este paciente</button>
          )}
        </div>
      )}
    </div>
  )
}
