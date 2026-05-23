import { GITHUB_REPO } from './repo'

// CDN 硬编码配置，所有用户自动生效
export const CDN_URL = 'https://cdn.jsdelivr.net/gh'
export const CDN_ENABLED = true

export function toCdnUrl(rawUrl: string): string {
  if (!rawUrl) return rawUrl

  if (!CDN_ENABLED || !CDN_URL || !GITHUB_REPO) return rawUrl

  const [owner, repoName] = GITHUB_REPO.split('/')
  const prefix = CDN_URL.replace(/\/?$/, '/')

  // 相对路径 /data/... → 拼接成完整 CDN URL
  if (rawUrl.startsWith('/data/')) {
    return `${prefix}${owner}/${repoName}/main/public${rawUrl}`
  }

  // raw.githubusercontent.com → 替换成 CDN 域名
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
