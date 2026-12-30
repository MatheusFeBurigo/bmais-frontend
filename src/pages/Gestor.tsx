import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePageHeader } from '../components/PageHeader'
import Tabs from '../components/Tabs'
import AcompanhamentoView from '../components/gestor/AcompanhamentoView'
import { KpiCard, LoadingState } from '../components/ui'
import PacienteDrawer from '../components/PacienteDrawer'
import Toast from '../components/Toast'
import { Deferred } from '../components/Deferred'
import { usePrefetchInternacao } from '../hooks/useInternacao'
import { useGestorView } from '../hooks/useGestorView'
import { localStyles, COR } from '../components/gestor/gestor.styles'
import { rotuloMotivoAlta } from '../lib/motivoAlta'
import { OperadoraPills, ChipsAtivos } from '../components/gestor/FiltrosBar'
import FluxoCard from '../components/gestor/FluxoCard'
import MediasJanelaCard from '../components/gestor/MediasJanelaCard'
import TabelaPacientes from '../components/gestor/TabelaPacientes'
import { SITUACOES } from '../components/gestor/gestor.model'
import { EventosAdversosBar, FaixasDonut, HospBar, LongaPermanenciaBar, EstadoBar, OpHospBar, hospitaisLongaPermanencia } from '../components/gestor/charts'

