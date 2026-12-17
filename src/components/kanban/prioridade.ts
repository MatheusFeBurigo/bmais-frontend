// Priorização e recorte dos cards do Kanban.
//
// Lógica PURA (sem React, sem fetch). Desde 17/12/2026 cada coluna mostra os
// primeiros cards e quem filtra e ordena é o servidor, que tem todos
// (application/quadro_recorte.py). O recorte daqui (`emPartes`) são as mesmas
// regras, para o servidor anterior, que ainda manda o quadro inteiro: mudou uma,
// muda a outra. Os chips, as ordens e as faixas são a barra de filtros da tela.
import type { KanbanPayload, KanbanTarefa } from '../../types/api'
import { COLUNAS_ACOMPANHAMENTO, COLUNAS_CENSO, COLUNAS_PACIENTE, ehColunaAcompanhamento } from './colunas'

// ── Sinais do paciente ───────────────────────────────────────────────────────
// Cada sinal responde a "por que este card merece atenção agora?". São a base
// tanto dos chips de filtro quanto das etiquetas do próprio card, para que o que
// o usuário filtra e o que ele vê no card sejam a mesma coisa.

/** Paciente em leito crítico (UTI): prioridade clínica independente do relatório. */
export function ehUTI(t: KanbanTarefa): boolean {
  return (t.tipo_leito || '').toUpperCase() === 'UTI'
}

/** Nunca recebeu visita: sem nenhum relatório registrado até hoje. */
export function nuncaVisitado(t: KanbanTarefa): boolean {
  return !t.data_ultima_visita
}

/** Longa permanência (limite configurado por operadora). */
export function ehLonga(t: KanbanTarefa): boolean {
  return Boolean(t.longa_10 || t.longa_30)
}

/**
 * Urgente: o relatório já venceu a janela da operadora, ou o paciente está em
 * monitoramento e nunca foi visitado. É o corte de "não pode esperar mais um dia".
 */
export function ehUrgente(t: KanbanTarefa): boolean {
  if (t.status_relatorio === 'VENCIDO') return true
  const dias = t.dias_sem_relatorio ?? 0
  const janela = t.janela_relatorio ?? 0
  if (janela > 0 && dias > janela) return true
  return Boolean(t.em_monitoramento && nuncaVisitado(t))
}

// ── Chips de filtro ──────────────────────────────────────────────────────────
// Um chip por sinal, com o predicado ao lado do rótulo: acrescentar um filtro é
// acrescentar uma linha aqui, e a tela (contador + botão) se ajusta sozinha.
export type ChipKey = 'urgente' | 'uti' | 'longa' | 'nunca_visitado'

export interface ChipDef {
  key: ChipKey
  label: string
  /** Frase do tooltip: por que este recorte existe. */
  titulo: string
  /** Cor do chip quando ativo (variável do design-system). */
  cor: string
  corBg: string
  aplica: (t: KanbanTarefa) => boolean
}

export const CHIPS: ChipDef[] = [
  {
    key: 'urgente',
    label: 'Urgentes',
    titulo: 'Relatório vencido, ou em monitoramento sem nenhuma visita',
    cor: 'var(--danger)',
    corBg: 'var(--danger-bg)',
    aplica: ehUrgente,
  },
  {
    key: 'uti',
    label: 'UTI',
    titulo: 'Pacientes em leito de UTI',
    cor: 'var(--warning-2)',
    corBg: 'var(--warning-bg)',
    aplica: ehUTI,
  },
  {
    key: 'longa',
    label: 'Longa permanência',
    titulo: 'Internação acima do limite de dias da operadora',
    cor: 'var(--caution)',
    corBg: 'var(--caution-bg)',
    aplica: ehLonga,
  },
  {
    key: 'nunca_visitado',
    label: 'Nunca visitados',
    titulo: 'Sem nenhum relatório registrado até hoje',
    cor: 'var(--info)',
    corBg: 'var(--info-bg)',
    aplica: nuncaVisitado,
  },
]

// ── Ordenação ────────────────────────────────────────────────────────────────
export type OrdemKey = 'prioridade' | 'dias_sem_relatorio' | 'dias_internado' | 'nome' | 'hospital'

