import type { NextApiRequest, NextApiResponse } from 'next'
import fs from 'fs'
import path from 'path'

const PUBLIC_DIR = path.join(process.cwd(), 'public')

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' })

  try {
    const { url } = req.body
    if (!url || typeof url !== 'string') return res.status(400).json({ error: 'missing url' })

    let filePath: string | null = null

    // 支持新路径 /data/nan/picture/ 或 /data/nv/picture/
    if (url.includes('/data/nan/picture/') || url.includes('/data/nv/picture/')) {
      const relativePath = url.startsWith('/') ? url.slice(1) : url
      filePath = path.join(PUBLIC_DIR, relativePath)
    }
    // 兼容旧路径 /uploads/
    else if (url.startsWith('/uploads/')) {
      const filename = path.basename(url)
      filePath = path.join(PUBLIC_DIR, 'uploads', filename)
    }

    if (filePath && filePath.startsWith(PUBLIC_DIR) && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)

      // 日期文件夹为空时自动删除（如 2026.5.19/）
      const dir = path.dirname(filePath)
      if (dir.startsWith(PUBLIC_DIR) && dir !== PUBLIC_DIR) {
        const entries = fs.readdirSync(dir)
        if (entries.length === 0) {
          fs.rmdirSync(dir)
        }
      }
    }

    return res.status(200).json({ success: true })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'unknown error'
    return res.status(500).json({ error: msg })
  }
}
