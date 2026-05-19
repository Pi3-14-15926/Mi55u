import { GITHUB_REPO } from './repo'
import { isGitHubPages } from './github'

const CDN_CONFIG_KEY = 'love_cdn_config'

export function getCdnConfig(): { url?: string; enabled?: boolean } {
  try {
    const cached = localStorage.getItem(CDN_CONFIG_KEY)
    if (cached) return JSON.parse(cached)
  } catch {}
  return {}
}

export function saveCdnConfig(url: string, enabled: boolean) {
  try {
    localStorage.setItem(CDN_CONFIG_KEY, JSON.stringify({ url, enabled }))
  } catch {}
}

export function toCdnUrl(rawUrl: string): string {
  if (!rawUrl) return rawUrl

  const { url: cdnUrl, enabled: cdnEnabled } = getCdnConfig()
  const cdnActive = cdnEnabled !== false && !!cdnUrl

  // On GitHub Pages, convert relative /data/... paths so CDN can apply
  if (isGitHubPages() && rawUrl.startsWith('/data/') && GITHUB_REPO) {
    if (cdnActive) {
      const [owner, repoName] = GITHUB_REPO.split('/')
      const prefix = cdnUrl!.replace(/\/?$/, '/')
      return `${prefix}${owner}/${repoName}/main/public${rawUrl}`
    }
    return rawUrl
  }

  // For raw.githubusercontent.com URLs, apply CDN replacement
  if (cdnActive && rawUrl.startsWith('https://raw.githubusercontent.com/')) {
    const prefix = cdnUrl!.replace(/\/?$/, '/')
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
