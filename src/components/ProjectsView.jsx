import React, { useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Circle, Sparkles, ListTodo, X } from 'lucide-react';
import { apiRequest } from '../api';

const COLORS = ['#fb7185', '#f472b6', '#c084fc', '#fb923c', '#34d399', '#38bdf8'];

export default function ProjectsView() {
  const [projects, setProjects] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showNewModal, setShowNewModal] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPriority, setNewPriority] = useState('medium');
  const [newColor, setNewColor] = useState(COLORS[0]);

  const [taskInput, setTaskInput] = useState('');
  const [taskCategory, setTaskCategory] = useState('task');

  async function loadProjects() {
    const list = await apiRequest('/projects');
    setProjects(list);
    if (list.length > 0 && !selectedId) {
      setSelectedId(list[0].id);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadProjects().catch(console.error);
  }, []);

  const statusOrder = { active: 0, paused: 1, completed: 2 };
  const sortedProjects = [...projects].sort((a, b) => {
    const diff = (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9);
    if (diff !== 0) return diff;
    return new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
  });

  const selectedProject = sortedProjects.find((p) => p.id === selectedId) || sortedProjects[0] || null;

  async function handleCreateProject(e) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = await apiRequest('/projects', {
      method: 'POST',
      body: { title: newTitle, description: newDesc, priority: newPriority, color: newColor },
    });
    setProjects((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setNewTitle('');
    setNewDesc('');
    setShowNewModal(false);
  }

  async function handleDeleteProject(id) {
    if (!confirm('Bu projeyi ve tüm görevlerini silmek istediğine emin misin?')) return;
    await apiRequest(`/projects/${id}`, { method: 'DELETE' });
    const next = projects.filter((p) => p.id !== id);
    setProjects(next);
    if (selectedId === id) setSelectedId(next[0]?.id || null);
  }

  async function handleStatusChange(project, status) {
    await apiRequest(`/projects/${project.id}`, { method: 'PUT', body: { status } });
    loadProjects();
  }

  async function handleAddTask(e) {
    e.preventDefault();
    if (!taskInput.trim() || !selectedProject) return;
    await apiRequest(`/projects/${selectedProject.id}/tasks`, {
      method: 'POST',
      body: { title: taskInput, category: taskCategory },
    });
    setTaskInput('');
    loadProjects();
  }

  async function handleToggleTask(task) {
    await apiRequest(`/tasks/${task.id}`, {
      method: 'PATCH',
      body: { is_completed: task.is_completed ? 0 : 1 },
    });
    loadProjects();
  }

  async function handleDeleteTask(taskId) {
    await apiRequest(`/tasks/${taskId}`, { method: 'DELETE' });
    loadProjects();
  }

  if (loading) return <div className="text-rose-400 text-sm animate-pulse">Projeler yükleniyor...</div>;

  const regularTasks = (selectedProject?.tasks || []).filter((t) => t.category !== 'addition');
  const additions = (selectedProject?.tasks || []).filter((t) => t.category === 'addition');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-rose-950">Projelerim</h2>
          <p className="text-sm text-rose-400">İlerlemeni takip et, yapılacakları ve yeni eklemeleri tikle.</p>
        </div>
        <button
          onClick={() => setShowNewModal(true)}
          className="px-4 py-2.5 bg-gradient-to-r from-rose-400 to-pink-400 hover:from-rose-500 hover:to-pink-500 text-white text-sm font-medium rounded-xl flex items-center gap-2 transition shadow-sm shadow-rose-200 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Yeni Proje
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="bg-white/90 border border-dashed border-rose-200 rounded-2xl p-12 text-center">
          <p className="text-rose-400 text-sm">Henüz proje eklemedin. Hemen ilk projeni oluştur!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-start">
          {/* Sol: Proje Listesi (Kendi içinde kaydırılabilir) */}
          <div className="lg:col-span-4 space-y-3 max-h-[460px] lg:max-h-none lg:h-[calc(100vh-11rem)] overflow-y-scroll overscroll-contain pr-2">
            {sortedProjects.map((p) => {
              const active = selectedProject?.id === p.id;
              const isInactive = p.status === 'completed' || p.status === 'paused';
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition cursor-pointer ${
                    active
                      ? 'bg-white border-rose-300 shadow-md shadow-rose-100'
                      : 'bg-white/70 border-rose-100 hover:border-rose-200'
                  } ${isInactive && !active ? 'opacity-70' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                      <span className="font-semibold text-sm text-rose-950 truncate">{p.title}</span>
                    </div>
                    <span className="text-xs font-bold text-rose-500">%{p.progress}</span>
                  </div>
                  <div className="w-full h-1.5 bg-rose-100 rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${p.progress}%`, backgroundColor: p.color }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-rose-400">
                    <span>
                      {p.completedTasks}/{p.totalTasks} tamamlandı
                    </span>
                    <span>
                      {p.status === 'active' ? 'Aktif' : p.status === 'completed' ? 'Bitti' : 'Duraklatıldı'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Sağ: Proje Detay & Tiklenebilir Görevler/Eklemeler (Sabit) */}
          {selectedProject && (
            <div className="lg:col-span-8 lg:sticky lg:top-6 bg-white/90 border border-rose-100 rounded-2xl p-6 space-y-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-rose-100 pb-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: selectedProject.color }} />
                    <h3 className="text-xl font-bold text-rose-950">{selectedProject.title}</h3>
                  </div>
                  {selectedProject.description && (
                    <p className="text-sm text-rose-700/75 whitespace-pre-wrap">{selectedProject.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={selectedProject.status}
                    onChange={(e) => handleStatusChange(selectedProject, e.target.value)}
                    className="bg-rose-50/70 border border-rose-200 text-xs text-rose-900 rounded-lg px-2.5 py-2 focus:outline-none focus:border-rose-400"
                  >
                    <option value="active">Aktif</option>
                    <option value="paused">Duraklatıldı</option>
                    <option value="completed">Tamamlandı</option>
                  </select>
                  <button
                    onClick={() => handleDeleteProject(selectedProject.id)}
                    className="p-2 text-rose-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                    title="Projeyi Sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* İlerleme Çubuğu */}
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-rose-400 font-medium">Proje İlerlemesi</span>
                  <span className="font-bold text-rose-900">
                    %{selectedProject.progress} ({selectedProject.completedTasks}/{selectedProject.totalTasks})
                  </span>
                </div>
                <div className="w-full h-3 bg-rose-50 rounded-full overflow-hidden border border-rose-100">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${selectedProject.progress}%`, backgroundColor: selectedProject.color }}
                  />
                </div>
              </div>

              {/* Yeni Görev / Ekleme Formu */}
              <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-2">
                <select
                  value={taskCategory}
                  onChange={(e) => setTaskCategory(e.target.value)}
                  className="bg-rose-50/60 border border-rose-200 rounded-xl px-3 py-2.5 text-xs text-rose-900 focus:outline-none focus:border-rose-400"
                >
                  <option value="task">Yapılacak Görev</option>
                  <option value="addition">Yeni Ekleme / Özellik</option>
                </select>
                <input
                  type="text"
                  value={taskInput}
                  onChange={(e) => setTaskInput(e.target.value)}
                  placeholder={
                    taskCategory === 'addition'
                      ? 'Projeye eklenecek yeni bir özellik yaz...'
                      : 'Yapılması gereken bir adım yaz...'
                  }
                  className="flex-1 bg-rose-50/40 border border-rose-200 rounded-xl px-3.5 py-2.5 text-sm text-rose-950 placeholder-rose-300 focus:outline-none focus:border-rose-400 focus:bg-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-gradient-to-r from-rose-400 to-pink-400 hover:from-rose-500 hover:to-pink-500 text-white text-sm font-medium rounded-xl transition cursor-pointer"
                >
                  Ekle
                </button>
              </form>

              {/* İki Bölüm: Yapılacaklar & Eklemeler */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-400">
                    <ListTodo className="w-4 h-4 text-rose-400" />
                    Yapılacaklar ({regularTasks.length})
                  </div>
                  {regularTasks.length === 0 ? (
                    <p className="text-xs text-rose-300 py-3">Henüz görev eklenmedi.</p>
                  ) : (
                    regularTasks.map((t) => (
                      <TaskRow key={t.id} task={t} onToggle={handleToggleTask} onDelete={handleDeleteTask} />
                    ))
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-400">
                    <Sparkles className="w-4 h-4 text-pink-400" />
                    Eklemeler & Özellikler ({additions.length})
                  </div>
                  {additions.length === 0 ? (
                    <p className="text-xs text-rose-300 py-3">Henüz ekleme yazılmadı.</p>
                  ) : (
                    additions.map((t) => (
                      <TaskRow key={t.id} task={t} onToggle={handleToggleTask} onDelete={handleDeleteTask} />
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Yeni Proje Modalı */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-rose-950/30 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-rose-100 rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-rose-950">Yeni Proje Oluştur</h3>
              <button
                onClick={() => setShowNewModal(false)}
                className="text-rose-400 hover:text-rose-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="block text-xs text-rose-600 mb-1">Proje Adı</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Örn: Dolap Kombin Öneri Uygulaması"
                  className="w-full px-3.5 py-2.5 bg-rose-50/40 border border-rose-200 rounded-xl text-sm text-rose-950 focus:outline-none focus:border-rose-400 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs text-rose-600 mb-1">Açıklama</label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Projenin amacı ve kısa notlar..."
                  className="w-full px-3.5 py-2.5 bg-rose-50/40 border border-rose-200 rounded-xl text-sm text-rose-950 focus:outline-none focus:border-rose-400 focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-rose-600 mb-1">Öncelik</label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value)}
                    className="w-full px-3 py-2.5 bg-rose-50/40 border border-rose-200 rounded-xl text-sm text-rose-950"
                  >
                    <option value="low">Düşük</option>
                    <option value="medium">Orta</option>
                    <option value="high">Yüksek</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-rose-600 mb-1">Renk</label>
                  <div className="flex items-center gap-2 pt-2">
                    {COLORS.map((c) => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => setNewColor(c)}
                        className={`w-6 h-6 rounded-full cursor-pointer transition ${
                          newColor === c ? 'ring-2 ring-rose-500 ring-offset-2 ring-offset-white' : ''
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-gradient-to-r from-rose-400 to-pink-400 hover:from-rose-500 hover:to-pink-500 text-white font-medium rounded-xl text-sm cursor-pointer shadow-sm"
              >
                Projeyi Kaydet
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function TaskRow({ task, onToggle, onDelete }) {
  const done = Boolean(task.is_completed);
  return (
    <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-rose-50/40 border border-rose-100 group">
      <button
        type="button"
        onClick={() => onToggle(task)}
        className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
      >
        {done ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
        ) : (
          <Circle className="w-4 h-4 text-rose-300 group-hover:text-rose-500 shrink-0" />
        )}
        <span className={`text-sm truncate ${done ? 'line-through text-rose-300' : 'text-rose-950'}`}>
          {task.title}
        </span>
      </button>
      <button
        type="button"
        onClick={() => onDelete(task.id)}
        className="opacity-0 group-hover:opacity-100 text-rose-300 hover:text-rose-600 p-1 transition cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
