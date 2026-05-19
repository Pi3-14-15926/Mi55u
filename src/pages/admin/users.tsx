import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import toast from 'react-hot-toast'
import AdminLayout from '@/components/admin/AdminLayout'
import { isAdminLoggedIn } from '@/lib/auth'
import { loadData, saveData } from '@/lib/storage'
import { toCdnUrl } from '@/lib/cdn'

interface UserProfile {
  name: string
  avatar: string
}

interface UsersConfig {
  male: UserProfile
  female: UserProfile
}

export default function AdminUsers() {
  const router = useRouter()
  const [config, setConfig] = useState<UsersConfig>({
    male: { name: '', avatar: '' },
    female: { name: '', avatar: '' }
  })

  useEffect(() => {
    if (!isAdminLoggedIn()) { router.replace('/admin'); return }
    loadUsersConfig()
  }, [router])

  const loadUsersConfig = async () => {
    const [maleProfile, femaleProfile] = await Promise.all([
      loadData<UserProfile>('profile.json', 'nan'),
      loadData<UserProfile>('profile.json', 'nv')
    ])
    
    setConfig({
      male: {
        name: maleProfile?.name || '',
        avatar: maleProfile?.avatar || ''
      },
      female: {
        name: femaleProfile?.name || '',
        avatar: femaleProfile?.avatar || ''
      }
    })
  }

  const saveMaleProfile = async () => {
    const profile: UserProfile = {
      name: config.male.name,
      avatar: config.male.avatar
    }
    await saveData('profile.json', profile, 'nan')
    toast.success('男主信息已保存')
  }

  const saveFemaleProfile = async () => {
    const profile: UserProfile = {
      name: config.female.name,
      avatar: config.female.avatar
    }
    await saveData('profile.json', profile, 'nv')
    toast.success('女主信息已保存')
  }

  return (
    <AdminLayout>
      <div className="page-section">
        <h1 className="text-2xl font-bold mb-6" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>👥 用户设置</h1>

        {/* 管理员信息 */}
        <div className="card mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-love-100 flex items-center justify-center text-lg">👑</div>
            <div>
              <h2 className="font-bold" style={{ color: '#333' }}>管理员</h2>
              <p className="text-xs" style={{ color: '#959595' }}>通过 /admin/ 登录，拥有最高权限</p>
            </div>
          </div>
          <div className="text-xs p-3 rounded" style={{ background: '#f0f9ff', color: '#0369a1' }}>
            管理员可通过主页"管理"按钮登录，拥有查看和管理所有照片、日记、清单的权限
          </div>
        </div>

        {/* 男主设置 */}
        <div className="card mb-6">
          <div className="flex items-center gap-3 mb-4">
            {config.male.avatar ? (
              <img src={toCdnUrl(config.male.avatar)} alt="" className="w-10 h-10 rounded-full object-cover" style={{ border: '2px solid rgba(208,206,206,0.4)' }} />
            ) : (
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-lg">👨</div>
            )}
            <div>
              <h2 className="font-bold" style={{ color: '#333' }}>男主</h2>
              <p className="text-xs" style={{ color: '#959595' }}>通过"文件"按钮登录，只需填写 GitHub Token</p>
            </div>
          </div>
          
          <div className="space-y-3">
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs mb-1 block" style={{ color: '#959595' }}>昵称</label>
                <input
                  type="text"
                  value={config.male.name}
                  onChange={(e) => setConfig({ ...config, male: { ...config.male, name: e.target.value } })}
                  placeholder="男主昵称"
                  className="input-field"
                />
              </div>
              <div>
                <label className="text-xs mb-1 block" style={{ color: '#959595' }}>头像 URL</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="url"
                    value={config.male.avatar}
                    onChange={(e) => setConfig({ ...config, male: { ...config.male, avatar: e.target.value } })}
                    placeholder="头像链接"
                    className="input-field flex-1"
                  />
                  {config.male.avatar && (
                    <img src={toCdnUrl(config.male.avatar)} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                  )}
                </div>
              </div>
            </div>

            <button onClick={saveMaleProfile} className="btn text-sm">保存男主信息</button>
          </div>

          <div className="mt-3 text-xs p-3 rounded" style={{ background: '#f0f9ff', color: '#0369a1' }}>
            男主可通过主页"文件"按钮登录，只能管理自己上传的照片、日记、清单
          </div>
        </div>

        {/* 女主设置 */}
        <div className="card mb-6">
          <div className="flex items-center gap-3 mb-4">
            {config.female.avatar ? (
              <img src={toCdnUrl(config.female.avatar)} alt="" className="w-10 h-10 rounded-full object-cover" style={{ border: '2px solid rgba(208,206,206,0.4)' }} />
            ) : (
              <div className="w-10 h-10 rounded-full bg-pink-100 flex items-center justify-center text-lg">👩</div>
            )}
            <div>
              <h2 className="font-bold" style={{ color: '#333' }}>女主</h2>
              <p className="text-xs" style={{ color: '#959595' }}>通过"文件"按钮登录，只需填写 GitHub Token</p>
            </div>
          </div>
          
          <div className="space-y-3">
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs mb-1 block" style={{ color: '#959595' }}>昵称</label>
                <input
                  type="text"
                  value={config.female.name}
                  onChange={(e) => setConfig({ ...config, female: { ...config.female, name: e.target.value } })}
                  placeholder="女主昵称"
                  className="input-field"
                />
              </div>
              <div>
                <label className="text-xs mb-1 block" style={{ color: '#959595' }}>头像 URL</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="url"
                    value={config.female.avatar}
                    onChange={(e) => setConfig({ ...config, female: { ...config.female, avatar: e.target.value } })}
                    placeholder="头像链接"
                    className="input-field flex-1"
                  />
                  {config.female.avatar && (
                    <img src={toCdnUrl(config.female.avatar)} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                  )}
                </div>
              </div>
            </div>

            <button onClick={saveFemaleProfile} className="btn text-sm">保存女主信息</button>
          </div>

          <div className="mt-3 text-xs p-3 rounded" style={{ background: '#fce4ec', color: '#c2185b' }}>
            女主可通过主页"文件"按钮登录，只能管理自己上传的照片、日记、清单
          </div>
        </div>

        {/* 游客说明 */}
        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-lg">👤</div>
            <div>
              <h2 className="font-bold" style={{ color: '#333' }}>游客</h2>
              <p className="text-xs" style={{ color: '#959595' }}>无需登录，可查看所有内容</p>
            </div>
          </div>
          <div className="text-xs p-3 rounded" style={{ background: '#f5f5f5', color: '#666' }}>
            游客可以查看所有照片缩略图、相册、日记、清单，但无法添加和删除内容
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
