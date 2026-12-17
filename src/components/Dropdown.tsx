// Campo de escolha com a lista do próprio sistema, no lugar da lista que o
// computador desenha no <select> (17/12/2026). `Dropdown` escolhe uma opção;
// `DropdownMarcar` marca várias. Pelo teclado funcionam como um <select>: setas,
// Home/End, a primeira letra, Enter e Esc.
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'

const Seta = (
  <svg className="dd-seta" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
       strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
)
const Marca = (
  <svg className="dd-marca" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"
       strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
)

const classeCampo = (aberto: boolean, ligado?: boolean) => `bm-input dd-campo${ligado ? ' on' : ''}${aberto ? ' aberto' : ''}`

/** O painel que abre sob o campo: fecha no clique fora, no Esc e quando o foco sai;
 *  sem espaço embaixo abre para cima, e sem espaço à direita encosta na direita. */
function usePainel() {
  const [aberto, setAberto] = useState(false)
  const [lado, setLado] = useState('')
  const caixa = useRef<HTMLDivElement>(null)
  const painel = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!aberto || !caixa.current || !painel.current) return
    const c = caixa.current.getBoundingClientRect()
    const { offsetWidth: larg, offsetHeight: alt } = painel.current
    const acima = c.bottom + alt + 8 > window.innerHeight && c.top > alt + 8
    const direita = c.left + larg + 8 > document.documentElement.clientWidth
    setLado(`${acima ? ' acima' : ''}${direita ? ' direita' : ''}`)
  }, [aberto])

  useEffect(() => {
    if (!aberto) return
    const fora = (ev: MouseEvent) => { if (!caixa.current?.contains(ev.target as Node)) setAberto(false) }
    const esc = (ev: globalThis.KeyboardEvent) => {
      if (ev.key !== 'Escape') return
      setAberto(false)
      caixa.current?.querySelector('button')?.focus()
    }
    const saiu = (ev: FocusEvent) => { if (!caixa.current?.contains(ev.target as Node)) setAberto(false) }
    document.addEventListener('mousedown', fora)
    document.addEventListener('keydown', esc)
    document.addEventListener('focusin', saiu)
    return () => {
      document.removeEventListener('mousedown', fora)
      document.removeEventListener('keydown', esc)
      document.removeEventListener('focusin', saiu)
    }
  }, [aberto])

  return { aberto, setAberto, caixa, painel, classePainel: `dd-painel${lado}` }
}

export interface OpcaoDropdown<T> {
  valor: T
  texto: string
  /** O que o campo fechado mostra, quando não é o próprio texto ("Leito: todos"). */
  noCampo?: string
}

export function Dropdown<T extends string | number | null>({ rotulo, valor, opcoes, onMudar, ligado, classe = '' }: {
  /** O nome do campo, para o leitor de tela. */
  rotulo: string
  valor: T
  opcoes: Array<OpcaoDropdown<T>>
  onMudar: (valor: T) => void
  /** Há uma escolha que recorta a lista: o campo fica na cor de destaque. */
  ligado?: boolean
  classe?: string
}) {
  const { aberto, setAberto, caixa, painel, classePainel } = usePainel()
  const id = useId()
  const atual = Math.max(0, opcoes.findIndex((o) => o.valor === valor))
  const [foco, setFoco] = useState(atual)

  const abrir = () => { setFoco(atual); setAberto(true) }
  const escolher = (i: number) => {
    setAberto(false)
    if (opcoes[i].valor !== valor) onMudar(opcoes[i].valor)
  }

  function tecla(ev: KeyboardEvent) {
    const fim = opcoes.length - 1
    if (!aberto) {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); abrir() }
      return
    }
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); escolher(foco); return }
    let para = -1
    if (ev.key === 'ArrowDown') para = Math.min(fim, foco + 1)
    else if (ev.key === 'ArrowUp') para = Math.max(0, foco - 1)
    else if (ev.key === 'Home') para = 0
    else if (ev.key === 'End') para = fim
    else if (ev.key.length === 1) {
      const letra = ev.key.toLowerCase()
      const ordem = opcoes.map((_, i) => (foco + 1 + i) % opcoes.length)
      para = ordem.find((i) => opcoes[i].texto.toLowerCase().startsWith(letra)) ?? -1
    } else return
    ev.preventDefault()
    if (para >= 0) setFoco(para)
  }

  return (
    <div className={`dd ${classe}`} ref={caixa}>
      <button type="button" className={classeCampo(aberto, ligado)} role="combobox" aria-label={rotulo}
              aria-haspopup="listbox" aria-expanded={aberto} aria-controls={aberto ? id : undefined}
              aria-activedescendant={aberto ? `${id}-${foco}` : undefined}
              onClick={() => (aberto ? setAberto(false) : abrir())} onKeyDown={tecla}>
        <span className="dd-texto">{opcoes[atual]?.noCampo ?? opcoes[atual]?.texto}</span>
        {Seta}
      </button>
      {aberto && (
        <div ref={painel} id={id} className={classePainel} role="listbox" aria-label={rotulo}>
          {opcoes.map((o, i) => (
            <div key={String(o.valor)} id={`${id}-${i}`} role="option" aria-selected={i === atual}
                 className={`dd-item${i === foco ? ' foco' : ''}`}
                 // O foco segue no campo: é ele que ouve o teclado.
                 onMouseDown={(ev) => ev.preventDefault()}
                 onMouseEnter={() => setFoco(i)} onClick={() => escolher(i)}>
              <span>{o.texto}</span>
              {i === atual && Marca}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export interface ItemMarcar {
  texto: string
  marcado: boolean
  onMudar: (marcado: boolean) => void
  desabilitado?: boolean
  dica?: string
  /** Um traço antes deste item. */
  separado?: boolean
}

export function DropdownMarcar({ rotulo, texto, itens, ligado, dica, classe = '' }: {
  rotulo: string
  /** O que o campo fechado mostra. */
  texto: string
  itens: ItemMarcar[]
  ligado?: boolean
  dica?: string
  classe?: string
}) {
  const { aberto, setAberto, caixa, painel, classePainel } = usePainel()

  // As setas andam pelas caixas, como na lista de uma escolha só.
  function tecla(ev: KeyboardEvent) {
    if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return
    ev.preventDefault()
    if (!aberto) { setAberto(true); return }
    const caixas = [...(painel.current?.querySelectorAll<HTMLInputElement>('input:not(:disabled)') ?? [])]
    const i = caixas.indexOf(document.activeElement as HTMLInputElement)
    caixas[ev.key === 'ArrowDown' ? Math.min(caixas.length - 1, i + 1) : Math.max(0, i - 1)]?.focus()
  }

  return (
    <div className={`dd ${classe}`} ref={caixa} onKeyDown={tecla}>
      <button type="button" className={classeCampo(aberto, ligado)} aria-label={`${rotulo}: ${texto}`} title={dica}
              aria-haspopup="true" aria-expanded={aberto} onClick={() => setAberto((v) => !v)}>
        <span className="dd-texto">{texto}</span>
        {Seta}
      </button>
      {aberto && (
        <div ref={painel} className={classePainel} role="group" aria-label={rotulo}>
          {itens.map((it) => (
            <label key={it.texto} title={it.dica}
                   className={`dd-item dd-caixa${it.separado ? ' separado' : ''}${it.desabilitado ? ' off' : ''}`}>
              <input type="checkbox" checked={it.marcado} disabled={it.desabilitado}
                     onChange={(ev) => it.onMudar(ev.target.checked)} />
              <span className="dd-quadro">{Marca}</span>
              <span>{it.texto}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
