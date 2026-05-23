import { GITHUB_REPO } from './repo'
import { defaultConfig } from './defaultConfig'

const HARD_CODED_URL = 'https://cdn.jsdelivr.net/gh'
const HARD_CODED_ENABLED = true

let _initialized = false
let _cdnUrl = ''
let _cdnEnabled = true

function ensureInit() {
  if (_initialized) return
  _initialized = true

  const bakedUrl = (defaultConfig as any).cdnUrl
  const bakedEnabled = (defaultConfig as any).cdnEnabled

  _cdnUrl = bakedUrl || HARD_CODED_URL
  _cdnEnabled = bakedEnabled !== undefined ? bakedEnabled : HARD_CODED_ENABLED

  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('love_cdn_config')
      if (saved) {
        const p = JSON.parse(saved)
        if (p.url) _cdnUrl = p.url
        if (p.enabled !== undefined) _cdnEnabled = p.enabled
      }
    } catch {}
  }
}

export function saveCdnConfig(url: string, enabled: boolean): void {
  ensureInit()
  _cdnUrl = url
  _cdnEnabled = enabled
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('love_cdn_config', JSON.stringify({ url, enabled }))
    } catch {}
  }
}

export function getCdnConfig(): { url: string; enabled: boolean } {
  ensureInit()
  return { url: _cdnUrl, enabled: _cdnEnabled }
}

export function toCdnUrl(rawUrl: string): string {
  ensureInit()
  if (!rawUrl) return rawUrl
  if (!_cdnEnabled || !_cdnUrl || !GITHUB_REPO) return rawUrl

  const [owner, repoName] = GITHUB_REPO.split('/')
  const prefix = _cdnUrl.replace(/\/?$/, '/')

  // 相对路径 /data/... → 对应 GitHub 仓库 public/data/...
  // jsDelivr 格式: https://cdn.jsdelivr.net/gh/owner/repo@branch/public/data/...
  if (rawUrl.startsWith('/data/')) {
    return `${prefix}${owner}/${repoName}@main/public${rawUrl}`
  }

  // raw.githubusercontent.com → jsDelivr 格式
  // raw: https://raw.githubusercontent.com/owner/repo/branch/path
  // CDN: https://cdn.jsdelivr.net/gh/owner/repo@branch/path
  if (rawUrl.startsWith('https://raw.githubusercontent.com/')) {
    const rest = rawUrl.replace('https://raw.githubusercontent.com/', '')
    const parts = rest.split('/')
    if (parts.length >= 3) {
      const branch = parts[2]
      const path = parts.slice(3).join('/')
      return `${prefix}${parts[0]}/${parts[1]}@${branch}/${path}`
    }
  }

  return rawUrl
}

export function preloadImages(urls: string[]) {
  for (const rawUrl of urls) {
    const cdnUrl = toCdnUrl(rawUrl)
    if (cdnUrl) {
      const link = document.createElement('link')
      link.rel = 'preload'
      link.as = 'image'
      link.href = cdnUrl
      document.head.appendChild(link)
    }
  }
}
