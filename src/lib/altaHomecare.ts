// Solicitação de desospitalização (29/12/2026, chamado #33), no lugar das
// perguntas de home care do relatório. Espelho de `domain/alta_homecare.py`: o
// banco guarda a CHAVE, a tela mostra o rótulo. Nada é obrigatório: marcar a
// solicitação já registra, e o campo em branco vai como null.
//
// O bloco segue com o nome `homecare` no relatório, e o arquivo com o nome de
// 08/10/2026. O relatório anterior a 29/12/2026 guarda as respostas antigas: ele
// continua valendo, e aqui fica o que é preciso para lê-las.
import { dataBR } from './datas'
import type { HomecarePaciente, HomecareRelatorio } from '../types/api'

type Opcoes = readonly { key: string; label: string }[]

export const OUTROS = 'outros'

export const TIPOS_SOLICITACAO: Opcoes = [
  { key: 'home_care', label: 'Home Care / Internação domiciliar' },
  { key: 'pos_agudo', label: 'Hospital de pós-aguda / Transição' },
  { key: 'reabilitacao', label: 'Clínica para reabilitação' },
  { key: 'ilp', label: 'Instituição de longa permanência (ILP)' },
  { key: OUTROS, label: 'Outros' },
]

export const MOTIVOS_SOLICITACAO: Opcoes = [
  { key: 'antibioticoterapia', label: 'Antibioticoterapia' },
  { key: 'curativos', label: 'Curativos / cuidados de estomaterapia' },
  { key: 'dependencia_abvd', label: 'Dependência para ABVD (atividades básicas de vida diária)' },
  { key: 'reabilitacao', label: 'Reabilitação' },
  { key: OUTROS, label: 'Outros' },
]

/** O que foi preenchido enquanto a janela está aberta: '' = em branco. */
export interface RascunhoHomecare {
  tipo: string
  tipo_outro: string
  motivo: string
  motivo_outro: string
  data_solicitacao: string
  observacoes: string
}

export const homecareVazio = (): RascunhoHomecare => ({
  tipo: '', tipo_outro: '', motivo: '', motivo_outro: '', data_solicitacao: '', observacoes: '',
})

export function homecareParaEnvio(r: RascunhoHomecare): HomecareRelatorio {
  return {
    tipo: r.tipo || null,
    tipo_outro: r.tipo === OUTROS ? r.tipo_outro.trim() || null : null,
    motivo: r.motivo || null,
    motivo_outro: r.motivo === OUTROS ? r.motivo_outro.trim() || null : null,
    data_solicitacao: r.data_solicitacao || null,
    observacoes: r.observacoes.trim() || null,
  }
}

const rot = (lista: Opcoes, key?: string | null) => lista.find((x) => x.key === key)?.label ?? key ?? ''

// ── Registros de antes de 29/12/2026 ─────────────────────────────────────
const OXIGENIOTERAPIA: Opcoes = [
  { key: 'nao', label: 'Não' },
  { key: 'ventilacao_mecanica', label: 'Ventilação mecânica' },
  { key: 'o2_continuo', label: 'O₂ contínuo' },
  { key: 'o2_intermitente', label: 'O₂ intermitente' },
  { key: 'bipap_cpap', label: 'BIPAP/CPAP' },
]
const MOBILIZACAO: Opcoes = [
  { key: 'sem_ajuda', label: 'Deambula sem ajuda' },
  { key: 'com_ajuda', label: 'Deambula com ajuda' },
  { key: 'restrito_leito', label: 'Restrito ao leito' },
]
const CONSCIENCIA: Opcoes = [
  { key: 'lucido', label: 'Lúcido' },
  { key: 'confuso', label: 'Confuso' },
  { key: 'torporoso', label: 'Torporoso' },
  { key: 'comatoso', label: 'Comatoso' },
]
const ALIMENTACAO: Opcoes = [
  { key: 'oral', label: 'Via oral' },
  { key: 'sonda_enteral', label: 'Sonda enteral' },
  { key: 'gastrostomia', label: 'Gastrostomia' },
  { key: 'parenteral', label: 'Parenteral' },
]

