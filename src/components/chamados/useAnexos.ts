// Os arquivos escolhidos para a próxima mensagem, antes de ela ser enviada.
//
// Ficam só na tela até o envio: aí sobem um a um e a mensagem leva os ids. Se a
// mensagem falhar, o que já subiu guarda o id e não sobe de novo na tentativa
// seguinte. O texto e os arquivos continuam no lugar até dar certo.
import { useCallback, useEffect, useRef, useState, type DragEvent, type RefObject } from 'react'
import { ApiError } from '../../api/client'
import { useSegurarAtualizacao } from '../../lib/versaoApp'
import { enviarAnexo } from '../../services/chamados.service'
import { ANEXO_MB_MAX, ANEXOS_ACEITOS, ANEXOS_MAX } from './rotulos'

export interface AnexoPendente {
  chave: string
  arquivo: File
  /** Miniatura, quando é imagem que o navegador mostra. */
  url: string | null
}

const extensao = (nome: string) => nome.slice(nome.lastIndexOf('.')).toLowerCase()
const MOSTRAVEL = /^image\/(png|jpeg|webp|gif)$/

export function useAnexos() {
  const [itens, setItens] = useState<AnexoPendente[]>([])
  const [erro, setErro] = useState('')
  const enviados = useRef(new Map<string, number>())
  const serie = useRef(0)
  useSegurarAtualizacao(itens.length > 0)

  // As miniaturas ocupam memória até serem soltas: aqui, as que sobraram quando
  // a conversa fechou sem enviar.
  const atuais = useRef(itens)
  useEffect(() => { atuais.current = itens }, [itens])
  useEffect(() => () => {
    for (const i of atuais.current) if (i.url) URL.revokeObjectURL(i.url)
  }, [])

  const adicionar = useCallback((arquivos: Iterable<File>) => {
    const novos: AnexoPendente[] = []
    let problema = ''
    let vagas = ANEXOS_MAX - atuais.current.length
    for (const arquivo of arquivos) {
      if (!(ANEXOS_ACEITOS as readonly string[]).includes(extensao(arquivo.name))) {
        problema = `${arquivo.name}: envie imagem, PDF, planilha, Word, texto ou e-mail do Outlook.`
      } else if (arquivo.size > ANEXO_MB_MAX * 1024 * 1024) {
        problema = `${arquivo.name} passa de ${ANEXO_MB_MAX} MB.`
      } else if (arquivo.size === 0) {
        problema = `${arquivo.name} está vazio.`
      } else if (vagas <= 0) {
        problema = `São até ${ANEXOS_MAX} arquivos por mensagem.`
      } else {
        vagas -= 1
        serie.current += 1
        novos.push({
          chave: String(serie.current), arquivo,
          url: MOSTRAVEL.test(arquivo.type) ? URL.createObjectURL(arquivo) : null,
        })
      }
    }
    setErro(problema)
    if (novos.length) {
      atuais.current = [...atuais.current, ...novos]
      setItens(atuais.current)
    }
  }, [])

  const remover = useCallback((chave: string) => {
    const saiu = atuais.current.find((i) => i.chave === chave)
    if (saiu?.url) URL.revokeObjectURL(saiu.url)
    atuais.current = atuais.current.filter((i) => i.chave !== chave)
    setItens(atuais.current)
    setErro('')
  }, [])

  const limpar = useCallback(() => {
    for (const i of atuais.current) if (i.url) URL.revokeObjectURL(i.url)
    atuais.current = []
    enviados.current.clear()
    setItens([])
    setErro('')
  }, [])

  /** Sobe o que falta e devolve os ids; null se algum não subiu (o motivo vai em `erro`). */
  const enviar = useCallback(async (): Promise<number[] | null> => {
    setErro('')
    const ids: number[] = []
    for (const { chave, arquivo } of atuais.current) {
      let id = enviados.current.get(chave)
      if (id === undefined) {
        try {
          id = (await enviarAnexo(arquivo)).anexo.id
        } catch (e) {
          setErro(e instanceof ApiError && e.status === 400
            ? `${arquivo.name}: ${e.message}`
            : `Não foi possível enviar ${arquivo.name}. Tente de novo.`)
          return null
        }
        enviados.current.set(chave, id)
      }
      ids.push(id)
    }
    return ids
  }, [])

  /** Soltar arquivos em cima do campo. Sem isto o navegador sairia da tela para
   *  abrir o arquivo solto. */
  const zona = {
    onDragOver: (e: DragEvent) => { if (e.dataTransfer.types.includes('Files')) e.preventDefault() },
    onDrop: (e: DragEvent) => {
      if (e.dataTransfer.files.length === 0) return
      e.preventDefault()
      adicionar(Array.from(e.dataTransfer.files))
    },
  }

  return { itens, erro, adicionar, remover, limpar, enviar, zona }
}

export type AnexosDoCampo = ReturnType<typeof useAnexos>

/** Colar um print (Ctrl+V) em qualquer ponto da tela, sem clicar no campo antes
 *  (17/12/2026, pedido do usuário). `campo` é onde se escreve a mensagem: fica com o
 *  cursor depois, para o Enter já enviar. */
export function useColarPrint(
  adicionar: AnexosDoCampo['adicionar'], campo: RefObject<HTMLElement | null>, ativo: boolean,
) {
  useEffect(() => {
    if (!ativo) return
    const aoColar = (e: ClipboardEvent) => {
      const { files, types } = e.clipboardData ?? {}
      // Texto copiado do Word ou do Excel traz junto uma imagem dele: havendo texto,
      // quem colou quer o texto.
      if (!files?.length || types?.includes('text/plain')) return
      // Com uma janela aberta por cima, o print é dela, e não da conversa de trás.
      const janela = [...document.querySelectorAll('.modal-backdrop')].at(-1)
      if (janela && !janela.contains(campo.current)) return
      e.preventDefault()
      adicionar(Array.from(files))
      if (!document.activeElement?.matches('input, textarea')) campo.current?.focus()
    }
    document.addEventListener('paste', aoColar)
    return () => document.removeEventListener('paste', aoColar)
  }, [adicionar, campo, ativo])
}
