import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import toast from 'react-hot-toast'
import AdminLayout from '@/components/admin/AdminLayout'
import { isAdminLoggedIn } from '@/lib/auth'
import { saveData, loadData } from '@/lib/storage'
import { defaultConfig } from '@/lib/defaultConfig'
import type { Config } from '@/lib/data'

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="w-10 h-6 rounded-full relative transition-colors flex-shrink-0"
      style={{ background: checked ? '#2098ff' : '#d0cece' }}
    >
      <div
        className="w-4 h-4 bg-white rounded-full absolute top-1 transition-transform shadow-sm"
        style={{ transform: checked ? 'translateX(5px)' : 'translateX(1px)' }}
      />
    </button>
  )
}

export default function AdminInfo() {
  const router = useRouter()
  const [form, setForm] = useState({
    meetDate: defaultConfig.meetDate || '',
    loveDate: defaultConfig.loveDate || '',
    showMeetCount: defaultConfig.showMeetCount !== false,
    showLoveCount: defaultConfig.showLoveCount !== false,
  })

  useEffect(() => {
    if (!isAdminLoggedIn()) { router.replace('/admin'); return }
    loadData<Record<string, unknown>>('site.json', 'shared').then((data) => {
      if (data) {
        setForm({
          meetDate: (data.meetDate as string) || '',
          loveDate: (data.loveDate as string) || '',
          showMeetCount: data.showMeetCount !== false,
          showLoveCount: data.showLoveCount !== false,
        })
      }
    })
  }, [router])

  const saveConfig = async () => {
    if (!form.meetDate || !form.loveDate) {
      toast.error('请填写日期'); return
    }
    
    // 保存日期设置到 shared/site.json
    const siteData = {
      meetDate: form.meetDate,
      loveDate: form.loveDate,
      showMeetCount: form.showMeetCount,
      showLoveCount: form.showLoveCount,
    }
    await saveData('site.json', siteData, 'shared')
    toast.success('日期设置已保存')
  }

  return (
    <AdminLayout>
      <div className="page-section">
        <h1 className="text-2xl font-bold mb-6" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>📋 信息设置</h1>

        <div className="card space-y-4">
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs mb-1 block" style={{ color: '#959595' }}>认识日期</label>
              <input type="date" value={form.meetDate} onChange={(e) => setForm({ ...form, meetDate: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="text-xs mb-1 block" style={{ color: '#959595' }}>相恋日期</label>
              <input type="date" value={form.loveDate} onChange={(e) => setForm({ ...form, loveDate: e.target.value })} className="input-field" />
            </div>
          </div>

          <hr style={{ borderColor: 'rgba(208,206,206,0.3)' }} />

          <div>
            <label className="text-xs mb-2 block" style={{ color: '#959595' }}>主页显示开关</label>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Toggle checked={form.showMeetCount} onChange={(v) => setForm({ ...form, showMeetCount: v })} />
                <span className="text-sm" style={{ color: '#555' }}>显示认识时间</span>
              </div>
              <div className="flex items-center gap-2">
                <Toggle checked={form.showLoveCount} onChange={(v) => setForm({ ...form, showLoveCount: v })} />
                <span className="text-sm" style={{ color: '#555' }}>显示相恋时间</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-2 mt-6">
          <button onClick={saveConfig} className="btn text-sm">保存信息</button>
          <Link href="/admin/dashboard" className="btn-outline text-sm">返回</Link>
        </div>

        <div className="card mt-4" style={{ padding: '1.5rem' }}>
          <h3 className="font-bold text-sm mb-2" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>💡 提示</h3>
          <div className="text-xs space-y-2" style={{ color: '#959595', lineHeight: '1.6' }}>
            <p>• 用户信息（男主/女主昵称、头像）请在 <Link href="/admin/users" className="underline">用户设置</Link> 中配置</p>
            <p>• 网站标题、描述等请在 <Link href="/admin/settings" className="underline">网站设置</Link> 中配置</p>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
