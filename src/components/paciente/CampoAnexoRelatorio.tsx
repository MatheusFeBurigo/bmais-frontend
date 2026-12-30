// Documento do relatório (07/12/2026, pedido: "ainda não temos o botão de anexar
// documento dentro do Registro de relatório"). Um arquivo por relatório, foto ou
// PDF até 25 MB, que vai junto no registro (o App do auditor manda o mesmo na
// prorrogação). Só no registro novo: a correção mantém o documento que já tem.
// O estado vem de `useFormRelatorio`; aqui é só a apresentação, para a modal da
// ficha, o painel lateral e a anotação da timeline (29/12/2026).
import { useRef } from 'react'
import { ANEXO_ACEITOS, type FormRelatorio } from './useFormRelatorio'

function tamanho(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}

const Clipe = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
       strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
  </svg>
)

export function CampoAnexoRelatorio({ form, comRotulo = true }: {
  form: Pick<FormRelatorio, 'anexo' | 'salvando'>
  /** A modal põe o título da seção; o painel lateral usa o rótulo do campo. */
  comRotulo?: boolean
}) {
  const entrada = useRef<HTMLInputElement>(null)
  const a = form.anexo
  if (!a) return null
  const desab = form.salvando
  const abrir = () => entrada.current?.click()
  return (
    <div>
      {comRotulo && <span className="form-lbl">Documento</span>}
      <input ref={entrada} type="file" accept={ANEXO_ACEITOS} style={{ display: 'none' }} tabIndex={-1} aria-hidden="true"
             onChange={(e) => { a.escolher(e.target.files?.[0] ?? null); e.target.value = '' }} />
      {a.arquivo ? (
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0, maxWidth: '100%', color: 'var(--ink)' }}
                title={a.arquivo.name}>
            <Clipe />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.arquivo.name}</span>
            <span className="t-muted" style={{ fontSize: 'var(--t-sm)', whiteSpace: 'nowrap' }}>{tamanho(a.arquivo.size)}</span>
          </span>
          <button type="button" className="btn btn-outline btn-sm" onClick={abrir} disabled={desab}>Trocar</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => a.escolher(null)} disabled={desab}>Tirar</button>
        </div>
      ) : (
        <div className="row" style={{ gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={abrir} disabled={desab}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Clipe />
            Anexar documento
          </button>
          <span className="t-muted" style={{ fontSize: 'var(--t-sm)' }}>Opcional · foto ou PDF, até 25 MB</span>
        </div>
      )}
      {a.erro && (
        // Mesmo aviso dos campos da modal (`.rr-grupo-erro`).
        <div role="alert" style={{
          marginTop: 8, padding: '8px 12px', borderRadius: 'var(--r-sm)',
          background: 'var(--danger-bg)', color: 'var(--danger-2)', fontSize: 'var(--t-sm)',
        }}>{a.erro}</div>
      )}
    </div>
  )
}
