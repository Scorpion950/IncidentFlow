import { BrowserRouter, Route, Routes } from 'react-router-dom'
import {
  GuestOnlyRoute,
  HomeOrWorkspaceRoute,
  ProtectedRoute,
} from './components/RouteGuards'
import { AuthProvider } from './context/AuthContext'
import AppWorkspacePage from './pages/AppWorkspacePage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import RegisterPage from './pages/RegisterPage'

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
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
