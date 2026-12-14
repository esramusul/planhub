import React, { useState } from 'react';
import { Lock, User, Sparkles, ArrowRight } from 'lucide-react';
import { apiRequest, setToken } from '../api';

export default function AuthScreen({ onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const body =
        mode === 'login'
          ? { username, password }
          : { username, password, displayName: displayName || username };
      const data = await apiRequest(endpoint, { method: 'POST', body });
      setToken(data.token);
      onAuthSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#fff5f8] via-[#fce7f3] to-[#fff1f2]">
      <div className="w-full max-w-md bg-white/90 border border-rose-100 rounded-3xl p-8 shadow-xl shadow-rose-200/50 backdrop-blur">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-400 to-pink-500 flex items-center justify-center shadow-lg shadow-rose-200">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-rose-950">PlanHub</h1>
            <p className="text-xs text-rose-400">Kişisel Proje, Fikir & İlerleme Platformu</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 bg-rose-50 rounded-xl mb-6 border border-rose-100">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 text-sm font-medium rounded-lg transition cursor-pointer ${
              mode === 'login' ? 'bg-white text-rose-600 shadow-sm' : 'text-rose-400 hover:text-rose-700'
            }`}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2 text-sm font-medium rounded-lg transition cursor-pointer ${
              mode === 'register' ? 'bg-white text-rose-600 shadow-sm' : 'text-rose-400 hover:text-rose-700'
            }`}
          >
            Kayıt Ol
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-rose-800/80 mb-1.5">Adın / Görünen Ad</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Örn: Selin"
                className="w-full px-3.5 py-2.5 bg-rose-50/40 border border-rose-200/80 rounded-xl text-sm text-rose-950 placeholder-rose-300 focus:outline-none focus:border-rose-400 focus:bg-white"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-rose-800/80 mb-1.5">Kullanıcı Adı</label>
            <div className="relative">
              <User className="w-4 h-4 text-rose-300 absolute left-3.5 top-3" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="kullaniciadi"
                className="w-full pl-10 pr-3.5 py-2.5 bg-rose-50/40 border border-rose-200/80 rounded-xl text-sm text-rose-950 placeholder-rose-300 focus:outline-none focus:border-rose-400 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-rose-800/80 mb-1.5">Şifre</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-rose-300 absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 bg-rose-50/40 border border-rose-200/80 rounded-xl text-sm text-rose-950 placeholder-rose-300 focus:outline-none focus:border-rose-400 focus:bg-white"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-100/80 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-gradient-to-r from-rose-400 to-pink-500 hover:from-rose-500 hover:to-pink-600 disabled:opacity-60 text-white font-medium rounded-xl text-sm flex items-center justify-center gap-2 transition shadow-md shadow-rose-200 cursor-pointer"
          >
            {loading ? 'İşleniyor...' : mode === 'login' ? 'Platforma Gir' : 'Hesap Oluştur'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