export const ORDENS: Array<{ key: OrdemKey; label: string }> = [
  { key: 'prioridade', label: 'Prioridade' },
  { key: 'dias_sem_relatorio', label: 'Mais dias sem relatório' },
  { key: 'dias_internado', label: 'Mais dias internado' },
  { key: 'nome', label: 'Nome do paciente' },
  { key: 'hospital', label: 'Hospital' },
]

/**
 * Peso de urgência do card (menor = mais urgente), espelhando o `SR_ORDER` do
 * backend (domain/avaliacao.py). Se a escala mudar lá, muda aqui.
 */
const PESO_STATUS: Record<string, number> = {
  SEM_RELATORIO: 0,
  VENCIDO: 1,
  PROXIMO_VENCER: 2,
  EM_DIA: 3,
  ALTA_SEM_REL: 4,
  ALTA_REL_VENCIDO: 5,
  ALTA_OK: 6,
  ALTA_AUTO: 7,
}

function comparar(a: KanbanTarefa, b: KanbanTarefa, ordem: OrdemKey): number {
  switch (ordem) {
    case 'dias_sem_relatorio':
      return (b.dias_sem_relatorio ?? -1) - (a.dias_sem_relatorio ?? -1)
    case 'dias_internado':
      return (b.dias ?? -1) - (a.dias ?? -1)
    case 'nome':
      return (a.titulo || '').localeCompare(b.titulo || '', 'pt-BR')
    case 'hospital':
      return (a.hospital_nome || '').localeCompare(b.hospital_nome || '', 'pt-BR')
    default: {
      // Aba Acompanhamento (13/11/2026): a ordem do servidor é a que importa ali
      // (a prorrogação que termina antes, o aceite que espera há mais tempo).
      if (ehColunaAcompanhamento(a.coluna) && ehColunaAcompanhamento(b.coluna)) return 0
      // Prioridade = a ordem do backend: status do relatório, depois mais dias sem
      // relatório, depois mais dias internado. UTI desempata antes dos dias porque
      // é o critério clínico mais forte dentro de um mesmo status.
      const ps = (PESO_STATUS[a.status_relatorio || ''] ?? 9) - (PESO_STATUS[b.status_relatorio || ''] ?? 9)
      if (ps !== 0) return ps
      const uti = Number(ehUTI(b)) - Number(ehUTI(a))
      if (uti !== 0) return uti
      const dsr = (b.dias_sem_relatorio ?? 0) - (a.dias_sem_relatorio ?? 0)
      if (dsr !== 0) return dsr
      return (b.dias ?? 0) - (a.dias ?? 0)
    }
  }
}

