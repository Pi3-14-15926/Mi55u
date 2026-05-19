import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { asset } from '@/lib/paths'
import MainLayout from '@/layouts/MainLayout'
import { TodoItem, fetchData } from '@/lib/data'
import { isFilesLoggedIn, getFilesRole } from '@/lib/auth'
import { loadData, saveData } from '@/lib/storage'
import GitHubLoginModal from '@/components/GitHubLoginModal'
import ConfirmModal from '@/components/admin/ConfirmModal'

export default function TodoPage() {
  const [maleTodos, setMaleTodos] = useState<TodoItem[]>([])
  const [femaleTodos, setFemaleTodos] = useState<TodoItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showLogin, setShowLogin] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [deleteRole, setDeleteRole] = useState<'male' | 'female'>('male')

  useEffect(() => {
    // 分别加载男主和女主的清单
    Promise.all([
      loadData<TodoItem[]>('todos.json', 'nan'),
      loadData<TodoItem[]>('todos.json', 'nv')
    ]).then(([maleData, femaleData]) => {
      setMaleTodos(maleData || [])
      setFemaleTodos(femaleData || [])
      setLoading(false)
    })
  }, [])

  const handleAddClick = async () => {
    if (!isFilesLoggedIn()) { setShowLogin(true); return }
    if (!newTitle.trim()) return
    const filesRole = getFilesRole()
    const todos = filesRole === 'male' ? maleTodos : femaleTodos
    const setTodos = filesRole === 'male' ? setMaleTodos : setFemaleTodos
    
    const allTodos = [...maleTodos, ...femaleTodos]
    const newId = allTodos.length > 0 ? Math.max(...allTodos.map((t) => t.id)) + 1 : 1
    const updated = [...todos, { id: newId, title: newTitle.trim(), done: false }]
    await saveData('todos.json', updated, filesRole === 'male' ? 'nan' : 'nv')
    setTodos(updated)
    setNewTitle('')
    toast.success('已添加')
  }

  const handleToggle = async (id: number, role: 'male' | 'female') => {
    if (!isFilesLoggedIn() || getFilesRole() !== role) {
      setShowLogin(true)
      return
    }
    
    const todos = role === 'male' ? maleTodos : femaleTodos
    const setTodos = role === 'male' ? setMaleTodos : setFemaleTodos
    
    const updated = todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    await saveData('todos.json', updated, role === 'male' ? 'nan' : 'nv')
    setTodos(updated)
  }

  const handleDeleteClick = (id: number, role: 'male' | 'female') => {
    if (isFilesLoggedIn() && getFilesRole() === role) {
      setDeleteId(id)
      setDeleteRole(role)
    } else {
      setShowLogin(true)
    }
  }

  const confirmDelete = async () => {
    if (deleteId === null) return
    if (getFilesRole() !== deleteRole) {
      toast.error('无权删除该目标')
      setDeleteId(null)
      return
    }
    
    const todos = deleteRole === 'male' ? maleTodos : femaleTodos
    const setTodos = deleteRole === 'male' ? setMaleTodos : setFemaleTodos
    
    const updated = todos.filter((t) => t.id !== deleteId)
    await saveData('todos.json', updated, deleteRole === 'male' ? 'nan' : 'nv')
    setTodos(updated)
    setDeleteId(null)
    toast.success('已删除')
  }

  const startEdit = (todo: TodoItem, role: 'male' | 'female') => {
    if (isFilesLoggedIn() && getFilesRole() === role) {
      setEditingId(todo.id)
      setEditTitle(todo.title)
    } else {
      setShowLogin(true)
    }
  }

  const handleEditSave = async (id: number, role: 'male' | 'female') => {
    if (!isFilesLoggedIn() || getFilesRole() !== role) { setShowLogin(true); return }
    if (!editTitle.trim()) return
    
    const todos = role === 'male' ? maleTodos : femaleTodos
    const setTodos = role === 'male' ? setMaleTodos : setFemaleTodos
    
    const updated = todos.map((t) => (t.id === id ? { ...t, title: editTitle.trim() } : t))
    await saveData('todos.json', updated, role === 'male' ? 'nan' : 'nv')
    setTodos(updated)
    setEditingId(null)
    toast.success('已更新')
  }

  const handleLogin = () => {
    setShowLogin(false)
  }

  // 合并所有清单
  const allTodos = [
    ...maleTodos.map(t => ({ ...t, role: 'male' as const })),
    ...femaleTodos.map(t => ({ ...t, role: 'female' as const }))
  ]
  
  const doneCount = allTodos.filter((t) => t.done).length
  const progress = allTodos.length > 0 ? Math.round((doneCount / allTodos.length) * 100) : 0

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-love-400 text-lg animate-pulse" style={{ fontFamily: "'Noto Serif SC', serif" }}>加载中...</div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto px-4 pt-8 page-section">
        <div className="text-center mb-8">
          <h1 className="section-title mb-2">
            <img src={asset('/icons/qingdan.svg')} alt="" className="inline-block w-8 h-8 md:w-10 md:h-10 align-middle" /> 记录清单
          </h1>
          <p className="text-love-400" style={{ fontFamily: "'Noto Serif SC', serif" }}>一起完成的小目标</p>
          
          <div className="card mt-4" style={{ padding: '1.5rem' }}>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="添加新目标..."
                className="input-field flex-1"
                onKeyDown={(e) => e.key === 'Enter' && handleAddClick()}
              />
              <button
                onClick={handleAddClick}
                disabled={!newTitle.trim()}
                className="btn disabled:opacity-50"
              >
                + 添加
              </button>
            </div>
          </div>
        </div>

        {allTodos.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card mb-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333', fontWeight: 700 }}>
                进度 {doneCount}/{allTodos.length}
              </span>
              <span className="text-sm font-bold gradient-text">{progress}%</span>
            </div>
            <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: '#f0f0f0' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
                className="h-full rounded-full"
                style={{ background: 'linear-gradient(90deg, #2098ff, #10bbff)' }}
              />
            </div>
          </motion.div>
        )}

        {allTodos.length === 0 ? (
          <div className="card text-center py-16">
            <div className="text-5xl mb-4">📋</div>
            <p className="text-love-400" style={{ fontFamily: "'Noto Serif SC', serif" }}>还没有清单，点击上方按钮添加吧～</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {[...allTodos]
                .sort((a, b) => {
                  if (a.done === b.done) return a.id - b.id
                  return a.done ? 1 : -1
                })
                .map((todo) => (
                  <motion.div
                    key={`${todo.role}-${todo.id}`}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="card flex items-center gap-3"
                    style={{ padding: '1.2rem 1.5rem' }}
                  >
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 transition-all cursor-pointer"
                      style={{
                        background: todo.done ? '#4caf50' : 'transparent',
                        border: todo.done ? '2px solid #4caf50' : '2px solid #d0cece',
                      }}
                      onClick={() => isFilesLoggedIn() && getFilesRole() === todo.role && handleToggle(todo.id, todo.role)}
                    >
                      {todo.done && (
                        <motion.svg
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="w-3 h-3 text-white"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </motion.svg>
                      )}
                    </div>
                    {editingId === todo.id ? (
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="input-field flex-1 text-base"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleEditSave(todo.id, todo.role)
                          if (e.key === 'Escape') setEditingId(null)
                        }}
                        autoFocus
                      />
                    ) : (
                      <span
                        className="flex-1 text-base md:text-lg cursor-pointer"
                        style={{
                          fontFamily: "'Noto Serif SC', serif",
                          textDecoration: todo.done ? 'line-through' : 'none',
                          color: todo.done ? '#d0cece' : '#555',
                        }}
                        onClick={() => startEdit(todo, todo.role)}
                      >
                        {todo.title}
                      </span>
                    )}

                    {isFilesLoggedIn() && getFilesRole() === todo.role && (
                      <div className="flex gap-1">
                        {editingId === todo.id ? (
                          <>
                            <button
                              onClick={() => handleEditSave(todo.id, todo.role)}
                              className="px-2 py-1 text-xs rounded tag"
                            >
                              保存
                            </button>
                            <button
                              onClick={() => setEditingId(null)}
                              className="px-2 py-1 text-xs rounded"
                              style={{ background: '#f0f0f0', color: '#959595' }}
                            >
                              取消
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                        onClick={() => isFilesLoggedIn() && getFilesRole() === todo.role && startEdit(todo, todo.role)}
                              className="px-2 py-1 text-xs rounded-full tag hover:bg-love-100 transition-colors"
                            >
                              编辑
                            </button>
                            <button
                              onClick={() => handleDeleteClick(todo.id, todo.role)}
                              className="px-2 py-1 text-xs rounded-full"
                              style={{ background: '#fff0f0', color: '#fa5c7c' }}
                            >
                              删除
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </motion.div>
                ))}
            </AnimatePresence>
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
        title="删除清单"
        message="确定删除这个目标吗？删除后无法恢复。"
        confirmText="删除"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </MainLayout>
  )
}
