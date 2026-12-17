// Filtros da lista do Painel Operacional.
//
// Desde 17/12/2026 quem filtra, ordena e pagina é o servidor (application/
// lista_painel.py): a tela baixava a carteira inteira a cada filtro ligado. O que
// está aqui são as mesmas regras, para o portal que entrar no ar antes do servidor
// novo: o antigo ignora a página pedida e devolve a lista toda, e a tela a recorta
// como sempre fez. Mudou uma regra, muda nos dois.
import type { DashboardPayload, Internacao } from '../types/api'
import { hojeISO, isoDeCenso } from './datas'
import { etiquetaProrrogacao } from './prorrogacao'
import { ehAlta } from './statusRelatorio'

export type OrdemLista = '' | 'sem_rel' | 'dias'

export interface FiltrosLista {
  busca: string
  uti: boolean
  prorrogados: boolean
  pausadas: boolean
  evento: boolean
  aprovacao: boolean
  /** Mínimo de dias de internação (null = sem recorte). */
  diasMin: number | null
  ordenar: OrdemLista
  /** Período (AAAA-MM-DD): da internação, ou da alta no filtro "Altas". */
  de: string
  ate: string
}

function passa(p: Internacao, f: FiltrosLista, vendoAltas: boolean, hoje: string): boolean {
  const q = f.busca.toLowerCase().trim()
  // A senha entra na busca: nos censos sem coluna de nome é ela que identifica o
  // paciente na tabela.
  if (q && ![p.nome, p.atendimento, p.senha].some((v) => String(v || '').toLowerCase().includes(q))) return false
  if (f.uti && (p.tipo_leito || '').toUpperCase() !== 'UTI') return false
  if (f.prorrogados && (ehAlta(p.status_relatorio)
    || etiquetaProrrogacao(p.prorrogacao_ate, p.prorrogacao_pausada, hoje) == null)) return false
  if (f.pausadas && (ehAlta(p.status_relatorio) || !p.prorrogacao_pausada)) return false
  if (f.evento && !p.evento_adverso) return false
  if (f.aprovacao && !p.relatorio_em_aprovacao) return false
  // Sem data de internação não há como contar dias: sai do recorte.
  if (f.diasMin != null && (p.dias == null || p.dias < f.diasMin)) return false
  if (f.de || f.ate) {
    // Sem data reconhecível, a linha não cabe em nenhum período.
    const d = isoDeCenso(vendoAltas ? p.data_alta : p.data_entrada)
    return Boolean(d) && (!f.de || d >= f.de) && (!f.ate || d <= f.ate)
  }
  return true
}

/** A lista inteira, filtrada e na ordem escolhida. */
export function filtrarLista(linhas: Internacao[], f: FiltrosLista, vendoAltas: boolean): Internacao[] {
  const hoje = hojeISO()
  const filtradas = linhas.filter((p) => passa(p, f, vendoAltas, hoje))
  // Mais dias sem relatório primeiro; sem relatório (null) vai ao topo.
  if (f.ordenar === 'sem_rel') filtradas.sort((a, b) => (b.dias_sem_relatorio ?? Infinity) - (a.dias_sem_relatorio ?? Infinity))
  if (f.ordenar === 'dias') filtradas.sort((a, b) => (b.dias ?? 0) - (a.dias ?? 0))
  return filtradas
}

/** A página pedida, quando o servidor (antigo) devolveu a lista toda. */
export function paginarAqui(
  d: DashboardPayload, f: FiltrosLista, pagina: number, porPagina: number,
): DashboardPayload {
  const lista = filtrarLista(d.internacoes, f, d.filtro_atual === 'altas')
  return {
    ...d,
    internacoes: lista.slice((pagina - 1) * porPagina, pagina * porPagina),
    total_lista: lista.length,
    total_visao: d.filtro_atual === 'altas' ? d.internacoes.length : undefined,
  }
}
