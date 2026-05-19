import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import AdminLayout from '@/components/admin/AdminLayout'
import { isAdminLoggedIn, logout } from '@/lib/auth'
import { loadFullConfig } from '@/lib/data'
import { loadData } from '@/lib/storage'
import { defaultConfig } from '@/lib/defaultConfig'
import { asset } from '@/lib/paths'
import { toCdnUrl } from '@/lib/cdn'
import type { Config, Photo, DiaryEntry, TodoItem } from '@/lib/data'

export default function AdminDashboard() {
  const router = useRouter()
  const [config, setConfig] = useState<Config | null>(null)
  const [stats, setStats] = useState({ photos: 0, diary: 0, todos: 0, done: 0 })

  useEffect(() => {
    if (!isAdminLoggedIn()) { router.replace('/admin'); return }
    loadStats()
  }, [router])

  const loadStats = async () => {
    // 加载完整配置（包括 profile）
    const cfg = await loadFullConfig()
    setConfig(cfg)
    
    // 分别加载男主和女主的数据
    const [malePhotos, femalePhotos, maleDiary, femaleDiary, maleTodos, femaleTodos] = await Promise.all([
      loadData<Photo[]>('photos.json', 'nan'),
      loadData<Photo[]>('photos.json', 'nv'),
      loadData<DiaryEntry[]>('diary.json', 'nan'),
      loadData<DiaryEntry[]>('diary.json', 'nv'),
      loadData<TodoItem[]>('todos.json', 'nan'),
      loadData<TodoItem[]>('todos.json', 'nv'),
    ])
    
    const totalPhotos = (malePhotos?.length || 0) + (femalePhotos?.length || 0)
    const totalDiary = (maleDiary?.length || 0) + (femaleDiary?.length || 0)
    const allTodos = [...(maleTodos || []), ...(femaleTodos || [])]
    const totalTodos = allTodos.length
    const totalDone = allTodos.filter((t) => t.done).length
    
    setStats({ photos: totalPhotos, diary: totalDiary, todos: totalTodos, done: totalDone })
  }

  const handleLogout = () => {
    logout(); toast.success('已退出'); router.push('/admin')
  }

  const cfg = config || defaultConfig

  return (
    <AdminLayout>
      <div className="page-section">
          <div className="flex items-center justify-between mb-8">
          <div>
            <p className="text-2xl font-bold" style={{ color: '#333', fontFamily: "'Noto Serif SC', serif" }}>{cfg.siteTitle || `${cfg.maleName} & ${cfg.femaleName} 的小站`}</p>
          </div>
          <button onClick={handleLogout} className="btn-outline text-sm">退出</button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: '照片', value: stats.photos, icon: asset('/icons/jinqi.svg') },
            { label: '日记', value: stats.diary, icon: asset('/icons/diandi.svg') },
            { label: '清单', value: stats.todos, icon: asset('/icons/qingdan.svg') },
            { label: '已完成', value: stats.done, icon: asset('/icons/qingdan.svg') },
          ].map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="card text-center" style={{ padding: '1.5rem' }}>
              <img src={stat.icon} alt="" className="w-10 h-10 mx-auto mb-1" />
              <p className="text-2xl font-bold gradient-text">{stat.value}</p>
              <p className="text-xs" style={{ color: '#959595' }}>{stat.label}</p>
            </motion.div>
          ))}
        </div>

        <div className="card">
          <div className="flex items-center gap-4 mb-3">
            {cfg.avatarUrlMale ? (
              <img src={toCdnUrl(cfg.avatarUrlMale)} alt="" className="w-12 h-12 rounded-full object-cover" style={{ border: '2px solid rgba(208,206,206,0.4)' }} />
            ) : (
              <div className="w-12 h-12 rounded-full bg-love-100 flex items-center justify-center text-xl">👨</div>
            )}
            <div className="flex-1">
              <p className="font-bold" style={{ color: '#333' }}>{cfg.maleName} & {cfg.femaleName}</p>
              <p className="text-xs" style={{ color: '#959595' }}>认识 {cfg.meetDate} · 相恋 {cfg.loveDate}</p>
            </div>
            {cfg.avatarUrlFemale ? (
              <img src={toCdnUrl(cfg.avatarUrlFemale)} alt="" className="w-12 h-12 rounded-full object-cover" style={{ border: '2px solid rgba(208,206,206,0.4)' }} />
            ) : (
              <div className="w-12 h-12 rounded-full bg-love-100 flex items-center justify-center text-xl">👩</div>
            )}
          </div>
        </div>

        <div className="mt-8 flex gap-3 justify-center">
          <Link href="/" className="btn-outline text-sm">🏠 返回首页</Link>
        </div>
      </div>
    </AdminLayout>
  )
}
