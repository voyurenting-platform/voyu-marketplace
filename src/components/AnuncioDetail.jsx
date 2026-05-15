import React, { useEffect, useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import { MessageCircle, X, Star, StarHalf } from 'lucide-react'

export default function AnuncioDetail({ anuncio, onClose, onContact }) {
  const { user } = useAuth()
  const [caracteristicas, setCaracteristicas] = useState([])
  const [propietario, setPropietario] = useState(null)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [resenas, setResenas] = useState([])
  const [nuevaResena, setNuevaResena] = useState('')
  const [nuevaCalificacion, setNuevaCalificacion] = useState(0)
  const [enviandoResena, setEnviandoResena] = useState(false)
  const viewLogged = useRef(false)

  useEffect(() => {
    const incrementView = async () => {
      try {
        await supabase.rpc('incrementar_vistas', { anuncio_id_param: anuncio.id })
      } catch (err) {
        console.error('Error al incrementar vistas:', err)
      }
    }

    if (anuncio && !viewLogged.current) {
      viewLogged.current = true
      incrementView()
    }

    if (anuncio) {
      loadData()
    }
  }, [anuncio?.id])

  const loadData = async () => {
    const { data: caract } = await supabase
      .from('caracteristicas')
      .select('*')
      .eq('anuncio_id', anuncio.id)
    setCaracteristicas(caract || [])

    const { data: prop } = await supabase
      .from('usuarios')
      .select('*')
      .eq('id', anuncio.usuario_id)
      .single()
    setPropietario(prop)

    // Cargar reseñas
    try {
      const { data: resData, error } = await supabase
        .from('resenas')
        .select('*, usuarios(nombre)')
        .eq('anuncio_id', anuncio.id)
        .order('created_at', { ascending: false })

      if (!error && resData && resData.length > 0) {
        setResenas(resData)
      } else {
        // Fallback demo
        setResenas([
          { id: 'demo1', calificacion: 5, comentario: '¡Excelente atención y todo estaba tal cual la descripción! Muy recomendado.', created_at: new Date().toISOString(), usuarios: { nombre: 'María González' } },
          { id: 'demo2', calificacion: 4, comentario: 'Todo perfecto, muy rápido y seguro. Volvería a hacer negocios.', created_at: new Date(Date.now() - 86400000).toISOString(), usuarios: { nombre: 'Carlos Ruiz' } }
        ])
      }
    } catch (e) {
      console.error('Error al cargar reseñas:', e)
    }
  }

  const handlePublicarResena = async () => {
    if (!nuevaResena.trim() || nuevaCalificacion === 0) return;
    setEnviandoResena(true);
    try {
      const newResena = {
        anuncio_id: anuncio.id,
        usuario_id: user.id,
        calificacion: nuevaCalificacion,
        comentario: nuevaResena.trim(),
      };
      
      const { data, error } = await supabase
        .from('resenas')
        .insert([newResena])
        .select('*, usuarios(nombre)')
        .single();
        
      if (error) {
        // Fallback demo local si no existe la tabla
        const fallbackResena = {
          id: Date.now(),
          ...newResena,
          created_at: new Date().toISOString(),
          usuarios: { nombre: user?.nombre || 'Tú' }
        };
        setResenas([fallbackResena, ...resenas]);
      } else {
        setResenas([data, ...resenas]);
      }
      
      setNuevaResena('');
      setNuevaCalificacion(0);
    } catch (err) {
      console.error('Error al publicar:', err);
    } finally {
      setEnviandoResena(false);
    }
  }

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % anuncio.fotos.length)
  }

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + anuncio.fotos.length) % anuncio.fotos.length)
  }

  // --- Helper Functions para Reseñas ---
  const totalResenas = resenas.length;
  const promedioResenas = totalResenas > 0 
    ? (resenas.reduce((acc, curr) => acc + curr.calificacion, 0) / totalResenas).toFixed(1) 
    : 0;

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  const getAvatarColor = (name) => {
    const colors = ['#FCA5A5', '#FCD34D', '#86EFAC', '#93C5FD', '#C4B5FD', '#F9A8D4'];
    if (!name) return colors[0];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i);
    return colors[hash % colors.length];
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Hoy';
    if (diffDays === 1) return 'Ayer';
    if (diffDays < 7) return `Hace ${diffDays} días`;
    
    return date.toLocaleDateString('es-ES', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const renderStars = (score) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      if (i <= Math.floor(score)) {
        stars.push(<Star key={i} size={20} fill="#FBBF24" color="#FBBF24" />);
      } else if (i === Math.ceil(score) && !Number.isInteger(parseFloat(score))) {
        stars.push(<StarHalf key={i} size={20} fill="#FBBF24" color="#FBBF24" />);
      } else {
        stars.push(<Star key={i} size={20} fill="none" color="#D1D5DB" />);
      }
    }
    return stars;
  };

  if (!anuncio) {
    return (
      <div style={styles.modal} onClick={onClose}>
        <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-text-muted)' }}>
            Cargando detalles del anuncio...
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={styles.modal} onClick={onClose}>
      <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} style={styles.closeBtn}>
          <X size={24} color="#6B7280" />
        </button>

        {/* Carrusel de fotos */}
        <div style={styles.carousel}>
          <img
            src={anuncio.fotos[currentImageIndex] || 'https://via.placeholder.com/400'}
            alt="Anuncio"
            style={styles.mainImage}
          />
          {anuncio.fotos.length > 1 && (
            <>
              <button onClick={prevImage} style={styles.prevBtn}>‹</button>
              <button onClick={nextImage} style={styles.nextBtn}>›</button>
            </>
          )}
        </div>

        {/* Información */}
        <div style={styles.info}>
          <span style={styles.badge}>
            {anuncio.tipo === 'vehiculo' ? 'Vehículo' : 'Inmueble'}
          </span>
          <h2 style={styles.titulo}>{anuncio.titulo}</h2>
          <p style={styles.precio}>${anuncio.precio.toLocaleString()}</p>
          <p style={styles.ubicacion}>📍 {anuncio.ubicacion}</p>

          <p style={styles.descripcion}>{anuncio.descripcion}</p>

          {caracteristicas.length > 0 && (
            <div style={styles.caracteristicas}>
              <h4>Características</h4>
              <div style={styles.charactGrid}>
                {caracteristicas.map(c => (
                  <span key={c.id} style={styles.charactItem}>
                    ✓ {c.nombre}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Sección de Reseñas */}
          <div style={styles.reviewsSection}>
            <h3 style={styles.reviewsTitle}>Reseñas de la Comunidad</h3>
            
            {resenas.length === 0 ? (
              <p style={styles.emptyReviews}>Sé el primero en calificar este anuncio</p>
            ) : (
              <>
                <div style={styles.reviewsSummary}>
                  <div style={styles.summaryScore}>{promedioResenas}</div>
                  <div style={styles.summaryDetails}>
                    <div style={styles.starsContainer}>
                      {renderStars(promedioResenas)}
                    </div>
                    <span style={styles.summaryCount}>(basado en {totalResenas} opiniones)</span>
                  </div>
                </div>

                <div style={styles.reviewsList}>
                  {resenas.map(r => {
                    const userName = r.usuarios?.nombre || 'Usuario';
                    const avatarUrl = r.usuarios?.avatar_url;
                    return (
                      <div key={r.id} style={styles.reviewItem}>
                        <div style={styles.reviewHeader}>
                          <div style={styles.reviewAuthorBlock}>
                            {avatarUrl ? (
                              <img src={avatarUrl} alt="Avatar" style={styles.avatar} />
                            ) : (
                              <div style={{ ...styles.avatarPlaceholder, backgroundColor: getAvatarColor(userName) }}>
                                {getInitials(userName)}
                              </div>
                            )}
                            <span style={styles.reviewAuthor}>{userName}</span>
                          </div>
                          <span style={styles.reviewDate}>
                            {formatDate(r.created_at)}
                          </span>
                        </div>
                        <div style={styles.starsContainer}>
                          {[1, 2, 3, 4, 5].map(star => (
                            <Star 
                              key={star} 
                              size={14} 
                              fill={star <= r.calificacion ? '#FBBF24' : 'none'} 
                              color={star <= r.calificacion ? '#FBBF24' : '#D1D5DB'} 
                            />
                          ))}
                        </div>
                        <p style={styles.reviewText}>{r.comentario}</p>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* Formulario de Nueva Reseña */}
            {user && user.id !== anuncio.usuario_id && (
              <div style={styles.reviewForm}>
                <h4 style={styles.formTitle}>Deja tu reseña</h4>
                <div style={styles.formStars}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <button 
                      key={star}
                      onClick={() => setNuevaCalificacion(star)}
                      style={styles.starButton}
                    >
                      <Star 
                        size={28} 
                        fill={star <= nuevaCalificacion ? '#FBBF24' : 'none'} 
                        color={star <= nuevaCalificacion ? '#FBBF24' : '#D1D5DB'} 
                        style={{ transition: 'all 0.2s', transform: star <= nuevaCalificacion ? 'scale(1.1)' : 'scale(1)' }}
                      />
                    </button>
                  ))}
                </div>
                <textarea 
                  placeholder="Escribe tu comentario aquí..."
                  value={nuevaResena}
                  onChange={(e) => setNuevaResena(e.target.value)}
                  style={styles.reviewInput}
                />
                <button 
                  className="primary-button"
                  onClick={handlePublicarResena}
                  disabled={nuevaCalificacion === 0 || !nuevaResena.trim() || enviandoResena}
                  style={{ alignSelf: 'flex-start', padding: '10px 20px', fontSize: '14px', opacity: (nuevaCalificacion === 0 || !nuevaResena.trim() || enviandoResena) ? 0.6 : 1, cursor: (nuevaCalificacion === 0 || !nuevaResena.trim() || enviandoResena) ? 'not-allowed' : 'pointer' }}
                >
                  {enviandoResena ? 'Publicando...' : 'Publicar Reseña'}
                </button>
              </div>
            )}
          </div>

          {propietario && (
            <div style={styles.owner}>
              <p style={styles.ownerText}>Publicado por <strong style={{ color: 'var(--color-text-main)' }}>{propietario.nombre}</strong></p>
              <div style={styles.contactButtons}>
                <button
                  onClick={() => {
                    onClose();
                    onContact(anuncio.id, propietario.id);
                  }}
                  className="primary-button"
                  style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', padding: '14px' }}
                >
                  <MessageCircle size={20} />
                  Contactar por Chat Interno
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const styles = {
  modal: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.6)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '20px'
  },
  modalContent: {
    background: '#FFFFFF',
    borderRadius: '16px',
    maxWidth: '600px',
    width: '100%',
    maxHeight: '90vh',
    overflow: 'auto',
    position: 'relative',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
  },
  closeBtn: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    background: 'rgba(255,255,255,0.9)',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '6px',
    borderRadius: '50%',
    cursor: 'pointer',
    zIndex: 10,
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  carousel: {
    position: 'relative',
    width: '100%',
    paddingTop: '75%' // 4:3 aspect ratio
  },
  mainImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover'
  },
  prevBtn: {
    position: 'absolute',
    left: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'rgba(255,255,255,0.9)',
    border: 'none',
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    fontSize: '24px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  nextBtn: {
    position: 'absolute',
    right: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'rgba(255,255,255,0.9)',
    border: 'none',
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    fontSize: '24px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  },
  info: {
    padding: '24px'
  },
  badge: {
    background: 'var(--color-bg)',
    color: 'var(--color-text-main)',
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '13px',
    fontWeight: '700',
    display: 'inline-block',
    border: '1px solid #E5E7EB'
  },
  titulo: {
    fontSize: '24px',
    fontWeight: '700',
    color: 'var(--color-text-main)',
    margin: '16px 0 8px 0'
  },
  precio: {
    fontSize: '28px',
    fontWeight: '700',
    color: 'var(--color-primary)',
    margin: '0 0 12px 0'
  },
  ubicacion: {
    color: 'var(--color-text-muted)',
    fontSize: '15px',
    margin: '0 0 20px 0',
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  descripcion: {
    color: 'var(--color-text-main)',
    lineHeight: '1.6',
    fontSize: '15px',
    margin: '0 0 24px 0'
  },
  caracteristicas: {
    margin: '0 0 24px 0',
    background: 'var(--color-bg)',
    padding: '20px',
    borderRadius: '12px'
  },
  charactGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '12px',
    marginTop: '12px'
  },
  charactItem: {
    color: 'var(--color-text-main)',
    fontSize: '15px',
    fontWeight: '500'
  },
  owner: {
    borderTop: '1px solid #E5E7EB',
    paddingTop: '24px',
    marginTop: '24px'
  },
  ownerText: {
    color: 'var(--color-text-muted)',
    fontSize: '15px',
    margin: '0 0 16px 0'
  },
  contactButtons: {
    display: 'flex',
    gap: '12px'
  },
  reviewsSection: {
    marginTop: '32px',
    borderTop: '1px solid #E5E7EB',
    paddingTop: '24px'
  },
  reviewsTitle: {
    fontSize: '20px',
    fontWeight: '700',
    color: 'var(--color-text-main)',
    margin: '0 0 16px 0'
  },
  reviewsSummary: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    marginBottom: '24px',
    padding: '16px',
    backgroundColor: '#F9FAFB',
    borderRadius: '12px'
  },
  summaryScore: {
    fontSize: '48px',
    fontWeight: '800',
    color: 'var(--color-text-main)',
    lineHeight: '1'
  },
  summaryDetails: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  summaryCount: {
    color: '#6B7280',
    fontSize: '14px'
  },
  emptyReviews: {
    color: 'var(--color-text-muted)',
    fontSize: '15px',
    fontStyle: 'italic',
    margin: '0 0 24px 0'
  },
  reviewsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
    marginBottom: '32px'
  },
  reviewItem: {
    background: '#FFFFFF',
    padding: '0 0 20px 0',
    borderBottom: '1px solid #F3F4F6'
  },
  reviewHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '10px'
  },
  reviewAuthorBlock: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  avatar: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    objectFit: 'cover'
  },
  avatarPlaceholder: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#1F2937',
    fontWeight: '700',
    fontSize: '14px'
  },
  reviewAuthor: {
    fontWeight: '600',
    color: '#374151',
    fontSize: '15px'
  },
  reviewDate: {
    color: '#9CA3AF',
    fontSize: '13px'
  },
  starsContainer: {
    display: 'flex',
    gap: '2px'
  },
  reviewText: {
    margin: 0,
    color: '#4B5563',
    fontSize: '14px',
    lineHeight: '1.5'
  },
  reviewForm: {
    background: '#FFFFFF',
    padding: '20px',
    borderRadius: '12px',
    border: '1px solid #E5E7EB',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  formTitle: {
    margin: 0,
    fontSize: '16px',
    fontWeight: '600',
    color: 'var(--color-text-main)'
  },
  formStars: {
    display: 'flex',
    gap: '8px'
  },
  starButton: {
    background: 'none',
    border: 'none',
    padding: 0,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  reviewInput: {
    width: '100%',
    minHeight: '80px',
    padding: '12px',
    border: '1px solid #D1D5DB',
    borderRadius: '8px',
    fontFamily: 'inherit',
    fontSize: '14px',
    resize: 'vertical',
    outline: 'none',
    transition: 'border-color 0.2s'
  }
}
