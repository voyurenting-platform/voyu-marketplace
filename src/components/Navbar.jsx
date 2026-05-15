import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth-context'
import { supabase } from '../lib/supabase'

export default function Navbar({ onCreateClick, noSticky = false }) {
  const { user } = useAuth()
  const [userName, setUserName] = React.useState('')
  const navigate = useNavigate()

  React.useEffect(() => {
    if (user) {
      supabase
        .from('usuarios')
        .select('nombre')
        .eq('id', user.id)
        .single()
        .then(({ data }) => data && setUserName(data.nombre))
    }
  }, [user])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <nav style={{
      ...styles.navbar,
      borderBottom: noSticky ? 'none' : '1px solid rgba(229, 231, 235, 0.5)',
      position: noSticky ? 'static' : 'sticky',
      background: 'rgba(255, 255, 255, 0.7)',
      backdropFilter: 'blur(12px)',
      padding: '12px 0'
    }}>
      <div style={styles.container}>
        <h1 
          style={styles.logo} 
          onClick={() => navigate('/')}
        >
          Voyu
        </h1>
        {user && (
          <div style={styles.actions}>
            {onCreateClick && (
              <button 
                onClick={onCreateClick}
                className="primary-button"
                style={styles.btnCreate}
              >
                Crear Anuncio
              </button>
            )}
            <button 
              onClick={() => navigate('/dashboard')} 
              style={styles.link}
            >
              Dashboard
            </button>
            <span style={styles.user}>{userName}</span>
            <button onClick={handleLogout} style={styles.btnLogout}>
              Salir
            </button>
          </div>
        )}
      </div>
    </nav>
  )
}

const styles = {
  navbar: {
    top: 0,
    zIndex: 100
  },
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0 20px'
  },
  logo: {
    color: 'var(--color-primary)',
    margin: 0,
    fontSize: '28px',
    fontWeight: '700',
    letterSpacing: '-1px',
    cursor: 'pointer'
  },
  actions: {
    display: 'flex',
    gap: '24px',
    alignItems: 'center'
  },
  btnCreate: {
    padding: '10px 20px',
    borderRadius: '20px',
    fontSize: '14px',
    boxShadow: '0 2px 8px rgba(230, 126, 110, 0.2)'
  },
  link: {
    background: 'none',
    border: 'none',
    color: 'var(--color-text-main)',
    fontWeight: '500',
    fontSize: '15px',
    cursor: 'pointer',
    transition: 'color 0.2s',
    padding: 0
  },
  user: {
    fontSize: '15px',
    fontWeight: '500',
    color: 'var(--color-text-muted)'
  },
  btnLogout: {
    background: '#F3F4F6',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '20px',
    cursor: 'pointer',
    color: 'var(--color-text-main)',
    fontWeight: '500',
    fontSize: '14px',
    transition: 'background 0.2s'
  }
}
