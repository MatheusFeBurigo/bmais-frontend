// Tela de detalhe (ficha completa) de uma internação: reproduz a página
// /paciente/{id} do app legado (bmais-auditoria). Aberta a partir do botão
// "Detalhes" no PacienteDrawer.
//
// Orquestrador: busca os dados, decide permissões e compõe os cards de
// components/paciente/. Regras de exibição e de edição moram lá.
import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { usePageHeader } from '../components/PageHeader'
import { StatusBadge } from '../components/StatusBadge'
import Toast from '../components/Toast'
import { ConfirmarModal } from '../components/ConfirmarModal'
import { LoadingState } from '../components/ui'
import HospitalDetalhesModal from '../components/HospitalDetalhesModal'
import { alertaStyles } from '../components/Alerta'
import { AcaoAlta } from '../components/paciente/AcaoAlta'
import { quandoSolicitada, resumoHomecare } from '../lib/altaHomecare'
import { AcaoPausarProrrogacao } from '../components/paciente/AcaoPausarProrrogacao'
import { AlertaCamposFaltantes } from '../components/paciente/AlertaCamposFaltantes'
import { AvisoForaDaArea } from '../components/paciente/AvisoForaDaArea'
import { useLiberacaoRelatorio } from '../hooks/useAutorizacoes'
import { AlertaInternacaoMaisRecente, AlertaSugestoesPessoa } from '../components/paciente/AlertasPessoa'
import { CardCids } from '../components/paciente/CardCids'
import { CardDadosPaciente } from '../components/paciente/CardDadosPaciente'
import { CardNegociacao } from '../components/paciente/CardNegociacao'
import { CardRelatorios } from '../components/paciente/CardRelatorios'
import { ComentarioModal } from '../components/paciente/ComentarioModal'
import { ExcluirRegistroModal, type RegistroExcluir } from '../components/paciente/ExcluirRegistroModal'
import { CorrigirRelatorio } from '../components/paciente/relatorio/CorrigirRelatorio'
import { FichaRelatorio, type AlvoRelatorio } from '../components/paciente/relatorio/FichaRelatorio'
import { KpisPaciente } from '../components/paciente/KpisPaciente'
import { SubtituloPaciente } from '../components/paciente/SubtituloPaciente'
import { useEdicaoFicha } from '../components/paciente/useEdicaoFicha'
import { TimelineEventos } from '../components/timeline/TimelineEventos'
import { useDesvincularPessoa, useInternacaoDados, useInternacaoRelatorios, useInternacaoTimeline } from '../hooks/useInternacao'
import { useEquipe } from '../hooks/useEquipe'
import { useAuth } from '../auth/AuthContext'
import { podeExecutar, podeVer, podeVerFichaPaciente } from '../auth/permissions'
import { identificacaoPaciente } from '../lib/texto'
import { dataBR } from '../lib/datas'
import { camposIncompletos, type CampoFicha } from '../lib/fichaIncompleta'
import type { InternacaoDados, RelatorioItem } from '../types/api'

// O último card da coluna esquerda ocupa a altura que sobrar quando a coluna da
// direita é a mais alta. É o de CIDs, ou o de dados quando o de CIDs não aparece.
const colunaStyles = `.ficha-col>.card:last-child{flex:1}`

/** " desde DD/MM/AAAA" da pausa em curso (03/12/2026); vazio sem a data. */
function desdeDaPausa(d: InternacaoDados): string {
  const p = (d.prorrogacao_pausas ?? []).find((x) => !x.fim)
  return p ? ` desde ${dataBR(p.inicio)}` : ''
}

/** "03/12/2026 a 05/12/2026, 08/12/2026 a 09/12/2026": as pausas já encerradas. */
function pausasEncerradas(d: InternacaoDados): string {
  return (d.prorrogacao_pausas ?? []).filter((x) => x.fim)
    .map((x) => x.inicio === x.fim ? dataBR(x.inicio) : `${dataBR(x.inicio)} a ${dataBR(x.fim)}`).join(', ')
}

