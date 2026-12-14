import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Pin,
  Plus,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../api';

const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export default function NotesTodosView() {
  const todayKey = useMemo(() => formatDateKey(new Date()), []);
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [monthSummary, setMonthSummary] = useState({});
  const [todos, setTodos] = useState([]);
  const [notes, setNotes] = useState([]);
  const [todoText, setTodoText] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');

  const monthKey = `${viewMonth.getFullYear()}-${String(viewMonth.getMonth() + 1).padStart(2, '0')}`;

  const monthLabel = new Intl.DateTimeFormat('tr-TR', {
    month: 'long',
    year: 'numeric',
  }).format(viewMonth);

  const selectedDateLabel = new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
  }).format(parseDateKey(selectedDate));

  async function loadTodosAndMonth(targetDate = selectedDate, targetMonth = monthKey) {
    const [tList, mSum] = await Promise.all([
      apiRequest(`/todos?date=${targetDate}`),
      apiRequest(`/todos/month?month=${targetMonth}`),
    ]);
    setTodos(tList);
    setMonthSummary(mSum);
  }

  async function loadNotes() {
    const nList = await apiRequest('/notes');
    setNotes(nList);
  }

  useEffect(() => {
    loadNotes().catch(console.error);
  }, []);

  useEffect(() => {
    loadTodosAndMonth(selectedDate, monthKey).catch(console.error);
  }, [selectedDate, monthKey]);

  const calendarCells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Pazartesi = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(formatDateKey(new Date(year, month, d)));
    }
    return cells;
  }, [viewMonth]);

  function changeMonth(delta) {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  }

  function goToToday() {
    const now = new Date();
    setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(todayKey);
  }

  async function addTodo(e) {
    e.preventDefault();
    if (!todoText.trim()) return;
    await apiRequest('/todos', {
      method: 'POST',
      body: { title: todoText, due_date: selectedDate },
    });
    setTodoText('');
    loadTodosAndMonth(selectedDate, monthKey);
  }

  async function toggleTodo(item) {
    await apiRequest(`/todos/${item.id}`, {
      method: 'PATCH',
      body: { is_completed: item.is_completed ? 0 : 1 },
    });
    loadTodosAndMonth(selectedDate, monthKey);
  }

  async function removeTodo(id) {
    await apiRequest(`/todos/${id}`, { method: 'DELETE' });
    loadTodosAndMonth(selectedDate, monthKey);
  }

  async function addNote(e) {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    await apiRequest('/notes', { method: 'POST', body: { title: noteTitle, content: noteBody } });
    setNoteTitle('');
    setNoteBody('');
    loadNotes();
  }

  async function togglePin(note) {
    await apiRequest(`/notes/${note.id}`, {
      method: 'PUT',
      body: { pinned: note.pinned ? 0 : 1 },
    });
    loadNotes();
  }

  async function removeNote(id) {
    await apiRequest(`/notes/${id}`, { method: 'DELETE' });
    loadNotes();
  }

  const isToday = selectedDate === todayKey;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-rose-950">Ajanda, Yapılacaklar & Notlar</h2>
        <p className="text-sm text-rose-400">
          Takvimden istediğin günü seçip önceden planla; gün geldikçe otomatik karşına çıksın.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-start">
        {/* Sol: Aylık Ajanda Takvimi + Seçili Günün Yapılacakları */}
        <section className="lg:col-span-6 bg-white/90 border border-rose-100 rounded-2xl p-5 flex flex-col gap-4 shadow-sm lg:h-[calc(100vh-11rem)]">
          {/* Takvim */}
          <div className="shrink-0 bg-rose-50/50 border border-rose-100 rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  className="p-1.5 rounded-lg hover:bg-white text-rose-500 transition cursor-pointer"
                  title="Önceki Ay"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-bold text-rose-950 capitalize min-w-[130px] text-center">
                  {monthLabel}
                </span>
                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  className="p-1.5 rounded-lg hover:bg-white text-rose-500 transition cursor-pointer"
                  title="Sonraki Ay"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={goToToday}
                className="px-2.5 py-1 text-xs font-medium text-rose-600 bg-white hover:bg-rose-100/70 border border-rose-200 rounded-lg transition cursor-pointer"
              >
                Bugün
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((day) => (
                <div key={day} className="text-[11px] font-semibold text-rose-400 py-1">
                  {day}
                </div>
              ))}
              {calendarCells.map((key, idx) => {
                if (!key) return <div key={`empty-${idx}`} />;
                const dayNum = Number(key.slice(8, 10));
                const isSelected = key === selectedDate;
                const isCellToday = key === todayKey;
                const info = monthSummary[key];
                const hasPending = info && info.pending > 0;
                const hasAny = info && info.total > 0;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedDate(key)}
                    className={`relative py-1.5 rounded-xl text-xs font-medium transition cursor-pointer flex flex-col items-center justify-center ${
                      isSelected
                        ? 'bg-gradient-to-br from-rose-400 to-pink-500 text-white shadow-sm'
                        : isCellToday
                        ? 'bg-white text-rose-600 ring-1 ring-rose-300 font-bold'
                        : 'text-rose-900 hover:bg-white/80'
                    }`}
                  >
                    <span>{dayNum}</span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                        hasPending
                          ? isSelected
                            ? 'bg-white'
                            : 'bg-rose-400'
                          : hasAny
                          ? isSelected
                            ? 'bg-white/60'
                            : 'bg-emerald-400'
                          : 'bg-transparent'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Seçili Gün Başlığı ve Görev Ekleme */}
          <div className="shrink-0 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <CalendarDays className="w-4 h-4 text-rose-400 shrink-0" />
                <h3 className="text-sm font-bold text-rose-950 truncate">{selectedDateLabel}</h3>
              </div>
              <span className="text-[11px] font-medium text-rose-500 bg-rose-50 border border-rose-100 px-2.5 py-0.5 rounded-full shrink-0">
                {isToday ? 'Bugün' : selectedDate > todayKey ? 'İleri Plan' : 'Geçmiş Gün'}
              </span>
            </div>

            <form onSubmit={addTodo} className="flex gap-2">
              <input
                type="text"
                value={todoText}
                onChange={(e) => setTodoText(e.target.value)}
                placeholder={isToday ? 'Bugün ne yapacaksın?' : `${selectedDateLabel} için plan ekle...`}
                className="flex-1 px-3.5 py-2.5 bg-rose-50/40 border border-rose-200 rounded-xl text-sm text-rose-950 placeholder-rose-300 focus:outline-none focus:border-rose-400 focus:bg-white"
              />
              <button
                type="submit"
                className="px-3.5 py-2.5 bg-gradient-to-r from-rose-400 to-pink-400 hover:from-rose-500 hover:to-pink-500 text-white rounded-xl text-sm font-medium cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Seçili Günün Kaydırılabilir Görev Listesi */}
          <div className="flex-1 min-h-0 max-h-[340px] lg:max-h-none overflow-y-scroll overscroll-contain pr-2 space-y-2 border-t border-rose-100/80 pt-3">
            {todos.length === 0 ? (
              <p className="text-xs text-rose-300 py-6 text-center">Bu gün için henüz planlanmış görev yok.</p>
            ) : (
              todos.map((item) => {
                const done = Boolean(item.is_completed);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl bg-rose-50/40 border border-rose-100 group"
                  >
                    <button
                      type="button"
                      onClick={() => toggleTodo(item)}
                      className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-rose-300 group-hover:text-rose-500 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <span
                          className={`text-sm block truncate ${
                            done ? 'line-through text-rose-300' : 'text-rose-950'
                          }`}
                        >
                          {item.title}
                        </span>
                        {item.rolled_over && !done && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-600 bg-amber-50 border border-amber-200/70 px-1.5 py-0.5 rounded-md mt-0.5">
                            <Clock className="w-2.5 h-2.5" /> Önceki günden sarktı
                          </span>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeTodo(item.id)}
                      className="text-rose-300 hover:text-rose-600 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Sağ: Not Defteri */}
        <section className="lg:col-span-6 bg-white/90 border border-rose-100 rounded-2xl p-5 flex flex-col gap-4 shadow-sm lg:h-[calc(100vh-11rem)]">
          <div className="shrink-0 space-y-3">
            <h3 className="text-base font-semibold text-rose-950">Not Defteri</h3>
            <form onSubmit={addNote} className="space-y-2.5">
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Not başlığı..."
                className="w-full px-3.5 py-2.5 bg-rose-50/40 border border-rose-200 rounded-xl text-sm text-rose-950 placeholder-rose-300 focus:outline-none focus:border-rose-400 focus:bg-white"
              />
              <textarea
                rows={3}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Not içeriğini buraya yaz..."
                className="w-full px-3.5 py-2.5 bg-rose-50/40 border border-rose-200 rounded-xl text-sm text-rose-950 placeholder-rose-300 focus:outline-none focus:border-rose-400 focus:bg-white"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-rose-400 to-pink-400 hover:from-rose-500 hover:to-pink-500 text-white rounded-xl text-xs font-medium cursor-pointer shadow-sm"
                >
                  Notu Kaydet
                </button>
              </div>
            </form>
          </div>

          <div className="flex-1 min-h-0 max-h-[400px] lg:max-h-none overflow-y-scroll overscroll-contain pr-2 border-t border-rose-100/80 pt-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {notes.map((n) => (
                <article
                  key={n.id}
                  className={`p-4 rounded-xl border space-y-2 ${
                    n.pinned ? 'bg-rose-50/80 border-rose-300' : 'bg-rose-50/30 border-rose-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <StickyNote className="w-4 h-4 text-rose-400 shrink-0" />
                      <h4 className="font-semibold text-sm text-rose-950 truncate">{n.title}</h4>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => togglePin(n)}
                        className={`p-1 rounded cursor-pointer ${
                          n.pinned ? 'text-rose-500' : 'text-rose-300 hover:text-rose-500'
                        }`}
                        title="Sabitle"
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeNote(n.id)}
                        className="p-1 text-rose-300 hover:text-rose-600 cursor-pointer"
                        title="Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {n.content && (
                    <p className="text-xs text-rose-800/80 whitespace-pre-wrap leading-relaxed">{n.content}</p>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
