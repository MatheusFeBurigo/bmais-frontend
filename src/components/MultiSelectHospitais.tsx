// Seleção de escopo de dados de um usuário: uma LISTA ÚNICA de hospitais, em
// ordem alfabética, com busca. A saída continua sendo hospital_keys (gravadas
// em profile_hospitais). Vazio = sem restrição.
//
// SEM SEPARAÇÃO POR REGIÃO (pedido de 11/12/2026): antes o admin escolhia uma
// cidade e só então via os hospitais dela. Na prática a lista de quem vai ter
// acesso chega só com os NOMES dos hospitais, sem a região, e o agrupamento
// obrigava a ir e voltar entre cidades; o clique na linha da cidade ainda
// marcava a cidade inteira por cima do que já estava escolhido. Agora é buscar
// o nome e marcar.
//
// POR QUE NÃO POR OPERADORA: um hospital atende várias operadoras, e o
// cadastro pode ter uma LINHA POR OPERADORA (AACD como aacd_br, aacd_po,
// aacd_ms). Agrupar por operadora obrigava o admin a saber de qual operadora
// era o hospital e a marcá-lo várias vezes para cobrir o hospital inteiro.
//
// DEDUPLICAÇÃO POR NOME: as linhas do mesmo hospital viram UM item, e marcá-lo
// marca TODAS as keys dele. Sem isso o admin veria "AACD" três vezes, sem nada
// que distinguisse uma da outra, e marcar a errada daria a ele um escopo que só
// enxerga parte dos pacientes do hospital. O nome já é a identidade do hospital
// no resto do sistema: é por ele que o censo encontra o cadastro.
//
// A contagem no rodapé é de hospitais distintos, não de keys, pelo mesmo
// motivo: "3 hospitais" é o que o admin escolheu; 7 seria o número interno.
//
// DESFAZER: "Todos" e "Limpar" podem ser desfeitos até a próxima mudança,
// voltando exatamente à seleção de antes. Enquanto há busca o botão "Todos"
// some, para um clique errado não marcar a lista inteira.
import { useMemo, useState } from 'react'
import type { Hospital } from '../types/api'

interface Props {
  hospitais: Hospital[]
  selecionados: string[]
  onChange: (keys: string[]) => void
  loading?: boolean
}

/** Um hospital como a tela o trata: um nome, e TODAS as keys que o representam
 *  (uma por operadora no cadastro). */
interface HospitalAgrupado {
  /** Nome normalizado — identidade do agrupamento. */
  id: string
  nome: string
  keys: string[]
  /** Nomes das operadoras que ele atende, para a linha dizer de onde ele vem. */
  operadoras: string[]
}

