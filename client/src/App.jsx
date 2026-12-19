import { BrowserRouter, Route, Routes } from 'react-router-dom'
import {
  GuestOnlyRoute,
  HomeOrWorkspaceRoute,
  ProtectedRoute,
  RoleProtectedRoute,
} from './components/RouteGuards'
import { AuthProvider } from './context/AuthContext'
import AppWorkspacePage from './pages/AppWorkspacePage'
import CreateTicketPage from './pages/CreateTicketPage'
import EditTicketPage from './pages/EditTicketPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import ProfilePage from './pages/ProfilePage'
import RegisterPage from './pages/RegisterPage'
import TeamPage from './pages/TeamPage'
import TicketDetailPage from './pages/TicketDetailPage'
import TicketListPage from './pages/TicketListPage'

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
                <AppWorkspacePage />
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
                <TicketDetailPage />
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
