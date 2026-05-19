import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import toast from 'react-hot-toast'
import FilesLayout from '@/components/FilesLayout'
import ConfirmModal from '@/components/admin/ConfirmModal'
import { getFilesRole, getCurrentRole } from '@/lib/auth'
import { loadData, saveData } from '@/lib/storage'
import type { DiaryEntry } from '@/lib/data'

export default function FilesDiary() {
  const [myEntries, setMyEntries] = useState<DiaryEntry[]>([])
  const [myRole, setMyRole] = useState<'male' | 'female'>('male')
  const [showEditor, setShowEditor] = useState(false)
  const [editing, setEditing] = useState<DiaryEntry | null>(null)
  const [title, setTitle] = useState('')
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [content, setContent] = useState('')
  const [date, setDate] = useState('')
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [batchDelete, setBatchDelete] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())

  const entries = myEntries.map(e => ({ ...e, role: myRole }))

  useEffect(() => {
    setDate(new Date().toISOString().split('T')[0])
    const filesRole = getFilesRole()
    const currentRole = getCurrentRole()
    const effectiveRole = filesRole !== 'guest' ? filesRole : currentRole
    const roleDir = effectiveRole === 'male' ? 'nan' : 'nv'
    setMyRole(effectiveRole === 'male' ? 'male' : 'female')
    loadData<DiaryEntry[]>('diary.json', roleDir).then((data) => {
      setMyEntries(data || [])
    })
  }, [])

  const resetEditor = () => {
    setEditing(null); setTitle(''); setContent('')
    setDate(new Date().toISOString().split('T')[0]); setPreview(false); setShowEditor(false)
  }

  const openNew = () => { resetEditor(); setShowEditor(true) }

  const openEdit = (entry: DiaryEntry & { role: 'male' | 'female' }) => {
    setEditing(entry); setTitle(entry.title); setContent(entry.content)
    setDate(entry.date); setPreview(false); setShowEditor(true)
  }

  const handleSave = async () => {
    if (!title.trim()) { toast.error('请输入标题'); return }
    if (!content.trim()) { toast.error('请输入内容'); return }
    setSaving(true)
    try {
      const roleDir = myRole === 'male' ? 'nan' : 'nv'
      
      let updated: DiaryEntry[]
      if (editing) {
        updated = myEntries.map((e) => e.id === editing.id ? { ...e, title: title.trim(), content: content.trim(), date } : e)
      } else {
        const newId = myEntries.length > 0 ? Math.max(...myEntries.map((e) => e.id)) + 1 : 1
        updated = [...myEntries, { id: newId, date, title: title.trim(), content: content.trim() }]
      }
      await saveData('diary.json', updated, roleDir)
      setMyEntries(updated)
      toast.success(editing ? '日记已更新' : '日记已添加')
      resetEditor()
    } catch { toast.error('保存失败') }
    finally { setSaving(false) }
  }

  const handleDelete = (id: number) => {
    setDeleteId(id)
  }

  const confirmDelete = async () => {
    if (deleteId === null) return
    const roleDir = myRole === 'male' ? 'nan' : 'nv'
    const updated = myEntries.filter((e) => e.id !== deleteId)
    await saveData('diary.json', updated, roleDir)
    setMyEntries(updated)
    setDeleteId(null)
    toast.success('已删除')
  }

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const selectAll = () => {
    if (selectedIds.size === entries.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(entries.map((e) => e.id)))
    }
  }

  const confirmBatchDelete = async () => {
    const roleDir = myRole === 'male' ? 'nan' : 'nv'
    const updated = myEntries.filter((e) => !selectedIds.has(e.id))
    await saveData('diary.json', updated, roleDir)
    setMyEntries(updated)
    setSelectedIds(new Set())
    setBatchDelete(false)
    toast.success(`已删除 ${selectedIds.size} 篇日记`)
  }

  const sorted = [...entries].sort((a, b) => b.id - a.id)

  return (
    <FilesLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="text-3xl mb-1">📝</div>
            <h1 className="text-xl font-bold" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>编辑日记</h1>
          </div>
          <button onClick={openNew} className="btn text-sm">+ 写日记</button>
        </div>

        <AnimatePresence>
          {showEditor && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="card mb-6 overflow-hidden">
              <h2 className="font-bold mb-4" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>{editing ? '编辑日记' : '写日记'}</h2>
              <div className="space-y-3">
                <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="标题" className="input-field" />
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field" />
                <div className="flex items-center gap-2 mb-2">
                  <button onClick={() => setPreview(false)} className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${!preview ? 'tag' : 'text-love-400'}`}>编辑</button>
                  <button onClick={() => setPreview(true)} className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${preview ? 'tag' : 'text-love-400'}`}>预览</button>
                </div>
                {preview ? (
                  <div className="min-h-[200px] p-4 bg-love-50 rounded-xl prose prose-sm max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
                  </div>
                ) : (
                  <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="支持 Markdown 格式 ✨" className="input-field min-h-[200px] resize-y" />
                )}
                <div className="flex gap-2">
                  <button onClick={handleSave} disabled={saving} className="btn text-sm disabled:opacity-50">{saving ? '保存中...' : '保存'}</button>
                  <button onClick={resetEditor} className="btn-outline text-sm">取消</button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {sorted.length === 0 ? (
          <div className="card text-center py-12"><p style={{ color: '#959595', fontFamily: "'Noto Serif SC', serif" }}>还没有日记，写一篇吧～</p></div>
        ) : (
          <>
            <div className="card mb-4 flex items-center justify-between gap-2" style={{ padding: '0.6rem 1rem' }}>
              <div className="flex items-center gap-2">
                <button 
                  onClick={selectAll} 
                  className="text-sm px-3 py-1.5 rounded transition-colors"
                  style={{ 
                    background: selectedIds.size === entries.length && entries.length > 0 ? '#4caf50' : '#f5f5f5',
                    color: selectedIds.size === entries.length && entries.length > 0 ? '#fff' : '#959595'
                  }}
                >
                  {selectedIds.size === entries.length && entries.length > 0 ? '取消全选' : '全选'}
                </button>
              </div>
              <div className="flex items-center gap-3">
                {selectedIds.size > 0 && (
                  <span className="text-sm" style={{ color: '#959595' }}>已选 {selectedIds.size} 篇</span>
                )}
                <button
                  onClick={() => setBatchDelete(true)}
                  disabled={selectedIds.size === 0}
                  className="text-sm px-4 py-1.5 rounded disabled:opacity-40"
                  style={{ background: selectedIds.size > 0 ? '#fff0f0' : '#f5f5f5', color: selectedIds.size > 0 ? '#fa5c7c' : '#ccc' }}
                >
                  批量删除
                </button>
              </div>
            </div>
            <div className="space-y-3">
              {sorted.map((entry) => (
                <motion.div key={`${entry.role}-${entry.id}`} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card" style={{ padding: '1.2rem 1.5rem' }}>
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(entry.id)}
                      onChange={() => toggleSelect(entry.id)}
                      className="mt-1 w-4 h-4 accent-[#2098ff] cursor-pointer flex-shrink-0"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs" style={{ color: '#959595' }}>{entry.date}</span>
                      </div>
                      <h3 className="font-bold" style={{ color: '#333', fontFamily: "'Noto Serif SC', serif" }}>{entry.title}</h3>
                      <p className="text-sm mt-2 line-clamp-2" style={{ color: '#777' }}>{entry.content.replace(/[#*`]/g, '').slice(0, 100)}</p>
                    </div>
                    <div className="flex gap-1 ml-3">
                      <button onClick={() => openEdit(entry)} className="px-3 py-1 text-xs rounded-full tag hover:bg-love-100 transition-colors">编辑</button>
                      <button onClick={() => handleDelete(entry.id)} className="px-3 py-1 text-xs rounded-full" style={{ background: '#fff0f0', color: '#fa5c7c' }}>删除</button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </>
        )}
      </motion.div>

      <ConfirmModal
        open={deleteId !== null}
        title="删除日记"
        message="确定删除这篇日记吗？"
        confirmText="删除"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />

      <ConfirmModal
        open={batchDelete}
        title="批量删除"
        message={`确定删除选中的 ${selectedIds.size} 篇日记吗？`}
        confirmText="删除"
        onConfirm={confirmBatchDelete}
        onCancel={() => setBatchDelete(false)}
      />
    </FilesLayout>
  )
}
