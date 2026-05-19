import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import AdminLayout from '@/components/admin/AdminLayout'
import ConfirmModal from '@/components/admin/ConfirmModal'
import { isLoggedIn } from '@/lib/auth'
import { loadData, saveData } from '@/lib/storage'
import type { TodoItem } from '@/lib/data'

export default function AdminTodos() {
  const router = useRouter()
  const [maleTodos, setMaleTodos] = useState<TodoItem[]>([])
  const [femaleTodos, setFemaleTodos] = useState<TodoItem[]>([])
  const [newTitle, setNewTitle] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [batchDelete, setBatchDelete] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [targetRole, setTargetRole] = useState<'male' | 'female'>('male')

  const allTodos = [
    ...maleTodos.map(t => ({ ...t, role: 'male' as const })),
    ...femaleTodos.map(t => ({ ...t, role: 'female' as const })),
  ]

  useEffect(() => {
    if (!isLoggedIn()) { router.replace('/admin'); return }
    Promise.all([
      loadData<TodoItem[]>('todos.json', 'nan'),
      loadData<TodoItem[]>('todos.json', 'nv')
    ]).then(([maleData, femaleData]) => {
      setMaleTodos(maleData || [])
      setFemaleTodos(femaleData || [])
    })
  }, [router])

  const handleAdd = async () => {
    if (!newTitle.trim()) return
    const todos = targetRole === 'male' ? maleTodos : femaleTodos
    const setTodos = targetRole === 'male' ? setMaleTodos : setFemaleTodos
    const roleDir = targetRole === 'male' ? 'nan' : 'nv'
    const allIds = [...maleTodos, ...femaleTodos].map((t) => t.id)
    const newId = allIds.length > 0 ? Math.max(...allIds) + 1 : 1
    const updated = [...todos, { id: newId, title: newTitle.trim(), done: false }]
    await saveData('todos.json', updated, roleDir)
    setTodos(updated)
    setNewTitle('')
    toast.success('已添加')
  }

  const handleToggle = async (id: number, role: 'male' | 'female') => {
    const todos = role === 'male' ? maleTodos : femaleTodos
    const setTodos = role === 'male' ? setMaleTodos : setFemaleTodos
    const roleDir = role === 'male' ? 'nan' : 'nv'
    const updated = todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    await saveData('todos.json', updated, roleDir)
    setTodos(updated)
  }

  const handleDelete = (id: number) => {
    setDeleteId(id)
  }

  const confirmDelete = async () => {
    if (deleteId === null) return
    const maleTodo = maleTodos.find(t => t.id === deleteId)
    if (maleTodo) {
      const updated = maleTodos.filter((t) => t.id !== deleteId)
      await saveData('todos.json', updated, 'nan')
      setMaleTodos(updated)
    } else {
      const updated = femaleTodos.filter((t) => t.id !== deleteId)
      await saveData('todos.json', updated, 'nv')
      setFemaleTodos(updated)
    }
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
    if (selectedIds.size === allTodos.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(allTodos.map((t) => t.id)))
    }
  }

  const confirmBatchDelete = async () => {
    const maleUpdated = maleTodos.filter((t) => !selectedIds.has(t.id))
    const femaleUpdated = femaleTodos.filter((t) => !selectedIds.has(t.id))
    await saveData('todos.json', maleUpdated, 'nan')
    await saveData('todos.json', femaleUpdated, 'nv')
    setMaleTodos(maleUpdated)
    setFemaleTodos(femaleUpdated)
    setSelectedIds(new Set())
    setBatchDelete(false)
    toast.success(`已删除 ${selectedIds.size} 个目标`)
  }

  const startEdit = (todo: TodoItem & { role?: string }) => {
    setEditingId(todo.id)
    setEditTitle(todo.title)
  }

  const handleEditSave = async (id: number, role: 'male' | 'female') => {
    if (!editTitle.trim()) return
    const todos = role === 'male' ? maleTodos : femaleTodos
    const setTodos = role === 'male' ? setMaleTodos : setFemaleTodos
    const roleDir = role === 'male' ? 'nan' : 'nv'
    const updated = todos.map((t) => (t.id === id ? { ...t, title: editTitle.trim() } : t))
    await saveData('todos.json', updated, roleDir)
    setTodos(updated)
    setEditingId(null)
    toast.success('已更新')
  }

  const sorted = [...allTodos].sort((a, b) => {
    if (a.done === b.done) return a.id - b.id
    return a.done ? 1 : -1
  })

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-center mb-6">
          <div className="text-3xl mb-1">✅</div>
          <h1 className="text-xl font-bold" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>编辑清单</h1>
        </div>

        <div className="card mb-4" style={{ padding: '1.5rem' }}>
          <div className="flex gap-2 mb-3">
            <div className="flex rounded-lg overflow-hidden border border-gray-200">
              <button
                type="button"
                onClick={() => setTargetRole('male')}
                className="px-3 py-1 text-xs font-medium transition-colors"
                style={{
                  background: targetRole === 'male' ? '#000' : '#fff',
                  color: targetRole === 'male' ? '#fff' : '#666',
                }}
              >
                男主
              </button>
              <button
                type="button"
                onClick={() => setTargetRole('female')}
                className="px-3 py-1 text-xs font-medium transition-colors"
                style={{
                  background: targetRole === 'female' ? '#000' : '#fff',
                  color: targetRole === 'female' ? '#fff' : '#666',
                }}
              >
                女主
              </button>
            </div>
          </div>
          <div className="flex gap-2">
            <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="添加新目标..." className="input-field flex-1" onKeyDown={(e) => e.key === 'Enter' && handleAdd()} />
            <button onClick={handleAdd} disabled={!newTitle.trim()} className="btn disabled:opacity-50">+ 添加</button>
          </div>
        </div>

        <div className="space-y-2">
          {allTodos.length > 0 && (
            <div className="card mb-4 flex items-center justify-between gap-2" style={{ padding: '0.6rem 1rem' }}>
              <div className="flex items-center gap-2">
                <button 
                  onClick={selectAll} 
                  className="text-sm px-3 py-1.5 rounded transition-colors"
                  style={{ 
                    background: selectedIds.size === allTodos.length && allTodos.length > 0 ? '#4caf50' : '#f5f5f5',
                    color: selectedIds.size === allTodos.length && allTodos.length > 0 ? '#fff' : '#959595'
                  }}
                >
                  {selectedIds.size === allTodos.length && allTodos.length > 0 ? '取消全选' : '全选'}
                </button>
              </div>
              <div className="flex items-center gap-3">
                {selectedIds.size > 0 && (
                  <span className="text-sm" style={{ color: '#959595' }}>已选 {selectedIds.size} 个</span>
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
          )}

          <AnimatePresence mode="popLayout">
            {sorted.map((todo) => (
              <motion.div key={`${todo.role}-${todo.id}`} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="card" style={{ padding: '1rem 1.2rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <input
                  type="checkbox"
                  checked={selectedIds.has(todo.id)}
                  onChange={() => toggleSelect(todo.id)}
                  className="w-4 h-4 accent-[#2098ff] cursor-pointer flex-shrink-0"
                />
                
                <button onClick={() => handleToggle(todo.id, todo.role)} className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-all" style={{
                  background: todo.done ? '#2098ff' : 'transparent',
                  border: todo.done ? '2px solid #2098ff' : '2px solid #d0cece',
                }}>
                  {todo.done && (
                    <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>

                <span className="text-xs px-1.5 py-0.5 rounded" style={{
                  background: todo.role === 'male' ? '#e3f2fd' : '#fce4ec',
                  color: todo.role === 'male' ? '#1976d2' : '#c2185b',
                }}>{todo.role === 'male' ? '男主' : '女主'}</span>

                {editingId === todo.id ? (
                  <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="input-field flex-1 text-base" onKeyDown={(e) => { if (e.key === 'Enter') handleEditSave(todo.id, todo.role); if (e.key === 'Escape') setEditingId(null) }} autoFocus />
                ) : (
                  <span className="flex-1 text-base cursor-pointer" style={{ fontFamily: "'Noto Serif SC', serif", textDecoration: todo.done ? 'line-through' : 'none', color: todo.done ? '#d0cece' : '#555' }} onClick={() => startEdit(todo)}>{todo.title}</span>
                )}

                <div className="flex gap-1">
                  {editingId === todo.id ? (
                    <>
                      <button onClick={() => handleEditSave(todo.id, todo.role)} className="px-2 py-1 text-xs rounded tag">保存</button>
                      <button onClick={() => setEditingId(null)} className="px-2 py-1 text-xs rounded" style={{ background: '#f0f0f0', color: '#959595' }}>取消</button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => startEdit(todo)} className="px-2 py-1 text-xs rounded-full tag hover:bg-love-100 transition-colors">编辑</button>
                      <button onClick={() => handleDelete(todo.id)} className="px-2 py-1 text-xs rounded-full" style={{ background: '#fff0f0', color: '#fa5c7c' }}>删除</button>
                    </>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {allTodos.length === 0 && (
            <div className="card text-center py-12"><p style={{ color: '#959595', fontFamily: "'Noto Serif SC', serif" }}>还没有清单，添加一个吧～</p></div>
          )}
        </div>
      </motion.div>

      <ConfirmModal
        open={deleteId !== null}
        title="删除清单"
        message="确定删除这个目标吗？"
        confirmText="删除"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />

      <ConfirmModal
        open={batchDelete}
        title="批量删除"
        message={`确定删除选中的 ${selectedIds.size} 个目标吗？`}
        confirmText="删除"
        onConfirm={confirmBatchDelete}
        onCancel={() => setBatchDelete(false)}
      />
    </AdminLayout>
  )
}