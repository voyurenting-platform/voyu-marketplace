import React, { useState, useEffect } from 'react';
import { MessageCircle, X, MessageSquare, HelpCircle, AlertTriangle } from 'lucide-react';

export default function SupportWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isRendered, setIsRendered] = useState(false);

  // Animación suave de apertura y cierre
  useEffect(() => {
    if (isOpen) setIsRendered(true);
  }, [isOpen]);

  const handleAnimationEnd = () => {
    if (!isOpen) setIsRendered(false);
  };

  const handleClickSupport = () => {
    alert('Conectando con un asesor de Voyu...');
    setIsOpen(false);
  };

  const handleClickReport = () => {
    alert('Por favor, describe el problema. Revisaremos el anuncio inmediatamente.');
    setIsOpen(false);
  };

  return (
    <div style={styles.container}>
      {isRendered && (
        <div 
          style={{
            ...styles.menu,
            opacity: isOpen ? 1 : 0,
            transform: isOpen ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.95)'
          }}
          onTransitionEnd={handleAnimationEnd}
        >
          <div style={styles.menuHeader}>
            <h4 style={styles.menuTitle}>¿Necesitas ayuda?</h4>
            <p style={styles.menuSubtitle}>Nuestro equipo está aquí para ti</p>
          </div>
          <div style={styles.menuBody}>
            <button 
              className="support-menu-item"
              onClick={handleClickSupport} 
              style={styles.menuItem}
            >
              <div style={{ ...styles.iconContainer, background: '#DEF7EC', color: '#03543F' }}>
                <MessageSquare size={18} />
              </div>
              <div style={styles.itemTextContainer}>
                <span style={styles.itemTitle}>Hablar con Soporte</span>
                <span style={styles.itemSubtitle}>Respuesta en ~5 min</span>
              </div>
            </button>

            <a 
              href="#" 
              className="support-menu-item"
              style={styles.menuItem} 
              onClick={(e) => { e.preventDefault(); alert('Abriendo Centro de Ayuda...'); setIsOpen(false); }}
            >
              <div style={{ ...styles.iconContainer, background: '#E0E7FF', color: '#3730A3' }}>
                <HelpCircle size={18} />
              </div>
              <div style={styles.itemTextContainer}>
                <span style={styles.itemTitle}>Centro de Ayuda</span>
                <span style={styles.itemSubtitle}>Artículos y FAQs</span>
              </div>
            </a>

            <button 
              className="support-menu-item"
              onClick={handleClickReport} 
              style={{ ...styles.menuItem, borderBottom: 'none' }}
            >
              <div style={{ ...styles.iconContainer, background: '#FCE8E8', color: '#9B1C1C' }}>
                <AlertTriangle size={18} />
              </div>
              <div style={styles.itemTextContainer}>
                <span style={styles.itemTitle}>Reportar un problema</span>
                <span style={styles.itemSubtitle}>Anuncios falsos o fraude</span>
              </div>
            </button>
          </div>
        </div>
      )}

      <button 
        className="support-fab"
        style={styles.floatingButton} 
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Soporte"
      >
        {isOpen ? <X size={28} color="white" /> : <MessageCircle size={28} color="white" />}
        
        {/* Blinking Green Dot */}
        {!isOpen && (
          <>
            <span style={styles.onlineDot}></span>
            <span className="blinking-dot-ping" style={styles.onlineDotPing}></span>
          </>
        )}
      </button>

      {/* Estilos dinámicos para hover y animaciones */}
      <style>
        {`
          @keyframes ping {
            0% { transform: scale(1); opacity: 1; }
            75%, 100% { transform: scale(2.5); opacity: 0; }
          }
          .blinking-dot-ping {
            animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;
          }
          .support-fab:hover {
            transform: scale(1.05);
          }
          .support-menu-item:hover {
            background-color: #F9FAFB !important;
          }
        `}
      </style>
    </div>
  );
}

const styles = {
  container: {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    zIndex: 9999,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: '16px'
  },
  floatingButton: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    backgroundColor: 'var(--color-primary)',
    border: 'none',
    boxShadow: '0 10px 25px -5px rgba(230, 126, 110, 0.5), 0 8px 10px -6px rgba(230, 126, 110, 0.1)',
    cursor: 'pointer',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    transition: 'transform 0.2s',
  },
  onlineDot: {
    position: 'absolute',
    top: '2px',
    right: '2px',
    width: '14px',
    height: '14px',
    backgroundColor: '#10B981', // green-500
    borderRadius: '50%',
    border: '2px solid white',
    zIndex: 2
  },
  onlineDotPing: {
    position: 'absolute',
    top: '2px',
    right: '2px',
    width: '14px',
    height: '14px',
    backgroundColor: '#10B981',
    borderRadius: '50%',
    zIndex: 1
  },
  menu: {
    backgroundColor: 'white',
    borderRadius: '16px',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
    width: '280px',
    overflow: 'hidden',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    transformOrigin: 'bottom right',
    border: '1px solid #E5E7EB'
  },
  menuHeader: {
    padding: '24px 20px',
    background: 'linear-gradient(135deg, var(--color-primary) 0%, #D66D5D 100%)',
    color: 'white',
    textAlign: 'center'
  },
  menuTitle: {
    margin: 0,
    fontSize: '18px',
    fontWeight: '700'
  },
  menuSubtitle: {
    margin: '4px 0 0 0',
    fontSize: '14px',
    opacity: 0.9
  },
  menuBody: {
    padding: '8px'
  },
  menuItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '14px',
    width: '100%',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '1px solid #F3F4F6',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    borderRadius: '8px',
    textDecoration: 'none'
  },
  iconContainer: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  itemTextContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    textAlign: 'left'
  },
  itemTitle: {
    fontSize: '15px',
    fontWeight: '600',
    color: '#374151',
    margin: 0
  },
  itemSubtitle: {
    fontSize: '13px',
    color: '#6B7280',
    margin: 0
  }
};
