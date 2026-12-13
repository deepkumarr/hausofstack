import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  ExternalLink,
  FileText,
  FolderTree,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  Link2,
  LogOut,
  Mail,
  Menu,
  Moon,
  Navigation,
  PanelLeftClose,
  Server,
  Settings,
  StickyNote,
  Sun,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/posts', label: 'Posts & Reviews', icon: FileText },
  { to: '/admin/categories', label: 'Categories & Tags', icon: FolderTree },
  { to: '/admin/providers', label: 'Providers & Plans', icon: Server },
  { to: '/admin/affiliates', label: 'Affiliate Links', icon: Link2 },
  { to: '/admin/home', label: 'Home Builder', icon: Home },
  { to: '/admin/navigation', label: 'Navigation & Footer', icon: Navigation },
  { to: '/admin/pages', label: 'Static Pages', icon: StickyNote },
  { to: '/admin/media', label: 'Media Library', icon: ImageIcon },
  { to: '/admin/subscribers', label: 'Subscribers', icon: Users },
  { to: '/admin/messages', label: 'Messages', icon: Mail },
  { to: '/admin/users', label: 'Admin Users', icon: UserCog },
  { to: '/admin/activity', label: 'Activity Log', icon: Activity },
  { to: '/admin/settings', label: 'Site Settings', icon: Settings },
];

export function AdminLayout() {
  const { adminUser, authChecked, logoutAdmin } = useApp();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkAdmin, setDarkAdmin] = useState(() => {
    try {
      return localStorage.getItem('hos_admin_dark') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('hos_admin_dark', String(darkAdmin));
    } catch {
      // ignore
    }
  }, [darkAdmin]);

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-ink text-white flex items-center justify-center text-sm">
        Checking admin session...
      </div>
    );
  }

  if (!adminUser) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = async () => {
    await logoutAdmin();
    navigate('/admin/login');
  };

  return (
    <div
      className={`min-h-screen flex ${
        darkAdmin ? 'bg-[#121212] text-white' : 'bg-[#f6f5f0] text-ink'
      }`}
    >
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-ink text-white border-r border-line-dark flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-line-dark shrink-0">
          <Link to="/admin" className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-sm bg-lime text-ink font-display font-bold text-xs flex items-center justify-center">
              HS
            </span>
            <span className="font-display font-bold text-sm tracking-tight">
              Haus Admin
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white/70 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-sm text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-lime text-ink font-semibold'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-line-dark space-y-1.5 shrink-0">
          <Link
            to="/admin/profile"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 rounded-sm text-xs text-white/80 hover:bg-white/10"
          >
            <span className="w-6 h-6 rounded-full bg-violet text-white flex items-center justify-center font-bold text-[10px]">
              {adminUser.name?.slice(0, 2).toUpperCase() || 'AD'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-medium truncate">{adminUser.name}</p>
              <p className="text-[10px] text-white/50 truncate">{adminUser.email}</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-sm text-xs text-red-300 hover:bg-red-500/15 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className={`sticky top-0 z-30 h-16 px-4 sm:px-6 border-b flex items-center justify-between gap-4 ${
            darkAdmin
              ? 'bg-[#1a1a1a] border-line-dark text-white'
              : 'bg-white border-line text-ink'
          }`}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-sm border border-line/40"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono uppercase tracking-wider opacity-60 hidden sm:inline">
              Control Centre
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDarkAdmin((d) => !d)}
              aria-label="Toggle admin dark theme"
              className={`p-2 rounded-sm border text-xs inline-flex items-center gap-1.5 ${
                darkAdmin
                  ? 'border-line-dark hover:bg-white/10'
                  : 'border-line hover:bg-black/5'
              }`}
            >
              {darkAdmin ? <Sun className="w-4 h-4 text-lime" /> : <Moon className="w-4 h-4" />}
            </button>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className={`px-3 py-1.5 rounded-sm border text-xs font-medium inline-flex items-center gap-1.5 ${
                darkAdmin
                  ? 'border-line-dark hover:bg-white/10'
                  : 'border-line hover:bg-black/5'
              }`}
            >
              View public site <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet context={{ darkAdmin }} />
        </main>
      </div>
    </div>
  );
}
