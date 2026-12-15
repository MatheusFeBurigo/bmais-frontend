// Modal: adicionar novo profissional. Extraído de pages/Equipe.tsx.
//
// Os hospitais sob responsabilidade dele são escolhidos AQUI, no cadastro.
// Antes a escala só podia ser montada depois, na ficha, o que obrigava quem
// cadastra um auditor a fazer dois gestos para uma coisa que ele já sabe de
// cara: "este médico cuida destes hospitais". Marcar o hospital JÁ é a escolha
// (sem o passo "incluir na lista", que confundia); tudo vai num pedido só e o
// backend grava o profissional e os hospitais com o id recém-criado.
//
// 01/12/2026 (pedido do usuário: Operações diz onde e o que o auditor faz): os
// serviços que ele presta se marcam juntos (Senhas, Contas, Visitas...), com o dia em
// que começam e, em Senhas, o tipo de dia; cada hospital marcado recebe todos. Os
// campos vêm em três grupos com título (dados, acesso, onde ele trabalha), como pede o
// UI UX Pro Max ("field-grouping"), e o tipo de dia só aparece com Senhas marcado
// ("progressive-disclosure"). Serviço diferente por hospital se ajusta na ficha.
//
// A escolha é por CIDADE (ver SeletorEscala): um médico auditor costuma cobrir
// vários hospitais de uma cidade, em mais de uma operadora, e o formulário
// antigo pedia um por vez tendo a operadora como primeiro passo.
//
// O acesso à plataforma (e-mail + senha) nasce aqui também, como na criação de
// usuário de sistema, mas sem escolha de papel: médico ou enfermeiro sai do
// tipo. A conta leva ao portal do profissional, sem nada interno.
import { useState } from 'react'
import type { ProfissionalCriado, ProfTipo } from '../../types/api'
import type { TipoDia } from '../../services/postos.service'
import { Modal } from '../ui'
import { criarProfissional } from '../../services/equipe.service'
import { useTodosHospitais } from '../../hooks/useEquipe'
import { dataBR, hojeISO } from '../../lib/datas'
import SeletorEscala from './SeletorEscala'
import { ServicosEscolha, TipoDiaEscolha } from './ServicosEscolha'
import { listaDeServicos } from './servicosPosto'

// Mensagem de conclusão: diz o que aconteceu com o profissional E com os
// postos, porque os dois podem ter destinos diferentes (não há transação: o
// cadastro fica gravado mesmo que os postos não entrem).
function mensagemDeConclusao(r: ProfissionalCriado, nHosp: number): string {
  const base = r.existing ? 'Profissional já estava cadastrado' : '✓ Profissional adicionado'
  // O acesso tem destino próprio: o cadastro fica gravado mesmo que a conta
  // não possa ser criada (ex.: e-mail já em uso), e a ficha oferece criar depois.
  const acesso = r.acesso_erro
    ? ` O acesso à plataforma não foi criado: ${r.acesso_erro} Crie pela ficha dele.`
    : ''
  if (nHosp === 0) return `${base}${r.acesso ? ' com acesso à plataforma' : ''}.${acesso}`
  if (r.postos_erro) return `${base}, mas os hospitais não entraram: ${r.postos_erro} Adicione pela ficha dele.${acesso}`
  return `${base} com ${nHosp} ${nHosp === 1 ? 'hospital' : 'hospitais'}.${acesso}`
}

// Mesma regra do backend (usuarios.validar_credenciais), checada antes de enviar
// para a pessoa corrigir no campo em vez de receber o erro depois.
function erroDoAcesso(email: string, senha: string): string | null {
  if (!email.trim()) return 'Informe o e-mail de acesso do profissional'
  if (!email.includes('@')) return 'Informe um e-mail válido'
  if (senha.length < 6) return 'A senha deve ter ao menos 6 caracteres'
  return null
}