export default function Gestor() {
  const [drawerId, setDrawerId] = useState<number | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const prefetchPaciente = usePrefetchInternacao()

  // Aba na URL (?aba=acompanhamento), para o link abrir direto nela. Os demais
  // filtros valem nas duas abas.
  const [params] = useSearchParams()
  const aba = params.get('aba') === 'acompanhamento' ? 'acompanhamento' : 'geral'
  const v = useGestorView(aba)
  const { m, filtros } = v
  const longa = m ? hospitaisLongaPermanencia(m) : []
  const eventos = m?.eventos_adversos?.slice(0, 20)

  usePageHeader({ title: 'Painel do Gestor', subtitle: v.subtitle })

  return (
    <>
      <style>{localStyles}</style>

      {/* Acompanhamento (13/11/2026): a parte gráfica só dos pacientes em
          prorrogação, negociação e desospitalização. */}
      <div className="gestor-abas">
        <Tabs
          tabs={[
            { key: 'geral', label: 'Visão geral' },
            { key: 'acompanhamento', label: 'Prorrogação, negociação e desospitalização' },
          ]}
          active={aba}
          onChange={(key) => v.setFiltro({ aba: key === 'acompanhamento' ? key : '' })}
        />
      </div>

      {/* Barra de filtro no topo — operadora como pills e hospital num seletor
          (filtros GLOBAIS: refazem a busca, afetando todo o painel). O hospital
          também vem do clique no gráfico; o estado, só do gráfico. */}
      {m && filtros && (
        <OperadoraPills
          operadoras={filtros.operadoras}
          ativa={v.fOperadora}
          onSelecionar={(key) => v.setFiltro({ operadora: key, hospital: '' })}
          hospital={{
            opcoes: filtros.hospitais,
            ativo: v.fHospital,
            onSelecionar: (key) => v.setFiltro({ hospital: key }),
          }}
        />
      )}

      {/* Filtros ativos: chips removíveis individualmente + "Limpar tudo". */}
      <ChipsAtivos chips={v.chipsFiltros} onLimparTudo={v.limparTudo} />

      {v.isLoading && <LoadingState label="Carregando painel…" />}
      {v.isError && <div className="empty-state t-danger">Erro ao carregar o painel.</div>}

      {m && aba === 'acompanhamento' && !v.acompanhamento.pacientes && (
        v.acompanhamento.erro ? <div className="empty-state t-danger">Erro ao carregar os pacientes.</div>
          : <LoadingState label="Carregando pacientes…" />
      )}
      {m && aba === 'acompanhamento' && v.acompanhamento.pacientes && (
        <div className={`gestor-conteudo${v.atualizando ? ' atualizando' : ''}`}>
          <AcompanhamentoView
            m={m}
            pacientes={v.acompanhamento.pacientes}
            situacao={v.situacao}
            onSituacao={v.toggleSituacao}
            contagens={v.contagensSituacao}
            faixa={v.faixa}
            onHospital={(key) => v.setFiltro({ hospital: key === v.fHospital ? '' : key })}
            onSelecionar={setDrawerId}
            onPrefetch={prefetchPaciente}
          />
        </div>
      )}

      {m && aba === 'geral' && (
        <div className={`gestor-conteudo${v.atualizando ? ' atualizando' : ''}`}>
          {/* KPIs do dia (clicáveis → filtram a lista) */}
          <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(5,1fr)', marginBottom: 16 }}>
            <KpiCard variant="primary-kpi"
              label={v.periodoAtivo ? `Internados${v.sufixoDia}` : 'Internados até o momento'}
              value={m.hoje.internados}
              meta={v.modoIntervalo ? `ativos ao fim de ${m.dia_label}` : v.diaHistorico ? `total ativo em ${m.dia_label}` : 'total ativo agora'}
              active={v.faixa === ''} onClick={() => v.toggleFaixa('')} />
            <KpiCard variant="info" label="Até 9 dias" value={m.hoje.f0_9}
              meta="permanência curta" active={v.faixa === '0_9'} onClick={() => v.toggleFaixa('0_9')} />
            <KpiCard variant="warning" label="10 a 29 dias" value={m.hoje.f10_29}
              meta="permanência prolongada" active={v.faixa === '10_29'} onClick={() => v.toggleFaixa('10_29')} />
            <KpiCard variant="danger" label="30+ dias" value={m.hoje.f30}
              meta="permanência crítica" active={v.faixa === '30p'} onClick={() => v.toggleFaixa('30p')} />
            <KpiCard variant="success"
              label={v.modoIntervalo ? 'Altas no período' : v.diaHistorico ? `Altas${v.sufixoDia}` : 'Altas do Dia'}
              value={m.hoje.altas}
              meta={`${m.hoje.entradas} ${v.modoIntervalo ? 'entradas no período' : 'novas entradas'}`}
              active={v.faixa === 'altas'} onClick={() => v.toggleFaixa('altas')} />
          </div>

          {/* Gráficos + tabela adiados para depois do primeiro paint dos KPIs —
              o cliente vê os números do dia imediatamente. */}
          <Deferred
            delaySteps={2}
            minHeight={560}
            placeholder={<LoadingState label="Carregando gráficos…" style={{ minHeight: 560 }} />}
          >
          <FluxoCard
            m={m}
            aberto={v.graficoAberto}
            onAbertoChange={v.setGraficoAberto}
            janelaTitulo={v.janelaTitulo}
            periodoAtivo={v.periodoAtivo}
            fJanela={v.fJanela}
            onJanela={(janela) => v.setFiltro({ janela })}
            // Clique numa coluna: bucket de 1 dia (30d/90d) vira `data`; bucket
            // agrupado (semana/mês) vira intervalo [ini,fim].
            onBucket={(item) => item.ini === item.fim ? v.setDia(item.dia) : v.setPeriodo(item.ini, item.fim)}
            onData={(data) => v.setDia(data)}
            onLimparPeriodo={() => v.setFiltro({ data: '', inicio: '', fim: '' })}
          />

          {/* Médias do período da JANELA selecionada. Só no modo geral; ao
              analisar um período específico não se aplicam (são agregados). */}
          {!v.periodoAtivo && m.media_janela && (
            <div className="chart-reveal" style={{ marginBottom: 16 }}>
              <MediasJanelaCard media={m.media_janela} janelaTitulo={v.janelaTitulo} />
            </div>
          )}

          {/* Permanência (donut) + Internados por hospital + por estado. */}
          <div style={{ display: 'grid', gridTemplateColumns: v.porEstado ? '320px minmax(0,1.7fr) minmax(0,1fr)' : '320px 1fr', gap: 16, marginBottom: 16 }}>
            <div className="chart-card">
              <div className="chart-title">Permanência por período</div>
              <div className="chart-hint">Clique numa faixa para listar os internados dela abaixo</div>
              <div style={{ height: 300 }}>
                <FaixasDonut m={m} onFaixa={(f) => v.toggleFaixa(f)} />
              </div>
            </div>
            <div className="chart-card">
              <div className="chart-title">
                Internados por hospital{v.nomeOpFiltrada && <span style={{ color: 'var(--muted)', fontWeight: 500 }}> · {v.nomeOpFiltrada}</span>}
              </div>
              <div className="chart-hint">
                {v.nomeOpFiltrada
                  ? `Principais hospitais de ${v.nomeOpFiltrada} · clique numa barra para filtrar`
                  : 'Clique numa barra para filtrar; clique de novo para desfazer'}
              </div>
              <div style={{ height: 460 }}>
                <HospBar m={m} selKey={v.fHospital} onHosp={(key) => v.setFiltro({ hospital: key === v.fHospital ? '' : key })} />
              </div>
            </div>
            {v.porEstado && (
              <div className="chart-card">
                <div className="chart-title">Internados por estado</div>
                <div className="chart-hint">Clique numa barra para filtrar</div>
                <div style={{ height: 460 }}>
                  <EstadoBar estados={v.porEstado} selUf={v.fEstado} onEstado={(uf) => v.setFiltro({ estado: uf === v.fEstado ? '' : uf })} />
                </div>
              </div>
            )}
          </div>

          {/* Longa permanência por hospital, logo abaixo de "Internados por hospital"
              (29/12/2026). Some com o servidor antigo, que não manda a contagem. */}
          {m.por_hospital.some((h) => h.longa_30 !== undefined) && (
            <div className="chart-card" style={{ marginBottom: 16 }}>
              <div className="chart-title">
                Distribuição de Longa Permanência{v.nomeOpFiltrada && <span style={{ color: 'var(--muted)', fontWeight: 500 }}> · {v.nomeOpFiltrada}</span>}
              </div>
              <div className="chart-hint">Internados há 30 dias ou mais, por hospital · clique numa barra para filtrar</div>
              {longa.length === 0 ? <div className="empty-state">Nenhum internado há 30 dias ou mais</div> : (
                <div style={{ height: Math.max(110, 40 + longa.length * 22) }}>
                  <LongaPermanenciaBar hosps={longa} selKey={v.fHospital} onHosp={(key) => v.setFiltro({ hospital: key === v.fHospital ? '' : key })} />
                </div>
              )}
            </div>
          )}

          {/* Eventos adversos por hospital, pelo resultado da negociação (29/12/2026). Some
              com o servidor antigo, que não manda a contagem. */}
          {eventos && (
            <div className="chart-card" style={{ marginBottom: 16 }}>
              <div className="chart-title">
                Distribuição de Eventos Adversos{v.nomeOpFiltrada && <span style={{ color: 'var(--muted)', fontWeight: 500 }}> · {v.nomeOpFiltrada}</span>}
              </div>
              <div className="chart-hint">
                Pacientes com evento adverso, internados ou de alta{v.periodoAtivo ? ', que passaram pelo período' : ''} · clique numa barra para filtrar
              </div>
              {eventos.length === 0 ? <div className="empty-state">Nenhum paciente com evento adverso</div> : (
                <div style={{ height: Math.max(130, 76 + eventos.length * 24) }}>
                  <EventosAdversosBar hosps={eventos} onHosp={(key) => v.setFiltro({ hospital: key === v.fHospital ? '' : key })} />
                </div>
              )}
            </div>
          )}

          {/* Rede em atividade por operadora. Só com mais de uma operadora: um
              ranking de um item não compara nada, e a tela já diz de quem é o
              recorte no cabeçalho. */}
          {(m.por_operadora || []).filter((o) => (o.hospitais ?? 0) > 0).length > 1 && (
            <div className="chart-card" style={{ marginBottom: 16 }}>
              <div className="chart-title">Hospitais por operadora</div>
              <div className="chart-hint">
                Unidades distintas com movimento no período. A rede vem do cadastro
                e dos censos recebidos · clique numa barra para filtrar
              </div>
              <div style={{ height: 300 }}>
                <OpHospBar
                  m={m}
                  selKey={v.fOperadora}
                  onOp={(key) => v.setFiltro({ operadora: key === v.fOperadora ? '' : key })}
                />
              </div>
            </div>
          )}

          {/* Lista de pacientes — pills de filtro JUNTO da tabela (evita "pulo"
              de scroll: nada de altura variável fica abaixo dos pills clicados). */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header">
              <div className="card-title">
                Pacientes {v.modoIntervalo ? `do período (${m.dia_label})` : v.diaHistorico ? `de ${m.dia_label}` : 'internados'}
                {v.nomeHospFiltrado && <span style={{ color: 'var(--muted)', fontWeight: 500 }}> · {v.nomeHospFiltrado}</span>}
                {v.lista.total !== undefined && <>{' · '}<span>{v.lista.total}</span></>}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className={`pill-faixa${v.faixa === '' ? ' active' : ''}`} onClick={() => v.toggleFaixa('')}>Todos</span>
                <span className={`pill-faixa${v.faixa === '0_9' ? ' active' : ''}`} onClick={() => v.toggleFaixa('0_9')}><span className="faixa-dot" style={{ background: COR.azul }} />Até 9d</span>
                <span className={`pill-faixa${v.faixa === '10_29' ? ' active' : ''}`} onClick={() => v.toggleFaixa('10_29')}><span className="faixa-dot" style={{ background: COR.laranja }} />10–29d</span>
                <span className={`pill-faixa${v.faixa === '30p' ? ' active' : ''}`} onClick={() => v.toggleFaixa('30p')}><span className="faixa-dot" style={{ background: COR.vermelho }} />30+d</span>
                <span className={`pill-faixa${v.faixa === 'altas' ? ' active' : ''}`} onClick={() => v.toggleFaixa('altas')}><span className="faixa-dot" style={{ background: COR.verde }} />Altas</span>
              </div>
            </div>
            {/* Situação (12/11/2026): prorrogados, negociação e desospitalização, com o
                total de cada um no período. Recorta a lista junto com a faixa. */}
            <div className="gestor-situacoes" role="group" aria-label="Situação">
              <span className="topbar-lbl">Situação</span>
              {SITUACOES.map((s) => (
                <span key={s.key} title={s.titulo}
                  className={`pill-faixa${v.situacao === s.key ? ' active' : ''}`}
                  onClick={() => v.toggleSituacao(s.key)}>
                  {s.label}
                  <span className="fw-6 mono">{v.contagensSituacao[s.key]}</span>
                </span>
              ))}
            </div>
            {/* Altas por motivo: é como o homecare (alta hospitalar) vira número. */}
            {v.faixa === 'altas' && (m.altas_por_motivo ?? []).length > 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '10px 16px', borderBottom: '1px solid var(--border)' }}>
                {(m.altas_por_motivo ?? []).map((a) => (
                  <span key={a.motivo} className="pill-faixa" style={{ cursor: 'default' }}>
                    <span className="truncate" style={{ maxWidth: 260 }} title={rotuloMotivoAlta(a.motivo) ?? undefined}>
                      {rotuloMotivoAlta(a.motivo) ?? 'Não informado'}
                    </span>
                    <span className="fw-6 mono">{a.total}</span>
                  </span>
                ))}
              </div>
            )}
            {!v.lista.pacientes ? (
              v.lista.erro ? <div className="empty-state t-danger">Erro ao carregar os pacientes.</div>
                : <LoadingState label="Carregando pacientes…" style={{ minHeight: 480 }} />
            ) : (
            <TabelaPacientes pacientes={v.lista.pacientes} total={v.lista.total} onVerMais={v.lista.verMais} chegando={v.lista.chegando}
              onSelecionar={setDrawerId} onPrefetch={prefetchPaciente} vazio={v.situacao ? 'Nenhum paciente com esta situação' : v.modoIntervalo ? 'Nenhum paciente neste período' : v.diaHistorico ? 'Nenhum paciente neste dia' : 'Nenhum paciente internado'} />
            )}
          </div>

          </Deferred>
        </div>
      )}

      {drawerId != null && (
        <PacienteDrawer
          internacaoId={drawerId}
          onClose={() => setDrawerId(null)}
          onSaved={(msg) => { setDrawerId(null); setToast(msg) }}
        />
      )}
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </>
  )
}
