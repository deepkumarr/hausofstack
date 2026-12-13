import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ensureCsrfToken, setUnauthorizedHandler } from '../api/client';

const AppContext = createContext(null);

function detectDefaultMarket(fallback = 'us', enabled = ['us', 'in']) {
  try {
    const saved = localStorage.getItem('hos_market');
    if (saved && enabled.includes(saved)) return saved;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.toLowerCase().includes('kolkata') || tz.toLowerCase().includes('calcutta')) {
      return enabled.includes('in') ? 'in' : fallback;
    }
  } catch {
    // Ignore storage/Intl errors
  }
  return enabled.includes(fallback) ? fallback : enabled[0] || 'us';
}

export function AppProvider({ children }) {
  const queryClient = useQueryClient();

  // Bootstrap public settings & navigation
  const { data: bootstrap, isLoading: bootstrapLoading } = useQuery({
    queryKey: ['bootstrap'],
    queryFn: async () => {
      const res = await api.get('/bootstrap');
      return res.data.data;
    },
    staleTime: 60 * 1000,
  });

  const settings = bootstrap?.settings || null;
  const navigation = bootstrap?.navigation || null;

  // Market switcher
  const [market, setMarketState] = useState(() => detectDefaultMarket('us', ['us', 'in']));

  useEffect(() => {
    if (settings) {
      const enabled = settings.enabledMarkets?.length ? settings.enabledMarkets : ['us', 'in'];
      const detected = detectDefaultMarket(settings.defaultMarket || 'us', enabled);
      setMarketState(detected);
    }
  }, [settings]);

  const setMarket = useCallback((nextMarket) => {
    setMarketState(nextMarket);
    try {
      localStorage.setItem('hos_market', nextMarket);
    } catch {
      // ignore
    }
  }, []);

  // Apply dynamic theme colors from SiteSettings to :root CSS variables
  useEffect(() => {
    const colors = settings?.themeColors;
    if (!colors) return;
    const root = document.documentElement;
    if (colors.ink) root.style.setProperty('--ink', colors.ink);
    if (colors.ink2) root.style.setProperty('--ink-2', colors.ink2);
    if (colors.ivory) root.style.setProperty('--ivory', colors.ivory);
    if (colors.lime) root.style.setProperty('--lime', colors.lime);
    if (colors.lime2) root.style.setProperty('--lime-2', colors.lime2);
    if (colors.violet) root.style.setProperty('--violet', colors.violet);
  }, [settings]);

  // Toast notifications
  const [toasts, setToasts] = useState([]);
  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message, type = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => removeToast(id), 4000);
    },
    [removeToast]
  );

  // Admin auth state
  const [adminUser, setAdminUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const refreshAdmin = useCallback(async () => {
    try {
      const res = await api.get('/admin/auth/me');
      setAdminUser(res.data.data.user);
    } catch {
      setAdminUser(null);
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    refreshAdmin();
  }, [refreshAdmin]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAdminUser(null);
      notify('Your admin session expired. Please sign in again.', 'error');
    });
  }, [notify]);

  const loginAdmin = useCallback(async (email, password) => {
    await ensureCsrfToken();
    const res = await api.post('/admin/auth/login', { email, password });
    setAdminUser(res.data.data.user);
    setAuthChecked(true);
    return res.data.data.user;
  }, []);

  const logoutAdmin = useCallback(async () => {
    try {
      await api.post('/admin/auth/logout');
    } catch {
      // ignore
    }
    setAdminUser(null);
    queryClient.removeQueries({ queryKey: ['admin'] });
  }, [queryClient]);

  const value = useMemo(
    () => ({
      settings,
      navigation,
      bootstrapLoading,
      market,
      setMarket,
      toasts,
      notify,
      removeToast,
      adminUser,
      setAdminUser,
      authChecked,
      loginAdmin,
      logoutAdmin,
      refreshAdmin,
    }),
    [
      settings,
      navigation,
      bootstrapLoading,
      market,
      setMarket,
      toasts,
      notify,
      removeToast,
      adminUser,
      authChecked,
      loginAdmin,
      logoutAdmin,
      refreshAdmin,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