/** Normaliza para busca: minúsculas e sem acentos, para "joao" casar com "João". */
export function normalizarBusca(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

// ── Quadro de censos: atraso e ordem ─────────────────────────────────────────
// O número é o mesmo do badge do card ("Nd s/ atualizar"): dias desde o dia a
// que o último censo se refere. Faixas fechadas e sem sobreposição, para que a
// soma das contagens bata com o total do quadro.
export type FaixaAtrasoKey = 'em_dia' | 'd2_3' | 'd4_7' | 'd8_30' | 'd30' | 'nunca'

export const FAIXAS_ATRASO: Array<{
  key: FaixaAtrasoKey
  label: string
  titulo: string
  cor: string
  aplica: (t: KanbanTarefa) => boolean
}> = [
  { key: 'em_dia', label: 'Em dia', titulo: 'Censo de hoje ou de ontem', cor: 'var(--success)',
    aplica: (t) => t.dias_sem_censo != null && t.dias_sem_censo <= 1 },
  { key: 'd2_3', label: '2 a 3 dias', titulo: 'Última atualização há 2 ou 3 dias', cor: 'var(--caution)',
    aplica: (t) => t.dias_sem_censo != null && t.dias_sem_censo >= 2 && t.dias_sem_censo <= 3 },
  { key: 'd4_7', label: '4 a 7 dias', titulo: 'Última atualização há 4 a 7 dias', cor: 'var(--warning)',
    aplica: (t) => t.dias_sem_censo != null && t.dias_sem_censo >= 4 && t.dias_sem_censo <= 7 },
  { key: 'd8_30', label: '8 a 30 dias', titulo: 'Última atualização há 8 a 30 dias', cor: 'var(--danger)',
    aplica: (t) => t.dias_sem_censo != null && t.dias_sem_censo >= 8 && t.dias_sem_censo <= 30 },
  { key: 'd30', label: 'Mais de 30 dias', titulo: 'Última atualização há mais de 30 dias', cor: 'var(--danger)',
    aplica: (t) => t.dias_sem_censo != null && t.dias_sem_censo > 30 },
  { key: 'nunca', label: 'Nunca enviou', titulo: 'Nenhum censo recebido deste hospital', cor: 'var(--muted)',
    aplica: (t) => t.dias_sem_censo == null },
]

export type OrdemCensoKey = 'padrao' | 'recente' | 'antiga' | 'hospital'

export const ORDENS_CENSO: Array<{ key: OrdemCensoKey; label: string }> = [
  { key: 'padrao', label: 'Mais urgentes' },
  { key: 'recente', label: 'Atualização mais recente' },
  { key: 'antiga', label: 'Atualização mais antiga' },
  { key: 'hospital', label: 'Hospital' },
]

function compararCenso(a: KanbanTarefa, b: KanbanTarefa, ordem: OrdemCensoKey): number {
  // A operadora do operacional vem antes das outras em qualquer ordem.
  const prioridade = Number(!!b.prioritario) - Number(!!a.prioritario)
  return prioridade || compararCensoNaOrdem(a, b, ordem)
}

function compararCensoNaOrdem(a: KanbanTarefa, b: KanbanTarefa, ordem: OrdemCensoKey): number {
  // "Nunca enviou" vai sempre para o fim das ordens por data: não tem data.
  const da = a.ultimo_censo ?? ''
  const db = b.ultimo_censo ?? ''
  switch (ordem) {
    case 'recente':
      return (db || '0').localeCompare(da || '0')
    case 'antiga':
      return (da || '9').localeCompare(db || '9')
    case 'hospital':
      return (a.hospital_nome || '').localeCompare(b.hospital_nome || '', 'pt-BR')
        || (a.operadora_nome || '').localeCompare(b.operadora_nome || '', 'pt-BR')
    default:
      return 0 // a ordem do backend já é a de urgência de cada coluna
  }
}

/** Contagens do quadro de censos inteiro, por operadora e por faixa de atraso. */
function contarCensos(itens: KanbanTarefa[]): {
  operadoras: Record<string, number>
  faixas: Record<FaixaAtrasoKey, number>
} {
  const operadoras: Record<string, number> = {}
  const faixas = { em_dia: 0, d2_3: 0, d4_7: 0, d8_30: 0, d30: 0, nunca: 0 }
  for (const t of itens) {
    if (t.operadora_key) operadoras[t.operadora_key] = (operadoras[t.operadora_key] ?? 0) + 1
    const f = FAIXAS_ATRASO.find((x) => x.aplica(t))
    if (f) faixas[f.key] += 1
  }
  return { operadoras, faixas }
}

export interface Recorte {
  busca: string
  chips: ChipKey[]
  hospital: string
  ordem: OrdemKey
  /** Só no quadro de censos: o mesmo hospital tem um card por operadora. */
  operadora?: string
  /** Só no quadro de censos: faixa de dias sem atualizar ('' = todas). */
  atraso?: FaixaAtrasoKey | ''
  /** Só no quadro de censos. */
  ordemCenso?: OrdemCensoKey
}

/**
 * Aplica busca + chips + hospital a uma coluna e devolve a fatia ordenada.
 *
 * Os chips combinam em E (um card precisa satisfazer todos os ativos): quem marca
 * "UTI" e "Urgentes" está procurando a interseção, os casos que não podem esperar.
 *
 * Cards que não são de paciente (fluxo de censos) não têm os sinais clínicos,
 * então ficam de fora quando há chip ativo: mostrá-los num recorte de "UTI" seria
 * ruído. Sem chip, aparecem normalmente.
 */
function recortarColuna(itens: KanbanTarefa[], r: Recorte): KanbanTarefa[] {
  const q = normalizarBusca(r.busca)
  const ativos = CHIPS.filter((c) => r.chips.includes(c.key))

  const filtrado = itens.filter((t) => {
    if (r.hospital && t.hospital_key !== r.hospital) return false
    if (r.operadora && t.operadora_key !== r.operadora) return false
    if (r.atraso) {
      const faixa = FAIXAS_ATRASO.find((f) => f.key === r.atraso)
      if (faixa && !faixa.aplica(t)) return false
    }
    if (q) {
      // A busca alcança o que o card agora mostra (leito, médico, convênio) e a
      // identificação alternativa (senha/carteirinha) dos censos sem nome.
      const alvo = normalizarBusca(
        `${t.titulo ?? ''} ${t.atendimento ?? ''} ${t.hospital_nome ?? ''} ` +
        `${t.senha ?? ''} ${t.carteirinha ?? ''} ${t.leito_codigo ?? ''} ` +
        `${t.medico ?? ''} ${t.convenio ?? ''}`,
      )
      if (!alvo.includes(q)) return false
    }
    if (ativos.length) {
      // Card sem internação não é paciente; os sinais clínicos não se aplicam.
      if (t.internacao_id == null) return false
      if (!ativos.every((c) => c.aplica(t))) return false
    }
    return true
  })

  // Cópia antes de ordenar: a lista vem do cache do React Query e não pode ser
  // mutada no lugar (o `sort` nativo é in place).
  return [...filtrado].sort((a, b) => (a.estado_censo
    ? compararCenso(a, b, r.ordemCenso ?? 'padrao')
    : comparar(a, b, r.ordem)))
}

/** Quantos cards de uma lista casam cada chip: alimenta o contador do botão. */
export function contarChips(itens: KanbanTarefa[]): Record<ChipKey, number> {
  const out: Record<ChipKey, number> = {
    urgente: 0, uti: 0, longa: 0, nunca_visitado: 0,
  }
  for (const t of itens) {
    if (t.internacao_id == null) continue
    for (const c of CHIPS) if (c.aplica(t)) out[c.key] += 1
  }
  return out
}

/** O quadro inteiro do servidor anterior, no formato em partes: os primeiros cards
 *  de cada coluna, com os totais e as contagens tirados dos próprios cards. */
export function emPartes(
  d: KanbanPayload, r: Recorte, limite: number, mais: Record<string, number>,
): KanbanPayload {
  const inteiras = d.tarefas as Record<string, KanbanTarefa[]>
  const de = (cols: ReadonlyArray<{ key: string }>) => cols.flatMap((c) => inteiras[c.key] ?? [])
  // Cada paciente uma vez: ele pode estar em Prorrogados e em Negociação.
  const unicos = (cards: KanbanTarefa[]) => [...new Map(cards.map((t) => [t.id, t])).values()]
  const tarefas: Record<string, KanbanTarefa[]> = {}
  const totais: Record<string, number> = {}
  const gerais: Record<string, number> = {}
  for (const [coluna, cards] of Object.entries(inteiras)) {
    const censo = COLUNAS_CENSO.some((c) => c.key === coluna)
    const naOrdem = recortarColuna(cards, censo ? { ...r, chips: [] } : { ...r, operadora: '', atraso: '' })
    gerais[coluna] = cards.length
    totais[coluna] = naOrdem.length
    tarefas[coluna] = naOrdem.slice(0, Math.max(limite, mais[coluna] ?? 0))
  }
  const censos = de(COLUNAS_CENSO)
  const acompanhamento = de(COLUNAS_ACOMPANHAMENTO)
  const operadoras = new Map(censos.filter((t) => t.operadora_key)
    .map((t) => [t.operadora_key as string, t.operadora_nome || (t.operadora_key as string)]))
  return {
    ...d,
    tarefas,
    totais,
    gerais,
    contagens: {
      pacientes: contarChips(unicos(de(COLUNAS_PACIENTE))),
      acompanhamento: contarChips(unicos(acompanhamento)),
    },
    contagens_censo: contarCensos(censos),
    operadoras_censo: [...operadoras].map(([key, nome]) => ({ key, nome }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    pacientes_acompanhamento: new Set(acompanhamento.map((t) => t.internacao_id)).size,
  }
}