function normalizar(s: string): string {
  return (s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

const nHosp = (n: number) => (n === 1 ? '1 hospital' : `${n} hospitais`)

/** Nomes das operadoras do hospital, para a legenda da linha. */
function operadorasDe(h: Hospital): string[] {
  if (h.operadoras_nomes?.length) return h.operadoras_nomes.map((o) => o.nome)
  if (h.operadora_nome) return [h.operadora_nome]
  return []
}

export default function MultiSelectHospitais({ hospitais, selecionados, onChange, loading }: Props) {
  const [busca, setBusca] = useState('')
  // Última marcação em lote, para o "Desfazer": a seleção de antes e a frase.
  const [lote, setLote] = useState<{ antes: string[]; texto: string } | null>(null)
  const sel = useMemo(() => new Set(selecionados), [selecionados])

  // Hospitais deduplicados por nome, em ordem alfabética.
  const todos = useMemo(() => {
    const mapa = new Map<string, HospitalAgrupado>()
    for (const h of hospitais) {
      const id = normalizar(h.nome)
      const existente = mapa.get(id)
      if (existente) {
        existente.keys.push(h.key)
        for (const op of operadorasDe(h)) {
          if (!existente.operadoras.includes(op)) existente.operadoras.push(op)
        }
      } else {
        mapa.set(id, { id, nome: h.nome, keys: [h.key], operadoras: operadorasDe(h) })
      }
    }
    const lista = Array.from(mapa.values()).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    for (const x of lista) x.operadoras.sort((a, b) => a.localeCompare(b, 'pt-BR'))
    return lista
  }, [hospitais])

  const q = normalizar(busca)
  const visiveis = useMemo(() => (q ? todos.filter((h) => h.id.includes(q)) : todos), [todos, q])

  /** Um hospital conta como marcado quando TODAS as keys dele estão no escopo. */
  const marcado = (h: HospitalAgrupado) => h.keys.every((k) => sel.has(k))
  const nSelecionados = todos.filter(marcado).length
  const todosMarcados = todos.length > 0 && nSelecionados === todos.length

  /** Marca/desmarca um hospital — todas as keys dele de uma vez. */
  function toggleHosp(h: HospitalAgrupado) {
    const next = new Set(sel)
    const estava = marcado(h)
    for (const k of h.keys) {
      if (estava) next.delete(k)
      else next.add(k)
    }
    setLote(null)  // o desfazer vale só até a próxima mudança
    onChange(Array.from(next))
  }

  /** "Todos": marca a lista inteira, com desfazer. */
  function marcarTodos() {
    const mudam = todos.filter((h) => !marcado(h)).length
    if (mudam === 0) return
    const next = new Set(sel)
    for (const h of todos) for (const k of h.keys) next.add(k)
    setLote({ antes: selecionados, texto: `${nHosp(mudam)} ${mudam === 1 ? 'marcado' : 'marcados'}.` })
    onChange(Array.from(next))
  }

  /** "Limpar": zera a seleção inteira, com desfazer. */
  function limparTudo() {
    if (selecionados.length === 0) return
    setLote({ antes: selecionados, texto: `${nHosp(nSelecionados)} ${nSelecionados === 1 ? 'desmarcado' : 'desmarcados'}.` })
    onChange([])
  }

  function desfazerLote() {
    if (!lote) return
    onChange(lote.antes)
    setLote(null)
  }

  return (
    <div style={{ border: '1px solid var(--border-strong)', borderRadius: 10, overflow: 'hidden' }}>
      <div style={{ display: 'flex', gap: 8, padding: 8, borderBottom: '1px solid var(--border)', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
          <input
            className="bm-input"
            placeholder="Buscar hospital…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && busca) { e.preventDefault(); e.stopPropagation(); setBusca('') }
            }}
            style={{ width: '100%', paddingRight: busca ? 36 : undefined }}
          />
          {busca && (
            <button
              type="button"
              className="ops-search-limpar"
              onClick={() => setBusca('')}
              aria-label="Limpar busca"
              title="Limpar busca"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          )}
        </div>
        {!q && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => (todosMarcados ? limparTudo() : marcarTodos())}
            disabled={loading || todos.length === 0}
            style={{ flexShrink: 0 }}
          >
            {todosMarcados ? 'Limpar' : 'Todos'}
          </button>
        )}
      </div>

      <div style={{ maxHeight: 420, overflowY: 'auto' }}>
        {loading && <div style={{ color: 'var(--muted-2)', padding: 14, fontSize: 'var(--t-base)' }}>Carregando hospitais…</div>}

        {!loading && visiveis.length === 0 && (
          <div style={{ color: 'var(--muted)', padding: 14, fontSize: 'var(--t-sm)' }}>
            {q
              ? <>Nenhum hospital com “{busca.trim()}”. Confira a grafia ou busque só por parte do nome.</>
              : 'Nenhum hospital cadastrado.'}
          </div>
        )}

        {/* Lista DENSA em colunas: são dezenas de hospitais, e uma linha por
            item obrigaria a rolar às cegas. */}
        {!loading && visiveis.length > 0 && (
          <div style={{
            padding: '6px 12px 12px', display: 'grid', gap: '1px 14px',
            gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
          }}>
            {visiveis.map((h) => (
              <label
                key={h.id}
                title={h.operadoras.length ? `${h.nome} · ${h.operadoras.join(', ')}` : h.nome}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8, padding: '5px 6px', cursor: 'pointer',
                  borderRadius: 6, fontSize: 'var(--t-sm)',
                  background: marcado(h) ? 'var(--accent-soft)' : 'transparent',
                }}
              >
                <input
                  type="checkbox"
                  checked={marcado(h)}
                  onChange={() => toggleHosp(h)}
                  style={{ accentColor: 'var(--primary)', width: 14, height: 14, flexShrink: 0 }}
                />
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.nome}</span>
                {/* Quantas operadoras o hospital atende. Marcar o hospital
                    cobre todas — o número está aqui para explicar por que o
                    escopo cresce mais que 1 ao marcar uma linha só. */}
                {h.keys.length > 1 && (
                  <span
                    title={h.operadoras.join(', ')}
                    style={{ flexShrink: 0, fontSize: 'var(--t-xs)', color: 'var(--muted)', fontVariantNumeric: 'tabular-nums' }}
                  >
                    {h.keys.length} op.
                  </span>
                )}
              </label>
            ))}
          </div>
        )}
      </div>

      {lote && (
        <div
          role="status"
          style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px',
            borderTop: '1px solid var(--border)', background: 'var(--accent-soft)',
            fontSize: 'var(--t-sm)', color: 'var(--ink)',
          }}
        >
          <span style={{ flex: 1, minWidth: 0 }}>{lote.texto}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={desfazerLote} style={{ flexShrink: 0 }}>
            Desfazer
          </button>
        </div>
      )}

      <div style={{ padding: '10px 14px', borderTop: '1px solid var(--border)', fontSize: 'var(--t-sm)', color: 'var(--muted)' }}>
        {nSelecionados === 0
          ? 'Nenhum hospital selecionado: o usuário verá TODOS os hospitais.'
          : `${nSelecionados === 1 ? '1 hospital selecionado' : `${nSelecionados} hospitais selecionados`}: o usuário verá apenas estes.`}
      </div>
    </div>
  )
}
