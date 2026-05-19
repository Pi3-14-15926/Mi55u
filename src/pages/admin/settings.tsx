import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import toast from 'react-hot-toast'
import AdminLayout from '@/components/admin/AdminLayout'
import { isLoggedIn } from '@/lib/auth'
import { toCdnUrl } from '@/lib/cdn'
import { saveData, loadData } from '@/lib/storage'
import { fetchData } from '@/lib/data'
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

export default function AdminSettings() {
  const router = useRouter()
  const [config, setConfig] = useState<Config | null>(null)
  const [form, setForm] = useState<Config>({
    maleName: defaultConfig.maleName || '', femaleName: defaultConfig.femaleName || '',
    meetDate: defaultConfig.meetDate || '', loveDate: defaultConfig.loveDate || '',
    avatarUrlMale: defaultConfig.avatarUrlMale || '', avatarUrlFemale: defaultConfig.avatarUrlFemale || '',
    siteTitle: defaultConfig.siteTitle || '', siteDescription: defaultConfig.siteDescription || '',
    footerText: defaultConfig.footerText || '',
    showMeetCount: defaultConfig.showMeetCount !== false,
    showLoveCount: defaultConfig.showLoveCount !== false,
    homepageBg: defaultConfig.homepageBg || '', siteIcon: defaultConfig.siteIcon || '',
    copyrightText: defaultConfig.copyrightText || '',
  })

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/admin'); return }

    // 同时加载 config.json 和 shared/site.json
    Promise.all([
      fetchData<Config>('/data/config.json'),
      loadData<Record<string, unknown>>('site.json', 'shared'),
    ]).then(([cfg, siteData]) => {
      const merged: Config = {
        ...form,
        ...(cfg || {}),
        meetDate: siteData?.meetDate as string || cfg?.meetDate || defaultConfig.meetDate || '',
        loveDate: siteData?.loveDate as string || cfg?.loveDate || defaultConfig.loveDate || '',
        showMeetCount: (siteData?.showMeetCount ?? cfg?.showMeetCount) !== false,
        showLoveCount: (siteData?.showLoveCount ?? cfg?.showLoveCount) !== false,
        homepageBg: cfg?.homepageBg || '',
        siteIcon: cfg?.siteIcon || '',
        copyrightText: cfg?.copyrightText || '',
      }
      setConfig(cfg || null)
      setForm(merged)
    })
  }, [router])

  const saveConfig = async () => {
    // 保存到 config.json
    await saveData('config.json', form)

    // 保存日期设置到 shared/site.json（保持兼容性）
    await saveData('site.json', {
      meetDate: form.meetDate,
      loveDate: form.loveDate,
      showMeetCount: form.showMeetCount,
      showLoveCount: form.showLoveCount,
    }, 'shared')

    setConfig(form)
    toast.success('配置已保存')
  }

  return (
    <AdminLayout>
      <div className="page-section">
        <h1 className="text-2xl font-bold mb-6" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>🌐 网站设置</h1>

        <div className="card space-y-4">
          <div>
            <label className="text-xs mb-1 block" style={{ color: '#959595' }}>网站标题</label>
            <input type="text" value={form.siteTitle || ''} onChange={(e) => setForm({ ...form, siteTitle: e.target.value })} placeholder="LoveSpace" className="input-field" />
          </div>

          <div>
            <label className="text-xs mb-1 block" style={{ color: '#959595' }}>卡片文案</label>
            <input type="text" value={form.siteDescription || ''} onChange={(e) => setForm({ ...form, siteDescription: e.target.value })} placeholder="记录我们的故事" className="input-field" />
          </div>

          <div>
            <label className="text-xs mb-1 block" style={{ color: '#959595' }}>版权信息</label>
            <input type="text" value={form.copyrightText || ''} onChange={(e) => setForm({ ...form, copyrightText: e.target.value })} placeholder="💖 Made with Love 💖" className="input-field" />
          </div>
          <div>
            <label className="text-xs mb-1 block" style={{ color: '#959595' }}>副标题</label>
            <input type="text" value={form.footerText || ''} onChange={(e) => setForm({ ...form, footerText: e.target.value })} placeholder="LoveSpace - 记录我们的故事" className="input-field" />
          </div>

          <div>
            <label className="text-xs mb-1 block" style={{ color: '#959595' }}>网站图标</label>
            <div className="flex gap-2 items-center">
              <input type="url" value={form.siteIcon || ''} onChange={(e) => setForm({ ...form, siteIcon: e.target.value })} placeholder="https://example.com/favicon.ico" className="input-field flex-1" />
              {form.siteIcon && <img src={toCdnUrl(form.siteIcon)} alt="" className="w-8 h-8 rounded flex-shrink-0" />}
            </div>
            <p className="text-xs mt-1" style={{ color: '#959595' }}>浏览器标签页图标，支持 .ico / .png / .svg URL</p>
          </div>

          <div>
            <label className="text-xs mb-1 block" style={{ color: '#959595' }}>主页背景</label>
            <input type="text" value={form.homepageBg || ''} onChange={(e) => setForm({ ...form, homepageBg: e.target.value })} placeholder="linear-gradient(135deg, #fafafa 0%, #f0f0f0 100%)" className="input-field" />
            <p className="text-xs mt-1" style={{ color: '#959595' }}>直接输入图片 URL 或 CSS 渐变值，留空使用默认</p>
          </div>
        </div>

        <h2 className="text-xl font-bold mt-8 mb-4" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>📅 日期信息</h2>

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
                <Toggle checked={!!form.showMeetCount} onChange={(v) => setForm({ ...form, showMeetCount: v })} />
                <span className="text-sm" style={{ color: '#555' }}>显示认识时间</span>
              </div>
              <div className="flex items-center gap-2">
                <Toggle checked={!!form.showLoveCount} onChange={(v) => setForm({ ...form, showLoveCount: v })} />
                <span className="text-sm" style={{ color: '#555' }}>显示相恋时间</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-2 mt-6">
          <button onClick={saveConfig} className="btn text-sm">保存配置</button>
          {config && (
            <button onClick={() => {
              setForm({
                ...config,
                showMeetCount: config.showMeetCount !== false,
                showLoveCount: config.showLoveCount !== false,
                homepageBg: config.homepageBg || '',
                siteIcon: config.siteIcon || '',
                copyrightText: config.copyrightText || '',
              })
              toast.success('已重置')
            }} className="btn-outline text-sm">重置</button>
          )}
          <Link href="/admin/dashboard" className="btn-outline text-sm">返回</Link>
        </div>
      </div>
    </AdminLayout>
  )
}