export default function Paciente() {
  const { id } = useParams<{ id: string }>()
  const internacaoId = Number(id)
  const navigate = useNavigate()
  const { role, soAnota } = useAuth()

  const idInvalido = !id || Number.isNaN(internacaoId)
  const { data: d, isLoading, isError } = useInternacaoDados(internacaoId)
  // Paciente de fora da área de quem abriu (o filtro "Todos os pacientes" da
  // Visão Geral leva o técnico até ele): a ficha abre só para leitura, e as
  // ações seguem pela área. O servidor barra parte delas por conta própria.
  const foraDaArea = Boolean(d?.fora_da_area)
  // A exceção (09/11/2026, 0061): com o pedido aprovado em Aprovações, quem pediu
  // registra UM relatório deste paciente. O servidor confere a autorização.
  const { liberado: relatorioLiberado } = useLiberacaoRelatorio(internacaoId, foraDaArea)
  const timeline = useInternacaoTimeline(internacaoId)
  const relatorios = useInternacaoRelatorios(internacaoId)
  const { data: equipe } = useEquipe()
  const medicos = useMemo(
    () => (equipe?.medicos ?? []).filter((m) => Boolean(m.ativo)).map((m) => m.nome),
    [equipe],
  )
  const enfermeiros = useMemo(
    () => (equipe?.enfermeiros ?? []).filter((m) => Boolean(m.ativo)).map((m) => m.nome),
    [equipe],
  )

  const [toast, setToast] = useState<string | null>(null)
  // Ficha do relatório aberta pelo clique na timeline ou no card Relatórios, ou
  // já na chegada (`?relatorio=`): o card de aprovação de Tarefas traz o técnico
  // para cá com o relatório em análise aberto (13/10/2026).
  const [params, setParams] = useSearchParams()
  const [relatorioAberto, setRelatorioAberto] = useState<AlvoRelatorio | null>(() => {
    const rid = Number(params.get('relatorio'))
    return rid ? { relatorio_id: rid } : null
  })
  function fecharRelatorio() {
    setRelatorioAberto(null)
    if (params.has('relatorio')) {
      const p = new URLSearchParams(params)
      p.delete('relatorio')
      setParams(p, { replace: true })
    }
  }
  // Relatório pendente em correção por quem aprova: abre por cima da ficha dele.
  const [corrigindo, setCorrigindo] = useState<RelatorioItem | null>(null)
  // Decidido o relatório (aprovado ou recusado), fica na ficha do paciente, mesmo
  // quando veio do card de Tarefas (27/11/2026, pedido do usuário: "não devo
  // voltar para tarefas, devo entrar na ficha do paciente"); o Voltar do topo
  // leva de volta ao quadro.
  function relatorioDecidido(aviso: string) {
    setCorrigindo(null)
    fecharRelatorio()
    setToast(aviso)
  }
  // Ficha do hospital, aberta pelo nome no subtítulo da página.
  const [hospitalAberto, setHospitalAberto] = useState(false)
  // Comentário na timeline (22/12/2026): só a equipe interna lê.
  const [comentando, setComentando] = useState(false)
  const podeComentar = !foraDaArea && podeExecutar(role, 'registrarComentario')
  // Anotação ou relatório duplicado a excluir (29/12/2026): a janela pede o motivo.
  const [excluindo, setExcluindo] = useState<RegistroExcluir | null>(null)
  const edicao = useEdicaoFicha(internacaoId, d, { onSalvo: setToast })
  // Outra internação ligada a esta pessoa que alguém marcou "Não é este
  // paciente": a confirmação abre antes de desligar.
  const [desligar, setDesligar] = useState<number | null>(null)
  const desvincular = useDesvincularPessoa(internacaoId)
  const podeVincular = !foraDaArea && podeExecutar(role, 'vincularPessoa', soAnota)
  const hospitalDesligar = timeline.data?.eventos.find(
    (e) => e.internacao_id === desligar && e.outra_internacao)?.hospital_nome

  // Campos importantes que o censo não trouxe. O aviso é do DADO GRAVADO: enquanto
  // edita, cada campo some do destaque sozinho (ver `aindaFalta` em CampoFicha),
  // mas a lista do topo só muda depois de salvar, quando `d` volta do servidor.
  const faltantes = useMemo(() => (d ? camposIncompletos(d) : []), [d])
  const faltaCampo = useMemo(() => new Set<CampoFicha>(faltantes.map((f) => f.campo)), [faltantes])

  const sr = d?.status_relatorio || ''

  // Topbar da página: título com o nome + subtítulo com atendimento/hospital,
  // e ação "Voltar" à direita. Publicado no header persistente do AppLayout.
  usePageHeader(
    useMemo(
      () => ({
        title: (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
            {d ? identificacaoPaciente(d) : isLoading ? '—' : 'Paciente'}
            {sr && <StatusBadge sr={sr} emAprovacao={d?.relatorio_em_aprovacao} />}
          </span>
        ),
        subtitle: d ? (
          <>
            <SubtituloPaciente d={d} onAbrirHospital={() => setHospitalAberto(true)} />
            {d.dias != null && <> · {d.dias}d internado</>}
            {d.gatilho != null && <> (gatilho: {d.gatilho}d)</>}
            {d.prorrogacao_ate && (
              <> · <span style={{ color: d.prorrogacao_situacao === 'terminou' ? 'var(--danger)' : 'var(--info)', fontWeight: 600 }}>
                {d.prorrogacao_situacao === 'terminou' ? 'Prorrogação terminou em' : 'Prorrogado até'} {dataBR(d.prorrogacao_ate)}
                {d.prorrogacao_situacao === 'pausada' ? ` (pausada${desdeDaPausa(d)})` : ''}
              </span></>
            )}
            {/* Pausa marcada no relatório sem prorrogação em curso (03/12/2026). */}
            {!d.prorrogacao_ate && d.prorrogacao_pausada && (
              <> · <span style={{ color: 'var(--info)', fontWeight: 600 }}>Prorrogação pausada{desdeDaPausa(d)}</span></>
            )}
            {/* Períodos em que a prorrogação ficou pausada (03/12/2026): a equipe
                decide depois o que fazer com eles. A pausa em curso está acima. */}
            {pausasEncerradas(d) && (
              <> · <span style={{ color: 'var(--muted)', fontWeight: 600 }}>Pausada de {pausasEncerradas(d)}</span></>
            )}
            {/* Desospitalização (até 29/12/2026, home care): solicitada no relatório,
                como a prorrogação; o paciente segue internado. Vale a do relatório
                aprovado mais recente; o tipo e o motivo ficam no balão. */}
            {d.homecare && (
              <> · <span style={{ color: 'var(--success)', fontWeight: 600 }} title={resumoHomecare(d.homecare)}>
                Desospitalização {quandoSolicitada(d.homecare)}
              </span></>
            )}
          </>
        ) : undefined,
        actions: (
          <div style={{ display: 'flex', gap: 8 }}>
            {d && !foraDaArea && podeExecutar(role, 'controlarProrrogacao', soAnota) && <AcaoPausarProrrogacao d={d} onFeito={setToast} />}
            {d && !foraDaArea && podeExecutar(role, 'darAlta', soAnota) && <AcaoAlta d={d} onFeito={setToast} />}
            {/* Imprimir a internação (22/10/2026): dados do paciente e os
                relatórios, todos ou um. Funciona mesmo sem relatório. */}
            <button className="btn btn-outline btn-sm" style={{ gap: 6 }} disabled={!d}
                    onClick={() => d && navigate(`/paciente/${d.id}/imprimir`)}
                    title="Imprimir ou salvar em PDF os dados do paciente e os relatórios">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9V2h12v7" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><path d="M6 14h12v8H6z" /></svg>
              Imprimir / PDF
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => navigate(-1)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
              Voltar
            </button>
          </div>
        ),
      }),
      [d, sr, isLoading, navigate, role, soAnota, foraDaArea],
    ),
  )

  if (idInvalido) return <div className="empty-state">Paciente inválido.</div>
  if (isLoading) return <LoadingState />
  if (isError || !d) return <div className="empty-state">Não foi possível carregar os dados do paciente.</div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <style>{alertaStyles + colunaStyles}</style>
      <KpisPaciente d={d} />
      {foraDaArea && <AvisoForaDaArea internacaoId={internacaoId} hospitalNome={d.hospital_nome} naFicha />}
      {!edicao.editando && !foraDaArea && !soAnota && <AlertaCamposFaltantes faltantes={faltantes} />}
      <AlertaInternacaoMaisRecente recente={timeline.data?.internacao_mais_recente} />
      <AlertaSugestoesPessoa
        internacaoId={internacaoId}
        habilitado={podeVerFichaPaciente(role)}
        podeResponder={podeVincular}
        onFeito={setToast}
      />

      {/* Grid: dados e CIDs à esquerda, relatórios/timeline à direita.
          alignItems:stretch faz a coluna direita ter a mesma altura da coluna de
          dados; a Timeline preenche o espaço restante e rola por dentro. */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,2fr) minmax(280px,1fr)', gap: 16, alignItems: 'stretch' }}>
        <div className="ficha-col" style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          <CardDadosPaciente d={d} edicao={edicao} faltaCampo={faltaCampo} podeHomecare={podeExecutar(role, 'leitoHomecare', soAnota)}
                             podeEditar={!foraDaArea && !soAnota} />
          <CardCids
            internacaoId={internacaoId}
            sexoPaciente={d.sexo}
            podeEditar={!foraDaArea && podeExecutar(role, 'atribuirCid', soAnota)}
            onAlterado={setToast}
          />
        </div>

        {/* min-height:0 permite o card Timeline encolher e rolar por dentro em
            vez de esticar a coluna. */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0, minHeight: 0 }}>
          {/* Evento adverso e prorrogação pausada (17/12/2026): a negociação terminou? */}
          <CardNegociacao d={d} podeEditar={!foraDaArea && podeExecutar(role, 'controlarProrrogacao', soAnota)}
                          onAviso={setToast} />
          <CardRelatorios
            internacaoId={internacaoId}
            paciente={d}
            relatorios={relatorios.data?.relatorios}
            carregando={relatorios.isLoading}
            erro={relatorios.isError}
            podeRegistrar={(!foraDaArea || relatorioLiberado) && podeExecutar(role, 'registrarRelatorio', soAnota)}
            medicos={medicos}
            enfermeiros={enfermeiros}
            prorrogacao={{ ate: d?.prorrogacao_ate, acomodacao: d?.prorrogacao_acomodacao }}
            folhaRosa={{ acomodacao: d?.prorrogacao_acomodacao || d?.tipo_leito }}
            onRegistrado={(pendente) => setToast(pendente ? '✓ Relatório enviado para aprovação' : '✓ Relatório registrado')}
            onAviso={setToast}
            onAbrirRelatorio={(id) => setRelatorioAberto({ relatorio_id: id })}
            eventos={timeline.data?.eventos}
          />

          <div className="card" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <div className="card-header" style={{ flexShrink: 0 }}>
              <div className="card-title">Timeline</div>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                {(timeline.data?.internacoes ?? 1) > 1 && (
                  <span className="badge info">{timeline.data?.internacoes} internações</span>
                )}
                <span className="badge muted">{timeline.data?.eventos.length ?? 0}</span>
                {podeComentar && (
                  <button className="btn btn-outline btn-sm" style={{ gap: 6 }} onClick={() => setComentando(true)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
                    Registrar Anotação
                  </button>
                )}
              </span>
            </div>
            <div className="card-body" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
              <TimelineEventos
                eventos={timeline.data?.eventos}
                carregando={timeline.isLoading}
                erro={timeline.isError}
                className="tl tl-scroll"
                onDesvincular={podeVincular ? setDesligar : undefined}
                onAbrirRelatorio={(ev) => setRelatorioAberto({ relatorio_id: ev.relatorio_id, data: ev.data, autor: ev.autor })}
                onExcluirAnotacao={foraDaArea ? undefined : (eventoId) => setExcluindo({ tipo: 'anotacao', id: eventoId })}
              />
            </div>
          </div>
        </div>
      </div>

      {comentando && (
        <ComentarioModal internacaoId={internacaoId} onFechar={() => setComentando(false)}
                         onRegistrado={() => { setComentando(false); setToast('✓ Comentário registrado') }} />
      )}

      {hospitalAberto && d.hospital_key && (
        <HospitalDetalhesModal
          hospital={{ key: d.hospital_key, nome: d.hospital_nome || d.hospital_key }}
          onClose={() => setHospitalAberto(false)}
          // Mesma regra do painel: o atalho para a ficha editável só existe para
          // quem tem a tela de Configurações.
          onAbrirCadastro={
            podeVer(role, 'configuracoes')
              ? (key) => { setHospitalAberto(false); navigate(`/configuracoes?hospital=${encodeURIComponent(key)}`) }
              : undefined
          }
        />
      )}

      {desligar != null && (
        <ConfirmarModal
          titulo="Não é este paciente"
          confirmar="Tirar da ficha"
          perigo
          ocupado={desvincular.isPending}
          onCancelar={() => setDesligar(null)}
          onConfirmar={() => desvincular.mutate(desligar, {
            onSuccess: () => { setDesligar(null); setToast('✓ Internação tirada da ficha') },
            onError: (e) => { setDesligar(null); setToast(e instanceof Error ? e.message : 'Não foi possível tirar da ficha') },
          })}
        >
          A internação no <strong>{hospitalDesligar || 'outro hospital'}</strong> sai da timeline
          deste paciente e não volta a ser ligada a ele. Nada é apagado.
        </ConfirmarModal>
      )}

      {relatorioAberto && (
        <FichaRelatorio internacaoId={internacaoId} alvo={relatorioAberto}
                        onFechar={fecharRelatorio}
                        // Fora da área, a ficha do relatório abre sem aprovar
                        // nem corrigir: só leitura, como o resto da ficha.
                        acoes={foraDaArea ? undefined : {
                          nomePaciente: identificacaoPaciente(d), onDecidido: relatorioDecidido,
                          onCorrigir: setCorrigindo,
                          onExcluir: (r) => setExcluindo({
                            tipo: 'relatorio', id: r.id, valia: (r.aprovacao ?? 'aprovado') === 'aprovado',
                          }),
                        }} />
      )}
      {excluindo && (
        <ExcluirRegistroModal internacaoId={internacaoId} registro={excluindo}
                              onFechar={() => setExcluindo(null)}
                              onExcluido={() => {
                                setExcluindo(null)
                                if (excluindo.tipo === 'relatorio') fecharRelatorio()
                                setToast(excluindo.tipo === 'relatorio' ? '✓ Relatório excluído' : '✓ Anotação excluída')
                              }} />
      )}
      {corrigindo && (
        <CorrigirRelatorio internacaoId={internacaoId} relatorio={corrigindo} paciente={d}
                           medicos={medicos} enfermeiros={enfermeiros}
                           onFechar={() => setCorrigindo(null)}
                           onFeito={(aprovado) => {
                             if (aprovado) {
                               relatorioDecidido(`✓ Relatório de ${identificacaoPaciente(d)} corrigido e aprovado`)
                               return
                             }
                             // Só salvo: a ficha do relatório fica aberta, já
                             // com a correção, para aprovar agora ou depois.
                             setCorrigindo(null)
                             setToast(`✓ Correção salva. O relatório de ${identificacaoPaciente(d)} segue aguardando aprovação`)
                           }} />
      )}
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </div>
  )
}
