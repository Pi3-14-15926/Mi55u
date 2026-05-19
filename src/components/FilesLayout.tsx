import { ReactNode, useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { isLoggedIn, getCurrentRole, UserRole, loginAsGuest } from '@/lib/auth'
import { isGitHubPages, isGitHubMode, clearGitHubConfig } from '@/lib/github'
import GitHubLoginModal from './GitHubLoginModal'

interface FilesLayoutProps {
  children: ReactNode
}

const navItems = [
  { href: '/files/dashboard', label: '统计概览', icon: '📊' },
  { href: '/files', label: '上传文件', icon: '📤' },
  { href: '/files/photos', label: '文件管理', icon: '🗂️' },
  { href: '/files/diary', label: '编辑日记', icon: '📝' },
  { href: '/files/todos', label: '编辑清单', icon: '✅' },
]

export default function FilesLayout({ children }: FilesLayoutProps) {
  const router = useRouter()
  const [checked, setChecked] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [role, setRole] = useState<UserRole>('male')
  const [showGitHubLogin, setShowGitHubLogin] = useState(false)
  const [githubVerified, setGithubVerified] = useState(false)

  useEffect(() => {
    // 检查是否已登录
    if (isLoggedIn()) {
      setChecked(true)
      setRole(getCurrentRole())
      
      // 检查 GitHub Pages 环境
      if (isGitHubPages() && !isGitHubMode()) {
        setShowGitHubLogin(true)
      } else if (isGitHubMode()) {
        setGithubVerified(true)
      }
    } else {
      // 未登录时，显示 GitHub Token 登录弹窗
      setShowGitHubLogin(true)
    }
  }, [router])

  useEffect(() => {
    setSidebarOpen(false)
  }, [router.pathname])

  const handleGitHubSuccess = () => {
    setShowGitHubLogin(false)
    setGithubVerified(true)
    setChecked(true)
    setRole(getCurrentRole())
  }

  const handleGitHubLogout = () => {
    clearGitHubConfig()
    setGithubVerified(false)
    toast.success('已断开 GitHub 连接')
  }

  const handleCancel = () => {
    setShowGitHubLogin(false)
    // 如果用户取消登录，返回首页
    router.push('/')
  }

  if (!checked && !showGitHubLogin) return null

  const isGitHubEnv = isGitHubPages()
  const needToken = isGitHubEnv && !githubVerified

  const isActive = (href: string) => {
    if (href === '/files/dashboard') return router.pathname === '/files/dashboard' || router.pathname === '/files'
    if (href === '/files') return router.pathname === '/files'
    return router.pathname.startsWith(href)
  }

  return (
    <div className="min-h-screen grid-bg flex">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/20 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`
        fixed md:sticky top-0 left-0 h-screen z-50
        w-60 glass border-r
        transform transition-transform duration-300
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0
        flex flex-col flex-shrink-0
      `} style={{ borderColor: 'rgba(208,206,206,0.4)' }}>
        <div className="p-5 border-b" style={{ borderColor: 'rgba(208,206,206,0.4)' }}>
          <Link href="/files/dashboard" className="flex items-center gap-2 no-underline">
            <span className="font-bold text-lg" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>文件管理</span>
          </Link>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-xs font-medium" style={{ color: '#333', fontFamily: "'Noto Serif SC', serif" }}>当前身份</span>
            <span className="text-sm px-2.5 py-1 rounded-full font-medium" style={{ 
              background: role === 'male' ? '#e3f2fd' : '#fce4ec',
              color: role === 'male' ? '#1976d2' : '#c2185b',
              fontFamily: "'Noto Serif SC', serif"
            }}>
              {role === 'male' ? '男主' : '女主'}
            </span>
          </div>
          {isGitHubEnv && (
            <div className="mt-2">
              <span className="text-xs px-2 py-0.5 rounded-full" style={{ 
                background: githubVerified ? '#f0fdf4' : '#fef2f2',
                color: githubVerified ? '#16a34a' : '#dc2626'
              }}>
                {githubVerified ? '✅ GitHub 已连接' : '⚠️ 需要验证 Token'}
              </span>
            </div>
          )}
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <p className="text-xs font-medium px-3 mb-2 tracking-wider" style={{ color: '#959595' }}>网站内容</p>
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm no-underline transition-all
                ${isActive(item.href) ? 'bg-love-100/80 font-semibold' : 'hover:bg-love-50/80'}
              `}
              style={{ color: isActive(item.href) ? '#2098ff' : '#555' }}
            >
              <span>{item.icon}</span>
              <span style={{ fontFamily: "'Noto Serif SC', serif" }}>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t space-y-1" style={{ borderColor: 'rgba(208,206,206,0.4)' }}>
          {githubVerified ? (
            <button 
              onClick={handleGitHubLogout}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm w-full transition-all hover:bg-love-50/80"
              style={{ color: '#dc2626', background: 'transparent', border: 'none', cursor: 'pointer' }}
            >
              <span>🔓</span>
              <span style={{ fontFamily: "'Noto Serif SC', serif" }}>断开 GitHub</span>
            </button>
          ) : (
            <button 
              onClick={() => setShowGitHubLogin(true)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm w-full transition-all hover:bg-love-50/80"
              style={{ color: '#555', background: 'transparent', border: 'none', cursor: 'pointer' }}
            >
              <span>🔑</span>
              <span style={{ fontFamily: "'Noto Serif SC', serif" }}>连接 GitHub</span>
            </button>
          )}
          <Link href="/admin/dashboard" className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm no-underline hover:bg-love-50/80 transition-all" style={{ color: '#555' }}>
            <span>⚙️</span>
            <span style={{ fontFamily: "'Noto Serif SC', serif" }}>管理后台</span>
          </Link>
          <Link href="/" className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm no-underline hover:bg-love-50/80 transition-all" style={{ color: '#959595' }}>
            <span>🏠</span>
            <span style={{ fontFamily: "'Noto Serif SC', serif" }}>返回首页</span>
          </Link>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="md:hidden flex items-center justify-between p-4 border-b glass" style={{ borderColor: 'rgba(208,206,206,0.4)' }}>
          <button onClick={() => setSidebarOpen(true)} className="text-xl p-1" style={{ color: '#555' }}>
            ☰
          </button>
          <Link href="/files/dashboard" className="font-bold no-underline" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>文件管理</Link>
          <Link href="/" className="text-sm no-underline" style={{ color: '#959595' }}>首页</Link>
        </div>

        {checked && (
          <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-6">
            {children}
          </div>
        )}
      </div>

      <GitHubLoginModal
        open={showGitHubLogin}
        onSuccess={handleGitHubSuccess}
        onCancel={handleCancel}
      />
    </div>
  )
}
