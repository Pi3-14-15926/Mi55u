import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import FilesLayout from '@/components/FilesLayout'
import { loadFullConfig } from '@/lib/data'
import { loadData } from '@/lib/storage'
import { defaultConfig } from '@/lib/defaultConfig'
import { asset } from '@/lib/paths'
import { toCdnUrl } from '@/lib/cdn'
import { getFilesRole, getCurrentRole, logoutFiles } from '@/lib/auth'
import { clearGitHubConfig } from '@/lib/github'
import type { Config, Photo, DiaryEntry, TodoItem } from '@/lib/data'

export default function FilesDashboard() {
  const router = useRouter()
  const [config, setConfig] = useState<Config | null>(null)
  const [stats, setStats] = useState({ photos: 0, diary: 0, todos: 0, done: 0 })

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    const cfg = await loadFullConfig()
    setConfig(cfg)
    
    const filesRole = getFilesRole()
    const currentRole = getCurrentRole()
    const effectiveRole = filesRole !== 'guest' ? filesRole : currentRole
    
    if (effectiveRole === 'admin') {
      // 管理员看全部
      const [malePhotos, femalePhotos, maleDiary, femaleDiary, maleTodos, femaleTodos] = await Promise.all([
        loadData<Photo[]>('photos.json', 'nan'),
        loadData<Photo[]>('photos.json', 'nv'),
        loadData<DiaryEntry[]>('diary.json', 'nan'),
        loadData<DiaryEntry[]>('diary.json', 'nv'),
        loadData<TodoItem[]>('todos.json', 'nan'),
        loadData<TodoItem[]>('todos.json', 'nv'),
      ])
      const allTodos = [...(maleTodos || []), ...(femaleTodos || [])]
      setStats({
        photos: (malePhotos?.length || 0) + (femalePhotos?.length || 0),
        diary: (maleDiary?.length || 0) + (femaleDiary?.length || 0),
        todos: allTodos.length,
        done: allTodos.filter((t) => t.done).length,
      })
    } else {
      // 各自看自己的
      const roleDir = effectiveRole === 'male' ? 'nan' : 'nv'
      const [photos, diary, todos] = await Promise.all([
        loadData<Photo[]>('photos.json', roleDir),
        loadData<DiaryEntry[]>('diary.json', roleDir),
        loadData<TodoItem[]>('todos.json', roleDir),
      ])
      setStats({
        photos: photos?.length || 0,
        diary: diary?.length || 0,
        todos: todos?.length || 0,
        done: todos?.filter((t) => t.done).length || 0,
      })
    }
  }

  const handleLogout = () => {
    logoutFiles()
    clearGitHubConfig()
    toast.success('已退出登录')
    router.push('/')
  }

  const cfg = config || defaultConfig

  return (
    <FilesLayout>
      <div className="page-section">
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="text-2xl font-bold" style={{ color: '#333', fontFamily: "'Noto Serif SC', serif" }}>{cfg.siteTitle || `${cfg.maleName} & ${cfg.femaleName} 的小站`}</p>
            <p className="text-sm mt-1" style={{ color: '#959595' }}>文件管理统计</p>
          </div>
          <button onClick={handleLogout} className="btn-outline text-sm">退出</button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: '照片', value: stats.photos, icon: asset('/icons/jinqi.svg'), href: '/files/photos' },
            { label: '日记', value: stats.diary, icon: asset('/icons/diandi.svg'), href: '/files/diary' },
            { label: '清单', value: stats.todos, icon: asset('/icons/qingdan.svg'), href: '/files/todos' },
            { label: '已完成', value: stats.done, icon: asset('/icons/qingdan.svg'), href: '/files/todos' },
          ].map((stat, i) => (
            <Link key={stat.label} href={stat.href} className="no-underline">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="card text-center" style={{ padding: '1.5rem' }}>
                <img src={stat.icon} alt="" className="w-10 h-10 mx-auto mb-1" />
                <p className="text-2xl font-bold gradient-text">{stat.value}</p>
                <p className="text-xs" style={{ color: '#959595' }}>{stat.label}</p>
              </motion.div>
            </Link>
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

        <div className="grid md:grid-cols-3 gap-4 mt-6">
          <Link href="/files" className="card no-underline" style={{ padding: '1.5rem' }}>
            <div className="text-2xl mb-2">📤</div>
            <h3 className="font-bold" style={{ color: '#333' }}>上传文件</h3>
            <p className="text-sm mt-1" style={{ color: '#959595' }}>添加图片和视频</p>
          </Link>
          <Link href="/files/photos" className="card no-underline" style={{ padding: '1.5rem' }}>
            <div className="text-2xl mb-2">🗂️</div>
            <h3 className="font-bold" style={{ color: '#333' }}>文件管理</h3>
            <p className="text-sm mt-1" style={{ color: '#959595' }}>管理照片和视频</p>
          </Link>
          <Link href="/files/diary" className="card no-underline" style={{ padding: '1.5rem' }}>
            <div className="text-2xl mb-2">📝</div>
            <h3 className="font-bold" style={{ color: '#333' }}>编辑日记</h3>
            <p className="text-sm mt-1" style={{ color: '#959595' }}>写日记和管理</p>
          </Link>
        </div>
      </div>
    </FilesLayout>
  )
}
