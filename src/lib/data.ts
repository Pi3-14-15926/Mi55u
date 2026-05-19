import { asset } from './paths'
import { GITHUB_REPO } from './repo'
import { loadData } from './storage'
import { isGitHubPages } from './github'

const _cb = () => '?t=' + Date.now()

export interface Config {
  maleName: string
  femaleName: string
  meetDate: string
  loveDate: string
  avatarUrlMale?: string
  avatarUrlFemale?: string
  siteTitle?: string
  siteName?: string
  siteDescription?: string
  footerText?: string
  showMeetCount?: boolean
  showLoveCount?: boolean
  homepageBg?: string
  siteIcon?: string
  copyrightText?: string
  cdnUrl?: string
  cdnEnabled?: boolean
}

interface Profile {
  name: string
  avatar: string
  bio: string
}

export async function loadFullConfig(): Promise<Config> {
  const { defaultConfig } = await import('./defaultConfig')
  const defaultCfg: Config = {
    maleName: '',
    femaleName: '',
    meetDate: '',
    loveDate: '',
  }
  
  try {
    const [site, maleProfile, femaleProfile] = await Promise.all([
      loadData<Record<string, unknown>>('site.json', 'shared'),
      loadData<Profile>('profile.json', 'nan'),
      loadData<Profile>('profile.json', 'nv'),
    ])
    
    const siteCfg = site as unknown as Config
    
    // 合并配置，空值时使用 defaultConfig 的值
    const merged: Config = {
      ...defaultCfg,
      maleName: maleProfile?.name || siteCfg?.maleName || defaultConfig.maleName || '',
      femaleName: femaleProfile?.name || siteCfg?.femaleName || defaultConfig.femaleName || '',
      avatarUrlMale: maleProfile?.avatar || siteCfg?.avatarUrlMale || defaultConfig.avatarUrlMale || '',
      avatarUrlFemale: femaleProfile?.avatar || siteCfg?.avatarUrlFemale || defaultConfig.avatarUrlFemale || '',
      meetDate: siteCfg?.meetDate || defaultConfig.meetDate || '',
      loveDate: siteCfg?.loveDate || defaultConfig.loveDate || '',
      siteTitle: siteCfg?.siteTitle || defaultConfig.siteTitle || '',
      siteName: siteCfg?.siteName || defaultConfig.siteName || '',
      siteDescription: siteCfg?.siteDescription || defaultConfig.siteDescription || '',
      footerText: siteCfg?.footerText || defaultConfig.footerText || '',
      copyrightText: siteCfg?.copyrightText || defaultConfig.copyrightText || '',
      siteIcon: siteCfg?.siteIcon || defaultConfig.siteIcon || '',
      homepageBg: siteCfg?.homepageBg || defaultConfig.homepageBg || '',
      showMeetCount: siteCfg?.showMeetCount !== false ? siteCfg?.showMeetCount : (defaultConfig.showMeetCount !== false),
      showLoveCount: siteCfg?.showLoveCount !== false ? siteCfg?.showLoveCount : (defaultConfig.showLoveCount !== false),
    }
    
    return merged
  } catch {
    return { ...defaultCfg, ...defaultConfig }
  }
}

export interface Photo {
  id: number
  date: string
  type: 'image' | 'video'
  url: string
  text: string
  role?: 'male' | 'female' | 'admin' | 'guest'
}

export interface DiaryEntry {
  id: number
  date: string
  title: string
  content: string
  role?: 'male' | 'female' | 'admin' | 'guest'
}

export interface TodoItem {
  id: number
  title: string
  done: boolean
}

export function getDaysBetween(date1: string, date2: string): number {
  const d1 = new Date(date1)
  const d2 = date2 ? new Date(date2) : new Date()
  const diff = d2.getTime() - d1.getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24))
}

export function getTimeSince(date: string): {
  days: number
  hours: number
  minutes: number
  seconds: number
} {
  const start = new Date(date)
  const now = new Date()
  const diff = now.getTime() - start.getTime()

  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  const seconds = Math.floor((diff % (1000 * 60)) / 1000)

  return { days, hours, minutes, seconds }
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export async function fetchData<T>(path: string): Promise<T | null> {
  const filename = path.replace('/data/', '')

  // Try server API first - GitHub Pages 无后端 API，跳过
  if (!isGitHubPages()) {
    try {
      const res = await fetch('/api/data/' + filename + _cb(), { signal: AbortSignal.timeout(2000) })
      if (res.ok) {
        const data = await res.json()
        try { if (data !== null) localStorage.setItem('love_' + filename, JSON.stringify(data)) } catch {}
        return data as T
      }
    } catch {}
  }

  // Fallback: public GitHub raw URL（绕过 CDN 缓存，对所有访客生效）
  if (GITHUB_REPO) {
    try {
      const [owner, repoName] = GITHUB_REPO.split('/')
      const url = `https://raw.githubusercontent.com/${owner}/${repoName}/main/server-data/${filename}${_cb()}`
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
      if (res.ok) {
        const data = await res.json() as T
        try { localStorage.setItem('love_' + filename, JSON.stringify(data)) } catch {}
        return data
      }
    } catch {}
  }

  // Fallback: static file（带缓存破坏）
  try {
    const res = await fetch(asset(path) + _cb())
    if (!res.ok) return null
    const data = await res.json() as T
    try { localStorage.setItem('love_' + filename, JSON.stringify(data)) } catch {}
    return data
  } catch {}

  // Fallback: localStorage（最后手段，避免旧缓存挡住网络请求）
  const cached = localStorage.getItem('love_' + filename)
  if (cached) {
    try {
      return JSON.parse(cached) as T
    } catch {
      localStorage.removeItem('love_' + filename)
    }
  }

  return null
}
