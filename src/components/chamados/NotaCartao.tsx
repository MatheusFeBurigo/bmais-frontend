// Uma nota de atualização como todos a leem. O mesmo cartão aparece na Ajuda, na
// conversa de quem pediu e na prévia de quem escreve: o que se vê antes de
// publicar é o que sai.
import { dataDaNota } from './rotulos'
import './notas.css'

export default function NotaCartao({ titulo, texto, publicadaEm }: {
  titulo: string
  texto: string
  /** Vazio na prévia: ainda não há data. */
  publicadaEm?: string | null
}) {
  return (
    <article className="nota-cartao">
      <header>
        <h4>{titulo}</h4>
        {publicadaEm && <time dateTime={publicadaEm}>{dataDaNota(publicadaEm)}</time>}
      </header>
      <p>{texto}</p>
    </article>
  )
}
