import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { login } from '@/lib/auth'

interface LoginModalProps {
  open: boolean
  onLogin: () => void
  onCancel: () => void
}

export default function LoginModal({ open, onLogin, onCancel }: LoginModalProps) {
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!password.trim()) return
    
    setLoading(true)
    setTimeout(() => {
      if (login(password)) {
        toast.success('登录成功')
        onLogin()
      } else {
        toast.error('密码错误')
        setLoading(false)
      }
    }, 500)
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/20"
            onClick={onCancel}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl"
            style={{ border: '1px solid rgba(208,206,206,0.4)' }}
          >
            <h3 className="text-lg font-bold mb-2" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>
              管理员登录
            </h3>
            <p className="text-sm mb-5" style={{ color: '#777', fontFamily: "'Noto Serif SC', serif" }}>
              请输入管理员密码以继续操作
            </p>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs mb-1.5" style={{ color: '#959595', fontFamily: "'Noto Sans SC', sans-serif" }}>
                  密码
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入密码"
                  className="input-field"
                  autoFocus
                />
              </div>
              
              <div className="flex gap-2 justify-end">
                <button type="button" onClick={onCancel} className="btn-outline text-sm">
                  取消
                </button>
                <button
                  type="submit"
                  disabled={loading || !password.trim()}
                  className="btn text-sm disabled:opacity-50"
                >
                  {loading ? '验证中...' : '登录'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}