import type { NextApiRequest, NextApiResponse } from 'next'
import fs from 'fs'
import path from 'path'

export const config = {
  api: {
    bodyParser: { sizeLimit: '50mb' },
  },
}

const DATA_DIR = path.join(process.cwd(), 'server-data')
const PUBLIC_DATA_DIR = path.join(process.cwd(), 'public', 'data')

function ensureDir(filePath: string) {
  const dir = path.dirname(filePath)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { slug } = req.query
  const filename = Array.isArray(slug) ? slug.join('/') : slug
  if (!filename) return res.status(400).json({ error: 'missing filename' })

  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') return res.status(200).end()

  // 优先使用 public/data 目录
  const publicPath = path.join(PUBLIC_DATA_DIR, filename)
  const serverPath = path.join(DATA_DIR, filename)

  if (req.method === 'GET') {
    try {
      // 优先读取 public/data
      if (fs.existsSync(publicPath)) {
        const data = fs.readFileSync(publicPath, 'utf8')
        return res.status(200).json(JSON.parse(data))
      }
      // 回退到 server-data
      if (fs.existsSync(serverPath)) {
        const data = fs.readFileSync(serverPath, 'utf8')
        return res.status(200).json(JSON.parse(data))
      }
      return res.status(200).json(null)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'unknown error'
      return res.status(500).json({ error: msg })
    }
  }

  if (req.method === 'POST') {
    try {
      // 保存到 public/data 目录
      ensureDir(publicPath)
      const body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body)
      fs.writeFileSync(publicPath, body, 'utf8')
      return res.status(200).json({ success: true })
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'unknown error'
      return res.status(500).json({ error: msg })
    }
  }

  return res.status(405).json({ error: 'method not allowed' })
}
