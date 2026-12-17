// Adianta uma busca só quando o mouse PARA em cima do item (17/12/2026).
//
// Passar o mouse pela lista de pacientes ou pelas operadoras do menu disparava uma
// busca por linha: na produção, 534 fichas adiantadas num dia em que 23 foram
// abertas. Cada passagem nova cancela a espera da anterior: de uma passada por
// várias linhas sobra no máximo a última.
import { useCallback, useEffect, useRef } from 'react'

const ESPERA_MS = 180

export function useIntencao<A extends unknown[]>(fn: (...args: A) => void): (...args: A) => void {
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return useCallback((...args: A) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => fn(...args), ESPERA_MS)
  }, [fn])
}
