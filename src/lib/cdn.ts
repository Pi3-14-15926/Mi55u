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

  if (rawUrl.startsWith('/data/')) {
    return `${prefix}${owner}/${repoName}/main/public${rawUrl}`
  }

  if (rawUrl.startsWith('https://raw.githubusercontent.com/')) {
    return rawUrl.replace('https://raw.githubusercontent.com/', prefix)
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