export default function AddProfModal({ opsLista, onClose, onDone }: {
  opsLista: Array<{ key: string; nome: string }>
  onClose: () => void
  onDone: (msg: string) => void
  /** Não é mais usado: o erro fica no próprio formulário (01/12/2026). */
  onError?: (msg: string) => void
}) {
  const [tipo, setTipo] = useState<ProfTipo>('E')
  const [nome, setNome] = useState('')
  /** hospital_keys marcadas (uma por operadora do hospital). */
  const [marcados, setMarcados] = useState<Set<string>>(new Set())
  const [servicos, setServicos] = useState<string[]>([])
  const [tipoDia, setTipoDia] = useState<TipoDia | ''>('')
  const [desde, setDesde] = useState(hojeISO())
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [saving, setSaving] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  // Todos os hospitais de uma vez: a escolha é por cidade, não por operadora,
  // então não há um passo anterior que estreite a lista.
  const { data: hospitais, isLoading: carregandoHospitais } = useTodosHospitais()
  const nHosp = marcados.size

  async function adicionar() {
    const n = nome.trim()
    // O erro fica no próprio formulário, com tudo o que foi digitado ("keep-input-on-error").
    if (!n) { setErro('Informe o nome do profissional.'); return }
    const e = erroDoAcesso(email, senha)
    if (e) { setErro(`${e}.`); return }
    if (nHosp > 0 && servicos.length === 0) { setErro('Escolha os serviços que ele presta nos hospitais marcados.'); return }
    if (nHosp > 0 && !desde) { setErro('Informe a partir de quando ele começa.'); return }
    setErro(null)
    setSaving(true)
    try {
      const itens = (hospitais ?? []).filter((h) => marcados.has(h.key))
        .map((h) => ({ hospital_key: h.key, operadora_key: h.operadora_key || '' }))
      const r = await criarProfissional(n, tipo, [], { email, password: senha }, itens.length ? {
        itens, servicos, data_inicio: desde, tipo_dia: servicos.includes('S') && tipoDia ? tipoDia : null,
      } : undefined)
      onDone(mensagemDeConclusao(r, nHosp))
    } catch (err) {
      setErro((err as Error).message || 'Não foi possível adicionar. Tente de novo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title="Adicionar auditor"
      largura={620}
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

      {/* Onde ele trabalha: serviços, desde quando e os hospitais. */}
      <div className="ops-grupo">
        <div className="section-label" style={{ margin: '18px 0 2px' }}>Onde ele trabalha</div>
        <div className="ops-campo">
          <span className="form-lbl" id="prof-servicos">Serviços que ele presta</span>
          <ServicosEscolha rotuloId="prof-servicos" valor={servicos} onChange={setServicos} disabled={saving} />
        </div>
        <div className="ops-campos">
          <div className="ops-campo">
            <label className="form-lbl" htmlFor="prof-desde">A partir de</label>
            <input id="prof-desde" type="date" className="bm-input" value={desde} onChange={(e) => setDesde(e.target.value)} />
          </div>
          {servicos.includes('S') && (
            <div className="ops-campo">
              <span className="form-lbl" id="prof-tipo-dia">Senhas em</span>
              <TipoDiaEscolha rotuloId="prof-tipo-dia" valor={tipoDia} onChange={setTipoDia} disabled={saving} />
            </div>
          )}
        </div>
        <div className="ops-campo">
          <span className="form-lbl">
            Hospitais
            {nHosp > 0 && <span style={{ marginLeft: 6, color: 'var(--primary-3)' }}>{nHosp}</span>}
          </span>
          <SeletorEscala
            hospitais={hospitais ?? []}
            opsLista={opsLista}
            marcados={marcados}
            onMarcar={setMarcados}
            onAdicionar={() => {}}
            loading={carregandoHospitais}
          />
        </div>
        {nHosp > 0 && servicos.length > 0 && (
          <p className="ops-nota">
            <b>{listaDeServicos(servicos)}</b> em <b>{nHosp} {nHosp === 1 ? 'hospital' : 'hospitais'}</b>, a partir de {dataBR(desde)}.
            Serviço diferente em algum hospital se ajusta depois, na ficha dele.
          </p>
        )}
        {nHosp === 0 && (
          <p className="ops-nota">Sem hospital marcado, ele entra só com o cadastro; os hospitais podem vir depois, pela ficha.</p>
        )}
      </div>
      {erro && <p className="ops-erro" role="alert" style={{ marginTop: 12 }}>{erro}</p>}
    </Modal>
  )
}
