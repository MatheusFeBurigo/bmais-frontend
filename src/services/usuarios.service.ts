// Serviço de dados do domínio "usuarios" (contas de acesso/login).
import { apiFetch } from '../api/client'
import type { TipoTecnico, UsuariosPayload, UserRole } from '../types/api'

/** Lista de usuários de acesso (admin only). */
export function fetchUsuarios(): Promise<UsuariosPayload> {
  return apiFetch<UsuariosPayload>('/usuarios')
}

/** Cria um novo usuário de acesso com nome, papel e área: hospitais (técnico)
 *  ou operadoras (operacional). */
export function criarUsuario(
  email: string, password: string, role: UserRole, hospitais: string[] = [],
  nome: string = '', operadoras: string[] = [], tipoTecnico?: TipoTecnico,
): Promise<unknown> {
  return apiFetch('/usuarios', {
    method: 'POST',
    body: { email: email.trim(), password, role, hospitais, operadoras, nome: nome.trim(), tipo_tecnico: tipoTecnico },
  })
}

/** Atualiza nome, papel, área (hospitais/operadoras) e/ou estado (ativo) de um
 *  usuário existente. `ativo: false` SUSPENDE a conta (403 em toda a API, sem
 *  apagar); `true` reativa. */
export function atualizarUsuario(
  userId: string,
  patch: {
    role?: UserRole; hospitais?: string[]; operadoras?: string[]; nome?: string; ativo?: boolean
    tipo_tecnico?: TipoTecnico
  },
): Promise<unknown> {
  return apiFetch(`/usuarios/${userId}`, { method: 'PATCH', body: patch })
}

/** Admin redefine a senha de um usuário existente (não pede a senha atual). */
export function redefinirSenhaUsuario(userId: string, password: string): Promise<unknown> {
  return apiFetch(`/usuarios/${userId}/senha`, { method: 'PATCH', body: { password } })
}

/** Pede que o usuário crie uma senha nova no próximo acesso, sem trocar a
 *  atual: só marca a senha como provisória ("Crie sua senha"). */
export function pedirNovaSenha(userId: string): Promise<unknown> {
  return apiFetch(`/usuarios/${userId}/pedir-nova-senha`, { method: 'POST' })
}

/** Admin apaga uma conta de acesso (profile + vínculos + Auth). Irreversível.
 *  O backend impede apagar a própria conta e o último admin. */
export function apagarUsuario(userId: string): Promise<unknown> {
  return apiFetch(`/usuarios/${userId}`, { method: 'DELETE' })
}

/** O usuário logado troca a própria senha. */
export function alterarMinhaSenha(password: string): Promise<unknown> {
  return apiFetch('/me/senha', { method: 'POST', body: { password } })
}
