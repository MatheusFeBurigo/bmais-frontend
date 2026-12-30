// Modal: adicionar novo profissional. Extraído de pages/Equipe.tsx.
//
// Só cadastro e acesso (21/12/2026, pedido do usuário): os hospitais e serviços se
// escolhem depois, na ficha dele em Auditores. Ao terminar, a tela oferece esse passo.
//
// O acesso à plataforma (e-mail + senha) nasce aqui também, como na criação de
// usuário de sistema, mas sem escolha de papel: médico ou enfermeiro sai do
// tipo. A conta leva ao portal do profissional, sem nada interno.
import { useState } from 'react'
import type { ProfissionalCriado, ProfTipo } from '../../types/api'
import { Modal } from '../ui'
import { criarProfissional } from '../../services/equipe.service'

// O acesso tem destino próprio: o cadastro fica gravado mesmo que a conta não possa ser
// criada (ex.: e-mail já em uso), e a ficha oferece criar depois.
function mensagemDeConclusao(r: ProfissionalCriado): string {
  const base = r.existing ? 'Profissional já estava cadastrado' : '✓ Profissional adicionado'
  const acesso = r.acesso_erro
    ? ` O acesso à plataforma não foi criado: ${r.acesso_erro} Crie pela ficha dele.`
    : ''
  return `${base}${r.acesso ? ' com acesso à plataforma' : ''}.${acesso}`
}

// Mesma regra do backend (usuarios.validar_credenciais), checada antes de enviar
// para a pessoa corrigir no campo em vez de receber o erro depois.
function erroDoAcesso(email: string, senha: string): string | null {
  if (!email.trim()) return 'Informe o e-mail de acesso do profissional'
  if (!email.includes('@')) return 'Informe um e-mail válido'
  if (senha.length < 6) return 'A senha deve ter ao menos 6 caracteres'
  return null
}

export default function AddProfModal({ onClose, onDone }: {
  onClose: () => void
  /** `novo` = o auditor que acabou de nascer; null quando o nome já estava cadastrado. */
  onDone: (msg: string, novo: { id: number; nome: string } | null) => void
}) {
  const [tipo, setTipo] = useState<ProfTipo>('E')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [saving, setSaving] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function adicionar() {
    const n = nome.trim()
    // O erro fica no próprio formulário, com tudo o que foi digitado ("keep-input-on-error").
    if (!n) { setErro('Informe o nome do profissional.'); return }
    const e = erroDoAcesso(email, senha)
    if (e) { setErro(`${e}.`); return }
    setErro(null)
    setSaving(true)
    try {
      const r = await criarProfissional(n, tipo, { email, password: senha })
      onDone(mensagemDeConclusao(r), r.existing ? null : { id: r.id, nome: n })
    } catch (err) {
      setErro((err as Error).message || 'Não foi possível adicionar. Tente de novo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title="Adicionar auditor"
      largura={560}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={adicionar} disabled={saving}>{saving ? 'Adicionando…' : 'Adicionar auditor'}</button>
        </>
      }
    >
      <div className="ops-grupo">
        <div className="section-label" style={{ margin: '0 0 2px' }}>Dados</div>
        <div className="ops-campos">
          <div className="ops-campo">
            <span className="form-lbl" id="prof-tipo">Tipo</span>
            <div className="ops-seg" role="group" aria-labelledby="prof-tipo">
              {([['E', 'Enfermeiro(a)'], ['M', 'Médico(a) auditor(a)']] as const).map(([v, t]) => (
                <button key={v} type="button" className={`ops-seg-btn${tipo === v ? ' active' : ''}`} aria-pressed={tipo === v}
                  onClick={() => setTipo(v)}>{t}</button>
              ))}
            </div>
          </div>
          <div className="ops-campo">
            <label className="form-lbl" htmlFor="prof-nome">Nome completo</label>
            <input id="prof-nome" type="text" className="bm-input" placeholder="Ex: Ana Clara Souza" value={nome} onChange={(e) => setNome(e.target.value)} autoFocus />
          </div>
        </div>
      </div>

      {/* Acesso à plataforma: o profissional entra com estes dados e vê só o
          portal dele (médico ou enfermeiro, conforme o tipo acima). */}
      <div className="ops-grupo">
        <div className="section-label" style={{ margin: '18px 0 2px' }}>Acesso à plataforma</div>
        <div className="ops-campos">
          <div className="ops-campo">
            <label className="form-lbl" htmlFor="prof-email">E-mail de acesso</label>
            <input id="prof-email" type="email" className="bm-input" placeholder="nome@exemplo.com"
              value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
          </div>
          <div className="ops-campo">
            <label className="form-lbl" htmlFor="prof-senha">Senha inicial</label>
            <div style={{ position: 'relative' }}>
              <input id="prof-senha" type={showPw ? 'text' : 'password'} className="bm-input" placeholder="Mínimo de 6 caracteres"
                value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" style={{ paddingRight: 70 }} />
              <button type="button" onClick={() => setShowPw((v) => !v)} aria-pressed={showPw}
                style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 0, color: 'var(--muted)', cursor: 'pointer', fontSize: 'var(--t-sm)' }}>
                {showPw ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {erro && <p className="ops-erro" role="alert" style={{ marginTop: 12 }}>{erro}</p>}
    </Modal>
  )
}
