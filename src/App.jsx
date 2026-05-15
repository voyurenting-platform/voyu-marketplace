import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './lib/auth-context'
import Login from './components/Login'
import SignUp from './components/SignUp'
import HomePage from './components/HomePage'
import Dashboard from './components/Dashboard'
import Inbox from './components/Inbox'
import SupportWidget from './components/SupportWidget'

function App() {
  return (
    <BrowserRouter>
      {/* AuthProvider debe envolver las rutas para que el estado del usuario sea global */}
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/" element={<HomePage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/inbox" element={<Inbox />} />

          {/* Si el usuario intenta entrar a una ruta que no existe, lo enviamos al inicio */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
        <SupportWidget />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App