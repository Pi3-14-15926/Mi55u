import { useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import { isFilesLoggedIn } from '@/lib/auth'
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
    
    // 已通过 GitHub token 登录过，直接跳转
    if (isFilesLoggedIn()) {
      router.push('/files/dashboard')
      onClick?.()
      return
    }
    
    // 否则显示 GitHub token 登录卡片
    setShowLogin(true)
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