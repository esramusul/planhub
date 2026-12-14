import React, { useEffect, useState } from 'react';
import { Lightbulb, Star, Trash2, Rocket, Plus, Save, FileText } from 'lucide-react';
import { apiRequest } from '../api';

const IDEA_TEMPLATE = `## Fikrin Amacı & Çözdüğü Problem
- 

## Temel Özellikler
- 
- 

## Hedef Kitle & Kullanım Senaryosu
- 

## Ekstra Notlar & İlhamlar
- `;

export default function IdeasView({ onConverted }) {
  const [ideas, setIdeas] = useState([]);
  const [selectedId, setSelectedId] = useState('new');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [rating, setRating] = useState(4);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  async function loadIdeas(keepSelectedId) {
    const data = await apiRequest('/ideas');
    setIdeas(data);
    if (keepSelectedId && keepSelectedId !== 'new') {
      const found = data.find((i) => i.id === keepSelectedId);
      if (found) selectIdea(found);
    }
  }

  useEffect(() => {
    loadIdeas().catch(console.error);
  }, []);

  function startNewIdea() {
    setSelectedId('new');
    setTitle('');
    setDescription('');
    setTags('');
    setRating(4);
    setSavedNotice('');
  }

  function selectIdea(idea) {
    setSelectedId(idea.id);
    setTitle(idea.title || '');
    setDescription(idea.description || '');
    setTags(idea.tags || '');
    setRating(idea.rating || 3);
    setSavedNotice('');
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setSavedNotice('');
    try {
      if (selectedId === 'new') {
        const created = await apiRequest('/ideas', {
          method: 'POST',
          body: { title, description, tags, rating },
        });
        await loadIdeas(created.id);
        setSelectedId(created.id);
        setSavedNotice('Yeni fikir kaydedildi!');
      } else {
        await apiRequest(`/ideas/${selectedId}`, {
          method: 'PUT',
          body: { title, description, tags, rating },
        });
        await loadIdeas(selectedId);
        setSavedNotice('Değişiklikler kaydedildi!');
      }
    } finally {
      setSaving(false);
      setTimeout(() => setSavedNotice(''), 2500);
    }
  }

  async function handleConvert(id) {
    await apiRequest(`/ideas/${id}/convert`, { method: 'POST' });
    await loadIdeas(id);
    if (onConverted) onConverted();
  }

  async function handleDelete(id) {
    if (!confirm('Bu fikri silmek istediğine emin misin?')) return;
    await apiRequest(`/ideas/${id}`, { method: 'DELETE' });
    if (selectedId === id) startNewIdea();
    await loadIdeas();
  }

  const activeIdea = selectedId !== 'new' ? ideas.find((i) => i.id === selectedId) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-rose-950">Proje Fikirleri Defteri</h2>
          <p className="text-sm text-rose-400">
            Fikirlerini en ince ayrıntısına kadar geniş geniş yaz, düzenle ve hazır olunca projeye dönüştür.
          </p>
        </div>
        <button
          type="button"
          onClick={startNewIdea}
          className="px-4 py-2.5 bg-gradient-to-r from-rose-400 to-pink-400 hover:from-rose-500 hover:to-pink-500 text-white text-sm font-medium rounded-xl flex items-center gap-2 transition shadow-sm shadow-rose-200 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Yeni Fikir Yaz
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sol: Fikir Listesi (Kendi içinde kaydırılabilir) */}
        <div className="lg:col-span-4 space-y-2.5 max-h-[460px] lg:max-h-none lg:h-[calc(100vh-11rem)] overflow-y-scroll overscroll-contain pr-2">
          {ideas.length === 0 ? (
            <div className="bg-white/80 border border-dashed border-rose-200 rounded-2xl p-8 text-center text-xs text-rose-400">
              Henüz kayıtlı fikrin yok. Sağdaki geniş alandan ilk fikrini yazabilirsin!
            </div>
          ) : (
            ideas.map((idea) => {
              const isSelected = selectedId === idea.id;
              return (
                <button
                  key={idea.id}
                  type="button"
                  onClick={() => selectIdea(idea)}
                  className={`w-full text-left p-4 rounded-2xl border transition cursor-pointer ${
                    isSelected
                      ? 'bg-white border-rose-300 shadow-md shadow-rose-100'
                      : 'bg-white/70 border-rose-100 hover:border-rose-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="font-semibold text-sm text-rose-950 truncate">{idea.title}</span>
                    </div>
                    {idea.status === 'converted' && (
                      <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 shrink-0">
                        Proje Oldu
                      </span>
                    )}
                  </div>
                  {idea.description && (
                    <p className="text-xs text-rose-700/65 line-clamp-2 mb-2">{idea.description}</p>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-3 h-3 ${n <= idea.rating ? 'text-amber-400 fill-amber-400' : 'text-rose-200'}`}
                        />
                      ))}
                    </div>
                    {idea.tags && (
                      <span className="text-[11px] text-rose-400 truncate max-w-[140px]">
                        {idea.tags
                          .split(',')
                          .map((t) => `#${t.trim()}`)
                          .filter((t) => t !== '#')
                          .join(' ')}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Sağ: Geniş Fikir Çalışma Alanı (Sabit) */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-8 lg:sticky lg:top-6 bg-white/95 border border-rose-100 rounded-3xl p-6 sm:p-7 shadow-sm space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-100 pb-4">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-500 border border-rose-100">
                {selectedId === 'new' ? 'Yeni Fikir' : 'Fikri Düzenle'}
              </span>
              {savedNotice && <span className="text-xs font-medium text-emerald-600">{savedNotice}</span>}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setDescription((prev) => (prev.trim() ? `${prev}\n\n${IDEA_TEMPLATE}` : IDEA_TEMPLATE))
                }
                className="px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" /> Şablon Ekle
              </button>
              {activeIdea && activeIdea.status !== 'converted' && (
                <button
                  type="button"
                  onClick={() => handleConvert(activeIdea.id)}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-pink-400 to-rose-400 hover:from-pink-500 hover:to-rose-500 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Rocket className="w-3.5 h-3.5" /> Projeye Dönüştür
                </button>
              )}
              {activeIdea && (
                <button
                  type="button"
                  onClick={() => handleDelete(activeIdea.id)}
                  className="p-1.5 text-rose-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                  title="Fikri Sil"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-rose-700/80 mb-1.5">Fikir Başlığı</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: Dolap Kombin Öneri Uygulaması"
                className="w-full px-4 py-3 bg-rose-50/35 border border-rose-200/80 rounded-xl text-base font-medium text-rose-950 placeholder-rose-300 focus:outline-none focus:border-rose-400 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-rose-700/80 mb-1.5">
                  Etiketler (virgülle ayır)
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="mobil, yapay zeka, moda, tasarım"
                  className="w-full px-3.5 py-2.5 bg-rose-50/35 border border-rose-200/80 rounded-xl text-sm text-rose-950 placeholder-rose-300 focus:outline-none focus:border-rose-400 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-rose-700/80 mb-1.5">Heyecan / Öncelik Puanı</label>
                <div className="flex items-center gap-1.5 h-[42px] px-3 bg-rose-50/35 border border-rose-200/80 rounded-xl">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="cursor-pointer p-0.5 transition hover:scale-110"
                    >
                      <Star
                        className={`w-5 h-5 ${n <= rating ? 'text-amber-400 fill-amber-400' : 'text-rose-200'}`}
                      />
                    </button>
                  ))}
                  <span className="text-xs text-rose-400 ml-2">{rating} / 5</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-rose-700/80 mb-1.5">
                Fikir Detayları, Özellikler, Notlar (İstediğin kadar uzun yazabilirsin)
              </label>
              <textarea
                rows={13}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Fikrinin tüm detaylarını, ekranlarını, nasıl çalışacağını, aklına gelen her şeyi buraya rahatça yazabilirsin..."
                className="w-full px-4 py-3.5 bg-rose-50/30 border border-rose-200/80 rounded-2xl text-sm leading-relaxed text-rose-950 placeholder-rose-300 focus:outline-none focus:border-rose-400 focus:bg-white resize-y min-h-[280px]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-gradient-to-r from-rose-400 to-pink-500 hover:from-rose-500 hover:to-pink-600 disabled:opacity-60 text-white font-semibold text-sm rounded-xl flex items-center gap-2 transition shadow-md shadow-rose-200 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Kaydediliyor...' : selectedId === 'new' ? 'Fikri Kaydet' : 'Değişiklikleri Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
