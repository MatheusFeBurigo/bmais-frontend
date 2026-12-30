// Tabela de internados do Dashboard (card completo: header + tabela + paginação).
// Extraída de Dashboard.tsx, que só orquestra estado/filtros e passa os dados
// já filtrados/paginados para cá. Componente de apresentação puro.

import type { Internacao } from '../../types/api'
import { StatusBadge, rowFlagClass, LeitoTag } from '../StatusBadge'
import { ehAlta } from '../../lib/statusRelatorio'
import { OpAvatar } from '../ui'
import { DiasRatio, Permanencia } from './cells'
import { identificacaoPaciente } from '../../lib/texto'
import { dataBR, dataListaBR } from '../../lib/datas'
import { etiquetaProrrogacao } from '../../lib/prorrogacao'
import { rotuloMotivoAlta } from '../../lib/motivoAlta'

export interface InternadosTableProps {
  /** Linhas da página atual. */
  paginados: Internacao[]
  /** Quantos passam pelos filtros, em todas as páginas. */
  totalVisiveis: number
  /** Quantos a visão aberta tem sem filtro (o "de N"). */
  totalVisao: number
  paginaAtual: number
  totalPaginas: number
  porPagina: number
  /** Ausente = sem o botão. No filtro "Todos os pacientes" o export seguiria
   *  recortado pela área e sairia menor que a lista em tela. */
  onExportar?: () => void
  /** Abre o modal de adicionar paciente (ação ao lado do Exportar). */
  /** Ausente = perfil somente leitura: o botão "Adicionar paciente" não aparece. */
  onAdicionarPaciente?: () => void
  onSelecionar: (id: number) => void
  /** Clique no nome do hospital: abre a ficha dele, sem abrir o paciente. */
  onSelecionarHospital?: (hospital: { key: string; nome: string }) => void
  /** Adianta a ficha quando o mouse para na linha (abre o drawer instantâneo). */
  onPrefetch?: (id: number) => void
  onPrev: () => void
  onNext: () => void
  /** Visão consolidada (todas as operadoras): mostra a coluna "Operadora" para
   *  dizer de quem é cada paciente. Numa operadora só, a coluna é redundante. */
  mostrarOperadora?: boolean
  /** Lista de pacientes que JÁ receberam alta (filtro "Altas"). Troca os rótulos
   *  e acrescenta a coluna "Alta" — sem ela, a data que define a linha não
   *  apareceria em lugar nenhum da tabela. */
  vendoAltas?: boolean
  /** A lista junta internados e altas (filtros "Evento adverso" e "Prorrogação
   *  pausada", 17/12/2026): só muda o título. */
  comAltas?: boolean
  /** Muda quando um filtro, a ordem ou a página mudam a lista: refaz a entrada
   *  das linhas e o destaque da contagem, para a troca ficar visível. */
  chaveLista?: string
  /** Recortes ligados (ex.: "UTI / CTI"), mostrados ao lado da contagem. */
  filtrosAtivos?: string[]
}

