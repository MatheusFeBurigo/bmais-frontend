// Constantes, labels e CSS local da tela Equipe. Extraído de pages/Equipe.tsx.
import type { Profissional, ProfTipo } from '../../types/api'

export const TIPO_LABEL: Record<ProfTipo, string> = {
  E: 'Enfermeiro(a)', M: 'Médico(a) Auditor(a)', O: 'Operador(a) Interno(a)',
}
// Os serviços com os nomes e a ordem da agenda (01/12/2026, pedido do usuário: os mesmos
// nomes em Operações, Auditores e na agenda: Senhas, Contas, Visitas). O código fica na
// gravação (S validação de senha, P análise de conta, V auditoria concorrente).
export const SERVICO_LABEL: Record<string, string> = {
  S: 'Senhas', P: 'Contas', V: 'Visitas', AMB: 'Ambulatório', PS: 'Pronto-socorro',
}
export const SERVICOS = [
  { key: 'S', label: 'Senhas' },
  { key: 'P', label: 'Contas' },
  { key: 'V', label: 'Visitas' },
  { key: 'AMB', label: 'Ambulatório' },
  { key: 'PS', label: 'Pronto-socorro' },
]

export function isAtivo(p: Profissional): boolean {
  return Boolean(p.ativo)
}

export const localStyles = `
.prof-avatar{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;font-weight:700;font-size:13px;color:#fff;flex-shrink:0;font-family:var(--font-mono)}
.prof-avatar.E{background:linear-gradient(135deg,#0E7A53,#065A3D)}
.prof-avatar.M{background:linear-gradient(135deg,#1F6FBE,#0F4D9E)}
.prof-avatar.O{background:linear-gradient(135deg,#D9690C,#A84F09)}

.edit-field label{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.1em;font-weight:600;color:var(--muted);margin-bottom:4px}

/* Onde e o que o auditor faz (01/12/2026). Regras do UI UX Pro Max usadas: campos
   agrupados por assunto ("field-grouping"), uma ação principal por bloco
   ("primary-action"), o que é avançado só aparece quando cabe ("progressive-disclosure"),
   rótulo visível em todo campo ("input-labels"), ritmo de espaço de 4/8 px. */
.ops-grupo{display:grid;gap:12px}
.ops-grupo+.ops-grupo{margin-top:4px}
.ops-campos{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media (max-width:560px){.ops-campos{grid-template-columns:1fr}}
.ops-campo .form-lbl{margin-bottom:6px}
.ops-opc{font-weight:400;text-transform:none;letter-spacing:0;color:var(--muted)}
.ops-nota{font-size:var(--t-sm);color:var(--muted);margin:0;line-height:1.5}
.ops-nota b{color:var(--ink-2);font-weight:600}
.ops-erro{font-size:var(--t-sm);color:var(--danger);margin:0}
.ops-servs{display:flex;flex-wrap:wrap;gap:8px}
.ops-serv-opc{display:inline-flex;align-items:center;gap:6px;padding:5px 12px 5px 9px;min-height:32px;border-radius:99px;border:1px solid var(--border);background:var(--surface);font:inherit;font-size:var(--t-sm);color:var(--ink-2);cursor:pointer;transition:background .12s,border-color .12s,color .12s}
.ops-serv-opc:hover:not(:disabled){border-color:var(--ink-3);color:var(--ink)}
.ops-serv-opc[aria-pressed="true"]{background:var(--primary-soft);border-color:var(--primary-3);color:var(--primary);font-weight:600}
.ops-serv-opc:focus-visible{outline:2px solid var(--primary-3);outline-offset:2px}
.ops-serv-opc:disabled{opacity:.5;cursor:default}
.ops-tags{display:flex;flex-wrap:wrap;gap:6px}
/* Hospitais e serviços na ficha (Auditores) */
.ops-postos-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 4px}
.ops-cidade{font-size:10px;text-transform:uppercase;letter-spacing:.08em;font-weight:700;color:var(--muted);margin:14px 0 6px}
.ops-hosp{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid var(--border);border-radius:var(--r-sm);background:var(--surface);margin-bottom:6px}
.ops-hosp-t{flex:1;min-width:0}
.ops-hosp .ops-tags{max-width:300px;justify-content:flex-end}
.ops-hosp-nome{font-weight:600;color:var(--ink);font-size:var(--t-sm)}
.ops-hosp-sub{font-size:var(--t-sm);color:var(--muted);margin-top:2px}
.ops-vazio{padding:18px 8px;text-align:center;color:var(--muted);font-size:var(--t-sm)}
.ops-painel{border:1px solid var(--border);border-radius:var(--r-md);background:var(--surface-3);padding:14px;margin:10px 0 12px;display:grid;gap:14px}
.ops-painel-t{font-size:var(--t-md);font-weight:600;color:var(--ink)}
.ops-painel-pe{display:flex;justify-content:flex-end;gap:8px}
.ops-ficha-t{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:0 0 10px}
.ops-ficha-t h3{margin:0;font-size:var(--t-md);font-weight:600;color:var(--ink)}
.ops-texto{min-height:60px;resize:vertical;font-family:inherit}
`
