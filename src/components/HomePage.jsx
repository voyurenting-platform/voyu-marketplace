import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import Navbar from './Navbar'
import AnuncioDetail from './AnuncioDetail'
import CreateAnuncio from './CreateAnuncio'
import NetworkBackground from './NetworkBackground'
import { MapPin, Search, MessageCircle, Heart } from 'lucide-react'

export default function HomePage() {
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const [anuncios, setAnuncios] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [tipo, setTipo] = useState('todos')
  const [ciudad, setCiudad] = useState('todas')
  const [precioMax, setPrecioMax] = useState(100000000)
  const [selectedAnuncio, setSelectedAnuncio] = useState(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [chatData, setChatData] = useState(null)
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    let lastScrollY = window.scrollY
    
    const handleScroll = () => {
      const currentScrollY = window.scrollY
      
      if (currentScrollY > lastScrollY && currentScrollY > 80) {
        setIsVisible(false)
      } else {
        setIsVisible(true)
      }
      
      lastScrollY = currentScrollY
    }
    
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login')
      return
    }
    loadAnuncios()
    // Usamos user?.id en lugar de user para evitar re-renders cuando Supabase refresca la sesión
  }, [user?.id, authLoading, navigate, tipo, ciudad])

  const loadAnuncios = async () => {
    // Solo mostrar pantalla de carga si no tenemos anuncios (ej: carga inicial)
    // Si ya hay anuncios, la petición ocurre en background silenciosamente.
    if (anuncios.length === 0) {
      setLoading(true)
    }

    try {
      let query = supabase
        .from('anuncios')
        .select('*')
        .eq('deleted', false)
        .or('estado.eq.disponible,estado.is.null')
        .order('created_at', { ascending: false })

      if (tipo !== 'todos') {
        query = query.eq('tipo', tipo)
      }
      if (ciudad !== 'todas') {
        query = query.eq('ciudad', ciudad)
      }

      const { data } = await query
      setAnuncios(data || [])
    } catch (err) {
      console.error(err)
    } finally {
      // Siempre asegurarnos de quitar el loading al terminar
      setLoading(false)
    }
  }

  const filteredAnuncios = anuncios.filter(a => {
    const matchSearch = a.titulo.toLowerCase().includes(search.toLowerCase())
    const matchPrecio = a.precio <= precioMax
    return matchSearch && matchPrecio
  })

  const openChat = (anuncioId, receptorId) => {
    if (user.id === receptorId) {
      alert("Este es tu propio anuncio.");
      return;
    }
    setChatData({ anuncioId, receptorId });
  }

  if (authLoading || loading) return <div style={styles.loading}>Cargando anuncios...</div>

  return (
    <>
      <NetworkBackground />
      
      {/* Smart Sticky Header */}
      <div 
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          transform: isVisible ? 'translateY(0)' : 'translateY(-100%)',
          transition: 'transform 300ms ease-in-out',
          pointerEvents: 'none'
        }}
      >
        <div style={{ pointerEvents: 'auto' }}>
          <Navbar 
            onCreateClick={() => setShowCreateModal(true)} 
            noSticky={true} 
          />
        </div>
        
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '16px 20px 0 20px',
          pointerEvents: 'auto'
        }}>
          {/* Barra de Filtros en Cápsula */}
          <div style={styles.filterBar}>
            <div style={styles.searchWrapper}>
              <Search color="#9CA3AF" size={18} style={styles.searchIcon} />
              <input
                type="text"
                placeholder="Buscar por título..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={styles.searchInput}
              />
            </div>

            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              style={styles.select}
            >
              <option value="todos">Todos los tipos</option>
              <option value="vehiculo">Vehículos</option>
              <option value="inmueble">Inmuebles</option>
            </select>

            <select
              value={ciudad}
              onChange={(e) => setCiudad(e.target.value)}
              style={styles.select}
            >
              <option value="todas">Todas las ciudades</option>
              <option value="Medellín">Medellín</option>
              <option value="Sabaneta">Sabaneta</option>
              <option value="Envigado">Envigado</option>
            </select>

            <div style={styles.priceRangeContainer}>
              <label style={styles.priceLabel}>
                Precio Máx: <span style={styles.priceHighlight}>${precioMax.toLocaleString()}</span>
              </label>
              <input
                type="range"
                min="0"
                max="100000000"
                step="500000"
                value={precioMax}
                onChange={(e) => setPrecioMax(Number(e.target.value))}
                style={styles.rangeInput}
              />
            </div>
          </div>
        </div>
      </div>

    <div style={{ ...styles.container, paddingTop: '24px' }}>
      <p style={styles.count}>
        Mostrando {filteredAnuncios.length} anuncios disponibles
      </p>

        {/* Cuadrícula de Anuncios */}
        <div style={styles.grid}>
          {filteredAnuncios.map(anuncio => (
            <div
              key={anuncio.id}
              className="card ad-card-hover"
              style={styles.adCard}
              onClick={() => setSelectedAnuncio(anuncio)}
            >
              <div style={styles.imageContainer}>
                <img
                  src={anuncio.fotos[0] || 'https://via.placeholder.com/400x300'}
                  alt={anuncio.titulo}
                  style={styles.imagen}
                />
                <span style={styles.badge}>
                  {anuncio.tipo === 'vehiculo' ? 'Vehículo' : 'Inmueble'}
                </span>
                <button 
                  style={styles.heartBtn}
                  onClick={(e) => { e.stopPropagation(); }}
                  title="Guardar en favoritos"
                >
                  <Heart size={20} className="heart-icon" />
                </button>
              </div>

              <div style={styles.cardContent}>
                <h3 style={styles.titulo}>{anuncio.titulo}</h3>

                <div style={styles.priceRow} className="hover-translate">
                  <p style={styles.precio}>${anuncio.precio.toLocaleString()}</p>
                  {user.id !== anuncio.usuario_id && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openChat(anuncio.id, anuncio.usuario_id);
                      }}
                      style={styles.btnContactIcon}
                      title="Contactar al vendedor"
                    >
                      <MessageCircle size={18} color="white" />
                    </button>
                  )}
                </div>

                <div style={styles.ubicacionContainer} className="hover-translate">
                  <MapPin color="#6B7280" size={16} />
                  <span style={styles.ubicacion}>{anuncio.ubicacion}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {selectedAnuncio && (
          <AnuncioDetail
            anuncio={selectedAnuncio}
            onClose={() => setSelectedAnuncio(null)}
            onContact={(anuncioId, receptorId) => openChat(anuncioId, receptorId)}
          />
        )}

        {showCreateModal && (
          <CreateAnuncio
            onClose={() => setShowCreateModal(false)}
            onSuccess={() => {
              setShowCreateModal(false)
              loadAnuncios()
            }}
          />
        )}

        {chatData && (
          <ChatModal
            anuncioId={chatData.anuncioId}
            receptorId={chatData.receptorId}
            onClose={() => setChatData(null)}
          />
        )}
      </div>
    </>
  )
}

