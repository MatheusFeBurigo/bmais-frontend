// A conversa de um chamado: cabeçalho, mensagens e o campo de resposta.
// Componente puro: recebe a conversa pronta e devolve as ações por callback.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Badge } from '../ui'
import { ROLE_LABEL } from '../../lib/usuarioRoles'
import type { ConversaChamado } from '../../services/chamados.service'
import { AnexosDaMensagem, AnexosPendentes, BotaoAnexar } from './Anexos'
import NotaCartao from './NotaCartao'
import {
  MENSAGEM_MAX, STATUS_LABEL, STATUS_VARIANT, etapaParaQuemAbriu, finalizado, iniciais, quando,
} from './rotulos'
import { useAnexos, useColarPrint } from './useAnexos'

interface Props {
  conversa: ConversaChamado
  /** Quem lê é do suporte (mostra de quem é o chamado). */
  atende: boolean
  enviando: boolean
  mudandoSituacao: boolean
  /** Devolve true se a mensagem foi aceita: só então o campo é limpo. */
  onEnviar: (texto: string, anexos: number[]) => Promise<boolean>
  /** A linha de quem atende: a etapa no quadro e a nota de atualização. */
  trabalho?: ReactNode
  /** O "⋮" da tarefa, no lugar dos botões do chamado. */
  menu?: ReactNode
  /** Aberta por cima do quadro: fecha no "✕", em vez de voltar à lista. */
  naGaveta?: boolean
  onEncerrar: () => void
  onCancelar: () => void
  onReabrir: () => void
  onVoltar: () => void
}

const IconVoltar = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 12H5M11 18l-6-6 6-6" /></svg>
)

const IconEnviar = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4Z" /></svg>
)

