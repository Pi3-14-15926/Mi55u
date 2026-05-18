const AUTH_KEY = 'love_admin_auth'
const PWD_KEY = 'love_admin_password'
const DEFAULT_PASSWORD = 'love2026'
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000
const SAVE_PWD_KEY = 'love_admin_save_pwd'
const AUTO_LOGIN_KEY = 'love_admin_auto_login'
const SAVED_PWD_KEY = 'love_admin_saved_pwd'
const SAVED_ROLE_KEY = 'love_admin_saved_role'

export type UserRole = 'male' | 'female'

interface AuthState {
  loggedIn: boolean
  username: string
  timestamp: number
  role: UserRole
}

function getPassword(): string {
  if (typeof window === 'undefined') return DEFAULT_PASSWORD
  return localStorage.getItem(PWD_KEY) || DEFAULT_PASSWORD
}

export function login(password: string, role: UserRole = 'male'): boolean {
  if (password !== getPassword()) return false

  const state: AuthState = {
    loggedIn: true,
    username: 'admin',
    timestamp: Date.now(),
    role: role,
  }
  localStorage.setItem(AUTH_KEY, JSON.stringify(state))
  return true
}

export function logout(): void {
  localStorage.removeItem(AUTH_KEY)
  localStorage.removeItem(AUTO_LOGIN_KEY)
}

export function isLoggedIn(): boolean {
  if (typeof window === 'undefined') return false

  const stored = localStorage.getItem(AUTH_KEY)
  if (!stored) return false

  try {
    const state: AuthState = JSON.parse(stored)
    if (!state.loggedIn) return false
    if (Date.now() - state.timestamp > SESSION_DURATION) {
      logout()
      return false
    }
    return true
  } catch {
    return false
  }
}

export function changePassword(oldPassword: string, newPassword: string): boolean {
  if (oldPassword !== getPassword()) return false
  if (newPassword.length < 4) return false
  localStorage.setItem(PWD_KEY, newPassword)
  return true
}

export function getCurrentRole(): UserRole {
  if (typeof window === 'undefined') return 'male'
  
  const stored = localStorage.getItem(AUTH_KEY)
  if (!stored) return 'male'
  
  try {
    const state: AuthState = JSON.parse(stored)
    return state.role || 'male'
  } catch {
    return 'male'
  }
}

export function isSavePasswordEnabled(): boolean {
  if (typeof window === 'undefined') return false
  return localStorage.getItem(SAVE_PWD_KEY) === 'true'
}

export function isAutoLoginEnabled(): boolean {
  if (typeof window === 'undefined') return false
  return localStorage.getItem(AUTO_LOGIN_KEY) === 'true'
}

export function getSavedPassword(): string {
  if (typeof window === 'undefined') return ''
  return localStorage.getItem(SAVED_PWD_KEY) || ''
}

export function getSavedRole(): UserRole {
  if (typeof window === 'undefined') return 'male'
  return (localStorage.getItem(SAVED_ROLE_KEY) as UserRole) || 'male'
}

export function setSavePassword(enabled: boolean): void {
  localStorage.setItem(SAVE_PWD_KEY, String(enabled))
  if (!enabled) {
    localStorage.removeItem(SAVED_PWD_KEY)
    localStorage.removeItem(SAVED_ROLE_KEY)
  }
}

export function setAutoLogin(enabled: boolean): void {
  localStorage.setItem(AUTO_LOGIN_KEY, String(enabled))
}

export function saveCredentials(password: string, role: UserRole): void {
  localStorage.setItem(SAVED_PWD_KEY, password)
  localStorage.setItem(SAVED_ROLE_KEY, role)
}

export function getRoleDir(): string {
  const role = getCurrentRole()
  return role === 'male' ? 'nan' : 'nv'
}

export function getDataPath(filename: string): string {
  return `${getRoleDir()}/${filename}`
}

export function getPictureDir(date?: string): string {
  const d = date || new Date()
  const dateStr = typeof d === 'string' ? d : `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`
  return `${getRoleDir()}/picture/${dateStr}`
}
