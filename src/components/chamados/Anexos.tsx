// Anexos dos chamados: o botão de anexar, os arquivos à espera do envio e os que
// já estão numa mensagem.
import { useEffect, useRef, useState } from 'react'
import { apiAbrir, apiDownload } from '../../api/client'
import { useImagemAnexo } from '../../hooks/useChamados'
import { caminhoDoAnexo, type AnexoChamado } from '../../services/chamados.service'
import { ANEXOS_ACEITOS, tamanho } from './rotulos'
import type { AnexosDoCampo } from './useAnexos'

export const IconClipe = ({ size = 15 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m20.5 11.5-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.9-8.9a3.7 3.7 0 0 1 5.2 5.2l-8.9 8.9a1.8 1.8 0 0 1-2.6-2.6l8.2-8.2" /></svg>
)

const IconArquivo = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6.5 3.5h8l3.5 3.5v13.5H6.5z" /><path d="M14.5 3.5V7H18" /></svg>
)

export function BotaoAnexar({ anexos, desabilitado, comTexto }: {
  anexos: AnexosDoCampo
  desabilitado?: boolean
  /** No formulário de abertura, o botão diz o que faz; na conversa, basta o clipe. */
  comTexto?: boolean
}) {
  const campo = useRef<HTMLInputElement>(null)
  return (
    <>
      <button type="button" className={`btn btn-outline${comTexto ? ' btn-sm' : ' chm-clipe'}`}
        disabled={desabilitado} onClick={() => campo.current?.click()}
        title="Anexar imagem ou arquivo" aria-label={comTexto ? undefined : 'Anexar imagem ou arquivo'}>
        <IconClipe />
        {comTexto && 'Anexar'}
      </button>
      <input ref={campo} type="file" multiple hidden accept={ANEXOS_ACEITOS.join(',')}
        onChange={(e) => {
          anexos.adicionar(Array.from(e.target.files ?? []))
          // Escolher o mesmo arquivo depois de tirá-lo tem de valer de novo.
          e.target.value = ''
        }} />
    </>
  )
}

/** Os arquivos escolhidos, com a saída de cada um, e o que deu errado. */
export function AnexosPendentes({ anexos, enviando }: { anexos: AnexosDoCampo; enviando: boolean }) {
  if (anexos.itens.length === 0 && !anexos.erro) return null
  return (
    <div className="chm-pendentes">
      {anexos.itens.map(({ chave, arquivo, url }) => (
        <span key={chave} className="chm-pendente">
          {url ? <img src={url} alt="" /> : <IconArquivo />}
          <span className="chm-pendente-nome" title={arquivo.name}>{arquivo.name}</span>
          <button type="button" onClick={() => anexos.remover(chave)} disabled={enviando}
            aria-label={`Tirar ${arquivo.name}`} title="Tirar">✕</button>
        </span>
      ))}
      {anexos.erro && <p className="chm-erro" role="alert">{anexos.erro}</p>}
    </div>
  )
}

/** Os anexos de uma mensagem: imagem em miniatura, o resto pelo nome. */
export function AnexosDaMensagem({ anexos }: { anexos: AnexoChamado[] }) {
  const [erro, setErro] = useState('')
  const abrir = (a: AnexoChamado) => {
    setErro('')
    const emAba = a.imagem || a.nome.toLowerCase().endsWith('.pdf')
    const acao = emAba ? apiAbrir(caminhoDoAnexo(a.id)) : apiDownload(caminhoDoAnexo(a.id), a.nome)
    acao.catch(() => setErro('Não foi possível abrir o arquivo. Tente de novo.'))
  }
  return (
    <div className="chm-anexos">
      {anexos.map((a) => (a.imagem
        ? <Miniatura key={a.id} anexo={a} onAbrir={() => abrir(a)} />
        : (
          <button key={a.id} type="button" className="chm-arquivo" onClick={() => abrir(a)} title={a.nome}>
            <IconArquivo />
            <span className="chm-arquivo-nome">{a.nome}</span>
            <span className="chm-arquivo-tam">{tamanho(a.tamanho)}</span>
          </button>
        )))}
      {erro && <p className="chm-erro" role="alert">{erro}</p>}
    </div>
  )
}

function Miniatura({ anexo, onAbrir }: { anexo: AnexoChamado; onAbrir: () => void }) {
  const { data, isError } = useImagemAnexo(anexo.id)
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!data) return
    const u = URL.createObjectURL(data)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [data])
  return (
    <button type="button" className="chm-miniatura" onClick={onAbrir} title={anexo.nome}
      aria-label={`Abrir a imagem ${anexo.nome}`}>
      {url ? <img src={url} alt="" /> : <span>{isError ? 'Imagem indisponível' : 'Carregando…'}</span>}
    </button>
  )
}
