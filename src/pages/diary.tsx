import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import toast from 'react-hot-toast'
import { asset } from '@/lib/paths'
import MainLayout from '@/layouts/MainLayout'
import { DiaryEntry, Config, fetchData, formatDate, loadFullConfig } from '@/lib/data'
import { isFilesLoggedIn, getFilesRole } from '@/lib/auth'
import { loadData, saveData } from '@/lib/storage'
import { defaultConfig } from '@/lib/defaultConfig'
import GitHubLoginModal from '@/components/GitHubLoginModal'
import ConfirmModal from '@/components/admin/ConfirmModal'

export default function DiaryPage() {
  const [maleEntries, setMaleEntries] = useState<DiaryEntry[]>([])
  const [femaleEntries, setFemaleEntries] = useState<DiaryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [showLogin, setShowLogin] = useState(false)
  const [showEditor, setShowEditor] = useState(false)
  const [editing, setEditing] = useState<DiaryEntry | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [date, setDate] = useState('')
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [config, setConfig] = useState<Config>(defaultConfig as Config)
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set())
  const [sortAsc, setSortAsc] = useState(false)

  useEffect(() => {
    loadFullConfig().then((cfg) => {
      setConfig(cfg)
    })
    
    // 分别加载男主和女主的日记
    Promise.all([
      loadData<DiaryEntry[]>('diary.json', 'nan'),
      loadData<DiaryEntry[]>('diary.json', 'nv')
    ]).then(([maleData, femaleData]) => {
      setMaleEntries(maleData || [])
      setFemaleEntries(femaleData || [])
      setLoading(false)
    })
  }, [])

  const resetEditor = () => {
    setEditing(null)
    setTitle('')
    setContent('')
    setDate(new Date().toISOString().split('T')[0])
    setPreview(false)
    setShowEditor(false)
  }

  const handleAddClick = () => {
    if (isFilesLoggedIn()) {
      resetEditor()
      setShowEditor(true)
    } else {
      setShowLogin(true)
    }
  }

  const handleEditClick = (entry: DiaryEntry) => {
    if (!isFilesLoggedIn()) { setShowLogin(true); return }
    if (getFilesRole() !== entry.role) { toast.error('无权编辑该篇日记'); return }
    setEditing(entry)
    setTitle(entry.title)
    setContent(entry.content)
    setDate(entry.date)
    setPreview(false)
    setShowEditor(true)
  }

  const handleDeleteClick = (id: number) => {
    if (isFilesLoggedIn()) {
      setDeleteId(id)
    } else {
      setShowLogin(true)
    }
  }

  const handleLogin = () => {
    setShowLogin(false)
    resetEditor()
    setShowEditor(true)
  }

  const handleSave = async () => {
    if (!title.trim()) { toast.error('请输入标题'); return }
    if (!content.trim()) { toast.error('请输入内容'); return }
    if (!isFilesLoggedIn()) { setShowLogin(true); return }
    const filesRole = getFilesRole()
    setSaving(true)
    try {
      const entries = filesRole === 'male' ? maleEntries : femaleEntries
      const setEntries = filesRole === 'male' ? setMaleEntries : setFemaleEntries
      
      let updated: DiaryEntry[]
      if (editing) {
        const targetRole = maleEntries.find(e => e.id === editing.id) ? 'male' : 'female'
        if (filesRole !== targetRole) {
          toast.error('无权编辑该篇日记')
          return
        }
        updated = entries.map((e) => e.id === editing.id ? { ...e, title: title.trim(), content: content.trim(), date, role: filesRole } : e)
      } else {
        const allEntries = [...maleEntries, ...femaleEntries]
        const newId = allEntries.length > 0 ? Math.max(...allEntries.map((e) => e.id)) + 1 : 1
        updated = [...entries, { id: newId, date, title: title.trim(), content: content.trim(), role: filesRole }]
      }
      await saveData('diary.json', updated, filesRole === 'male' ? 'nan' : 'nv')
      setEntries(updated)
      toast.success(editing ? '日记已更新' : '日记已添加')
      resetEditor()
    } catch { toast.error('保存失败') }
    finally { setSaving(false) }
  }

  const confirmDelete = async () => {
    if (deleteId === null) return
    
    const filesRole = getFilesRole()
    const maleEntry = maleEntries.find(e => e.id === deleteId)
    const femaleEntry = femaleEntries.find(e => e.id === deleteId)
    const targetRole = maleEntry ? 'male' : 'female'
    
    if (filesRole !== targetRole) {
      toast.error('无权删除该篇日记')
      setDeleteId(null)
      return
    }
    
    if (maleEntry) {
      const updated = maleEntries.filter((e) => e.id !== deleteId)
      await saveData('diary.json', updated, 'nan')
      setMaleEntries(updated)
    } else if (femaleEntry) {
      const updated = femaleEntries.filter((e) => e.id !== deleteId)
      await saveData('diary.json', updated, 'nv')
      setFemaleEntries(updated)
    }
    
    setDeleteId(null)
    toast.success('已删除')
  }

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-love-400 text-lg animate-pulse" style={{ fontFamily: "'Noto Serif SC', serif" }}>加载中...</div>
        </div>
      </MainLayout>
    )
  }

  // 合并并按日期排列
  const allEntries = [...maleEntries.map(e => ({ ...e, role: 'male' as const })), ...femaleEntries.map(e => ({ ...e, role: 'female' as const }))]
  const sorted = allEntries.sort((a, b) => sortAsc ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date))

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto px-4 pt-8 page-section">
        <div className="text-center mb-10">
          <h1 className="section-title mb-2">
            <img src={asset('/icons/diandi.svg')} alt="" className="inline-block w-8 h-8 md:w-10 md:h-10 align-middle" /> 点点滴滴
          </h1>
          <p className="text-love-400" style={{ fontFamily: "'Noto Serif SC', serif" }}>写下我们的日常</p>
          {isFilesLoggedIn() && (
            <button onClick={handleAddClick} className="btn mt-4">
              + 写日记
            </button>
          )}
          <div className="flex justify-center mt-4">
            <button
              onClick={() => setSortAsc(!sortAsc)}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs tag hover:bg-love-100 transition-colors"
            >
              <svg className={`w-3.5 h-3.5 transition-transform ${sortAsc ? '' : 'rotate-180'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12l7-7 7 7"/>
              </svg>
              {sortAsc ? '从早到晚' : '从晚到早'}
            </button>
          </div>
        </div>

        {sorted.length === 0 ? (
          <div className="card text-center py-16">
            <div className="text-5xl mb-4">📝</div>
            <p className="text-love-400" style={{ fontFamily: "'Noto Serif SC', serif" }}>还没有日记，点击上方按钮写一篇吧～</p>
          </div>
        ) : (
          <div className="space-y-6">
            {sorted.map((entry, i) => {
              const isFemale = entry.role === 'female'
              return (
                <motion.div
                  key={`${entry.role}-${entry.id}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className={`flex gap-3 ${isFemale ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <img 
                    src={isFemale ? (config.avatarUrlFemale || '') : (config.avatarUrlMale || '')} 
                    alt="" 
                    className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-md flex-shrink-0"
                  />
                  <div className={`min-w-[280px] max-w-[75%] ${isFemale ? 'items-end' : 'items-start'}`}>
                    <div className={`flex items-center gap-2 mb-1 ${isFemale ? 'justify-end' : 'justify-start'}`}>
                      <span className="text-xs text-love-400">{formatDate(entry.date)}</span>
                      {isFilesLoggedIn() && getFilesRole() === entry.role && (
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleEditClick(entry)}
                            className="px-2 py-0.5 text-xs rounded-full tag hover:bg-love-100 transition-colors"
                          >
                            编辑
                          </button>
                          <button
                            onClick={() => handleDeleteClick(entry.id)}
                            className="px-2 py-0.5 text-xs rounded-full"
                            style={{ background: '#fff0f0', color: '#fa5c7c' }}
                          >
                            删除
                          </button>
                        </div>
                      )}
                    </div>
                    <div 
                      className="card"
                      style={{ 
                        borderRadius: isFemale ? '1rem 0.25rem 1rem 1rem' : '0.25rem 1rem 1rem 1rem',
                        padding: '0.75rem 1rem',
                        background: isFemale ? '#95ec69' : '#fff',
                      }}
                    >
                      <h2 className="font-bold mb-1" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333', fontSize: '0.95rem' }}>
                        {entry.title}
                      </h2>
                      <div
                        className={`leading-relaxed ${expandedIds.has(entry.id) ? '' : 'line-clamp-3'}`}
                        style={{ fontSize: '0.95rem', color: '#333' }}>
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {entry.content}
                        </ReactMarkdown>
                      </div>
                      {entry.content.length > 120 && (
                        <button
                          onClick={() => setExpandedIds(prev => {
                            const next = new Set(prev)
                            if (next.has(entry.id)) next.delete(entry.id)
                            else next.add(entry.id)
                            return next
                          })}
                          className="text-love-500 text-xs mt-1 hover:underline"
                        >
                          {expandedIds.has(entry.id) ? '收起' : '展开全文'}
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        )}
      </div>

      <GitHubLoginModal
        open={showLogin}
        onSuccess={handleLogin}
        onCancel={() => setShowLogin(false)}
      />

      <ConfirmModal
        open={deleteId !== null}
        title="删除日记"
        message="确定删除这篇日记吗？删除后无法恢复。"
        confirmText="删除"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />

      <AnimatePresence>
        {showEditor && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowEditor(false)}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="card">
                <h2 className="text-lg font-bold mb-4" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>
                  {editing ? '编辑日记' : '写日记'}
                </h2>
                
                <div className="space-y-3">
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="标题"
                    className="input-field"
                  />
                  
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="input-field"
                  />
                  
                  <div className="flex items-center gap-2 mb-2">
                    <button
                      onClick={() => setPreview(false)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${!preview ? 'tag' : 'text-love-400'}`}
                    >
                      编辑
                    </button>
                    <button
                      onClick={() => setPreview(true)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${preview ? 'tag' : 'text-love-400'}`}
                    >
                      预览
                    </button>
                  </div>
                  
                  {preview ? (
                    <div className="min-h-[200px] p-4 bg-love-50 rounded-xl prose prose-sm max-w-none">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
                    </div>
                  ) : (
                    <textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="支持 Markdown 格式 ✨"
                      className="input-field min-h-[200px] resize-y"
                    />
                  )}
                  
                  <div className="flex gap-2">
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="btn flex-1 disabled:opacity-50"
                    >
                      {saving ? '保存中...' : '保存'}
                    </button>
                    <button
                      onClick={() => setShowEditor(false)}
                      className="btn-outline"
                    >
                      取消
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MainLayout>
  )
}
