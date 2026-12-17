import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { usePageHeader } from '../components/PageHeader'
import PacienteDrawer from '../components/PacienteDrawer'
import AddPacienteModal from '../components/dashboard/AddPacienteModal'
import { useAuth } from '../auth/AuthContext'
import { ehSomenteLeitura, podeVer } from '../auth/permissions'
import ExportarModal from '../components/dashboard/ExportarModal'
import StatusAtualizacao from '../components/dashboard/StatusAtualizacao'
import CampoDataFiltro from '../components/dashboard/CampoDataFiltro'
import { FiltrosDaLista } from '../components/dashboard/FiltrosDaLista'
import Toast from '../components/Toast'
import { Spinner, Skeleton, opInitial } from '../components/ui'
import { Deferred } from '../components/Deferred'
import InternadosTable from '../components/internados/InternadosTable'
import HospitalDetalhesModal from '../components/HospitalDetalhesModal'
import { TabelaSkeleton } from '../components/internados/DashboardSkeleton'
import { useDashboard, useDashboardOverview, useAtualizarVisaoGeral, useIdsDaLista } from '../hooks/useDashboard'
import { useDebounce } from '../hooks/useCid'
import { usePrefetchInternacao } from '../hooks/useInternacao'
import { useIsFetching } from '@tanstack/react-query'
import { queryRoots } from '../lib/queryKeys'
import { AUTO_REFRESH_MS } from '../lib/autoRefresh'
import {
  NOME_TODAS, OPERADORA_TODAS, PACIENTES_POR_PAGINA, type EscopoPacientes,
} from '../services/dashboard.service'
import { dataBR, hojeISO } from '../lib/datas'
import { SEM_ESCOLHAS, type FiltrosLista, type OrdemLista } from '../lib/listaPainel'
import type {
  DashboardOverview, DashboardOverviewOperadora, DashboardStats, Hospital, Internacao,
} from '../types/api'

// Campos do stats que fazem sentido SOMADOS entre operadoras (os KPIs do topo).
// Limites de permanência etc. dependem das regras de cada operadora e ficam de fora.
const STATS_SOMAVEIS = [
  'total_internados', 'sem_relatorio', 'relatorio_vencido', 'proximo_vencer',
  'relatorio_em_dia', 'em_monitoramento', 'longa_10', 'longa_30',
] as const

// Panorama CONSOLIDADO (todas as operadoras do escopo) derivado do overview, sem
// round-trip extra: soma os KPIs e concatena os hospitais etiquetados pela
// operadora. Sai no MESMO formato de uma operadora, para a tela ter um só caminho.
function consolidarOverview(overview: DashboardOverview | undefined): DashboardOverviewOperadora | undefined {
  if (!overview) return undefined
  const stats: DashboardStats = { hoje_efetivo: overview.hoje_efetivo }
  for (const campo of STATS_SOMAVEIS) stats[campo] = 0
  const hospitais: Hospital[] = []
  // `lista` já vem recortada ao escopo do usuário e na ordem do cadastro.
  for (const { key } of overview.lista) {
    const op = overview.operadoras[key]
    if (!op) continue
    for (const campo of STATS_SOMAVEIS) {
      stats[campo] = Number(stats[campo] || 0) + Number(op.stats[campo] || 0)
    }
    for (const h of op.hospitais) {
      hospitais.push({ ...h, operadora_key: key, operadora_nome: op.op_nome })
    }
  }
  return { operadora: '', op_nome: NOME_TODAS, stats, hospitais }
}

// Fallbacks ESTÁVEIS para quando nem panorama nem detalhe chegaram: um `[]`
// literal no render seria um array novo a cada passagem e invalidaria os useMemo.
const SEM_HOSPITAIS: Hospital[] = []
const SEM_INTERNACOES: Internacao[] = []
const POR_PAGINA = PACIENTES_POR_PAGINA

// Filtros do servidor que não são cards do topo (os cards dão o próprio
// rótulo): o chip "Altas" e os que só chegam por URL antiga.
const ROTULO_FILTRO: Record<string, string> = {
  altas: 'Altas',
  monitoramento: 'Em monitoramento',
  longa_10: 'Longa 10d+',
  longa_30: 'Longa 30d+',
}

