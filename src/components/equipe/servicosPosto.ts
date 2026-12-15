// Os serviços do posto com os nomes e a ordem da agenda, e o tipo de dia do posto de
// Senhas (01/12/2026). Fora do componente para a recarga rápida do Vite funcionar.
import type { TipoDia } from '../../services/postos.service'

/** Os serviços com os nomes e a ordem da agenda (backend: domain/agenda_servicos.SERVICOS). */
export const SERVICOS_POSTO: { codigo: string; nome: string }[] = [
  { codigo: 'S', nome: 'Senhas' },
  { codigo: 'P', nome: 'Contas' },
  { codigo: 'V', nome: 'Visitas' },
  { codigo: 'AMB', nome: 'Ambulatório' },
  { codigo: 'PS', nome: 'Pronto-socorro' },
]
const ORDEM = SERVICOS_POSTO.map((s) => s.codigo)

export const nomeDoServico = (codigo: string) => SERVICOS_POSTO.find((s) => s.codigo === codigo)?.nome ?? codigo

/** Os códigos na ordem da agenda, sem repetir. */
export function ordenarServicos(codigos: Iterable<string>): string[] {
  const set = new Set(codigos)
  return ORDEM.filter((c) => set.has(c))
}

/** "Senhas e Visitas", "Senhas, Contas e Visitas". */
export function listaDeServicos(codigos: string[]): string {
  const nomes = ordenarServicos(codigos).map(nomeDoServico)
  return nomes.length <= 1 ? (nomes[0] ?? '') : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
}

export const TIPOS_DIA_OPCOES: [TipoDia | '', string][] = [
  ['', 'Todos os dias'], ['util', 'Dia útil'], ['fds', 'Fim de semana e feriado'],
]