const styles = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 20px 32px 20px'
  },
  filterBar: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px',
    alignItems: 'center',
    padding: '8px 24px',
    borderRadius: '9999px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.02)',
    background: '#FFFFFF',
    border: '1px solid rgba(230, 126, 110, 0.15)',
    marginBottom: '24px'
  },
  searchWrapper: {
    flex: '1 1 250px',
    position: 'relative',
    display: 'flex',
    alignItems: 'center'
  },
  searchIcon: {
    position: 'absolute',
    left: '12px'
  },
  searchInput: {
    width: '100%',
    padding: '12px 12px 12px 38px',
    border: 'none',
    background: 'transparent',
    fontSize: '15px',
    fontFamily: 'inherit',
    outline: 'none'
  },
  select: {
    flex: '1 1 auto',
    padding: '12px 16px',
    border: 'none',
    borderLeft: '1px solid #F3F4F6',
    borderRadius: '0',
    fontSize: '15px',
    fontFamily: 'inherit',
    backgroundColor: 'transparent',
    outline: 'none',
    cursor: 'pointer'
  },
  priceRangeContainer: {
    flex: '1 1 250px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  priceLabel: {
    fontSize: '14px',
    fontWeight: '500',
    color: 'var(--color-text-main)'
  },
  priceHighlight: {
    color: 'var(--color-primary)',
    fontWeight: '700'
  },
  rangeInput: {
    width: '100%',
    accentColor: 'var(--color-primary)',
    cursor: 'pointer'
  },
  count: {
    color: 'var(--color-text-muted)',
    fontSize: '15px',
    fontWeight: '500',
    marginBottom: '20px'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '24px'
  },
  adCard: {
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    cursor: 'pointer'
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    height: '220px'
  },
  imagen: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    borderRadius: '12px'
  },
  badge: {
    position: 'absolute',
    top: '12px',
    left: '12px',
    background: '#FFFFFF',
    color: 'var(--color-text-main)',
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '13px',
    fontWeight: '700',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  heartBtn: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    background: '#FFFFFF',
    border: 'none',
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    zIndex: 2
  },
  cardContent: {
    padding: '0 4px 4px 4px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  titulo: {
    margin: '0',
    fontSize: '18px',
    fontWeight: '700',
    color: 'var(--color-text-main)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  priceRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: '40px'
  },
  precio: {
    color: 'var(--color-primary)',
    fontSize: '20px',
    fontWeight: '700',
    margin: '0'
  },
  btnContactIcon: {
    background: 'var(--color-primary)',
    border: 'none',
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(230, 126, 110, 0.3)',
    transition: 'transform 0.1s'
  },
  ubicacionContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginTop: '4px'
  },
  ubicacion: {
    color: 'var(--color-text-muted)',
    fontSize: '14px',
    fontWeight: '500',
    margin: '0'
  },
  loading: {
    textAlign: 'center',
    padding: '60px',
    fontSize: '18px',
    color: 'var(--color-text-muted)',
    fontWeight: '500'
  }
}
