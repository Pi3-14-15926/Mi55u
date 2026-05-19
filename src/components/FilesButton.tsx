import { useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { isGitHubMode, isGitHubPages } from '@/lib/github'
import { isLoggedIn, getCurrentRole } from '@/lib/auth'
import GitHubLoginModal from './GitHubLoginModal'

interface FilesButtonProps {
  className?: string
  style?: React.CSSProperties
  onClick?: () => void
}

export default function FilesButton({ className, style, onClick }: FilesButtonProps) {
  const router = useRouter()
  const [showLogin, setShowLogin] = useState(false)

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    
    // 如果已登录（管理员或已验证 GitHub Token），直接跳转
    if (isLoggedIn()) {
      router.push('/files/dashboard')
      onClick?.()
      return
    }
    
    // 如果是 GitHub Pages 环境且未配置 GitHub，显示 Token 登录弹窗
    if (isGitHubPages() && !isGitHubMode()) {
      setShowLogin(true)
      return
    }
    
    // 本地开发环境，直接跳转
    router.push('/files/dashboard')
    onClick?.()
  }

  const handleSuccess = () => {
    setShowLogin(false)
    router.push('/files/dashboard')
    onClick?.()
  }

  return (
    <>
      <Link
        href="/files/dashboard"
        className={className}
        style={style}
        onClick={handleClick}
      >
        文件
      </Link>

      <GitHubLoginModal
        open={showLogin}
        onSuccess={handleSuccess}
        onCancel={() => setShowLogin(false)}
      />
    </>
  )
}
