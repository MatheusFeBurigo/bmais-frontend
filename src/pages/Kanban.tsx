import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { KanbanTarefa } from '../types/api'
import { CARDS_POR_COLUNA, type CensoAlvo } from '../services/kanban.service'
import { usePageHeader } from '../components/PageHeader'
import { useAuth } from '../auth/AuthContext'
import { ehSomenteLeitura, podeExecutar, podeVer, podeVerFichaPaciente } from '../auth/permissions'
import { ACOES_NO_PAINEL } from '../lib/recursos'
import { LoadingState } from '../components/ui'
import PacienteDrawer from '../components/PacienteDrawer'
import Toast from '../components/Toast'
import {
  useAnotarCenso, useDesfazerAtualizado, useDesfazerCobranca, useKanban, useMarcarAtualizado,
  useMarcarCobrado,
} from '../hooks/useKanban'
import { useDebounce } from '../hooks/useCid'
import { usePrefetchInternacao } from '../hooks/useInternacao'
import { localStyles } from '../components/kanban/kanban.styles'
import { KanbanCard } from '../components/kanban/KanbanCard'
import { QuadroPendencias } from '../components/pendencias/QuadroPendencias'
import { useMinhasPendencias } from '../hooks/usePendencias'
import { QuadroAltoFluxo } from '../components/contas/QuadroAltoFluxo'
import { useAltoFluxo } from '../hooks/useContas'
import { KanbanFiltros } from '../components/kanban/KanbanFiltros'
import { ColunaInfo } from '../components/kanban/ColunaInfo'
import { VerMais } from '../components/kanban/VerMais'
import { QuadroAbas, type AbaQuadro } from '../components/kanban/BarraQuadro'
import CensoDrawer from '../components/kanban/CensoDrawer'
import { AnotacaoCensoModal } from '../components/kanban/AnotacaoCensoModal'
import {
  ACOES_CENSO, desfazerAtualizadoSucesso, type AcaoCenso, type ExecutarCenso,
} from '../components/kanban/acoesCenso'
import type { Recorte } from '../components/kanban/prioridade'
// Definição de cada coluna (rótulo, cor, descrição) vive em components/kanban/
// colunas.ts: a Volumetria reusa os mesmos textos para a quebra de demandas.
import {
  COLUNAS_ACOMPANHAMENTO, COLUNAS_CENSO, COLUNAS_PACIENTE, type ColunaKanban,
} from '../components/kanban/colunas'

// Colunas por PAPEL, seguindo quem faz o trabalho: o administrativo persegue o
// censo que não chegou; o técnico cuida dos pacientes (a fila, o que agendou e a
// análise). Quem supervisiona os dois (admin, analista, gestor) alterna entre os
// dois quadros por abas: lado a lado seriam 7 colunas, e nenhuma teria largura
// para ser lida. O backend monta o payload com as mesmas regras; aqui é só a
// ordem de exibição.
//
// A aprovação de relatório (01/10/2026) mora no MESMO quadro de pacientes, em
// colunas à direita da fila: o técnico aprova o que o administrativo enviou, e o
// administrativo (que só recebe essas colunas de paciente) acompanha o que mandou
// e corrige o que voltou. O quadro mostra só as colunas que o payload trouxe.
//
// A coluna "Em prorrogação" (01/10/2026) SAIU em 12/10/2026, a pedido do
// usuário: quem está prorrogado se acha pelo chip do Painel Operacional, e
// pausar/retomar ficou na ficha do paciente.
//
// A aba Acompanhamento (13/11/2026, pedido do usuário: colunas em vez de
// etiquetas) traz Prorrogação Pausada e Eventos Adversos (29/12/2026, no lugar de
// Negociação e Aguardando aceite) e Desospitalização solicitada (no lugar de
// Home care, chamado #34; Prorrogados saiu em
// 28/12/2026, a pedido da equipe). Fica numa aba e
// não ao lado da fila porque não é pendência: o paciente em dia aparece ali, e
// o que está sem relatório segue também na fila de Pacientes.
//
// A aba Pendências (27/10/2026) é a terceira: as pendências avulsas que o
// gestor e os coordenadores pedem, num quadro próprio (QuadroPendencias). Ela
// não vem do payload do quadro e não usa a barra de filtros dele.
//
// O Técnico 2 (Contas) tem outra demanda (29/12/2026, chamado #43): no lugar da aba
// Pacientes, a aba Contas traz as contas de alto fluxo dos hospitais dele
// (QuadroAltoFluxo). Só depois de a gestão definir o valor: sem ele não há conta a
// mostrar, e a aba Pacientes continua.
type Quadro = 'pacientes' | 'censos' | 'acompanhamento' | 'pendencias' | 'contas'
const QUADROS: readonly Quadro[] = ['pacientes', 'censos', 'acompanhamento', 'pendencias', 'contas']