/** O registro é o de antes de 29/12/2026: toda gravação de lá traz a alimentação. */
const ehAntigo = (h: HomecareRelatorio) => Array.isArray(h.alimentacao)

const simNao = (v?: boolean | null) => (v == null ? '' : v ? 'Sim' : 'Não')

function respostasAntigas(h: HomecareRelatorio): [string, string][] {
  return [
    ['Home care solicitado', simNao(h.solicitado)],
    ['Oxigenioterapia', rot(OXIGENIOTERAPIA, h.oxigenioterapia)],
    ['Mobilização', rot(MOBILIZACAO, h.mobilizacao)],
    ['Nível de consciência', rot(CONSCIENCIA, h.consciencia)],
    ['Acesso venoso', simNao(h.acesso_venoso)],
    ['Traqueostomia', simNao(h.traqueostomia)],
    ['Curativo', simNao(h.curativo)],
    ['Ostomias', simNao(h.ostomias)],
    ['Alimentação', (h.alimentacao ?? []).map((a) => rot(ALIMENTACAO, a)).join(', ')],
  ]
}

const emLinha = (itens: [string, string][]) =>
  itens.filter(([, v]) => v).map(([campo, v]) => `${campo}: ${v}`).join(' · ')

// ── Leitura ──────────────────────────────────────────────────────────────
/** A chave do tipo. O registro antigo era sempre de home care. */
export const tipoSolicitacao = (h: HomecareRelatorio): string | null =>
  (ehAntigo(h) ? 'home_care' : h.tipo ?? null)

const comOutro = (lista: Opcoes, key?: string | null, outro?: string | null) =>
  (key === OUTROS && outro ? `Outros: ${outro}` : rot(lista, key))

/** Os campos na ordem da modal, para a ficha do relatório (`true` = na largura
 *  toda). O registro antigo sai com as perguntas da época. */
export function itensHomecare(h: HomecareRelatorio): [string, string, boolean?][] {
  if (ehAntigo(h)) return respostasAntigas(h)
  return [
    ['Tipo de solicitação', comOutro(TIPOS_SOLICITACAO, h.tipo, h.tipo_outro)],
    ['Motivo da solicitação', comOutro(MOTIVOS_SOLICITACAO, h.motivo, h.motivo_outro)],
    ['Data da solicitação', dataBR(h.data_solicitacao)],
    ['Observações', h.observacoes ?? '', true],
  ]
}

/** O tipo e o motivo numa linha ('' sem nenhum dos dois). */
export function resumoHomecare(h: HomecareRelatorio): string {
  // Do antigo, só o que o paciente tem: o "Não" de cada pergunta fica na ficha do relatório.
  if (ehAntigo(h)) return emLinha(respostasAntigas(h).filter(([, v], i) => i === 0 || v !== 'Não'))
  return [comOutro(TIPOS_SOLICITACAO, h.tipo, h.tipo_outro),
    comOutro(MOTIVOS_SOLICITACAO, h.motivo, h.motivo_outro)].filter(Boolean).join(' · ')
}

/** Quando foi solicitada: a data informada ou, sem ela, a visita que a registrou. */
export function quandoSolicitada(h: HomecarePaciente): string {
  if (h.data_solicitacao) return `solicitada em ${dataBR(h.data_solicitacao)}`
  return h.data_visita ? `solicitada na visita de ${dataBR(h.data_visita)}` : 'solicitada'
}

/** O rascunho a partir do que foi gravado (correção do relatório pendente). As
 *  respostas antigas vão para as observações, para a correção não as apagar. */
export function homecareParaRascunho(h: HomecareRelatorio): RascunhoHomecare {
  return {
    tipo: tipoSolicitacao(h) ?? '', tipo_outro: h.tipo_outro ?? '',
    motivo: h.motivo ?? '', motivo_outro: h.motivo_outro ?? '',
    data_solicitacao: h.data_solicitacao ?? '',
    observacoes: ehAntigo(h) ? emLinha(respostasAntigas(h)) : h.observacoes ?? '',
  }
}