export default function Conversa({
  conversa, atende, enviando, mudandoSituacao, onEnviar, onEncerrar, onCancelar, onReabrir,
  onVoltar, trabalho, menu, naGaveta = false,
}: Props) {
  const { chamado, mensagens, nota } = conversa
  const [texto, setTexto] = useState('')
  const [subindo, setSubindo] = useState(false)
  const anexos = useAnexos()
  const ocupado = enviando || subindo
  const temOQueEnviar = texto.trim() !== '' || anexos.itens.length > 0
  const fim = useRef<HTMLDivElement>(null)
  const campo = useRef<HTMLTextAreaElement>(null)
  const terminou = finalizado(chamado.status)
  useColarPrint(anexos.adicionar, campo, !terminou && !ocupado)
  // Tarefa de quem atende: não há outro lado, só título, detalhes e anotações.
  const tarefa = !!chamado.interno
  const etapa = atende ? null : etapaParaQuemAbriu(chamado)
  const quem = chamado.meu ? 'você' : (chamado.autor_nome ?? chamado.autor_email ?? 'Sem nome')

  // Mensagem nova (minha ou do outro lado) rola para o fim. Depende da
  // QUANTIDADE, e não da lista: a revalidação devolve uma lista nova a cada
  // 10s, e rolar nela arrancaria a pessoa do trecho antigo que está relendo.
  useEffect(() => {
    fim.current?.scrollIntoView({ block: 'end' })
  }, [chamado.id, mensagens.length, nota?.id])

  // O campo cresce com o texto até o max-height do CSS; daí em diante rola.
  // Com altura fixa, o texto longo rolava dentro e a linha de cima saía cortada.
  // Para medir, o campo encolhe por um instante: o rodapé fica preso na altura
  // atual (senão a lista de mensagens perde a rolagem) e a rolagem do próprio
  // campo é devolvida (senão o texto longo pula para o começo a cada tecla).
  useLayoutEffect(() => {
    const el = campo.current
    if (!el) return
    const rodape = el.parentElement
    if (rodape) rodape.style.height = `${rodape.offsetHeight}px`
    const rolagem = el.scrollTop
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`
    el.scrollTop = rolagem
    if (rodape) rodape.style.height = ''
  }, [texto])

  async function enviar() {
    if (!temOQueEnviar || ocupado) return
    setSubindo(true)
    const ids = await anexos.enviar()
    const foi = ids !== null && await onEnviar(texto.trim(), ids)
    setSubindo(false)
    if (!foi) return
    setTexto('')
    anexos.limpar()
  }

  return (
    <section className="chm-conversa" aria-label={`${tarefa ? 'Tarefa' : 'Chamado'}: ${chamado.assunto}`}>
      <header className="chm-conv-topo">
        {!naGaveta && (
          <button type="button" className="btn btn-ghost btn-sm chm-conv-voltar"
            onClick={onVoltar} aria-label="Voltar à lista" title="Voltar à lista">
            <IconVoltar />
          </button>
        )}
        <div className="chm-conv-titulos">
          <h2 className="chm-conv-assunto">{chamado.assunto}</h2>
          {tarefa ? (
            <p className="chm-conv-meta">Tarefa criada por {quem} em {quando(chamado.criado_em)}</p>
          ) : (
            <p className="chm-conv-meta">
              <Badge variant={STATUS_VARIANT[chamado.status]} dot>{STATUS_LABEL[chamado.status]}</Badge>
              {etapa && <span>Etapa: <strong>{etapa}</strong></span>}
              {!atende && <span>Aberto em {quando(chamado.criado_em)}</span>}
            </p>
          )}
          {/* Para quem atende: quem abriu o chamado, com papel e e-mail. É a
              pessoa a quem a resposta vai, e o e-mail é o contato quando a
              dúvida não se resolve por aqui. */}
          {atende && !tarefa && (
            <p className="chm-conv-autor">
              <span className="chm-avatar" aria-hidden="true">
                {iniciais(chamado.autor_nome, chamado.autor_email)}
              </span>
              <span className="chm-conv-autor-txt">
                <span>
                  Aberto por <strong>{quem}</strong>
                  {chamado.autor_role && (
                    <> · {ROLE_LABEL[chamado.autor_role] ?? chamado.autor_role}</>
                  )}
                </span>
                <span className="chm-conv-autor-sub">
                  {chamado.autor_email && <>{chamado.autor_email} · </>}
                  {quando(chamado.criado_em)}
                </span>
              </span>
            </p>
          )}
          {trabalho && <div className="chm-conv-trabalho">{trabalho}</div>}
        </div>
        {/* O servidor diz o que esta pessoa pode fazer: cancelar é de quem
            abriu, encerrar é do suporte. Cancelar vem primeiro e sem destaque,
            longe do botão que o suporte mais usa. */}
        {tarefa && !terminou && menu}
        {chamado.pode_cancelar && !tarefa && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCancelar}
            disabled={mudandoSituacao}>
            Cancelar chamado
          </button>
        )}
        {chamado.pode_encerrar && (
          <button type="button" className="btn btn-outline btn-sm" onClick={onEncerrar}
            disabled={mudandoSituacao}>
            Encerrar
          </button>
        )}
        {naGaveta && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onVoltar}
            aria-label="Fechar" title="Fechar">✕</button>
        )}
      </header>

      <div className="chm-mensagens">
        {/* A tarefa criada só com o título tem os detalhes em branco. */}
        {mensagens.filter((m) => m.texto || m.anexos?.length).map((m) => (
          <div key={m.id} className={`chm-msg${m.minha ? ' minha' : ''}`}>
            <div className="chm-msg-quem">
              <span className="chm-msg-nome">{m.minha ? 'Você' : (m.autor_nome ?? 'Sem nome')}</span>
              {m.do_suporte && <span className="chm-msg-selo">Suporte</span>}
              <span className="chm-msg-hora">{quando(m.criado_em)}</span>
            </div>
            {m.texto && <div className="chm-msg-texto">{m.texto}</div>}
            {!!m.anexos?.length && <AnexosDaMensagem anexos={m.anexos} />}
          </div>
        ))}
        {/* O que saiu deste chamado, como foi publicado para todos. */}
        {nota && (
          <div className="chm-conv-nota">
            <span className="chm-conv-nota-rot">Atualização publicada</span>
            <NotaCartao titulo={nota.titulo} texto={nota.texto} publicadaEm={nota.publicada_em} />
          </div>
        )}
        <div ref={fim} />
      </div>

      {terminou ? (
        <div className="chm-encerrado">
          <span>
            {tarefa ? 'Tarefa excluída' : chamado.status === 'cancelado' ? 'Chamado cancelado' : 'Chamado encerrado'}
          </span>
          {chamado.pode_reabrir && (
            <button type="button" className="btn btn-outline btn-sm" onClick={onReabrir}
              disabled={mudandoSituacao}>
              Reabrir
            </button>
          )}
        </div>
      ) : (
        <form className="chm-escrever" {...anexos.zona}
          onSubmit={(e) => { e.preventDefault(); void enviar() }}>
          <AnexosPendentes anexos={anexos} enviando={ocupado} />
          <BotaoAnexar anexos={anexos} desabilitado={ocupado} />
          <textarea ref={campo} className="bm-input chm-campo" rows={2} value={texto}
            maxLength={MENSAGEM_MAX} aria-label={tarefa ? 'Anotação' : 'Mensagem'}
            placeholder={tarefa ? 'Escreva uma anotação ou cole um print' : 'Escreva sua mensagem ou cole um print'}
            disabled={ocupado}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              // Enter envia, Shift+Enter quebra a linha. Durante a composição
              // (acento, teclado de outro idioma) o Enter confirma a letra.
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                void enviar()
              }
            }} />
          <button type="submit" className="btn btn-primary" disabled={ocupado || !temOQueEnviar}>
            {!tarefa && <IconEnviar />}
            {tarefa ? (ocupado ? 'Anotando…' : 'Anotar') : (ocupado ? 'Enviando…' : 'Enviar')}
          </button>
        </form>
      )}
    </section>
  )
}