// Colunas de censo que não são tarefa: o hospital está em dia. Ficam no quadro
// (é o retrato de quem mandou), mas não entram no "N tarefas pendentes".
// O Acompanhamento também não é tarefa: o paciente pode estar em dia.
const SEM_ACAO = new Set(['aguardando_censo', 'censos_processados',
  'prorrogacao_pausada', 'evento_adverso', 'homecare'])

// Um card de censo = hospital + operadora: é a chave da trava de clique.
const chaveCenso = (t: KanbanTarefa) => `${t.hospital_key}|${t.operadora_key ?? ''}`

const VAZIO: Record<string, string> = {
  aguardando_visita: ACOES_NO_PAINEL ? 'Nenhuma visita marcada. Abra um paciente para agendar.' : 'Nenhuma visita marcada.',
  visitas_atrasadas: 'Nenhuma visita atrasada. Tudo dentro do prazo.',
  censos_atrasados: 'Nenhum hospital atrasado.',
  aguardando_retorno: 'Nenhuma cobrança esperando resposta.',
  aguardando_censo: 'Nenhum hospital aguardando o censo de hoje.',
  censos_processados: 'Nenhum censo atualizado hoje ainda.',
  aguardando_aprovacao: 'Nenhum relatório aguardando aprovação.',
  prorrogacao_pausada: 'Nenhum paciente com a prorrogação pausada.',
  evento_adverso: 'Nenhum paciente com evento adverso.',
  homecare: 'Nenhum paciente com desospitalização solicitada.',
}


// A aba escolhida, se o papel a tem; senão a primeira do papel.
function quadro_(escolhido: Quadro | null, quadros: Quadro[]): Quadro {
  return escolhido && quadros.includes(escolhido) ? escolhido : quadros[0]
}