// Ícone do avatar no modo consolidado (mesma grade da "Visão Geral" na sidebar).
const IconTodas = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>
)

export default function Dashboard() {
  const [params, setParams] = useSearchParams()
  // Operadora aberta. VAZIA = visão CONSOLIDADA (todas as operadoras do escopo) —
  // é o estado inicial da Visão Geral. Nada fixa uma operadora na URL por conta
  // própria: só o usuário (seletor/sidebar) recorta para uma operadora.
  const operadora = params.get('operadora') || ''
  const todas = !operadora
  const filtro = params.get('filtro') || 'todos'
  // Filtro "Altas": a lista deixa de ser os internados ativos e passa a ser quem
  // JA recebeu alta (o backend troca a base de `ativos` para `altas`). A busca
  // tambem alcanca quem teve alta, a partir de 3 letras.
  const vendoAltas = filtro === 'altas'
  const hospital = params.get('hospital') || ''
  // Período (AAAA-MM-DD, vazio = sem limite). Recorta a lista pela data de
  // internação, ou pela data de alta no modo "Altas". Fica na URL para sobreviver
  // ao F5 e poder ser compartilhado, como operadora/hospital.
  const dataDe = params.get('de') || ''
  const dataAte = params.get('ate') || ''
  // Filtro "Todos os pacientes" (09/11/2026): o técnico vê a lista da rede
  // inteira, não só a da área dele. Fica na URL como os outros recortes. Só a
  // lista abre: tarefas e ações seguem pela área (ver `get_visao_pacientes`).
  const verTodos = params.get('escopo') === 'todos'
  const escopo: EscopoPacientes = verTodos ? 'todos' : ''

  // Filtros da barra: quem recorta a lista é o servidor (17/12/2026).
  const [busca, setBusca] = useState('')
  // A procura sai quando a pessoa para de digitar, e não a cada tecla.
  const buscaPedida = useDebounce(busca.trim(), 300)
  // Campos de filtro (FiltrosDaLista). Evento adverso e prorrogação pausada não
  // dependem da situação da internação: a lista traz internados e altas, e o que
  // separa é a negociação (desmarcada, as em aberto; marcada, as finalizadas).
  const [escolhas, setEscolhas] = useState(SEM_ESCOLHAS)
  const { uti: utiOn, pausadas: pausadaOn, evento: eventoOn, aprovacao: aprovacaoOn, diasMin: permanencia, negociacaoFim } = escolhas
  // Prorrogação em curso é só de internado: na lista de altas não recorta.
  const soProrrogados = escolhas.prorrogados && !vendoAltas
  const porOcorrencia = pausadaOn || eventoOn
  // Ordenação da lista: '' (padrão do backend), 'sem_rel' (mais dias sem relatório
  // primeiro) ou 'dias' (mais dias internado primeiro). Ajuda a priorizar.
  const [ordenar, setOrdenar] = useState<OrdemLista>('')
  const [drawerId, setDrawerId] = useState<number | null>(null)
  // Hospital cuja ficha está aberta (clique no nome, na coluna Hospital).
  const [hospitalFicha, setHospitalFicha] = useState<{ key: string; nome: string } | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  // Perfil de observação (analista interno): sem ações que alteram dados.
  const { role } = useAuth()
  const navigate = useNavigate()
  const somenteLeitura = ehSomenteLeitura(role)
  const [exportOpen, setExportOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const prefetchPaciente = usePrefetchInternacao()

  // Panorama de TODAS as operadoras (recortado ao escopo do usuário) num disparo:
  // alimenta KPIs, hospitais e o seletor sem um round-trip por operadora.
  const {
    data: overview, dataUpdatedAt: overviewAtualizadoEm, isPlaceholderData: overviewDeOutraVisao,
  } = useDashboardOverview(escopo)
  const operadorasLista = useMemo(() => overview?.lista ?? [], [overview])
  // O backend diz quem tem o filtro: técnico e coordenador técnico COM área
  // (sem área a pessoa já vê a rede inteira).
  const podeVerTodos = Boolean(overview?.visao?.pode_ver_todos)

  // A lista vem uma página por vez, já filtrada e na ordem pedida (17/12/2026).
  const filtros: FiltrosLista = {
    busca: buscaPedida, uti: utiOn, prorrogados: soProrrogados, pausadas: pausadaOn, evento: eventoOn,
    negociacao: !porOcorrencia ? '' : negociacaoFim ? 'finalizada' : 'aberta',
    aprovacao: aprovacaoOn, diasMin: permanencia, ordenar, de: dataDe, ate: dataAte,
  }
  const visao = { operadora, filtro, hospital, escopo, filtros }
  // A página vale para os filtros em que foi aberta: mudou um deles, a lista
  // volta para a primeira sem pedir antes a página velha.
  const chaveVisao = JSON.stringify(visao)
  const [paginaDaVisao, setPaginaDaVisao] = useState({ chave: chaveVisao, n: 1 })
  if (paginaDaVisao.chave !== chaveVisao) setPaginaDaVisao({ chave: chaveVisao, n: 1 })
  const pagina = paginaDaVisao.chave === chaveVisao ? paginaDaVisao.n : 1
  const irPara = (n: number) => setPaginaDaVisao({ chave: chaveVisao, n })

  const {
    data, isError, isPlaceholderData, isFetching: detalheFetching, dataUpdatedAt: detalheAtualizadoEm,
    refetch: tentarDeNovo,
  } = useDashboard({ ...visao, pagina })
  // Troca de operadora/filtro: com keepPreviousData, os dados ANTERIORES seguem
  // na tela enquanto o novo detalhe carrega (isPlaceholderData). Sem sinal visual,
  // a lista "troca do nada". `trocando` liga um overlay sutil sobre a tabela — o
  // conteúdo atual permanece legível, mas fica claro que há um fetch em curso.
  const trocando = isPlaceholderData && detalheFetching
  // O que muda é um filtro ou a página da mesma visão, e não a operadora.
  const mesmaVisao = data != null && data.filtro_atual === filtro
    && data.operadora === (operadora || OPERADORA_TODAS)

  // Panorama do que está aberto: a operadora do overview, ou o consolidado dele.
  const consolidado = useMemo(() => consolidarOverview(overview), [overview])
  const ovAtual = todas ? consolidado : overview?.operadoras[operadora]

  // "Atualizar" refaz a Visão Geral INTEIRA (detalhe + KPIs/overview + sidebar),
  // não só a lista — assim os cards do topo e o "N internados" não ficam parados.
  const atualizarTudo = useAtualizarVisaoGeral()
  // Além do botão, as queries revalidam sozinhas (polling + foco — lib/autoRefresh).
  // `sincronizando` = QUALQUER query da tela em voo (automática ou manual) e
  // alimenta o indicador discreto do topo. O botão só mostra "Atualizando…" no
  // clique manual (`atualizandoManual`) — se seguisse `sincronizando`, piscaria e
  // ficaria desabilitado a cada ciclo do polling.
  const fetchingDetalhe = useIsFetching({ queryKey: queryRoots.dashboard })
  const fetchingOverview = useIsFetching({ queryKey: queryRoots.dashboardOverview })
  const fetchingSidebar = useIsFetching({ queryKey: queryRoots.sidebar })
  const sincronizando = fetchingDetalhe + fetchingOverview + fetchingSidebar > 0
  const [atualizandoManual, setAtualizandoManual] = useState(false)
  async function atualizarManual() {
    setAtualizandoManual(true)
    try {
      await atualizarTudo()
    } finally {
      setAtualizandoManual(false)
    }
  }
  // Hora do dado mais recente em tela (panorama ou detalhe) — o que o indicador mostra.
  const atualizadoEm = Math.max(overviewAtualizadoEm, detalheAtualizadoEm)

  // Escopo de dados: `overview.lista` já vem recortado às operadoras que o
  // usuário pode ver. Operadora da URL fora do recorte (?operadora=X, inclusive
  // digitada à mão) → volta à visão consolidada (o backend também zera o payload).
  // Hospital fora do escopo da visão atual (?hospital=Y direto) → limpa o filtro
  // em vez de mostrar vazio sem explicação.
  useEffect(() => {
    // Espera o recorte chegar (e o do filtro atual, não o anterior que fica na
    // tela durante a troca) para não redirecionar cedo.
    if (!overview || overviewDeOutraVisao) return
    const next = new URLSearchParams(params)
    // ?escopo=todos de quem não tem o filtro (link copiado de um técnico, ou
    // backend antigo): volta para a área em vez de fingir que é a rede.
    if (verTodos && !overview.visao?.todos) {
      next.delete('escopo')
      setParams(next, { replace: true })
      return
    }
    if (operadora && !operadorasLista.some((o) => o.key === operadora)) {
      next.delete('operadora')
      next.delete('hospital')  // hospital da operadora antiga não vale no consolidado
      setParams(next, { replace: true })
      return
    }
    if (hospital && ovAtual && !ovAtual.hospitais.some((h) => h.key === hospital)) {
      next.delete('hospital')
      setParams(next, { replace: true })
    }
  }, [overview, overviewDeOutraVisao, verTodos, operadorasLista, operadora, hospital, ovAtual, params, setParams])

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  // Troca a operadora aberta ('' = consolidado). O hospital filtrado pertence à
  // visão anterior — some junto, para não ficar um recorte inválido na URL.
  function trocarOperadora(key: string) {
    const next = new URLSearchParams(params)
    if (key) next.set('operadora', key)
    else next.delete('operadora')
    next.delete('hospital')
    setParams(next)
  }

  // Minha área ↔ Todos os pacientes. Operadora e hospital ficam: voltando para
  // a área, o efeito acima limpa o que não for dela.
  function trocarEscopo(todos: boolean) {
    setParam('escopo', todos ? 'todos' : null)
  }

  function applyFilter(f: string) {
    const next = new URLSearchParams(params)
    next.set('filtro', filtro === f ? 'todos' : f)
    next.delete('hospital')
    setParams(next)
  }

  // Stats/hospitais/nome vêm do PANORAMA (instantâneo ao trocar de operadora);
  // se o overview ainda não chegou, cai no detalhe. A lista de internados é sempre
  // do detalhe (dado específico do que está aberto).
  const stats = ovAtual?.stats ?? data?.stats ?? {}
  const opNome = ovAtual?.op_nome ?? data?.op_nome ?? (todas ? NOME_TODAS : operadora)
  const hospitaisPanorama = ovAtual?.hospitais ?? data?.hospitais ?? SEM_HOSPITAIS
  const internacoes = data?.internacoes ?? SEM_INTERNACOES
  const totalLista = data?.total_lista ?? internacoes.length
  const totalVisao = data?.total_visao ?? Number(stats.total_internados || 0)
  // O panorama já chegou? Governa se KPIs/hospital mostram valor ou skeleton. O
  // servidor antigo também manda os números junto da lista.
  const temPanorama = Boolean(ovAtual || data?.stats)

  // No consolidado, os hospitais vão agrupados por operadora (<optgroup>) — o
  // seletor diz de quem é cada hospital. Numa operadora só, lista plana como antes.
  const gruposHospitais = useMemo(() => {
    if (!todas) return null
    const grupos = new Map<string, { nome: string; hospitais: Hospital[] }>()
    for (const h of hospitaisPanorama) {
      const k = h.operadora_key ?? ''
      const g = grupos.get(k) ?? { nome: h.operadora_nome || k || 'Outras', hospitais: [] }
      g.hospitais.push(h)
      grupos.set(k, g)
    }
    return [...grupos.values()]
  }, [todas, hospitaisPanorama])

  // Mapa operadora → hospitais (do panorama, já recortado ao escopo do usuário):
  // alimenta o fluxo operadora→hospital do modal "Adicionar paciente".
  const hospitaisPorOperadora = useMemo(() => {
    const m: Record<string, Hospital[]> = {}
    for (const [key, op] of Object.entries(overview?.operadoras ?? {})) {
      m[key] = op.hospitais
    }
    return m
  }, [overview])

  const totalPaginas = Math.max(1, Math.ceil(totalLista / POR_PAGINA))
  // A lista encolheu (alguém teve alta) e a página aberta deixou de existir.
  if (data && !isPlaceholderData && pagina > totalPaginas) irPara(totalPaginas)
  const paginaAtual = Math.min(pagina, totalPaginas)

  // A exportação com os filtros da tela leva a lista inteira, não só a página.
  const recortada = filtro !== 'todos' || Boolean(hospital) || busca.trim() !== '' || utiOn || soProrrogados
    || porOcorrencia || aprovacaoOn || permanencia != null || Boolean(dataDe || dataAte)
  const { data: idsDaLista, isError: idsFalharam } = useIdsDaLista(visao, exportOpen && recortada)
  useEffect(() => {
    if (!idsFalharam) return
    setExportOpen(false)
    setToast('Não foi possível carregar a lista. Tente de novo.')
  }, [idsFalharam])

  // Chave da lista em tela: muda quando um filtro, a ordem ou a página trocam as
  // linhas, e a tabela refaz a entrada delas (senão a lista muda "do nada"). A
  // busca fica de fora para não animar a cada tecla, e o polling também, porque
  // não mexe na chave. Num filtro do backend a chave só vira quando a lista nova
  // chega: enquanto `trocando`, a tela ainda mostra a anterior, esmaecida.
  const assinaturaLista = [operadora, filtro, hospital, escopo, dataDe, dataAte, utiOn, soProrrogados, pausadaOn, eventoOn, porOcorrencia && negociacaoFim, aprovacaoOn, permanencia, ordenar, paginaAtual].join('|')
  const [chaveLista, setChaveLista] = useState(assinaturaLista)
  if (!trocando && chaveLista !== assinaturaLista) setChaveLista(assinaturaLista)

  // Ao lado da contagem da tabela, só o que os campos de filtro não dizem por
  // inteiro: quais são as ocorrências e em que pé está a negociação.
  const naLista: string[] = []
  if (soProrrogados) naLista.push('Prorrogados')
  if (pausadaOn) naLista.push('Prorrogação pausada')
  if (eventoOn) naLista.push('Evento adverso')
  if (porOcorrencia) naLista.push(negociacaoFim ? 'Negociação finalizada' : 'Negociação em aberto')
  if (data?.com_altas && buscaPedida) naLista.push('Busca inclui altas')
  // A exportação diz todos os recortes ligados.
  const filtrosAtivos = [...naLista]
  if (utiOn) filtrosAtivos.push('UTI / CTI')
  if (aprovacaoOn) filtrosAtivos.push('Pendentes de aprovação')
  if (permanencia != null) filtrosAtivos.push(`Longa permanência ${permanencia}d+`)
  if (dataDe || dataAte) {
    filtrosAtivos.push(
      dataDe && dataAte ? `${dataBR(dataDe)} a ${dataBR(dataAte)}`
        : dataDe ? `Desde ${dataBR(dataDe)}` : `Até ${dataBR(dataAte)}`,
    )
  }

  const kpis: Array<[string, number, string, string, string]> = [
    ['sem_relatorio', Number(stats.sem_relatorio || 0), 'danger', 'Sem Relatório', 'nunca registrado'],
    ['vencido', Number(stats.relatorio_vencido || 0), 'warning', 'Atrasado', 'passou da janela'],
    ['proximo', Number(stats.proximo_vencer || 0), 'caution', 'Próx. Vencer', 'vence em 1–3 dias'],
    ['em_dia', Number(stats.relatorio_em_dia || 0), 'success', 'Em Dia', 'sem relatório devido'],
    ['todos', Number(stats.total_internados || 0), 'neutral', 'Total Ativos', `${stats.em_monitoramento || 0} em monitoramento`],
  ]

  // Tudo que recorta a lista, para a exportação (21/10/2026: "deve exportar com
  // base nos filtros"): os filtros do servidor (card de status, hospital) e os
  // da tela, inclusive a busca. A operadora fica de fora: ela é uma opção
  // própria do modal. A ordenação também, porque não tira ninguém da lista.
  const filtrosExportacao = [
    ...(filtro !== 'todos' ? [kpis.find(([k]) => k === filtro)?.[3] ?? ROTULO_FILTRO[filtro] ?? filtro] : []),
    ...(hospital ? [`Hospital: ${hospitaisPanorama.find((h) => h.key === hospital)?.nome ?? hospital}`] : []),
    ...(busca.trim() ? [`Busca: “${busca.trim()}”`] : []),
    ...filtrosAtivos,
  ]

  const actions = (
    <div className="row" style={{ gap: 12 }}>
      <StatusAtualizacao
        atualizadoEm={atualizadoEm}
        sincronizando={sincronizando}
        intervaloMs={AUTO_REFRESH_MS}
      />
      <button className="btn btn-outline btn-sm" onClick={atualizarManual} disabled={atualizandoManual}>
        {atualizandoManual && <Spinner size={13} />}
        {atualizandoManual ? 'Atualizando…' : 'Atualizar'}
      </button>
    </div>
  )

  usePageHeader({
    title: 'Painel Operacional',
    actions,
  })

  // Uma opção do seletor de hospital (plana ou dentro de um <optgroup>).
  const opcaoHospital = (h: Hospital) => (
    <option key={h.key} value={h.key}>
      {h.nome}
      {h.internados ? `, ${h.internados} internado${h.internados !== 1 ? 's' : ''}` : ''}
      {h.urgente ? ` · ${h.urgente} alerta${h.urgente !== 1 ? 's' : ''}` : ''}
    </option>
  )

  return (
    <>
      {/* Seletor de operadora — 1ª opção é o consolidado (todas as operadoras). */}
      <div className="row" style={{ gap: 10, marginBottom: 4, flexWrap: 'wrap' }}>
        <span className={`op-av ${todas ? 'todas' : operadora}`} style={{ width: 26, height: 26, borderRadius: 7, fontSize: 10 }}>
          {todas ? <IconTodas /> : opInitial(operadora)}
        </span>
        <select
          className="bm-input bm-select"
          style={{ width: 'auto', minWidth: 220 }}
          value={operadora}
          onChange={(e) => trocarOperadora(e.target.value)}
        >
          <option value="">{NOME_TODAS}</option>
          {/* Operadora da URL ainda fora da lista (overview não chegou): mantém o
              value válido no <select> até o recorte resolver. */}
          {operadora && !operadorasLista.some((o) => o.key === operadora) && (
            <option value={operadora}>{opNome}</option>
          )}
          {operadorasLista.map((op) => (
            <option key={op.key} value={op.key}>{op.nome}</option>
          ))}
        </select>
        {!todas && (
          <button className="btn btn-ghost btn-sm" style={{ color: 'var(--muted)' }} onClick={() => trocarOperadora('')}>
            Ver todas as operadoras
          </button>
        )}
        {podeVerTodos && (
          <div className="ops-seg" role="group" aria-label="Quais pacientes mostrar" style={{ marginLeft: 'auto' }}>
            <button
              type="button"
              className={`ops-seg-btn${!verTodos ? ' active' : ''}`}
              aria-pressed={!verTodos}
              onClick={() => trocarEscopo(false)}
              title="Só os pacientes dos hospitais da sua área"
            >
              Minha área
            </button>
            <button
              type="button"
              className={`ops-seg-btn${verTodos ? ' active' : ''}`}
              aria-pressed={verTodos}
              onClick={() => trocarEscopo(true)}
              title="Os pacientes de todos os hospitais. Os de fora da sua área abrem só para leitura."
            >
              Todos os pacientes
            </button>
          </div>
        )}
      </div>
      {verTodos && podeVerTodos && (
        <div style={{ fontSize: 'var(--t-sm)', color: 'var(--muted)', margin: '6px 0 2px' }}>
          Mostrando os pacientes de todos os hospitais. Os de fora da sua área vêm marcados e abrem
          só para leitura; suas tarefas continuam sendo as da sua área.
        </div>
      )}

      {/* Carregamento COESO: a tela renderiza o layout inteiro desde o 1º paint.
          Cada bloco mostra seu próprio skeleton até o dado dele chegar — sem
          spinner de tela cheia no meio nem corpo em branco. Só o erro real
          (sem nenhum dado para exibir) troca o layout por uma mensagem. */}
      {isError && !ovAtual && !data ? (
        <div className="empty-state t-danger">Erro ao carregar o painel.</div>
      ) : (
        <>
          {/* KPIs — valores viram skeleton enquanto o panorama não chegou. */}
          <div className="section-label">Controle de Relatórios de Auditoria</div>
          <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(5,1fr)' }}>
            {kpis.map(([fkey, val, cls, lbl, meta]) => (
              <div
                key={fkey}
                className={`kpi ${cls}${temPanorama ? ' kpi-clickable' : ''}${filtro === fkey ? ' active-filter' : ''}`}
                onClick={temPanorama ? () => applyFilter(fkey) : undefined}
                aria-busy={!temPanorama}
              >
                <div className="kpi-bar" />
                <div className="kpi-label">{lbl}</div>
                {temPanorama ? (
                  <div className="kpi-value">{val}</div>
                ) : (
                  <div className="kpi-value"><Skeleton w={44} h={26} /></div>
                )}
                {temPanorama ? (
                  <div className="kpi-meta">{meta}</div>
                ) : (
                  <div className="kpi-meta"><Skeleton w={90} h={10} /></div>
                )}
              </div>
            ))}
          </div>

          {/* Seletor de hospital */}
          <div className="section-label" style={{ marginTop: 18 }}>
            {temPanorama
              ? `Hospital: ${hospitaisPanorama.length} unidades cadastradas${todas && operadorasLista.length > 0 ? ` em ${operadorasLista.length} operadoras` : ''}`
              : 'Hospital'}
          </div>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', minWidth: 280, maxWidth: 420, flex: 1 }}>
              <select
                className="bm-input bm-select"
                value={hospital}
                onChange={(e) => setParam('hospital', e.target.value || null)}
                disabled={!temPanorama}
              >
                <option value="">
                  {temPanorama ? `Todos os hospitais (${stats.total_internados || 0} internados)` : 'Carregando hospitais…'}
                </option>
                {gruposHospitais
                  ? gruposHospitais.map((g) => (
                      <optgroup key={g.nome} label={g.nome}>{g.hospitais.map(opcaoHospital)}</optgroup>
                    ))
                  : hospitaisPanorama.map(opcaoHospital)}
              </select>
            </div>
            {hospital && (
              <button className="btn btn-ghost btn-sm" style={{ color: 'var(--muted)' }} onClick={() => setParam('hospital', null)}>
                Limpar filtro
              </button>
            )}
            {/* Período: De / Até sobre a data de internação (ou de alta no modo
                "Altas"). Cada ponta limita a outra para o intervalo nunca inverter. */}
            <div className="row" style={{ gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 'var(--t-sm)', color: 'var(--muted)' }}>
                {vendoAltas ? 'Alta de' : 'Internação de'}
              </span>
              <CampoDataFiltro
                valor={dataDe}
                max={dataAte || hojeISO()}
                onChange={(v) => setParam('de', v || null)}
                ariaLabel={vendoAltas ? 'Alta a partir de' : 'Internação a partir de'}
              />
              <span style={{ fontSize: 'var(--t-sm)', color: 'var(--muted)' }}>até</span>
              <CampoDataFiltro
                valor={dataAte}
                min={dataDe || undefined}
                max={hojeISO()}
                onChange={(v) => setParam('ate', v || null)}
                ariaLabel={vendoAltas ? 'Alta até' : 'Internação até'}
              />
              {(dataDe || dataAte) && (
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--muted)' }}
                  onClick={() => {
                    const next = new URLSearchParams(params)
                    next.delete('de'); next.delete('ate')
                    setParams(next)
                  }}
                >
                  Limpar datas
                </button>
              )}
            </div>
          </div>

          {/* Os status (Sem relatório, Atrasado…) são os cards do topo; aqui ficam os
              outros recortes, a ordem e a busca. */}
          <FiltrosDaLista
            escolhas={escolhas}
            onMudar={setEscolhas}
            altas={vendoAltas}
            onAltas={() => applyFilter('altas')}
            ordenar={ordenar}
            onOrdenar={setOrdenar}
            busca={busca}
            onBusca={setBusca}
          />

          {/* Tabela — bloco pesado adiado para depois do primeiro paint dos KPIs
              e filtros. Enquanto o detalhe (data) não chegou, mostra um skeleton
              de tabela com a MESMA moldura (card + linhas) do conteúdo real, para
              não haver salto de layout nem um segundo spinner. */}
          {data ? (
            <Deferred
              delaySteps={2}
              minHeight={360}
              placeholder={<TabelaSkeleton />}
            >
              {/* Wrapper com overlay de troca: durante a troca de operadora/filtro,
                  os dados anteriores seguem visíveis (esmaecidos) sob um overlay
                  com spinner, em vez de trocarem "do nada". */}
              <div style={{ position: 'relative' }} aria-busy={trocando}>
                <div style={trocando ? { opacity: 0.45, transition: 'opacity .15s', pointerEvents: 'none' } : undefined}>
                  <InternadosTable
                    paginados={internacoes}
                    totalVisiveis={totalLista}
                    totalVisao={totalVisao}
                    paginaAtual={paginaAtual}
                    totalPaginas={totalPaginas}
                    porPagina={POR_PAGINA}
                    mostrarOperadora={todas}
                    vendoAltas={vendoAltas}
                    comAltas={porOcorrencia && filtro === 'todos'}
                    chaveLista={chaveLista}
                    filtrosAtivos={naLista}
                    // No filtro "Todos os pacientes" a lista é de consulta: o
                    // export seguiria recortado pela área (sairia menor que a
                    // tela) e adicionar paciente é ação, que segue pela área.
                    onExportar={verTodos ? undefined : () => setExportOpen(true)}
                    onAdicionarPaciente={somenteLeitura || verTodos ? undefined : () => setAddOpen(true)}
                    onSelecionar={setDrawerId}
                    onSelecionarHospital={setHospitalFicha}
                    onPrefetch={prefetchPaciente}
                    onPrev={() => irPara(Math.max(1, paginaAtual - 1))}
                    onNext={() => irPara(Math.min(totalPaginas, paginaAtual + 1))}
                  />
                </div>
                {trocando && (
                  <div
                    style={{
                      position: 'absolute', inset: 0, display: 'flex',
                      alignItems: 'flex-start', justifyContent: 'center',
                      paddingTop: 120, pointerEvents: 'none',
                    }}
                  >
                    <div
                      className="row"
                      style={{
                        gap: 10, alignItems: 'center', background: 'var(--surface)',
                        border: '1px solid var(--border)', borderRadius: 999,
                        padding: '8px 16px', boxShadow: '0 4px 16px rgba(6,46,92,.12)',
                        fontSize: 'var(--t-sm)', color: 'var(--muted)',
                      }}
                    >
                      <Spinner size={15} />
                      {mesmaVisao ? 'Carregando…'
                        : todas ? 'Carregando todas as operadoras…' : `Carregando ${opNome}…`}
                    </div>
                  </div>
                )}
              </div>
            </Deferred>
          ) : isError ? (
            <div className="empty-state">
              Não foi possível carregar a lista.{' '}
              <button className="btn btn-outline btn-sm" onClick={() => void tentarDeNovo()}>Tentar de novo</button>
            </div>
          ) : (
            <TabelaSkeleton />
          )}
        </>
      )}

      {hospitalFicha && (
        <HospitalDetalhesModal
          hospital={hospitalFicha}
          onClose={() => setHospitalFicha(null)}
          // O atalho para a ficha editável só aparece para quem tem a tela:
          // os papéis operacionais deste painel não veem Configurações.
          onAbrirCadastro={
            podeVer(role, 'configuracoes')
              ? (key) => { setHospitalFicha(null); navigate(`/configuracoes?hospital=${encodeURIComponent(key)}`) }
              : undefined
          }
        />
      )}

      {drawerId != null && (
        <PacienteDrawer
          internacaoId={drawerId}
          onClose={() => setDrawerId(null)}
          onSaved={(msg) => {
            setDrawerId(null)
            setToast(msg)
            // Salvar um relatório muda também os KPIs e as contagens da sidebar,
            // não só a lista — atualiza a Visão Geral inteira.
            atualizarTudo()
          }}
        />
      )}
      {addOpen && (
        <AddPacienteModal
          operadoras={operadorasLista}
          hospitaisPorOperadora={hospitaisPorOperadora}
          operadoraInicial={operadora || undefined}
          hospitalInicial={hospital || undefined}
          onClose={() => setAddOpen(false)}
          onDone={(msg) => { setAddOpen(false); setToast(msg) }}
          onError={(msg) => setToast(msg)}
        />
      )}
      {exportOpen && (
        <ExportarModal
          operadora={operadora}
          operadoraNome={opNome}
          somenteTodas={todas}
          filtrado={recortada
            ? { internacoes: idsDaLista ?? [], filtros: filtrosExportacao, carregando: !idsDaLista }
            : null}
          onClose={() => setExportOpen(false)}
          onError={(msg) => setToast(msg)}
        />
      )}
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </>
  )
}
