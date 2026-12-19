import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import {
  GuestOnlyRoute,
  HomeOrWorkspaceRoute,
  ProtectedRoute,
  RoleProtectedRoute,
} from './components/RouteGuards'
import { AuthProvider } from './context/AuthContext'
import CreateTicketPage from './pages/CreateTicketPage'
import EditTicketPage from './pages/EditTicketPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import ProfilePage from './pages/ProfilePage'
import RegisterPage from './pages/RegisterPage'
import TeamPage from './pages/TeamPage'
import TicketListPage from './pages/TicketListPage'

const AppWorkspacePage = lazy(() => import('./pages/AppWorkspacePage'))
const TicketDetailPage = lazy(() => import('./pages/TicketDetailPage'))

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <HomeOrWorkspaceRoute>
                <HomePage />
              </HomeOrWorkspaceRoute>
            }
          />
          <Route
            path="/login"
            element={
              <GuestOnlyRoute>
                <LoginPage />
              </GuestOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <GuestOnlyRoute>
                <RegisterPage />
              </GuestOnlyRoute>
            }
          />
          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <Suspense fallback={<p role="status" className="if-container py-8">Loading dashboard…</p>}>
                  <AppWorkspacePage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/tickets"
            element={
              <ProtectedRoute>
                <TicketListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/tickets/new"
            element={
              <ProtectedRoute>
                <CreateTicketPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/tickets/:id/edit"
            element={
              <ProtectedRoute>
                <EditTicketPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/tickets/:id"
            element={
              <ProtectedRoute>
                <Suspense fallback={<p role="status" className="if-container py-8">Loading incident…</p>}>
                  <TicketDetailPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/team"
            element={
              <RoleProtectedRoute allowedRoles={['admin']}>
                <TeamPage />
              </RoleProtectedRoute>
            }
          />
          <Route
            path="/app/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