export default function InternadosTable({
  paginados,
  totalVisiveis,
  totalVisao,
  paginaAtual,
  totalPaginas,
  porPagina,
  onExportar,
  onAdicionarPaciente,
  onSelecionar,
  onSelecionarHospital,
  onPrefetch,
  onPrev,
  onNext,
  mostrarOperadora = false,
  vendoAltas = false,
  comAltas = false,
  chaveLista,
  filtrosAtivos = [],
}: InternadosTableProps) {
  const colunas = 11 + (mostrarOperadora ? 1 : 0) + (vendoAltas ? 1 : 0)
  return (
    <div className="card" style={{ marginTop: 14 }}>
      <div className="card-header" style={{ alignItems: 'center', paddingBottom: 14 }}>
        <div style={{ minWidth: 0 }}>
          <div className="card-title">{vendoAltas ? 'Pacientes com Alta' : comAltas ? 'Internados e altas' : 'Todos os Internados'}</div>
          {/* Uma linha só: filtro ligado não empurra a tabela. */}
          <div className="card-sub row" style={{ gap: 0, alignItems: 'center', height: 18, whiteSpace: 'nowrap', overflow: 'hidden' }}>
            <span key={chaveLista} className="mono fw-6 contagem-pulso">{totalVisiveis}</span>&nbsp;de&nbsp;
            <span className="mono fw-6">{totalVisao}</span>
            <span className="dot-sep" />
            {filtrosAtivos.length > 0 ? (
              <span className="row" style={{ gap: 4 }}>
                {filtrosAtivos.map((f) => <span key={f} className="filtro-tag">{f}</span>)}
              </span>
            ) : (
              'Clique na linha para detalhes'
            )}
          </div>
        </div>
        {/* Sem seletor de situação do relatório aqui: repetia os cards do topo
            (mesmo `filtro` da URL), que já recortam a lista e mostram a contagem. */}
        <div className="row" style={{ gap: 8, alignItems: 'center', flexShrink: 0 }}>
          {onExportar && <button className="btn btn-outline btn-sm" onClick={onExportar}>Exportar</button>}
          {onAdicionarPaciente && (
            <button className="btn btn-primary btn-sm" onClick={onAdicionarPaciente}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg>
              Adicionar paciente
            </button>
          )}
        </div>
      </div>

      {/* A chave remonta a área rolável a cada troca de lista: as linhas tocam a
          entrada de novo e a rolagem volta ao topo, onde o resultado começa. */}
      <div key={chaveLista} className="lista-entra" style={{ maxHeight: 560, overflowY: 'auto' }}>
        <table className="bmais-table">
          <thead>
            <tr>
              <th style={{ width: 110 }}>Relatório</th>
              {mostrarOperadora && <th style={{ width: 130 }}>Operadora</th>}
              <th>Hospital</th>
              <th>Segurado</th>
              <th style={{ width: 86 }}>Atend.</th>
              <th style={{ width: 60 }}>Leito</th>
              <th style={{ width: 96 }}>Internação</th>
              {vendoAltas && <th style={{ width: 96 }}>Alta</th>}
              <th>Última Visita</th>
              <th style={{ width: 96 }} className="t-right" title="Dias desde o último relatório sobre a janela permitida (ex.: 5 / 7)">
                Sem relatório
              </th>
              <th style={{ width: 88 }} className="t-right"
                title={vendoAltas
                  ? 'Dias entre a internação e a alta'
                  : 'Dias de internação sobre o gatilho de alerta (ex.: 12 / 10)'}>
                {vendoAltas ? 'Dias' : 'Dias internado'}
              </th>
              <th style={{ width: 78 }} className="t-right" title="Marcador de longa permanência: 10 dias ou 30 dias">
                Permanência
              </th>
              <th style={{ width: 40 }} />
            </tr>
          </thead>
          <tbody>
            {paginados.map((p, i) => {
              const sr = p.status_relatorio || 'EM_DIA'
              // A busca da lista de internados também traz altas (20/10/2026):
              // a linha de alta se mostra como na lista de altas.
              const alta = vendoAltas || ehAlta(sr)
              return (
                <tr key={p.id} className={rowFlagClass(sr, alta)}
                  // Cascata só nas primeiras linhas: o resto entra junto, sem esperar.
                  style={{ cursor: 'pointer', animationDelay: `${Math.min(i, 14) * 20}ms` }}
                  onClick={() => onSelecionar(p.id)}
                  onMouseEnter={onPrefetch ? () => onPrefetch(p.id) : undefined}
                  onFocus={onPrefetch ? () => onPrefetch(p.id) : undefined}>
                  {/* Na lista de altas o badge diz só "Alta"; a pendência de
                      relatório fica para a ficha do paciente. */}
                  <td>
                    <StatusBadge sr={sr} resumido={alta} emAprovacao={p.relatorio_em_aprovacao} />
                    {/* Sem a coluna "Alta" (lista de internados), a data vai aqui. */}
                    {alta && !vendoAltas && p.data_alta && (
                      <div className="mono" style={{ fontSize: 'var(--t-xs)', color: 'var(--muted)', marginTop: 2 }}>
                        {dataListaBR(p.data_alta)}
                      </div>
                    )}
                    {/* O badge da alta não diz que há relatório esperando; o
                        filtro "Pendentes de aprovação" também traz altas. */}
                    {alta && p.relatorio_em_aprovacao && (
                      <div style={{ fontSize: 'var(--t-xs)', color: 'var(--info)', marginTop: 2, whiteSpace: 'nowrap' }}>
                        Aguardando aprovação
                      </div>
                    )}
                  </td>
                  {mostrarOperadora && (
                    <td>
                      <span className="row" style={{ gap: 6, alignItems: 'center' }} title={p.operadora_nome || p.operadora_key || undefined}>
                        <OpAvatar opKey={p.operadora_key || ''} size={18} />
                        <span className="truncate" style={{ fontSize: 'var(--t-sm)', maxWidth: 100 }}>
                          {p.operadora_nome || p.operadora_key || '—'}
                        </span>
                      </span>
                    </td>
                  )}
                  <td>
                    {/* A linha inteira abre o paciente; o nome do hospital é a
                        exceção — abre a ficha dele, e por isso para o clique
                        antes de subir para a <tr>. */}
                    {onSelecionarHospital && p.hospital_key && p.hospital_nome ? (
                      <button
                        type="button"
                        className="link-cell"
                        style={{ fontSize: 'var(--t-sm)' }}
                        title={`Ver detalhes de ${p.hospital_nome}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelecionarHospital({ key: p.hospital_key as string, nome: p.hospital_nome as string })
                        }}
                      >
                        {p.hospital_nome}
                      </button>
                    ) : (
                      <span style={{ fontSize: 'var(--t-sm)' }}>{p.hospital_nome || '—'}</span>
                    )}
                    {/* Filtro "Todos os pacientes": quem não é da área de quem
                        vê. A ficha dele abre só para leitura. */}
                    {p.fora_da_area && (
                      <div style={{ marginTop: 3 }}>
                        <span className="badge muted" title="Este hospital não é da sua área. A ficha abre só para leitura.">
                          Fora da sua área
                        </span>
                      </div>
                    )}
                  </td>
                  <td style={{ maxWidth: 240 }}><div className="truncate fw-5">{identificacaoPaciente(p)}</div></td>
                  <td><span className="mono t-muted" style={{ fontSize: 'var(--t-sm)' }}>{p.atendimento || '—'}</span></td>
                  <td><LeitoTag tipo={p.tipo_leito} /></td>
                  {/* O banco guarda as datas em ISO, dd/mm/aaaa ou dd/mm/aa (conforme
                      o censo e a origem da alta): a tabela mostra todas em
                      dd/mm/aaaa, senão a mesma coluna misturava os três. */}
                  <td><span className="mono" style={{ fontSize: 'var(--t-sm)' }}>{dataListaBR(p.data_entrada) || '—'}</span></td>
                  {vendoAltas && (
                    <td>
                      <span className="mono" style={{ fontSize: 'var(--t-sm)' }}>{dataListaBR(p.data_alta) || '—'}</span>
                      {rotuloMotivoAlta(p.motivo_alta) && (
                        <div className="truncate" title={rotuloMotivoAlta(p.motivo_alta) ?? undefined}
                          style={{ maxWidth: 180, fontSize: 'var(--t-xs)', color: 'var(--muted)' }}>{rotuloMotivoAlta(p.motivo_alta)}</div>
                      )}
                    </td>
                  )}
                  <td><span className="mono" style={{ fontSize: 'var(--t-sm)' }}>{dataListaBR(p.data_ultima_visita) || '—'}</span></td>
                  <td className="t-right">
                    {/* Em prorrogação (01/10/2026, pedido do usuário): a tag no
                        lugar da contagem de dias, que não diz nada enquanto a
                        prorrogação cobre o paciente. Terminada, a contagem volta.
                        Mesma regra do chip "Prorrogados": a pausada conta
                        mesmo depois da data final, como na coluna de Tarefas.
                        A pausa marcada no relatório sem prorrogação em curso
                        (03/12/2026) também, como no chip "Prorrogação pausada". */}
                    {!alta && (p.prorrogacao_pausada
                      || (p.prorrogacao_ate && etiquetaProrrogacao(p.prorrogacao_ate, p.prorrogacao_pausada))) ? (
                      <span className="badge info" title={p.prorrogacao_ate
                        ? `Prorrogado até ${dataBR(p.prorrogacao_ate)}${p.prorrogacao_pausada ? ' (pausada)' : ''}`
                        : 'Prorrogação pausada'}>
                        {p.prorrogacao_pausada ? 'Prorrogação pausada' : 'Prorrogado'}
                      </span>
                    ) : (
                    <DiasRatio
                      value={p.dias_sem_relatorio}
                      limit={p.janela_relatorio}
                      tone={
                        alta
                          ? 'neutral'
                          : sr === 'SEM_RELATORIO' || sr === 'ALTA_SEM_REL'
                            ? 'danger'
                            : sr === 'VENCIDO' || sr === 'ALTA_REL_VENCIDO'
                              ? 'warning'
                              : 'neutral'
                      }
                    />
                    )}
                  </td>
                  <td className="t-right">
                    <DiasRatio
                      value={p.dias}
                      limit={p.gatilho}
                      tone={p.longa_30 ? 'danger' : p.longa_10 ? 'warning' : 'neutral'}
                    />
                  </td>
                  <td className="t-right">
                    <Permanencia
                      longa10={p.longa_10}
                      longa30={p.longa_30}
                      limiteLonga={p.limite_longa}
                      limiteAvancada={p.limite_avancada}
                    />
                  </td>
                  <td onClick={(e) => { e.stopPropagation(); onSelecionar(p.id) }}>
                    <button className="btn btn-ghost btn-sm" title="Registrar relatório" style={{ padding: 5, color: 'var(--accent)' }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg>
                    </button>
                  </td>
                </tr>
              )
            })}
            {totalVisiveis === 0 && (
              <tr>
                <td colSpan={colunas}>
                  <div className="empty-state">
                    <div style={{ fontSize: 32, opacity: 0.25, marginBottom: 8 }}>📋</div>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>
                      {vendoAltas ? 'Nenhuma alta encontrada' : comAltas ? 'Nenhum paciente encontrado' : 'Nenhum internado encontrado'}
                    </div>
                    <div style={{ fontSize: 'var(--t-sm)' }}>Tente outro filtro ou operadora.</div>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div style={{ padding: '10px 20px', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 'var(--t-sm)', color: 'var(--muted)' }}>
          {totalVisiveis > 0 ? (
            <>
              Mostrando {(paginaAtual - 1) * porPagina + 1}–{Math.min(paginaAtual * porPagina, totalVisiveis)} de {totalVisiveis}
              {totalVisiveis !== totalVisao && ` (filtrados de ${totalVisao})`}
            </>
          ) : (
            <>Mostrando 0 de {totalVisao}</>
          )}
        </span>
        {totalPaginas > 1 && (
          <div className="row" style={{ gap: 8, alignItems: 'center' }}>
            <button className="btn btn-outline btn-sm" disabled={paginaAtual <= 1} onClick={onPrev}>
              Anterior
            </button>
            <span style={{ fontSize: 'var(--t-sm)', color: 'var(--muted)', fontVariantNumeric: 'tabular-nums' }}>
              {paginaAtual} / {totalPaginas}
            </span>
            <button className="btn btn-outline btn-sm" disabled={paginaAtual >= totalPaginas} onClick={onNext}>
              Próxima
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
