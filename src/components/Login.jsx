import React, { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useNavigate } from 'react-router-dom'
import { Home } from 'lucide-react'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { error: err } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (err) {
        if (err.message.includes('Invalid login credentials')) {
          setError('Email o contraseña incorrectos')
        } else {
          setError(err.message)
        }
      } else {
        navigate('/')
      }
    } catch (err) {
      setError('Error al iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.container}>
      <div className="card" style={styles.card}>
        <div style={styles.header}>
          <div style={styles.iconContainer}>
            <Home color="var(--color-primary)" size={32} />
          </div>
          <h1 style={styles.title}>Bienvenido de vuelta</h1>
          <p style={styles.subtitle}>Inicia sesión en Voyu</p>
        </div>

        <form onSubmit={handleLogin} style={styles.form}>
          <div style={styles.group}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@universidad.edu"
              style={styles.input}
              required
            />
          </div>

          <div style={styles.group}>
            <label style={styles.label}>Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={styles.input}
              required
            />
          </div>

          {error && <p style={styles.error}>{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="primary-button"
            style={{ marginTop: '8px', width: '100%' }}
          >
            {loading ? 'Iniciando...' : 'Iniciar Sesión'}
          </button>
        </form>

        <p style={styles.link}>
          ¿No tienes cuenta? <a href="/signup" style={styles.linkColor}>Crear cuenta</a>
        </p>
      </div>
    </div>
  )
}

const styles = {
  container: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    padding: '20px'
  },
  card: {
    width: '100%',
    maxWidth: '420px',
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center'
  },
  iconContainer: {
    background: 'var(--color-accent)',
    padding: '16px',
    borderRadius: '50%',
    marginBottom: '16px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center'
  },
  title: {
    fontSize: '24px',
    color: 'var(--color-text-main)',
    margin: '0 0 8px 0'
  },
  subtitle: {
    color: 'var(--color-text-muted)',
    margin: '0',
    fontSize: '15px'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  group: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  label: {
    fontSize: '14px',
    fontWeight: '500',
    color: 'var(--color-text-main)'
  },
  input: {
    padding: '12px 16px',
    border: '1px solid #E5E7EB',
    borderRadius: '12px',
    fontSize: '15px',
    fontFamily: 'inherit',
    color: 'var(--color-text-main)',
    background: '#F9FAFB',
    outline: 'none',
    transition: 'border-color 0.2s ease, background 0.2s ease'
  },
  error: {
    color: '#EF4444',
    fontSize: '14px',
    margin: '0'
  },
  link: {
    textAlign: 'center',
    fontSize: '15px',
    color: 'var(--color-text-muted)',
    margin: '0'
  },
  linkColor: {
    color: 'var(--color-primary)',
    textDecoration: 'none',
    fontWeight: '500'
  }
}
