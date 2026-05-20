import { isGitHubMode, isLocalDev, isGitHubPages, readFile, writeFile, uploadFileAsBase64, deleteFile_, getRawUrl } from './github'
import { asset } from './paths'
import { GITHUB_REPO } from './repo'
import { convertToWebP } from './image'
import { getRoleDir, getPictureDir } from './auth'
import type { Photo } from './data'

const _cb = () => '?t=' + Date.now()

const PREFIX = 'love_'
const API_BASE = '/api/data/'

// 用于批量上传时保证同批次内文件序号递增
let _uploadSeq = 0

export function resetUploadSeq() {
  _uploadSeq = 0
}

export async function loadData<T>(filename: string, roleDir?: string): Promise<T | null> {
  const dir = roleDir || getRoleDir()
  const fullPath = `${dir}/${filename}`
  
  // 1. Try local API - GitHub Pages 无后端 API，跳过
  if (!isGitHubPages()) {
    try {
      const res = await fetch(API_BASE + fullPath + _cb(), { signal: AbortSignal.timeout(2000) })
      if (res.ok) {
        const data = await res.json()
        try { if (data !== null) localStorage.setItem(PREFIX + fullPath, JSON.stringify(data)) } catch {}
        return data as T
      }
    } catch {}
  }

  // 2. GitHub API mode
  if (isGitHubMode()) {
    try {
      const result = await readFile('public/data/' + fullPath)
      if (result) {
        const data = JSON.parse(result.content) as T
        try { localStorage.setItem(PREFIX + fullPath, JSON.stringify(data)) } catch {}
        return data
      }
    } catch {}
  }

  // 3. Public GitHub raw URL（无需 token，对所有访客生效）
  if (GITHUB_REPO) {
    try {
      const [owner, repoName] = GITHUB_REPO.split('/')
      const url = `https://raw.githubusercontent.com/${owner}/${repoName}/main/public/data/${fullPath}${_cb()}`
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
      if (res.ok) {
        const data = await res.json() as T
        try { localStorage.setItem(PREFIX + fullPath, JSON.stringify(data)) } catch {}
        return data
      }
    } catch {}
  }

  // 4. Fallback: static JSON files（带缓存破坏）
  try {
    const res = await fetch(asset(`/data/${fullPath}`) + _cb())
    if (res.ok) {
      const data = await res.json() as T
      try { localStorage.setItem(PREFIX + fullPath, JSON.stringify(data)) } catch {}
      return data
    }
  } catch {}

  // 5. Fallback: localStorage（最后手段，避免旧缓存挡住网络请求）
  const cached = localStorage.getItem(PREFIX + fullPath)
  if (cached) {
    try {
      return JSON.parse(cached) as T
    } catch {
      localStorage.removeItem(PREFIX + fullPath)
    }
  }

  return null
}

export async function loadSharedData<T>(filename: string): Promise<T | null> {
  return loadData<T>(filename, 'shared')
}

export async function saveData<T>(filename: string, data: T, roleDir?: string): Promise<void> {
  const dir = roleDir || getRoleDir()
  const fullPath = `${dir}/${filename}`
  
  try {
    localStorage.setItem(PREFIX + fullPath, JSON.stringify(data, null, 2))
  } catch {}

  const json = JSON.stringify(data)

  if (!isLocalDev() && isGitHubMode()) {
    try {
      await writeFile('public/data/' + fullPath, json, `更新 ${fullPath}`)
    } catch (e) {
      console.warn('GitHub 保存失败:', e)
    }
  } else {
    try {
      await fetch(API_BASE + fullPath, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: json,
      })
    } catch {}
  }
}

export async function saveSharedData<T>(filename: string, data: T): Promise<void> {
  return saveData<T>(filename, data, 'shared')
}

export async function uploadFile(file: File, photoDate?: string): Promise<string> {
  const webp = await convertToWebP(file)
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(webp)
  })

  const roleDir = getRoleDir()

  // 根据照片日期构建目录和文件名，格式：2026.04.29（零填充）
  let pictureDir: string
  let dateKey: string
  if (photoDate) {
    const [y, m, d] = photoDate.split('-')
    pictureDir = `${roleDir}/picture/${y}.${m}.${d}`
    dateKey = `${y}${m}${d}`
  } else {
    pictureDir = getPictureDir()
    const parts = pictureDir.split('/').pop()!.split('.')
    dateKey = `${parts[0]}${parts[1].padStart(2, '0')}${parts[2].padStart(2, '0')}`
    pictureDir = `${roleDir}/picture/${parts[0]}.${parts[1].padStart(2, '0')}.${parts[2].padStart(2, '0')}`
  }

  _uploadSeq++

  // 直接从 GitHub API 读取最新 photos.json，避免缓存导致序号重复
  let existingPhotos: Photo[] = []
  if (isGitHubMode()) {
    try {
      const result = await readFile(`public/data/${roleDir}/photos.json`)
      if (result) existingPhotos = JSON.parse(result.content)
    } catch {}
  } else {
    existingPhotos = await loadData<Photo[]>('photos.json', roleDir) || []
  }

  // 统计已存在照片中上传到相同目录的数量，兼容相对路径和完整 URL
  const dirName = pictureDir.split('/').pop()!
  const existingInDir = (existingPhotos || []).filter((p) => {
    const url = p.url || ''
    return url.includes(`/${dirName}/`) && url.includes(`/${roleDir}/picture/`)
  }).length
  const filename = `${roleDir}${dateKey}${String(existingInDir + _uploadSeq).padStart(2, '0')}.webp`

  // 本地开发环境始终使用本地 API
  if (!isLocalDev() && isGitHubMode()) {
    return uploadFileAsBase64(filename, dataUrl, `data/${pictureDir}`)
  }

  const res = await fetch(asset('/api/upload/'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, data: dataUrl, uploadDir: `data/${pictureDir}` }),
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => '未知错误')
    throw new Error('上传失败: ' + errText)
  }
  const result = await res.json()
  if (!result.url) throw new Error('上传返回无效地址')
  return result.url
}

export async function deleteUploadedFile(url: string): Promise<void> {
  // 本地开发环境始终使用本地 API
  if (!isLocalDev() && isGitHubMode()) {
    const rawBase = getRawUrl('')
    const repoPath = url.startsWith(rawBase) ? url.slice(rawBase.length) : url.replace(/^https?:\/\/[^/]+/, '')
    try {
      await deleteFile_(repoPath, `删除文件 ${repoPath.split('/').pop()}`)
    } catch (e) {
      console.warn('GitHub 删除失败:', e)
    }
    return
  }

  if (url.includes('/data/nan/picture/') || url.includes('/data/nv/picture/') || url.startsWith('/uploads/')) {
    try {
      await fetch('/api/delete-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })
    } catch {}
  }
}