// Constantes de domínio/view-model da tela Gestor (faixas de permanência e
// janelas do gráfico de fluxo). Extraído de pages/Gestor.tsx.
import { altaParaHomecare } from '../../lib/motivoAlta'
import { COR } from './gestor.styles'
import type { PacienteDia } from '../../types/api'

export const FAIXA_KEYS = ['0_9', '10_29', '30p'] as const

/** Quantos pacientes a lista abre, e quantos cada "Ver mais" acrescenta. */
export const PACIENTES_POR_VEZ = 50

export type FaixaFiltro = '' | '0_9' | '10_29' | '30p' | 'altas'

// Rótulo e cor de cada faixa de permanência (para o bloco de lista sob o donut).
export const FAIXA_INFO: Record<'0_9' | '10_29' | '30p', { label: string; cor: string }> = {
  '0_9': { label: 'Até 9 dias', cor: COR.azul },
  '10_29': { label: '10 a 29 dias', cor: COR.laranja },
  '30p': { label: '30+ dias', cor: COR.vermelho },
}

// Janelas do gráfico de fluxo: rótulo por extenso (pill) + descrição p/ o título.
// 30d agrupa por dia; 90d/6m/1a agrupam por MÊS (colunas mensais). Clicar numa
// coluna ancora o painel no período dela (o dia em 30d; o mês nas demais).
export const JANELAS = [
  { key: '30d', pill: '30 dias', titulo: 'últimos 30 dias' },
  { key: '90d', pill: '90 dias', titulo: 'últimos 90 dias' },
  { key: '6m', pill: '6 meses', titulo: 'últimos 6 meses' },
  { key: '1a', pill: '1 ano', titulo: 'último ano' },
] as const

// Filtros de situação da lista de pacientes (12/11/2026, pedido do usuário: a
// gestora quer achar quem está prorrogado, quem tem negociação e quem está em
// desospitalização sem abrir paciente por paciente). Um recorte por vez, como as
// faixas. Acrescentar um filtro é acrescentar uma linha aqui: a barra e o
// contador se ajustam sozinhos.
export type SituacaoFiltro = '' | 'prorrogados' | 'negociacao' | 'aguardando_aceite' | 'homecare'

export const SITUACOES: Array<{
  key: Exclude<SituacaoFiltro, ''>
  label: string
  titulo: string
  aplica: (p: PacienteDia) => boolean
}> = [
  {
    key: 'prorrogados',
    label: 'Prorrogados',
    titulo: 'Internados com prorrogação aprovada que ainda não terminou, inclusive as pausadas',
    aplica: (p) => p.prorrogacao != null,
  },
  {
    key: 'negociacao',
    label: 'Negociação',
    titulo: 'Pacientes com negociação (folha rosa) num relatório aprovado',
    aplica: (p) => p.negociacao != null,
  },
  {
    key: 'aguardando_aceite',
    label: 'Aguardando aceite',
    titulo: 'A negociação mais recente ainda espera o aceite do hospital',
    aplica: (p) => p.negociacao?.aceite === 'aguardando',
  },
  {
    // A solicitação de desospitalização do relatório (até 29/12/2026, home care;
    // vale a do relatório aprovado mais recente). Entram também as
    // altas com o motivo de home care (lib/motivoAlta) e quem ficou no
    // leito HOMECARE de antes de 08/10, para nada sumir da lista.
    key: 'homecare',
    label: 'Desospitalização',
    titulo: 'Pacientes com solicitação de desospitalização no relatório ou com alta para internação domiciliar',
    aplica: (p) => p.homecare != null || altaParaHomecare(p.motivo_alta)
      || (p.tipo_leito ?? '').toUpperCase() === 'HOMECARE',
  },
]

/** Os pacientes do recorte, quando o servidor (antigo) devolveu a lista inteira do
 *  período. As mesmas regras de `gestor_pacientes` no servidor: mudou uma, muda a outra. */
export function filtrarPacientes(
  todos: PacienteDia[], faixa: FaixaFiltro, situacao: SituacaoFiltro, periodoAtivo: boolean,
): PacienteDia[] {
  const sit = SITUACOES.find((s) => s.key === situacao)
  const lista = sit ? todos.filter(sit.aplica) : todos
  if (faixa === 'altas') return lista.filter((p) => p.situacao === 'ALTA')
  // Sem dia escolhido a lista traz também as altas de hoje (para o "Altas do
  // Dia"), mas "Todos" segue sendo "Pacientes internados", como diz o título.
  // Com uma situação escolhida as altas ficam: a negociação e a desospitalização de
  // quem saiu hoje também contam (e as altas com Home Care).
  if (!faixa) return periodoAtivo || sit ? lista : lista.filter((p) => p.situacao === 'INTERNADO')
  return lista.filter((p) => p.faixa === faixa && p.situacao === 'INTERNADO')
}
