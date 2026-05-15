import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import Navbar from './Navbar'
import { ShieldCheck, Upload, LayoutList, Eye, MessageSquare, CheckCircle } from 'lucide-react'
import confetti from 'canvas-confetti'

export default function Dashboard() {
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const [userName, setUserName] = useState('')
  const [stats, setStats] = useState({ anuncios: 0, vistas: 0 })
  const [misAnuncios, setMisAnuncios] = useState([])
  const [loading, setLoading] = useState(true)
  const [verificationStatus, setVerificationStatus] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      navigate('/login')
      return
    }

    const loadProfile = async () => {
      try {
        const { data: userData } = await supabase
          .from('usuarios')
          .select('nombre, estado_verificacion')
          .eq('id', user.id)
          .single()

        if (userData) {
          setUserName(userData.nombre)
          setVerificationStatus(userData.estado_verificacion)
        }

        const { data: anunciosData } = await supabase
          .from('anuncios')
          .select('*')
          .eq('usuario_id', user.id)
          .eq('deleted', false)
          .order('created_at', { ascending: false })

        if (anunciosData) {
          const totalVistas = anunciosData.reduce((acc, curr) => acc + (curr.vistas || 0), 0)
          setStats({
            anuncios: anunciosData.filter(a => a.estado !== 'completado').length,
            vistas: totalVistas
          })
          setMisAnuncios(anunciosData)
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [user, authLoading, navigate])

  const handleToggleEstado = async (anuncio) => {
    const nuevoEstado = anuncio.estado === 'completado' ? 'disponible' : 'completado';
    
    try {
      const { error } = await supabase
        .from('anuncios')
        .update({ estado: nuevoEstado })
        .eq('id', anuncio.id);

      if (error) throw error;

      if (nuevoEstado === 'completado') {
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 }
        });
        alert('¡Felicidades por cerrar el trato en Voyu! 🚀');
      } else {
        alert('¡Anuncio reactivado! Ya es visible nuevamente en la Home');
      }

      setMisAnuncios(prev => 
        prev.map(a => a.id === anuncio.id ? { ...a, estado: nuevoEstado } : a)
      );
      
      setStats(prev => ({
        ...prev,
        anuncios: nuevoEstado === 'completado' 
          ? Math.max(0, prev.anuncios - 1)
          : prev.anuncios + 1
      }));

    } catch (err) {
      console.error(err);
      alert('Error al actualizar el anuncio');
    }
  }

  const handleUploadID = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    
    if (file.type !== 'image/jpeg' && file.type !== 'image/png') {
      setUploadError('Solo se permiten imágenes .jpg o .png')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('El archivo es demasiado grande (máximo 5MB)')
      return
    }

    setUploadError('')
    setUploading(true)

    try {
      const filePath = `${user.id}/carnet.png`

      const { error: uploadErr } = await supabase.storage
        .from('carnets')
        .upload(filePath, file, { upsert: true })

      if (uploadErr) throw uploadErr

      const { error: updateErr } = await supabase
        .from('usuarios')
        .update({
          carnet_url: filePath,
          estado_verificacion: 'pendiente'
        })
        .eq('id', user.id)

      if (updateErr) throw updateErr

      setVerificationStatus('pendiente')
    } catch (err) {
      console.error('Error al subir carnet:', err)
      setUploadError('Hubo un error al subir el carnet. Inténtalo de nuevo.')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  if (authLoading || loading) return <div style={styles.loading}>Cargando perfil...</div>

  const initial = userName ? userName.charAt(0).toUpperCase() : 'U'

  return (
    <>
      <Navbar />
      <div style={styles.container}>
        
        {/* Banner y Perfil */}
        <div className="card" style={styles.profileCard}>
          <div style={styles.banner}></div>
          <div style={styles.profileInfo}>
            <div style={styles.avatar}>
              {initial}
            </div>
            <div style={styles.userInfo}>
              <h2 style={styles.userName}>{userName}</h2>
              <p style={styles.userEmail}>{user?.email}</p>
            </div>
          </div>
        </div>

        <div style={styles.grid}>
          {/* Columna Izquierda: Verificación */}
          <div style={styles.column}>
            <div className="card" style={styles.verificationCard}>
              <div style={styles.verificationHeader}>
                <ShieldCheck color="var(--color-primary)" size={28} />
                <h3 style={styles.sectionTitle}>Verificación de Identidad</h3>
              </div>
              <p style={styles.verificationText}>
                Verifica tu identidad como estudiante subiendo una foto de tu carnet universitario. 
                Los perfiles verificados generan más confianza en la comunidad.
              </p>
              
              <div style={styles.uploadArea}>
                {uploadError && <p style={{ color: '#ef4444', fontSize: '14px', marginBottom: '12px', width: '100%' }}>{uploadError}</p>}
                
                {verificationStatus === 'verificado' ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#10B981', fontWeight: '600', padding: '12px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '8px', width: '100%' }}>
                    <CheckCircle size={20} />
                    <span>Cuenta Verificada</span>
                  </div>
                ) : (
                  <>
                    <input
                      type="file"
                      id="id-upload"
                      style={{ display: 'none' }}
                      onChange={handleUploadID}
                      accept=".jpg,.jpeg,.png"
                      disabled={uploading || verificationStatus === 'pendiente'}
                    />
                    <label 
                      htmlFor={uploading || verificationStatus === 'pendiente' ? "" : "id-upload"} 
                      className="primary-button" 
                      style={{
                        ...styles.btnUpload,
                        opacity: (uploading || verificationStatus === 'pendiente') ? 0.7 : 1,
                        cursor: (uploading || verificationStatus === 'pendiente') ? 'not-allowed' : 'pointer'
                      }}
                    >
                      <Upload size={18} />
                      {uploading ? 'Cargando...' : 
                       verificationStatus === 'pendiente' ? 'Carnet en revisión' : 
                       'Subir Carnet Universitario'}
                    </label>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Columna Derecha: Estadísticas y Mensajes */}
          <div style={styles.column}>
            <div className="card" style={styles.statsCard}>
              <h3 style={styles.sectionTitle}>Tus Estadísticas</h3>
              
              <div style={styles.statsGrid}>
                <div style={styles.statBox}>
                  <div style={styles.statIconContainer}>
                    <LayoutList color="#3B82F6" size={24} />
                  </div>
                  <div style={styles.statInfo}>
                    <p style={styles.statLabel}>Anuncios Activos</p>
                    <p style={styles.statValue}>{stats.anuncios}</p>
                  </div>
                </div>

                <div style={styles.statBox}>
                  <div style={styles.statIconContainer}>
                    <Eye color="#10B981" size={24} />
                  </div>
                  <div style={styles.statInfo}>
                    <p style={styles.statLabel}>Vistas Totales</p>
                    <p style={styles.statValue}>{stats.vistas}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <MessageSquare color="var(--color-primary)" size={28} />
                <h3 style={styles.sectionTitle}>Bandeja de Mensajes</h3>
              </div>
              <p style={styles.verificationText}>
                Revisa y responde a las consultas sobre tus anuncios o continúa tus conversaciones con otros estudiantes.
              </p>
              <button 
                className="primary-button" 
                onClick={() => navigate('/inbox')}
                style={{ marginTop: '8px', alignSelf: 'flex-start' }}
              >
                Ir a Mensajes
              </button>
            </div>
          </div>
        </div>

        {/* Mis Anuncios Section */}
        <div className="card" style={{ padding: '24px' }}>
          <h3 style={styles.sectionTitle}>Mis Anuncios</h3>
          {misAnuncios.length === 0 ? (
            <p style={{ color: 'var(--color-text-muted)', marginTop: '16px' }}>No tienes anuncios publicados aún.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px', marginTop: '20px' }}>
              {misAnuncios.map(anuncio => (
                <div key={anuncio.id} style={{ border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                    <img 
                      src={anuncio.fotos?.[0] || 'https://via.placeholder.com/100'} 
                      alt={anuncio.titulo} 
                      style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px' }} 
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h4 style={{ margin: '0 0 6px 0', fontSize: '16px', color: 'var(--color-text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {anuncio.titulo}
                      </h4>
                      <p style={{ margin: 0, color: 'var(--color-primary)', fontWeight: '700', fontSize: '18px' }}>
                        ${(anuncio.precio || 0).toLocaleString()}
                      </p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '8px', color: 'var(--color-text-muted)', fontSize: '13px' }}>
                        <Eye size={14} />
                        <span>{anuncio.vistas || 0} vistas</span>
                      </div>
                    </div>
                  </div>
                  
                  {anuncio.estado === 'completado' ? (
                    <button 
                      onClick={() => handleToggleEstado(anuncio)}
                      style={{ width: '100%', padding: '12px', fontSize: '14px', background: 'transparent', color: '#6B7280', border: '1px solid #D1D5DB', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', transition: 'background 0.2s' }}
                      onMouseOver={e => e.target.style.background = '#F3F4F6'}
                      onMouseOut={e => e.target.style.background = 'transparent'}
                    >
                      Reactivar Anuncio
                    </button>
                  ) : (
                    <button 
                      className="primary-button"
                      onClick={() => handleToggleEstado(anuncio)}
                      style={{ width: '100%', padding: '12px', fontSize: '14px' }}
                    >
                      Marcar como {anuncio.tipo === 'vehiculo' ? 'Vendido' : 'Alquilado'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

const styles = {
  container: {
    maxWidth: '1000px',
    margin: '0 auto',
    padding: '32px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  profileCard: {
    padding: 0,
    overflow: 'hidden'
  },
  banner: {
    height: '140px',
    background: 'linear-gradient(135deg, var(--color-primary) 0%, #D66D5D 100%)',
    width: '100%'
  },
  profileInfo: {
    padding: '0 32px 32px 32px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    marginTop: '-50px'
  },
  avatar: {
    width: '100px',
    height: '100px',
    borderRadius: '50%',
    background: '#FFFFFF',
    border: '4px solid #FFFFFF',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '40px',
    fontWeight: '700',
    color: 'var(--color-primary)',
    marginBottom: '16px'
  },
  userInfo: {
    textAlign: 'center'
  },
  userName: {
    margin: '0 0 4px 0',
    fontSize: '24px',
    color: 'var(--color-text-main)',
    fontWeight: '700'
  },
  userEmail: {
    margin: 0,
    color: 'var(--color-text-muted)',
    fontSize: '15px'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '24px'
  },
  column: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  verificationCard: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  verificationHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  sectionTitle: {
    margin: 0,
    fontSize: '18px',
    fontWeight: '700',
    color: 'var(--color-text-main)'
  },
  verificationText: {
    color: 'var(--color-text-muted)',
    fontSize: '15px',
    lineHeight: '1.5',
    margin: 0
  },
  uploadArea: {
    marginTop: '8px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start'
  },
  btnUpload: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    width: 'auto'
  },
  statsCard: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '16px'
  },
  statBox: {
    background: 'var(--color-bg)',
    borderRadius: '12px',
    padding: '20px',
    display: 'flex',
    alignItems: 'center',
    gap: '16px'
  },
  statIconContainer: {
    background: '#FFFFFF',
    padding: '12px',
    borderRadius: '12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  statInfo: {
    display: 'flex',
    flexDirection: 'column'
  },
  statLabel: {
    margin: 0,
    fontSize: '13px',
    color: 'var(--color-text-muted)',
    fontWeight: '500'
  },
  statValue: {
    margin: 0,
    fontSize: '24px',
    fontWeight: '700',
    color: 'var(--color-text-main)'
  },
  loading: {
    textAlign: 'center',
    padding: '60px',
    fontSize: '18px',
    color: 'var(--color-text-muted)',
    fontWeight: '500'
  }
}
