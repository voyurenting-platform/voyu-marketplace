import React, { useState } from 'react'
import { supabase } from '../lib/supabase'
import { GraduationCap, Building } from 'lucide-react'

export default function SignUp() {
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [accountType, setAccountType] = useState('estudiante')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSignUp = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // Crear usuario en Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password
      })

      if (authError) throw authError

      // Crear registro en tabla usuarios
      // Omitimos el tipo_cuenta de la BBDD por ahora para evitar problemas de esquema si no existe la columna
      // Pero se podría añadir: rol: accountType
      await supabase.from('usuarios').insert({
        id: authData.user.id,
        email,
        nombre
      })

      window.location.href = '/'
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.container}>
      <div className="card" style={styles.card}>
        <div style={styles.header}>
          <h1 style={styles.title}>Crear cuenta</h1>
          <p style={styles.subtitle}>Únete a Voyu como estudiante o arrendador</p>
        </div>

        <form onSubmit={handleSignUp} style={styles.form}>
          <div style={styles.roleContainer}>
            <div 
              style={{
                ...styles.roleCard, 
                borderColor: accountType === 'estudiante' ? 'var(--color-primary)' : '#E5E7EB',
                background: accountType === 'estudiante' ? 'var(--color-accent)' : '#FFF'
              }}
              onClick={() => setAccountType('estudiante')}
            >
              <GraduationCap color={accountType === 'estudiante' ? 'var(--color-primary)' : '#6B7280'} size={28} />
              <span style={{
                ...styles.roleText,
                color: accountType === 'estudiante' ? 'var(--color-primary)' : '#6B7280'
              }}>Estudiante</span>
            </div>
            
            <div 
              style={{
                ...styles.roleCard, 
                borderColor: accountType === 'arrendador' ? 'var(--color-primary)' : '#E5E7EB',
                background: accountType === 'arrendador' ? 'var(--color-accent)' : '#FFF'
              }}
              onClick={() => setAccountType('arrendador')}
            >
              <Building color={accountType === 'arrendador' ? 'var(--color-primary)' : '#6B7280'} size={28} />
              <span style={{
                ...styles.roleText,
                color: accountType === 'arrendador' ? 'var(--color-primary)' : '#6B7280'
              }}>Arrendador</span>
            </div>
          </div>

          <div style={styles.group}>
            <label style={styles.label}>Nombre</label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Tu nombre"
              style={styles.input}
              required
            />
          </div>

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
            {loading ? 'Registrando...' : 'Registrarse'}
          </button>
        </form>

        <p style={styles.link}>
          ¿Ya tienes cuenta? <a href="/login" style={styles.linkColor}>Iniciar sesión</a>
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
    textAlign: 'center',
    marginBottom: '8px'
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
  roleContainer: {
    display: 'flex',
    gap: '12px',
    marginBottom: '8px'
  },
  roleCard: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '16px',
    border: '2px solid',
    borderRadius: '12px',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  roleText: {
    fontSize: '14px',
    fontWeight: '600'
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
