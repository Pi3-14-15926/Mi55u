const AUTH_KEY = 'love_admin_auth'
const FILES_AUTH_KEY = 'love_files_auth'
const PWD_KEY = 'love_admin_password'
const DEFAULT_PASSWORD = 'love2026'
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000
const SAVE_PWD_KEY = 'love_admin_save_pwd'
const AUTO_LOGIN_KEY = 'love_admin_auto_login'
const SAVED_PWD_KEY = 'love_admin_saved_pwd'
const SAVED_ROLE_KEY = 'love_admin_saved_role'

export type UserRole = 'admin' | 'male' | 'female' | 'guest'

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

export function login(password: string, role: UserRole = 'admin'): boolean {
  // 管理后台登录必须验证密码
  if (password !== getPassword()) return false

  const state: AuthState = {
    loggedIn: true,
    username: role === 'admin' ? 'admin' : role,
    timestamp: Date.now(),
    role: role,
  }
  localStorage.setItem(AUTH_KEY, JSON.stringify(state))
  return true
}

export function loginAsGuest(): void {
  const state: AuthState = {
    loggedIn: true,
    username: 'guest',
    timestamp: Date.now(),
    role: 'guest',
  }
  localStorage.setItem(AUTH_KEY, JSON.stringify(state))
}

export function logout(): void {
  localStorage.removeItem(AUTH_KEY)
  localStorage.removeItem(FILES_AUTH_KEY)
  localStorage.removeItem(AUTO_LOGIN_KEY)
}

export function logoutFiles(): void {
  localStorage.removeItem(FILES_AUTH_KEY)
}

export function isLoggedIn(): boolean {
  if (typeof window === 'undefined') return false

  // 检查管理后台登录状态
  const stored = localStorage.getItem(AUTH_KEY)
  if (stored) {
    try {
      const state: AuthState = JSON.parse(stored)
      if (state.loggedIn && Date.now() - state.timestamp <= SESSION_DURATION) {
        return true
      }
    } catch {}
  }

  // 检查文件管理登录状态
  const filesStored = localStorage.getItem(FILES_AUTH_KEY)
  if (filesStored) {
    try {
      const state: AuthState = JSON.parse(filesStored)
      if (state.loggedIn && Date.now() - state.timestamp <= SESSION_DURATION) {
        return true
      }
    } catch {}
  }

  return false
}

export function isAdminLoggedIn(): boolean {
  if (typeof window === 'undefined') return false

  const stored = localStorage.getItem(AUTH_KEY)
  if (!stored) return false

  try {
    const state: AuthState = JSON.parse(stored)
    if (!state.loggedIn) return false
    if (Date.now() - state.timestamp > SESSION_DURATION) {
      localStorage.removeItem(AUTH_KEY)
      return false
    }
    return state.role === 'admin'
  } catch {
    return false
  }
}

export function isFilesLoggedIn(): boolean {
  if (typeof window === 'undefined') return false

  const stored = localStorage.getItem(FILES_AUTH_KEY)
  if (!stored) return false

  try {
    const state: AuthState = JSON.parse(stored)
    if (!state.loggedIn) return false
    if (Date.now() - state.timestamp > SESSION_DURATION) {
      localStorage.removeItem(FILES_AUTH_KEY)
      return false
    }
    return true
  } catch {
    return false
  }
}

export function isLoggedInAs(role: UserRole): boolean {
  if (!isLoggedIn()) return role === 'guest'
  return getCurrentRole() === role
}

export function isAdmin(): boolean {
  return isLoggedInAs('admin')
}

export function isMale(): boolean {
  return isLoggedInAs('male')
}

export function isFemale(): boolean {
  return isLoggedInAs('female')
}

export function isGuest(): boolean {
  return getCurrentRole() === 'guest'
}

export function canEdit(): boolean {
  const role = getCurrentRole()
  return role === 'admin' || role === 'male' || role === 'female'
}

export function canDelete(): boolean {
  return canEdit()
}

export function canDeleteAll(): boolean {
  return isAdmin()
}

export function changePassword(oldPassword: string, newPassword: string): boolean {
  if (oldPassword !== getPassword()) return false
  if (newPassword.length < 4) return false
  localStorage.setItem(PWD_KEY, newPassword)
  return true
}

export function getCurrentRole(): UserRole {
  if (typeof window === 'undefined') return 'guest'
  
  // 优先检查管理后台登录状态
  const stored = localStorage.getItem(AUTH_KEY)
  if (stored) {
    try {
      const state: AuthState = JSON.parse(stored)
      if (state.loggedIn && Date.now() - state.timestamp <= SESSION_DURATION) {
        return state.role || 'guest'
      }
    } catch {}
  }
  
  // 然后检查文件管理登录状态
  const filesStored = localStorage.getItem(FILES_AUTH_KEY)
  if (filesStored) {
    try {
      const state: AuthState = JSON.parse(filesStored)
      if (state.loggedIn && Date.now() - state.timestamp <= SESSION_DURATION) {
        return state.role || 'guest'
      }
    } catch {}
  }
  
  return 'guest'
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
  if (typeof window === 'undefined') return 'admin'
  return (localStorage.getItem(SAVED_ROLE_KEY) as UserRole) || 'admin'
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

// 只检查文件管理登录的角色，不依赖管理后台登录
export function getFilesRole(): UserRole {
  if (typeof window === 'undefined') return 'guest'
  const stored = localStorage.getItem(FILES_AUTH_KEY)
  if (stored) {
    try {
      const state: AuthState = JSON.parse(stored)
      if (state.loggedIn && Date.now() - state.timestamp <= SESSION_DURATION) {
        return state.role || 'guest'
      }
    } catch {}
  }
  return 'guest'
}

// 检查当前用户是否能删除指定角色的文件
export function canDeleteTargetRole(targetRole: UserRole): boolean {
  const currentRole = getCurrentRole()
  if (currentRole === 'admin') return true
  if (currentRole === 'female') return targetRole === 'female'
  if (currentRole === 'male') return targetRole === 'male'
  return false
}

// 检查当前用户是否能管理（编辑/上传/写入）指定角色的文件
export function canManageTargetRole(targetRole: UserRole): boolean {
  const currentRole = getCurrentRole()
  if (currentRole === 'admin') return true
  return currentRole === targetRole
}

export function getRoleDir(role?: UserRole): string {
  const r = role || getFilesRole()
  if (r !== 'guest') {
    return r === 'male' ? 'nan' : 'nv'
  }
  const currentRole = getCurrentRole()
  return currentRole === 'male' ? 'nan' : 'nv'
}

export function getDataPath(filename: string): string {
  return `${getRoleDir()}/${filename}`
}

export function getPictureDir(date?: string): string {
  const d = date || new Date()
  const dateStr = typeof d === 'string' ? d : `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`
  return `${getRoleDir()}/picture/${dateStr}`
}
