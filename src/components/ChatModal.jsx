import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { X } from 'lucide-react';
import ChatWindow from './ChatWindow';

export default function ChatModal({ anuncioId, receptorId, onClose }) {
  const [receptor, setReceptor] = useState(null);

  useEffect(() => {
    // Cargar info del receptor para mostrar su nombre en el encabezado
    const loadReceptor = async () => {
      try {
        if (!receptorId) {
          console.warn('No se ha proporcionado un receptorId válido');
          return;
        }
        const { data, error } = await supabase
          .from('usuarios')
          .select('nombre')
          .eq('id', receptorId)
          .single();
          
        if (error) throw error;
        if (data) setReceptor(data);
      } catch (err) {
        console.error('Error al cargar el receptor:', err);
        setReceptor({ nombre: 'Usuario no encontrado' });
      }
    };
    if (receptorId) loadReceptor();
  }, [receptorId]);

  return (
    <div style={styles.modal} onClick={onClose}>
      <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <div>
            <h3 style={styles.title}>Chat Interno</h3>
            <p style={styles.subtitle}>Con: {receptor ? receptor.nombre : 'Cargando...'}</p>
          </div>
          <button onClick={onClose} style={styles.closeBtn}>
            <X size={20} color="#6B7280" />
          </button>
        </div>

        <div style={styles.chatWrapper}>
          <ChatWindow anuncioId={anuncioId} receptorId={receptorId} />
        </div>
      </div>
    </div>
  );
}

const styles = {
  modal: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
    padding: '20px'
  },
  modalContent: {
    background: '#FFFFFF',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '420px',
    height: '600px',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)'
  },
  header: {
    padding: '16px 20px',
    borderBottom: '1px solid #E5E7EB',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: '#FFFFFF',
    zIndex: 10
  },
  title: {
    margin: 0,
    fontSize: '18px',
    fontWeight: '700',
    color: 'var(--color-text-main)'
  },
  subtitle: {
    margin: '2px 0 0 0',
    fontSize: '14px',
    color: 'var(--color-text-muted)'
  },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '4px',
    borderRadius: '50%',
    transition: 'background 0.2s'
  },
  chatWrapper: {
    flex: 1,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column'
  }
};
