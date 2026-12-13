import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { AppProvider } from './context/AppContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastContainer } from './components/ui/ToastContainer';
import { PublicLayout } from './components/layout/PublicLayout';

const HomePage = lazy(() => import('./pages/public/HomePage').then((m) => ({ default: m.HomePage })));
const PostsListPage = lazy(() =>
  import('./pages/public/PostsListPage').then((m) => ({ default: m.PostsListPage }))
);
const PostDetailPage = lazy(() =>
  import('./pages/public/PostDetailPage').then((m) => ({ default: m.PostDetailPage }))
);
const ComparePage = lazy(() =>
  import('./pages/public/ComparePage').then((m) => ({ default: m.ComparePage }))
);
const SearchPage = lazy(() =>
  import('./pages/public/SearchPage').then((m) => ({ default: m.SearchPage }))
);
const StaticPage = lazy(() =>
  import('./pages/public/StaticPage').then((m) => ({ default: m.StaticPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/public/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminLayout = lazy(() =>
  import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const DashboardPage = lazy(() =>
  import('./pages/admin/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const AdminPostsPage = lazy(() =>
  import('./pages/admin/AdminPostsPage').then((m) => ({ default: m.AdminPostsPage }))
);
const AdminPostEditorPage = lazy(() =>
  import('./pages/admin/AdminPostEditorPage').then((m) => ({ default: m.AdminPostEditorPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('./pages/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminProvidersPlansPage = lazy(() =>
  import('./pages/admin/AdminProvidersPlansPage').then((m) => ({
    default: m.AdminProvidersPlansPage,
  }))
);
const AdminAffiliatesPage = lazy(() =>
  import('./pages/admin/AdminAffiliatesPage').then((m) => ({ default: m.AdminAffiliatesPage }))
);
const AdminHomeBuilderPage = lazy(() =>
  import('./pages/admin/AdminHomeBuilderPage').then((m) => ({ default: m.AdminHomeBuilderPage }))
);
const AdminNavigationPage = lazy(() =>
  import('./pages/admin/AdminNavigationPage').then((m) => ({ default: m.AdminNavigationPage }))
);
const AdminStaticPagesPage = lazy(() =>
  import('./pages/admin/AdminStaticPagesPage').then((m) => ({ default: m.AdminStaticPagesPage }))
);
const AdminMediaPage = lazy(() =>
  import('./pages/admin/AdminMediaPage').then((m) => ({ default: m.AdminMediaPage }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);
const AdminSubscribersPage = lazy(() =>
  import('./pages/admin/AdminSubscribersPage').then((m) => ({ default: m.AdminSubscribersPage }))
);
const AdminMessagesPage = lazy(() =>
  import('./pages/admin/AdminMessagesPage').then((m) => ({ default: m.AdminMessagesPage }))
);
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminActivityPage = lazy(() =>
  import('./pages/admin/AdminActivityPage').then((m) => ({ default: m.AdminActivityPage }))
);
const AdminProfilePage = lazy(() =>
  import('./pages/admin/AdminProfilePage').then((m) => ({ default: m.AdminProfilePage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function RouteLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center text-sm text-[var(--grey)]">
      Loading Haus of Stack...
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <HelmetProvider>
        <QueryClientProvider client={queryClient}>
          <AppProvider>
            <BrowserRouter>
              <Suspense fallback={<RouteLoader />}>
                <Routes>
                  {/* Public Routes */}
                  <Route element={<PublicLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/blog" element={<PostsListPage />} />
                    <Route path="/blog/:slug" element={<PostDetailPage />} />
                    <Route path="/reviews" element={<PostsListPage fixedType="review" />} />
                    <Route path="/reviews/:slug" element={<PostDetailPage />} />
                    <Route path="/guides" element={<PostsListPage fixedType="guide" />} />
                    <Route path="/guides/:slug" element={<PostDetailPage />} />
                    <Route path="/compare" element={<ComparePage />} />
                    <Route path="/search" element={<SearchPage />} />
                    <Route path="/about" element={<StaticPage forcedSlug="about" />} />
                    <Route path="/contact" element={<StaticPage forcedSlug="contact" />} />
                    <Route
                      path="/privacy-policy"
                      element={<StaticPage forcedSlug="privacy-policy" />}
                    />
                    <Route path="/terms" element={<StaticPage forcedSlug="terms" />} />
                    <Route
                      path="/affiliate-disclosure"
                      element={<StaticPage forcedSlug="affiliate-disclosure" />}
                    />
                    <Route path="/p/:slug" element={<StaticPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>

                  {/* Admin Routes */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<DashboardPage />} />
                    <Route path="posts" element={<AdminPostsPage />} />
                    <Route path="posts/new" element={<AdminPostEditorPage />} />
                    <Route path="posts/:id" element={<AdminPostEditorPage />} />
                    <Route path="categories" element={<AdminCategoriesPage />} />
                    <Route path="providers" element={<AdminProvidersPlansPage />} />
                    <Route path="affiliates" element={<AdminAffiliatesPage />} />
                    <Route path="home" element={<AdminHomeBuilderPage />} />
                    <Route path="navigation" element={<AdminNavigationPage />} />
                    <Route path="pages" element={<AdminStaticPagesPage />} />
                    <Route path="media" element={<AdminMediaPage />} />
                    <Route path="settings" element={<AdminSettingsPage />} />
                    <Route path="subscribers" element={<AdminSubscribersPage />} />
                    <Route path="messages" element={<AdminMessagesPage />} />
                    <Route path="users" element={<AdminUsersPage />} />
                    <Route path="activity" element={<AdminActivityPage />} />
                    <Route path="profile" element={<AdminProfilePage />} />
                  </Route>
                </Routes>
              </Suspense>
              <ToastContainer />
            </BrowserRouter>
          </AppProvider>
        </QueryClientProvider>
      </HelmetProvider>
    </ErrorBoundary>
  );
}
