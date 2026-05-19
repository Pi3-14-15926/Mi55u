import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { saveGitHubConfig, getGitHubConfig } from '@/lib/github'
import { loadFullConfig } from '@/lib/data'
import { toCdnUrl } from '@/lib/cdn'
import { UserRole } from '@/lib/auth'

interface GitHubLoginModalProps {
  open: boolean
  onSuccess: () => void
  onCancel: () => void
}

export default function GitHubLoginModal({ open, onSuccess, onCancel }: GitHubLoginModalProps) {
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [testResult, setTestResult] = useState('')
  const [siteIcon, setSiteIcon] = useState('')
  const [role, setRole] = useState<UserRole>('male')

  const existingConfig = getGitHubConfig()

  // 加载网站图标
  useState(() => {
    loadFullConfig().then((cfg) => {
      if (cfg.siteIcon) setSiteIcon(cfg.siteIcon)
    })
  })

  const handleLogin = async () => {
    if (!token.trim()) {
      toast.error('请输入 GitHub Token')
      return
    }

    setLoading(true)
    setTestResult('')

    try {
      // 使用已保存的仓库信息，或者使用默认值
      const owner = existingConfig?.owner || 'Pi3-14-15926'
      const repo = existingConfig?.repo || 'Mi55u'

      // 保存配置
      saveGitHubConfig({
        token: token.trim(),
        owner,
        repo,
        branch: 'main'
      })

      // 保存角色信息到文件管理专用的 key
      localStorage.setItem('love_files_auth', JSON.stringify({
        loggedIn: true,
        username: 'github',
        timestamp: Date.now(),
        role: role
      }))

      // 测试连接
      const { readFile } = await import('@/lib/github')
      const result = await readFile('README.md')
      
      if (result) {
        setTestResult('✅ 连接成功！')
        toast.success('GitHub Token 验证成功')
        setTimeout(() => {
          onSuccess()
          setToken('')
          setTestResult('')
        }, 500)
      } else {
        setTestResult('⚠️ 连接成功，但未找到 README.md')
        toast.success('GitHub Token 验证成功')
        setTimeout(() => {
          onSuccess()
          setToken('')
          setTestResult('')
        }, 500)
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : '未知错误'
      setTestResult('❌ 连接失败：' + msg)
      toast.error('Token 验证失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
          onClick={onCancel}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="card" style={{ padding: '2rem' }}>
              <div className="text-center mb-6">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 overflow-hidden" style={{ background: '#fff', border: '1px solid rgba(208,206,206,0.4)' }}>
                  {siteIcon ? (
                    <img src={siteIcon} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <svg viewBox="0 0 24 24" style={{ width: '1.5rem', height: '1.5rem', fill: '#333' }}>
                      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="#333" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </div>
                <h2 className="text-xl font-bold" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>
                  GitHub Token 登录
                </h2>
                <p className="text-sm mt-2" style={{ color: '#959595', fontFamily: "'Noto Serif SC', serif" }}>
                  需要验证 Token 才能管理文件
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs mb-1.5" style={{ color: '#959595', fontFamily: "'Noto Sans SC', sans-serif", letterSpacing: '0.05em' }}>当前身份</label>
                  <div className="flex rounded-xl overflow-hidden border border-gray-200">
                    <button
                      type="button"
                      onClick={() => setRole('male')}
                      className="flex-1 py-2.5 px-4 text-sm font-medium transition-colors"
                      style={{
                        background: role === 'male' ? '#000' : '#fff',
                        color: role === 'male' ? '#fff' : '#666',
                        fontFamily: "'Noto Serif SC', serif",
                      }}
                    >
                      男主
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('female')}
                      className="flex-1 py-2.5 px-4 text-sm font-medium transition-colors"
                      style={{
                        background: role === 'female' ? '#000' : '#fff',
                        color: role === 'female' ? '#fff' : '#666',
                        fontFamily: "'Noto Serif SC', serif",
                      }}
                    >
                      女主
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs mb-1 block" style={{ color: '#959595' }}>GitHub Token</label>
                  <input
                    type="password"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder="github_pat_xxxxxxxxxxxxxxxxx"
                    className="input-field font-mono text-xs"
                    onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                    autoFocus
                  />
                </div>

                {existingConfig && (
                  <div className="text-xs p-2 rounded" style={{ background: '#f0f9ff', color: '#0369a1' }}>
                    📦 仓库：{existingConfig.owner}/{existingConfig.repo}
                  </div>
                )}

                {testResult && (
                  <div className="text-sm p-3 rounded" style={{
                    background: testResult.startsWith('✅') || testResult.startsWith('⚠️') ? '#f0fdf4' : '#fef2f2',
                    color: testResult.startsWith('✅') || testResult.startsWith('⚠️') ? '#16a34a' : '#dc2626',
                  }}>
                    {testResult}
                  </div>
                )}

                <button
                    onClick={handleLogin}
                    disabled={loading || !token.trim()}
                    className="btn w-full disabled:opacity-50"
                  >
                    {loading ? '验证中...' : '登录'}
                  </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
