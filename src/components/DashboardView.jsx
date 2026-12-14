import React, { useEffect, useState } from 'react';
import { FolderKanban, Lightbulb, CheckSquare, TrendingUp, ArrowUpRight } from 'lucide-react';
import { apiRequest } from '../api';

export default function DashboardView({ user, onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/dashboard')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-rose-400 text-sm animate-pulse">Genel bakış yükleniyor...</div>;
  }

  const stats = data?.stats || {};
  const recentProjects = data?.recentProjects || [];

  const cards = [
    {
      label: 'Aktif Projeler',
      value: stats.activeProjects ?? 0,
      sub: `Toplam ${stats.totalProjects ?? 0} proje`,
      icon: FolderKanban,
      color: 'text-rose-500 bg-rose-50 border-rose-100',
      tab: 'projects',
    },
    {
      label: 'Genel İlerleme',
      value: `%${stats.overallProgress ?? 0}`,
      sub: `${stats.completedTasks ?? 0} / ${stats.totalTasks ?? 0} görev tamamlandı`,
      icon: TrendingUp,
      color: 'text-emerald-600 bg-emerald-50 border-emerald-100',
      tab: 'projects',
    },
    {
      label: 'Proje Fikirleri',
      value: stats.ideasCount ?? 0,
      sub: 'Bekleyen fikir havuzu',
      icon: Lightbulb,
      color: 'text-amber-500 bg-amber-50 border-amber-100',
      tab: 'ideas',
    },
    {
      label: 'Yapılacak & Notlar',
      value: stats.openTodosCount ?? 0,
      sub: `${stats.notesCount ?? 0} kayıtlı not`,
      icon: CheckSquare,
      color: 'text-pink-500 bg-pink-50 border-pink-100',
      tab: 'notes',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-rose-950">Hoş geldin, {user.displayName}</h2>
        <p className="text-sm text-rose-400 mt-1">Tüm projelerin, fikirlerin ve günlük işlerin tek yerde.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.label}
              onClick={() => onNavigate(c.tab)}
              className="text-left p-5 rounded-2xl bg-white/90 border border-rose-100 hover:border-rose-300 shadow-sm hover:shadow-md hover:shadow-rose-100/60 transition group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${c.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-rose-300 group-hover:text-rose-500 transition" />
              </div>
              <div className="text-2xl font-bold text-rose-950">{c.value}</div>
              <div className="text-xs font-semibold text-rose-800/80 mt-0.5">{c.label}</div>
              <div className="text-xs text-rose-400 mt-1">{c.sub}</div>
            </button>
          );
        })}
      </div>

      <div className="bg-white/90 border border-rose-100 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-rose-950">Son Güncellenen Projeler</h3>
          <button
            onClick={() => onNavigate('projects')}
            className="text-xs text-rose-500 hover:text-rose-700 font-medium cursor-pointer"
          >
            Tümünü Gör
          </button>
        </div>

        {recentProjects.length === 0 ? (
          <div className="text-center py-10 border border-dashed border-rose-200 rounded-xl bg-rose-50/30">
            <p className="text-sm text-rose-400">Henüz bir projen yok.</p>
            <button
              onClick={() => onNavigate('projects')}
              className="mt-3 px-4 py-2 bg-gradient-to-r from-rose-400 to-pink-400 hover:from-rose-500 hover:to-pink-500 text-white text-xs font-medium rounded-xl cursor-pointer shadow-sm"
            >
              İlk Projeni Oluştur
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentProjects.map((p) => (
              <div
                key={p.id}
                onClick={() => onNavigate('projects')}
                className="p-4 rounded-xl bg-rose-50/40 border border-rose-100 hover:border-rose-300 transition cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                    <h4 className="font-semibold text-sm text-rose-950 truncate">{p.title}</h4>
                  </div>
                  <span className="text-xs font-bold text-rose-500">%{p.progress}</span>
                </div>
                <div className="w-full h-2 bg-rose-100 rounded-full overflow-hidden mb-2">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${p.progress}%`, backgroundColor: p.color }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-rose-400">
                  <span>
                    {p.completedTasks} / {p.totalTasks} görev
                  </span>
                  <span className="capitalize">
                    {p.status === 'active' ? 'Aktif' : p.status === 'completed' ? 'Tamamlandı' : 'Duraklatıldı'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
