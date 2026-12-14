import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  Lightbulb,
  StickyNote,
  LogOut,
  Sparkles,
  Menu,
  X,
} from 'lucide-react';
import { apiRequest, getToken, setToken } from './api';
import AuthScreen from './components/AuthScreen';
import DashboardView from './components/DashboardView';
import ProjectsView from './components/ProjectsView';
import IdeasView from './components/IdeasView';
import NotesTodosView from './components/NotesTodosView';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Genel Bakış', icon: LayoutDashboard },
  { id: 'projects', label: 'Projelerim', icon: FolderKanban },
  { id: 'ideas', label: 'Fikir Havuzu', icon: Lightbulb },
  { id: 'notes', label: 'Yapılacaklar & Notlar', icon: StickyNote },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      setChecking(false);
      return;
    }
    apiRequest('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => setToken(null))
      .finally(() => setChecking(false));
  }, []);

  function handleLogout() {
    setToken(null);
    setUser(null);
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fff7f9] text-rose-400 text-sm">
        Yükleniyor...
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onAuthSuccess={setUser} />;
  }

  return (
    <div className="min-h-screen text-[#3d2934] flex flex-col md:flex-row">
      {/* Mobil Üst Bar */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-white/85 backdrop-blur border-b border-rose-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-400 to-pink-500 flex items-center justify-center shadow-sm shadow-rose-300">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-rose-950">PlanHub</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="p-2 text-rose-700 hover:text-rose-950 cursor-pointer"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sol Menü */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } md:flex md:flex-col w-full md:w-64 bg-white/80 backdrop-blur-md border-b md:border-b-0 md:border-r border-rose-100 p-4 justify-between shrink-0`}
      >
        <div className="space-y-6">
          <div className="hidden md:flex items-center gap-2.5 px-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-400 to-pink-500 flex items-center justify-center shadow-md shadow-rose-200">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-rose-950 leading-tight">PlanHub</div>
              <div className="text-[11px] text-rose-400">Kişisel Çalışma Alanın</div>
            </div>
          </div>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-rose-400 to-pink-400 text-white shadow-md shadow-rose-200'
                      : 'text-rose-800/75 hover:text-rose-950 hover:bg-rose-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 mt-4 border-t border-rose-100 flex items-center justify-between px-2">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-rose-950 truncate">{user.displayName}</div>
            <div className="text-xs text-rose-400 truncate">@{user.username}</div>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
            title="Çıkış Yap"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Ana İçerik */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
        {activeTab === 'dashboard' && <DashboardView user={user} onNavigate={setActiveTab} />}
        {activeTab === 'projects' && <ProjectsView />}
        {activeTab === 'ideas' && <IdeasView onConverted={() => setActiveTab('projects')} />}
        {activeTab === 'notes' && <NotesTodosView />}
      </main>
    </div>
  );
}
