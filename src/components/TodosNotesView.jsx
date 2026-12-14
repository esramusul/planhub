import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2, Pin, StickyNote } from 'lucide-react';
import { apiFetch } from '../api';

export default function TodosNotesView() {
  const [todos, setTodos] = useState([]);
  const [notes, setNotes] = useState([]);
  const [todoInput, setTodoInput] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');

  async function load() {
    const [t, n] = await Promise.all([apiFetch('/api/todos'), apiFetch('/api/notes')]);
    setTodos(t);
    setNotes(n);
  }

  useEffect(() => {
    load();
  }, []);

  async function addTodo(e) {
    e.preventDefault();
    if (!todoInput.trim()) return;
    await apiFetch('/api/todos', {
      method: 'POST',
      body: JSON.stringify({ title: todoInput }),
    });
    setTodoInput('');
    load();
  }

  async function toggleTodo(todo) {
    await apiFetch(`/api/todos/${todo.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_completed: !todo.is_completed }),
    });
    load();
  }

  async function deleteTodo(id) {
    await apiFetch(`/api/todos/${id}`, { method: 'DELETE' });
    load();
  }

  async function addNote(e) {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    await apiFetch('/api/notes', {
      method: 'POST',
      body: JSON.stringify({ title: noteTitle, content: noteContent }),
    });
    setNoteTitle('');
    setNoteContent('');
    load();
  }

  async function togglePin(note) {
    await apiFetch(`/api/notes/${note.id}`, {
      method: 'PUT',
      body: JSON.stringify({ pinned: !note.pinned }),
    });
    load();
  }

  async function deleteNote(id) {
    await apiFetch(`/api/notes/${id}`, { method: 'DELETE' });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Yapılacaklar & Hızlı Notlar</h2>
        <p className="text-sm text-slate-400">
          Günlük işlerini tikle, aklındakileri anında not al.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Günlük Yapılacaklar */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="font-semibold text-white">Günlük Yapılacaklar</h3>
          <form onSubmit={addTodo} className="flex gap-2">
            <input
              type="text"
              value={todoInput}
              onChange={(e) => setTodoInput(e.target.value)}
              placeholder="Yeni yapılacak ekle..."
              className="flex-1 px-3.5 py-2.5 text-sm rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {todos.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">Henüz yapılacak eklenmedi.</p>
            ) : (
              todos.map((todo) => (
                <div
                  key={todo.id}
                  className="group flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-950/70 border border-slate-800/60"
                >
                  <button
                    onClick={() => toggleTodo(todo)}
                    className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    {todo.is_completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <span
                      className={`text-sm truncate ${
                        todo.is_completed ? 'line-through text-slate-500' : 'text-slate-200'
                      }`}
                    >
                      {todo.title}
                    </span>
                  </button>
                  <button
                    onClick={() => deleteTodo(todo.id)}
                    className="p-1 text-slate-500 hover:text-rose-400 transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Hızlı Notlar */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="font-semibold text-white">Hızlı Notlar</h3>
          <form onSubmit={addNote} className="space-y-2.5">
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Not başlığı..."
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
            <textarea
              rows={2}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Not içeriği..."
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium transition cursor-pointer"
            >
              Not Ekle
            </button>
          </form>

          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {notes.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-sm">
                <StickyNote className="w-7 h-7 mx-auto mb-2 opacity-40" />
                Henüz not yok.
              </div>
            ) : (
              notes.map((note) => (
                <div
                  key={note.id}
                  className={`p-3.5 rounded-xl border ${
                    note.pinned
                      ? 'bg-sky-950/30 border-sky-500/30'
                      : 'bg-slate-950/70 border-slate-800/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="font-medium text-slate-100 text-sm">{note.title}</h4>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => togglePin(note)}
                        className={`p-1 rounded cursor-pointer ${
                          note.pinned ? 'text-sky-400' : 'text-slate-500 hover:text-slate-300'
                        }`}
                        title="Sabitle"
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteNote(note.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {note.content && (
                    <p className="text-xs text-slate-400 whitespace-pre-wrap leading-relaxed">
                      {note.content}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
