import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { asset } from '@/lib/paths'
import MainLayout from '@/layouts/MainLayout'
import { Photo, Config, fetchData, formatDate, loadFullConfig } from '@/lib/data'
import { toCdnUrl, preloadImages } from '@/lib/cdn'
import { isFilesLoggedIn, getFilesRole } from '@/lib/auth'
import { loadData, saveData, uploadFile, deleteUploadedFile, resetUploadSeq } from '@/lib/storage'
import { defaultConfig } from '@/lib/defaultConfig'
import GitHubLoginModal from '@/components/GitHubLoginModal'
import ConfirmModal from '@/components/admin/ConfirmModal'

export default function AlbumPage() {
  const [malePhotos, setMalePhotos] = useState<Photo[]>([])
  const [femalePhotos, setFemalePhotos] = useState<Photo[]>([])
  const [selected, setSelected] = useState<Photo | null>(null)
  const [loading, setLoading] = useState(true)
  const [showLogin, setShowLogin] = useState(false)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [showUpload, setShowUpload] = useState(false)
  const [sortAsc, setSortAsc] = useState(false)
  const [uploadFiles, setUploadFiles] = useState<{ file: File; date: string; text: string }[]>([])
  const [uploading, setUploading] = useState(false)
  const [showWall, setShowWall] = useState<string | null>(null)
  const [wallRole, setWallRole] = useState<'male' | 'female'>('male')
  const [config, setConfig] = useState<Config>(defaultConfig as Config)
  const [deleteMode, setDeleteMode] = useState(false)
  const [presetDate, setPresetDate] = useState<string>('')
  const [editingGrid, setEditingGrid] = useState<string | null>(null)
  const [editDescription, setEditDescription] = useState('')

  useEffect(() => {
    loadFullConfig().then((cfg) => {
      setConfig(cfg)
    })
    
    // 分别加载男主和女主的照片
    Promise.all([
      loadData<Photo[]>('photos.json', 'nan'),
      loadData<Photo[]>('photos.json', 'nv')
    ]).then(([maleData, femaleData]) => {
      const maleList = maleData || []
      const femaleList = femaleData || []
      setMalePhotos(maleList)
      setFemalePhotos(femaleList)
      preloadImages([...maleList, ...femaleList].map((p) => p.url))
      setLoading(false)
    })
  }, [])

  const handleLogin = () => {
    setShowLogin(false)
    setShowUpload(true)
  }

  const handleAddClick = () => {
    if (isFilesLoggedIn()) {
      setPresetDate('')
      setShowUpload(true)
    } else {
      setShowLogin(true)
    }
  }

  const handleAddToDate = (date: string, gridRole: string) => {
    if (!isFilesLoggedIn()) {
      setShowLogin(true)
      return
    }
    if (getFilesRole() !== gridRole) {
      toast.error('无权为该角色添加照片')
      return
    }
    setPresetDate(date)
    setShowUpload(true)
  }

  const handleDeleteClick = (id: number) => {
    if (isFilesLoggedIn()) {
      setDeleteId(id)
    } else {
      setShowLogin(true)
    }
  }

  const handleEditDescription = (gridKey: string, currentDescription: string) => {
    setEditingGrid(gridKey)
    setEditDescription(currentDescription)
  }

  const handleSaveDescription = async () => {
    if (!editingGrid) return
    const [role, date] = editingGrid.split('-')
    const photos = role === 'male' ? malePhotos : femalePhotos
    const setPhotos = role === 'male' ? setMalePhotos : setFemalePhotos
    
    const updated = photos.map(photo => {
      if (photo.date === date) {
        return { ...photo, text: editDescription }
      }
      return photo
    })
    
    await saveData('photos.json', updated, role === 'male' ? 'nan' : 'nv')
    setPhotos(updated)
    setEditingGrid(null)
    setEditDescription('')
    toast.success('描述已更新')
  }

  const handleCancelEdit = () => {
    setEditingGrid(null)
    setEditDescription('')
  }

  const confirmDelete = async () => {
    if (deleteId === null) return
    
    const filesRole = getFilesRole()
    const malePhoto = malePhotos.find(p => p.id === deleteId)
    const femalePhoto = femalePhotos.find(p => p.id === deleteId)
    const targetRole = malePhoto ? 'male' : 'female'
    
    if (filesRole !== targetRole) {
      toast.error('无权删除该照片')
      setDeleteId(null)
      return
    }
    
    const photoToDelete = malePhoto || femalePhoto
    if (photoToDelete) {
      try {
        await deleteUploadedFile(photoToDelete.url)
      } catch (e) {
        console.warn('删除文件失败:', e)
      }
      
      if (malePhoto) {
        const updated = malePhotos.filter(p => p.id !== deleteId)
        await saveData('photos.json', updated, 'nan')
        setMalePhotos(updated)
      } else {
        const updated = femalePhotos.filter(p => p.id !== deleteId)
        await saveData('photos.json', updated, 'nv')
        setFemalePhotos(updated)
      }
    }
    
    setDeleteId(null)
    toast.success('照片已删除')
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || [])
    const defaultDate = presetDate || new Date().toISOString().split('T')[0]
    const newFiles = selected.map(file => ({
      file,
      date: defaultDate,
      text: ''
    }))
    setUploadFiles(prev => [...prev, ...newFiles])
    e.target.value = ''
  }

  const removeUploadFile = (index: number) => {
    setUploadFiles(prev => {
      const updated = [...prev]
      updated.splice(index, 1)
      return updated
    })
  }

  const updateUploadFile = (index: number, data: Partial<{ date: string; text: string }>) => {
    setUploadFiles(prev => {
      const updated = [...prev]
      updated[index] = { ...updated[index], ...data }
      return updated
    })
  }

  const handleUploadAll = async () => {
    if (uploadFiles.length === 0) return
    if (!isFilesLoggedIn()) { setShowLogin(true); return }
    const filesRole = getFilesRole()
    resetUploadSeq()
    setUploading(true)
    try {
      const existing = filesRole === 'male' ? malePhotos : femalePhotos
      const setPhotos = filesRole === 'male' ? setMalePhotos : setFemalePhotos
      let nextId = [...malePhotos, ...femalePhotos].length > 0 
        ? Math.max(...[...malePhotos, ...femalePhotos].map(p => p.id)) + 1 
        : 1
      const uploaded: Photo[] = []

      for (const item of uploadFiles) {
        try {
          const url = await uploadFile(item.file, item.date)
          uploaded.push({
            id: nextId++,
            date: item.date,
            type: item.file.type.startsWith('image') ? 'image' : 'video',
            url,
            text: item.text,
            role: filesRole,
          })
        } catch (e) {
          console.warn('上传失败:', e)
          toast.error(`上传失败: ${item.file.name}`)
        }
      }

      if (uploaded.length > 0) {
        const updated = [...existing, ...uploaded]
        await saveData('photos.json', updated, filesRole === 'male' ? 'nan' : 'nv')
        setPhotos(updated)
        toast.success(`成功添加 ${uploaded.length} 张照片`)
      }
    } finally {
      setUploading(false)
      setUploadFiles([])
      setShowUpload(false)
    }
  }

  // 按日期分组
  const groupByDate = (photos: Photo[]) => {
    return photos.reduce<Record<string, Photo[]>>((acc, photo) => {
      if (!acc[photo.date]) acc[photo.date] = []
      acc[photo.date].push(photo)
      return acc
    }, {})
  }

  const maleGrouped = groupByDate(malePhotos)
  const femaleGrouped = groupByDate(femalePhotos)
  const allDates = Array.from(new Set([...Object.keys(maleGrouped), ...Object.keys(femaleGrouped)])).sort((a, b) => sortAsc ? a.localeCompare(b) : b.localeCompare(a))

  // 构建四宫格数据
  const allGrids: { date: string; role: 'male' | 'female'; photos: Photo[]; description: string }[] = []
  allDates.forEach((date) => {
    if (maleGrouped[date]?.length > 0) {
      allGrids.push({ date, role: 'male', photos: maleGrouped[date], description: maleGrouped[date][0]?.text || '' })
    }
    if (femaleGrouped[date]?.length > 0) {
      allGrids.push({ date, role: 'female', photos: femaleGrouped[date], description: femaleGrouped[date][0]?.text || '' })
    }
  })

  // 每两个一组分行
  const rows: typeof allGrids[] = []
  for (let i = 0; i < allGrids.length; i += 2) {
    rows.push(allGrids.slice(i, i + 2))
  }

  // 获取某个日期的所有照片（用于照片墙）
  const getWallPhotos = (date: string, role: 'male' | 'female') => {
    return role === 'male' ? (maleGrouped[date] || []) : (femaleGrouped[date] || [])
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

  return (
    <MainLayout>
      <div className="max-w-5xl mx-auto px-4 pt-8 page-section">
        <div className="text-center mb-10">
          <h1 className="section-title mb-2">
            <img src={asset('/icons/jinqi.svg')} alt="" className="inline-block w-8 h-8 md:w-10 md:h-10 align-middle" /> 时光记忆
          </h1>
          <p className="text-love-400" style={{ fontFamily: "'Noto Serif SC', serif" }}>我们的美好瞬间</p>
          {isFilesLoggedIn() && (
            <button onClick={handleAddClick} className="btn mt-4">
              + 添加照片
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

        {allGrids.length === 0 ? (
          <div className="card text-center py-16">
            <div className="text-5xl mb-4">🖼️</div>
            <p className="text-love-400" style={{ fontFamily: "'Noto Serif SC', serif" }}>还没有照片，点击上方按钮添加吧～</p>
          </div>
        ) : (
          rows.map((row, rowIndex) => (
            <motion.div key={rowIndex} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
              <div className="flex flex-col md:flex-row gap-8 md:gap-40 md:justify-between">
                {row.map((grid) => (
                  <div key={`${grid.role}-${grid.date}`} className="w-full md:flex-1" style={{ maxWidth: '400px' }}>
                    <div className="flex items-center gap-2 mb-2">
                      <img 
                        src={grid.role === 'male' ? (config.avatarUrlMale || '') : (config.avatarUrlFemale || '')} 
                        alt="" 
                        className="w-8 h-8 rounded-full object-cover border-2 border-white shadow-md"
                      />
                      <span className="font-bold text-sm" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>
                        {grid.role === 'male' ? config.maleName : config.femaleName}
                      </span>
                      <span className="text-xs text-love-400">{formatDate(grid.date)}</span>
                      <span className="text-xs text-love-400">{grid.photos.length}张</span>
                      {isFilesLoggedIn() && getFilesRole() === grid.role && (
                        <>
                          <button
                            onClick={() => handleAddToDate(grid.date, grid.role)}
                            className="px-2 py-0.5 rounded-full text-xs transition-colors"
                            style={{ 
                              background: '#e3f2fd',
                              color: '#1976d2',
                              border: '1px solid #90caf9'
                            }}
                          >
                            增加
                          </button>
                          <button
                            onClick={() => setDeleteMode(!deleteMode)}
                            className="px-2 py-0.5 rounded-full text-xs transition-colors"
                            style={{ 
                              background: deleteMode ? '#e8f5e9' : '#f5f5f5',
                              color: deleteMode ? '#4caf50' : '#959595',
                              border: deleteMode ? '1px solid #a5d6a7' : '1px solid #e0e0e0'
                            }}
                          >
                            {deleteMode ? '删除完成' : '删除'}
                          </button>
                        </>
                      )}
                    </div>
                    {editingGrid === `${grid.role}-${grid.date}` ? (
                      <div className="mb-3">
                        <input
                          type="text"
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          placeholder="输入描述..."
                          className="input-field text-sm mb-2"
                          autoFocus
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={handleSaveDescription}
                            className="px-2 py-1 rounded text-xs"
                            style={{ background: '#4caf50', color: '#fff' }}
                          >
                            保存
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="px-2 py-1 rounded text-xs"
                            style={{ background: '#f5f5f5', color: '#666' }}
                          >
                            取消
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 mb-3">
                        <p className="text-sm text-left font-medium flex-1" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>
                          {grid.description || '记录美好瞬间'}
                        </p>
                        {isFilesLoggedIn() && getFilesRole() === grid.role && (
                          <button
                            onClick={() => handleEditDescription(`${grid.role}-${grid.date}`, grid.description)}
                            className="px-2 py-0.5 rounded-full text-xs transition-colors"
                            style={{ 
                              background: '#f5f5f5',
                              color: '#666',
                              border: '1px solid #e0e0e0'
                            }}
                          >
                            编辑
                          </button>
                        )}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      {grid.photos.slice(0, 4).map((photo, i) => {
                        const isLast = i === 3 && grid.photos.length > 4
                        const shouldExpand = grid.photos.length < 4 && i === 0
                        
                        return (
                          <motion.div
                            key={photo.id}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.05 }}
                            className={`relative overflow-hidden rounded-xl cursor-pointer ${shouldExpand ? 'row-span-2 col-span-2' : ''} ${grid.photos.length === 3 && i === 0 ? 'row-span-2' : ''}`}
                            style={{ aspectRatio: shouldExpand || (grid.photos.length === 3 && i === 0) ? undefined : '1' }}
                            onClick={() => {
                              if (isLast) {
                                setShowWall(grid.date)
                                setWallRole(grid.role)
                              } else {
                                setSelected(photo)
                              }
                            }}
                          >
                            {photo.type === 'image' ? (
                              <img 
                                src={toCdnUrl(photo.url)} 
                                alt={photo.text} 
                                className={`w-full h-full object-cover transition-transform duration-500 hover:scale-105 ${isLast ? 'blur-sm' : ''}`} 
                              />
                            ) : (
                              <div className="w-full h-full bg-love-100 flex items-center justify-center relative">
                                <video src={toCdnUrl(photo.url)} className={`w-full h-full object-cover ${isLast ? 'blur-sm' : ''}`} muted />
                                {!isLast && (
                                  <div className="absolute inset-0 flex items-center justify-center">
                                    <div className="w-10 h-10 rounded-full bg-white/80 flex items-center justify-center">
                                      <span className="text-love-500 text-lg ml-0.5">▶</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                            
                            {isLast && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                <span className="text-white text-2xl font-bold">+{grid.photos.length - 4}</span>
                              </div>
                            )}
                            
                            {deleteMode && !isLast && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDeleteClick(photo.id)
                                }}
                                className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/40 text-white text-xs flex items-center justify-center hover:bg-red-500"
                              >
                                ✕
                              </button>
                            )}
                          </motion.div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ))
        )}
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelected(null)}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="max-w-2xl w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="card p-2">
                {selected.type === 'image' ? (
                  <img src={toCdnUrl(selected.url)} alt={selected.text} className="w-full rounded-xl" />
                ) : (
                  <video src={toCdnUrl(selected.url)} className="w-full rounded-xl" controls autoPlay />
                )}
                <div className="p-4">
                  <p className="font-bold" style={{ color: '#333', fontFamily: "'Noto Serif SC', serif" }}>{selected.text}</p>
                  <p className="text-xs text-love-400 mt-1">{formatDate(selected.date)}</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <GitHubLoginModal
        open={showLogin}
        onSuccess={handleLogin}
        onCancel={() => setShowLogin(false)}
      />

      <ConfirmModal
        open={deleteId !== null}
        title="删除照片"
        message="确定删除这张照片吗？删除后无法恢复。"
        confirmText="删除"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />

      <AnimatePresence>
        {showUpload && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowUpload(false)}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="card">
                <h2 className="text-lg font-bold mb-4" style={{ fontFamily: "'Noto Serif SC', serif", color: '#333' }}>
                  添加照片
                </h2>
                
                <div className="mb-4">
                  <label className="btn inline-flex items-center gap-2 cursor-pointer">
                    <span>选择文件</span>
                    <input type="file" multiple accept="image/*,video/*" onChange={handleFileSelect} className="hidden" />
                  </label>
                </div>

                {uploadFiles.length > 0 && (
                  <div className="mb-4">
                    <p className="text-sm mb-2" style={{ color: '#777' }}>
                      已选择 {uploadFiles.length} 个文件
                    </p>
                    <div className="space-y-3 max-h-[50vh] overflow-y-auto">
                      {uploadFiles.map((item, index) => (
                        <div key={index} className="p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium truncate flex-1">{item.file.name}</span>
                            <button
                              onClick={() => removeUploadFile(index)}
                              className="text-red-500 hover:text-red-700 ml-2"
                            >
                              ✕
                            </button>
                          </div>
                          <input
                            type="date"
                            value={item.date}
                            onChange={(e) => updateUploadFile(index, { date: e.target.value })}
                            className="input-field text-xs mb-2"
                          />
                          <input
                            type="text"
                            value={item.text}
                            onChange={(e) => updateUploadFile(index, { text: e.target.value })}
                            placeholder="添加描述..."
                            className="input-field text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={handleUploadAll}
                    disabled={uploading || uploadFiles.length === 0}
                    className="btn flex-1 disabled:opacity-50"
                  >
                    {uploading ? '上传中...' : `上传 (${uploadFiles.length})`}
                  </button>
                  <button
                    onClick={() => setShowUpload(false)}
                    className="btn-outline"
                  >
                    取消
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showWall && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 overflow-y-auto"
            style={{ 
              background: '#fff',
              backgroundImage: 'linear-gradient(rgba(37,82,110,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(37,82,110,0.06) 1px, transparent 1px)',
              backgroundSize: '1.5rem 1.5rem'
            }}
            onClick={() => setShowWall(null)}
          >
            <div className="min-h-screen flex flex-col items-center p-4 pt-8 relative z-10">
              <div className="w-full max-w-4xl">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div>
                      <h2 className="text-gray-800 text-2xl font-bold" style={{ fontFamily: "'Noto Serif SC', serif" }}>
                        {formatDate(showWall)}
                      </h2>
                      <p className="text-gray-500 text-sm mt-1">
                        共 {getWallPhotos(showWall, wallRole).length} 张照片
                      </p>
                    </div>
                    {isFilesLoggedIn() && (
                      <button
                        onClick={() => setDeleteMode(!deleteMode)}
                        className="px-3 py-1.5 rounded-full text-xs transition-colors"
                        style={{ 
                          background: deleteMode ? '#e8f5e9' : '#f5f5f5',
                          color: deleteMode ? '#4caf50' : '#959595',
                          border: deleteMode ? '1px solid #a5d6a7' : '1px solid #e0e0e0'
                        }}
                      >
                        {deleteMode ? '删除完成' : '删除照片'}
                      </button>
                    )}
                  </div>
                  <button 
                    onClick={() => setShowWall(null)}
                    className="btn-outline text-sm"
                  >
                    ✕ 关闭
                  </button>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {getWallPhotos(showWall, wallRole).map((photo, i) => (
                    <motion.div
                      key={photo.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="overflow-hidden cursor-pointer rounded-2xl relative"
                      style={{
                        background: 'rgba(255,255,255,0.6)',
                        backdropFilter: 'blur(20px)',
                        WebkitBackdropFilter: 'blur(20px)',
                        border: '1px solid rgba(255,255,255,0.8)',
                        boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
                        padding: '0.5rem'
                      }}
                      onClick={(e) => {
                        e.stopPropagation()
                        if (!deleteMode) {
                          setSelected(photo)
                          setShowWall(null)
                        }
                      }}
                    >
                      <div className="aspect-square rounded-xl overflow-hidden">
                        {photo.type === 'image' ? (
                          <img 
                            src={toCdnUrl(photo.url)} 
                            alt={photo.text} 
                            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" 
                          />
                        ) : (
                          <div className="w-full h-full bg-love-100 flex items-center justify-center relative">
                            <video src={toCdnUrl(photo.url)} className="w-full h-full object-cover" muted />
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-10 h-10 rounded-full bg-white/80 flex items-center justify-center">
                                <span className="text-love-500 text-lg ml-0.5">▶</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                      {deleteMode && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteClick(photo.id)
                          }}
                          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/40 text-white text-xs flex items-center justify-center hover:bg-red-500"
                        >
                          ✕
                        </button>
                      )}
                      {photo.text && (
                        <p className="text-xs text-love-400 mt-2 text-center line-clamp-1">{photo.text}</p>
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </MainLayout>
  )
}