export default function Kanban() {
  // O quadro já vem recortado ao escopo de hospitais/operadoras do analista pelo
  // backend (get_hospitais_permitidos) — sem filtro manual na tela.
  // A busca de fundo (a cada 30 s, ao voltar à aba, depois de uma ação) é
  // silenciosa (27/11/2026): o quadro segue usável e o React Query troca só os
  // cards que mudaram, que andam de coluna sozinhos. Antes o quadro inteiro
  // ficava esmaecido enquanto o pedido estava no ar (2 a 9 s no QA, a cada 30 s).
  // Recorte da tela: busca + chips de prioridade + hospital + ordenação. Cada
  // coluna mostra os primeiros cards, então quem filtra é o servidor, que tem todos.
  const [recorte, setRecorte] = useState<Recorte>({
    busca: '', chips: [], hospital: '', ordem: 'prioridade', operadora: '', atraso: '', ordemCenso: 'padrao',
  })
  // A procura sai quando a pessoa para de digitar, e não a cada tecla.
  const recortePedido = { ...recorte, busca: useDebounce(recorte.busca.trim(), 300) }
  // "Ver mais" por coluna. Vale para os filtros em que foi clicado: mudou um
  // deles, as colunas voltam ao tamanho inicial.
  const chaveRecorte = JSON.stringify(recortePedido)
  const [abertos, setAbertos] = useState<{ chave: string; porColuna: Record<string, number> }>(
    { chave: chaveRecorte, porColuna: {} })
  if (abertos.chave !== chaveRecorte) setAbertos({ chave: chaveRecorte, porColuna: {} })
  const mais = abertos.chave === chaveRecorte ? abertos.porColuna : {}
  const verMais = (coluna: string, n: number) =>
    setAbertos({ chave: chaveRecorte, porColuna: { ...mais, [coluna]: n } })
  const { data, isLoading, isError, isPlaceholderData, refetch } = useKanban({ recorte: recortePedido, mais })
  // Filtro novo a caminho: os cards em tela são os do anterior.
  const filtrando = isPlaceholderData && Object.keys(mais).length === 0
  const cobrar = useMarcarCobrado()
  const desfazer = useDesfazerCobranca()
  const atualizar = useMarcarAtualizado()
  const desfazerAtualizado = useDesfazerAtualizado()
  const anotarCenso = useAnotarCenso()
  const navigate = useNavigate()
  // Hospitais com ação em andamento. Por CARD, não `isPending` da mutação: um
  // estado só para o quadro trocava o botão de todos os atrasados para
  // "Registrando…" a cada clique, e parecia que vários tinham sido cobrados.
  const [ocupados, setOcupados] = useState<ReadonlySet<string>>(new Set())
  // Espelho em ref para a trava: ler o estado dentro do callback mudaria a
  // identidade dele a cada clique, e o memo de TODOS os cards cairia.
  const ocupadosRef = useRef(new Set<string>())
  // Card de censo aberto no drawer. O drawer recebe o card vivo, relido do
  // quadro pela chave (hospital|operadora), para seguir a coluna nova depois
  // de um movimento; este retrato fica de reserva se o card sumir.
  const [censoAberto, setCensoAberto] = useState<KanbanTarefa | null>(null)
  // Movimento pedido pelos botões do próprio card: abre a modal da anotação.
  const [movimento, setMovimento] = useState<{ tarefa: KanbanTarefa; acao: AcaoCenso } | null>(null)
  // Perfil de observação (analista interno): vê o quadro, mas não age nele.
  const { role, soAnota } = useAuth()
  const somenteLeitura = ehSomenteLeitura(role)
  const prefetch = usePrefetchInternacao()
  const [drawerId, setDrawerId] = useState<number | null>(null)
  const location = useLocation()
  const [toast, setToast] = useState<string | null>(null)
  // A aba pode vir no endereço (`?aba=pendencias`, do aviso de pendência nova).
  // `location.key` muda a cada navegação: o mesmo link, clicado de novo já em
  // Tarefas, volta a escolher a aba.
  const abaUrl = new URLSearchParams(location.search).get('aba') as Quadro | null
  const [quadroEscolhido, setQuadro] = useState<Quadro | null>(
    abaUrl && QUADROS.includes(abaUrl) ? abaUrl : null)
  useEffect(() => {
    if (abaUrl && QUADROS.includes(abaUrl)) setQuadro(abaUrl)
  }, [abaUrl, location.key])
  function escolherQuadro(q: Quadro) {
    setQuadro(q)
    // O endereço acompanha a aba: um F5 continua nela, e o aviso de pendência
    // nova sabe quando a aba Pendências está aberta.
    navigate(q === 'pendencias' || q === 'acompanhamento' || q === 'contas' ? `/tarefas?aba=${q}` : '/tarefas', { replace: true })
  }

  const pendenciasAvulsas = useMinhasPendencias()
  const avulsas = pendenciasAvulsas.data
  const abertasAvulsas = (avulsas?.para_mim.length ?? 0) + (avulsas?.pedidas.length ?? 0)
  // A aba Pendências aparece para quem pode pedir e para quem tem alguma.
  const mostrarPendencias = podeExecutar(role, 'criarPendencia')
    || abertasAvulsas > 0 || (avulsas?.resolvidas?.length ?? 0) > 0

  const altoFluxo = useAltoFluxo(soAnota)
  const comAltoFluxo = soAnota && !!altoFluxo.data?.disponivel && altoFluxo.data.valor != null

  const ehTecnico = data?.papel === 'tecnico'
  const ehAdmin = data?.papel === 'admin'
  // As abas de cada papel: técnico só pacientes; administrativo, censos e os
  // pacientes da aprovação; os demais, os dois. Pendências por último, para
  // quem a tem.
  // Acompanhamento só se o backend já manda as colunas (versão anterior não).
  const temAcompanhamento = Boolean(data?.tarefas && COLUNAS_ACOMPANHAMENTO.some((c) => c.key in data.tarefas))
  const quadros: Quadro[] = [
    ...(comAltoFluxo ? ['contas'] as const : ehTecnico ? ['pacientes'] as const : ehAdmin ? ['pacientes', 'censos'] as const : ['censos', 'pacientes'] as const),
    ...(temAcompanhamento ? ['acompanhamento'] as const : []),
    ...(mostrarPendencias ? ['pendencias'] as const : []),
  ]
  const quadro: Quadro = quadro_(quadroEscolhido, quadros)
  const naContas = quadro === 'contas'
  // Pendências e Contas são quadros próprios: sem as colunas e os filtros do quadro de pacientes.
  const naPendencias = quadro === 'pendencias' || naContas
  const colunas: ColunaKanban[] = naPendencias ? []
    : (quadro === 'censos' ? COLUNAS_CENSO
      : quadro === 'acompanhamento' ? COLUNAS_ACOMPANHAMENTO : COLUNAS_PACIENTE)
      .filter((c) => !data?.tarefas || c.key in data.tarefas)

  const tarefas = data?.tarefas
  // Os números contam todos os cards, e não só os que estão em tela: `totais` com
  // os filtros, `gerais` sem (o "X de Y" da barra, as abas).
  const somar = (n: Record<string, number> | undefined, cols: ColunaKanban[]) =>
    cols.reduce((s, c) => s + (n?.[c.key] ?? 0), 0)
  const soTarefas = (cols: ColunaKanban[]) => cols.filter((c) => !SEM_ACAO.has(c.key))
  const total = somar(data?.totais, colunas)
  const totalGeral = somar(data?.gerais, colunas)
  const pendentes = somar(data?.totais, soTarefas(colunas))
  // O balão de cada aba diz o que o número conta; vermelho só onde é trabalho.
  const abas: AbaQuadro[] = quadros.map((q) => (q === 'pacientes'
    ? { key: q, label: 'Pacientes', count: somar(data?.gerais, soTarefas(COLUNAS_PACIENTE)), legenda: 'tarefas pendentes', alerta: true }
    : q === 'censos'
      ? { key: q, label: 'Censos', count: somar(data?.gerais, soTarefas(COLUNAS_CENSO)), legenda: 'cobranças de censo pendentes', alerta: true }
      : q === 'acompanhamento'
        ? { key: q, label: 'Acompanhamento', count: data?.pacientes_acompanhamento ?? 0, legenda: 'pacientes com prorrogação pausada, evento adverso ou desospitalização solicitada' }
        : q === 'contas'
          ? { key: q, label: 'Contas', count: altoFluxo.data?.abertas.length ?? 0, legenda: 'contas de alto fluxo', alerta: true }
          // As abertas (pendentes e aguardando), recebidas e pedidas.
          : { key: q, label: 'Pendências', count: abertasAvulsas, legenda: 'pendências abertas', alerta: true }))

  usePageHeader({
    title: 'Tarefas',
    subtitle: !pendentes ? undefined
      : `${pendentes} tarefa${pendentes > 1 ? 's' : ''} pendente${pendentes > 1 ? 's' : ''}`,
  })

  // Handlers estáveis (useCallback): identidade constante entre renders para que o
  // React.memo do KanbanCard evite re-renderizar todos os cards a cada setState
  // (abrir modal, mutação otimista). prefetch/cobrar e os setters de
  // useState já são estáveis, então as deps não mudam entre renders.
  const abrirPaciente = useCallback((t: KanbanTarefa) => {
    if (t.internacao_id) setDrawerId(t.internacao_id)
  }, [])

  // Card de aprovação (13/10/2026): a análise é na ficha do paciente, com o
  // relatório aberto e Editar/Aprovar no rodapé dele. Quem não abre a ficha
  // (analista) vê o painel lateral, só leitura.
  const abrirAprovacao = useCallback((t: KanbanTarefa) => {
    if (!t.internacao_id || !t.relatorio) return
    if (!podeVerFichaPaciente(role)) {
      abrirPaciente(t)
      return
    }
    navigate(`/paciente/${t.internacao_id}?relatorio=${t.relatorio.id}`)
  }, [role, abrirPaciente, navigate])

  // Ação de censo com trava por card: um segundo pedido no mesmo card enquanto
  // o primeiro está no ar é ignorado.
  const mutacoes = {
    cobrar: cobrar.mutateAsync, desfazer: desfazer.mutateAsync, atualizar: atualizar.mutateAsync,
    anotar: anotarCenso.mutateAsync, desfazerAtualizado: desfazerAtualizado.mutateAsync,
  }
  const mutacoesRef = useRef(mutacoes)
  mutacoesRef.current = mutacoes
  const comTrava = useCallback(async (t: KanbanTarefa, fn: (alvo: CensoAlvo) => Promise<void>) => {
    if (!t.hospital_key) return
    const hk = chaveCenso(t)
    if (ocupadosRef.current.has(hk)) return
    ocupadosRef.current.add(hk)
    setOcupados(new Set(ocupadosRef.current))
    try {
      await fn({ hospitalKey: t.hospital_key, operadoraKey: t.operadora_key ?? '' })
    } finally {
      ocupadosRef.current.delete(hk)
      setOcupados(new Set(ocupadosRef.current))
    }
  }, [])
  // Já com a anotação. O erro sobe para a modal da anotação, que o mostra sem fechar.
  const executarCenso = useCallback<ExecutarCenso>((t, acao, anotacao) => comTrava(t, async (alvo) => {
    await mutacoesRef.current[acao]({ ...alvo, anotacao })
    setToast(ACOES_CENSO[acao].sucesso(t))
  }), [comTrava])
  // Desfazer a atualização vai direto, sem anotação (12/10/2026): quem aprova
  // desfaz, os demais abrem o pedido e o card fica com o aviso.
  const desfazerAtualizadoCenso = useCallback((t: KanbanTarefa) => comTrava(t, async (alvo) => {
    try {
      const res = await mutacoesRef.current.desfazerAtualizado(alvo)
      setToast(desfazerAtualizadoSucesso(t, res.solicitado))
      // Desfeito, o card volta para uma coluna que só o servidor sabe, e pode
      // ficar depois dos que estão em tela: o painel lateral não o acompanharia.
      if (!res.solicitado) setCensoAberto(null)
    } catch (e) {
      setToast((e as Error).message || 'Não foi possível desfazer. Tente de novo.')
    }
  }), [comTrava])

  // Os botões do card não movem direto: a movimentação pede a anotação.
  const onCobrar = useCallback((t: KanbanTarefa) => setMovimento({ tarefa: t, acao: 'cobrar' }), [])
  const onDesfazer = useCallback((t: KanbanTarefa) => setMovimento({ tarefa: t, acao: 'desfazer' }), [])
  const onAtualizar = useCallback((t: KanbanTarefa) => setMovimento({ tarefa: t, acao: 'atualizar' }), [])

  const abrirCenso = useCallback((t: KanbanTarefa) => {
    if (t.hospital_key) setCensoAberto(t)
  }, [])
  // O card aberto, relido do quadro (vivo). Se sair dos que estão em tela, fica
  // como estava da última vez.
  const chaveAberta = censoAberto && chaveCenso(censoAberto)
  const achado = chaveAberta
    ? COLUNAS_CENSO.flatMap((c) => tarefas?.[c.key] ?? []).find((t) => chaveCenso(t) === chaveAberta)
    : undefined
  if (achado && achado !== censoAberto) setCensoAberto(achado)

  return (
    <>
      <style>{localStyles}</style>

      {isLoading && <LoadingState label="Carregando tarefas…" />}
      {/* Só sem quadro em tela: uma busca de fundo que falha mantém o quadro
          que já está aberto, e a próxima tenta de novo. */}
      {isError && !data && (
        <div className="empty-state">
          Não foi possível carregar o quadro.{' '}
          <button className="btn btn-outline btn-sm" onClick={() => void refetch()}>Tentar de novo</button>
        </div>
      )}

      {/* Defesa contra descompasso backend/frontend: se o payload chegou mas SEM
          a chave `tarefas` (backend numa versão anterior, ainda não reiniciado),
          não quebra a tela — avisa em vez de renderizar branco. */}
      {data && !tarefas && (
        <div className="empty-state">
          Não foi possível montar o quadro (o serviço pode estar sendo atualizado).
          Recarregue em instantes.
        </div>
      )}

      {/* Cabeçalho do quadro (13/11/2026): as abas e a barra de priorização
          (busca, filtros, ordem) num cartão só. */}
      {tarefas && (quadros.length > 1 || !naPendencias) && (
        <div className={`kb-toolbar${naPendencias ? ' so-abas' : ''}`}>
          {quadros.length > 1 && (
            <QuadroAbas abas={abas} ativa={quadro} onChange={(k) => escolherQuadro(k as Quadro)} />
          )}
          {!naPendencias && (
            <KanbanFiltros
              censos={quadro === 'censos'}
              operadoras={data?.operadoras_censo ?? []}
              recorte={recorte}
              onChange={setRecorte}
              contagens={data?.contagens?.[quadro === 'acompanhamento' ? 'acompanhamento' : 'pacientes'] ?? {}}
              contagensCenso={data?.contagens_censo}
              hospitais={data?.filtros?.hospitais ?? []}
              totalVisivel={total}
              totalGeral={totalGeral}
            />
          )}
        </div>
      )}

      {/* Pendências avulsas (27/10/2026): aba própria, com as três situações. */}
      {data && naPendencias && !naContas && <QuadroPendencias onAviso={setToast} />}
      {/* Contas de alto fluxo (29/12/2026): a demanda do Técnico 2 (Contas). */}
      {data && naContas && <QuadroAltoFluxo onAviso={setToast} />}

      {tarefas && !naPendencias && total === 0 && totalGeral > 0 && (
        <div className="empty-state">
          Nenhum card corresponde aos filtros atuais.{' '}
          <button
            type="button"
            className="link-cell"
            onClick={() => setRecorte({ ...recorte, busca: '', chips: [], hospital: '', operadora: '', atraso: '' })}
          >
            Limpar filtros
          </button>
        </div>
      )}

      {tarefas && !naPendencias && (
        <div
          className={`kb-board${filtrando ? ' filtrando' : ''}`}
          aria-busy={filtrando}
          // minmax(N, 1fr): as colunas dividem a largura por igual e param de
          // encolher no mínimo. Sem o mínimo ficariam ilegíveis; sem o 1fr,
          // sobraria espaço vazio à direita em telas largas. O quadro de
          // pacientes tem 7 colunas (a fila, a aprovação e a prorrogação): com
          // o mínimo de 260px as últimas saíam da tela num monitor comum, então
          // ali ele é menor.
          style={{ gridTemplateColumns: `repeat(${colunas.length}, minmax(${colunas.length > 6 ? 170 : colunas.length > 4 ? 200 : 260}px, 1fr))` }}
        >
          {colunas.map((col) => {
            const itens = tarefas[col.key] ?? []
            const faltam = (data?.totais?.[col.key] ?? itens.length) - itens.length
            const abrindo = isPlaceholderData && (mais[col.key] ?? 0) > itens.length
            return (
              <section className="kb-col" key={col.key} style={{ ['--kb-cor' as string]: col.cor }}>
                <header className="kb-col-head">
                  <div className="kb-col-title-row">
                    <span className="kb-col-title">{col.titulo}</span>
                    <ColunaInfo texto={col.descricao} />
                    <span className="kb-col-count">{itens.length + faltam}</span>
                  </div>
                </header>
                <div className="kb-col-body">
                  {itens.map((t) => (
                    <KanbanCard
                      key={t.id}
                      tarefa={t}
                      corBg={col.corBg}
                      onAbrir={abrirPaciente}
                      onPrefetch={prefetch}
                      onCobrar={onCobrar}
                      onDesfazer={onDesfazer}
                      onAtualizar={onAtualizar}
                      onDesfazerAtualizado={desfazerAtualizadoCenso}
                      onAbrirCenso={abrirCenso}
                      cobrando={ocupados.has(chaveCenso(t))}
                      somenteLeitura={somenteLeitura}
                      onAbrirAprovacao={abrirAprovacao}
                    />
                  ))}
                  {itens.length === 0 && (
                    <div className="kb-empty">{VAZIO[col.key] ?? 'Nenhuma tarefa aqui'}</div>
                  )}
                  <VerMais faltam={faltam} carregando={abrindo}
                           onClick={() => verMais(col.key, itens.length + CARDS_POR_COLUNA)} />
                </div>
              </section>
            )
          })}
        </div>
      )}

      {censoAberto && (
        <CensoDrawer
          tarefa={censoAberto}
          podeEscrever={!somenteLeitura}
          ocupado={ocupados.has(chaveCenso(censoAberto))}
          onExecutar={executarCenso}
          onDesfazerAtualizado={desfazerAtualizadoCenso}
          onClose={() => setCensoAberto(null)}
          onAbrirCadastro={
            podeVer(role, 'configuracoes')
              ? (key) => { setCensoAberto(null); navigate(`/configuracoes?hospital=${encodeURIComponent(key)}`) }
              : undefined
          }
        />
      )}

      {movimento && (
        <AnotacaoCensoModal
          tarefa={movimento.tarefa}
          acao={movimento.acao}
          onConfirmar={(texto) => executarCenso(movimento.tarefa, movimento.acao, texto)}
          onClose={() => setMovimento(null)}
        />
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
