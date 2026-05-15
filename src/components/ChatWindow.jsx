import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../lib/auth-context';
import { supabase } from '../lib/supabase';
import { Send } from 'lucide-react';

export default function ChatWindow({ anuncioId, receptorId }) {
  const { user } = useAuth();
  const [mensaje, setMensaje] = useState('');
  const [mensajes, setMensajes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOtherUserTyping, setIsOtherUserTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const channelRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const lastTypingEventRef = useRef(0);

  // Scroll automático hacia abajo cuando hay nuevos mensajes o cambia el estado de typing
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [mensajes, isOtherUserTyping]);

  useEffect(() => {
    if (!anuncioId || !user || !receptorId) return;

    // 1. Cargar historial de mensajes entre estos dos usuarios para este anuncio
    const fetchMensajes = async () => {
      const { data, error } = await supabase
        .from('mensajes')
        .select('*')
        .eq('anuncio_id', anuncioId)
        .in('emisor_id', [user.id, receptorId])
        .in('receptor_id', [user.id, receptorId])
        .order('created_at', { ascending: true });
      
      if (data) {
        setMensajes(data);
      } else if (error) {
        console.error('Error al cargar mensajes:', error);
      }
      setLoading(false);
    };

    fetchMensajes();

    // 2. Suscribirse a nuevos mensajes y eventos de broadcast (typing)
    // Para que ambos usuarios escuchen el MISMO canal, ordenamos alfabéticamente sus IDs
    const [idA, idB] = [user.id, receptorId].sort();
    const channelName = `chat-room-${anuncioId}-${idA}-${idB}`;
    
    const channel = supabase.channel(channelName);
    channelRef.current = channel;

    channel
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'mensajes'
        },
        (payload) => {
          const newMsg = payload.new;
          const isRelevante = 
            newMsg &&
            newMsg.anuncio_id === anuncioId &&
            (newMsg.emisor_id === user.id || newMsg.receptor_id === user.id) &&
            (newMsg.emisor_id === receptorId || newMsg.receptor_id === receptorId);

          if (isRelevante) {
            setMensajes((prev) => {
              if (prev.some(m => m.id === newMsg.id)) return prev;
              return [...prev, newMsg];
            });
            // Si llega un mensaje, limpiamos el indicador de typing inmediatamente
            setIsOtherUserTyping(false);
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
          }
        }
      )
      .on(
        'broadcast',
        { event: 'typing' },
        (payload) => {
          console.log('Recibida señal de escritura', payload);
          // Si el evento viene del receptor, mostramos el indicador
          if (payload.payload?.emisor_id === receptorId) {
            setIsOtherUserTyping(true);
            
            // Reiniciar el temporizador para ocultarlo tras 3s de inactividad
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = setTimeout(() => {
              setIsOtherUserTyping(false);
            }, 3000);
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log(`Conectado al canal: ${channelName}`);
        }
      });

    // Limpiar suscripción al desmontar
    return () => {
      supabase.removeChannel(channel);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [anuncioId, receptorId, user]);

  const handleInputChange = (e) => {
    setMensaje(e.target.value);

    // Enviar broadcast de 'typing' con debounce de 2 segundos
    const now = Date.now();
    if (now - lastTypingEventRef.current > 2000 && channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'typing',
        payload: { emisor_id: user.id }
      }).catch(err => console.error("Error enviando broadcast:", err));
      lastTypingEventRef.current = now;
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!mensaje.trim()) return;

    const texto = mensaje;
    setMensaje(''); 

    console.log('Enviando mensaje a:', receptorId);

    const { error } = await supabase
      .from('mensajes')
      .insert({
        anuncio_id: anuncioId,
        emisor_id: user.id,
        receptor_id: receptorId,
        contenido: texto
      });
      
    if (error) {
      console.error('Error insertando el mensaje:', error);
      alert('Error detallado al enviar: ' + (error.message || JSON.stringify(error)));
      setMensaje(texto);
    }
  };

  if (loading) {
    return <div style={styles.loading}>Cargando historial del chat...</div>;
  }

  return (
    <div style={styles.container}>
      {/* Área de Mensajes */}
      <div style={styles.chatArea}>
        {mensajes.length === 0 && (
          <div style={styles.emptyState}>
            No hay mensajes en este chat. ¡Escribe el primero!
          </div>
        )}
        
        {mensajes.map((msg) => {
          const isMe = msg.emisor_id === user.id;
          
          return (
            <div key={msg.id || msg.created_at} style={{
              ...styles.messageWrapper,
              justifyContent: isMe ? 'flex-end' : 'flex-start'
            }}>
              <div style={{
                ...styles.messageBubble,
                background: isMe ? 'var(--color-primary)' : '#FFFFFF',
                color: isMe ? '#FFFFFF' : 'var(--color-text-main)',
                borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                border: isMe ? 'none' : '1px solid #E5E7EB'
              }}>
                {msg.contenido}
              </div>
            </div>
          );
        })}
        {/* Referencia invisible para auto-scroll */}
        <div ref={messagesEndRef} />
      </div>

      {isOtherUserTyping && (
        <div style={styles.typingIndicator}>
          El otro usuario está escribiendo...
        </div>
      )}

      {/* Input de Envío */}
      <form onSubmit={handleSend} style={styles.inputArea}>
        <input 
          type="text" 
          placeholder="Escribe un mensaje..." 
          value={mensaje}
          onChange={handleInputChange}
          style={styles.input}
        />
        <button 
          type="submit" 
          style={{
            ...styles.sendBtn,
            opacity: mensaje.trim() ? 1 : 0.5,
            cursor: mensaje.trim() ? 'pointer' : 'not-allowed'
          }} 
          disabled={!mensaje.trim()}
        >
          <Send size={18} color="white" />
        </button>
      </form>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    width: '100%',
    background: '#F9FAFB',
    borderRadius: '12px',
    overflow: 'hidden'
  },
  loading: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    fontSize: '15px',
    color: 'var(--color-text-muted)',
    fontWeight: '500'
  },
  chatArea: {
    flex: 1,
    padding: '20px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  emptyState: {
    textAlign: 'center',
    padding: '40px 20px',
    color: 'var(--color-text-muted)',
    fontSize: '14px',
    fontStyle: 'italic'
  },
  messageWrapper: {
    display: 'flex',
    width: '100%'
  },
  messageBubble: {
    padding: '10px 14px',
    maxWidth: '75%',
    fontSize: '14.5px',
    lineHeight: '1.4',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
    wordBreak: 'break-word'
  },
  inputArea: {
    padding: '16px',
    background: '#FFFFFF',
    borderTop: '1px solid #E5E7EB',
    display: 'flex',
    gap: '12px',
    alignItems: 'center'
  },
  typingIndicator: {
    padding: '0 20px 8px 20px',
    fontSize: '13px',
    color: '#9CA3AF',
    fontStyle: 'italic',
    background: '#F9FAFB'
  },
  input: {
    flex: 1,
    padding: '12px 16px',
    borderRadius: '24px',
    border: '1px solid #E5E7EB',
    outline: 'none',
    fontSize: '15px',
    fontFamily: 'inherit',
    background: '#F9FAFB',
    transition: 'border-color 0.2s'
  },
  sendBtn: {
    width: '44px',
    height: '44px',
    borderRadius: '50%',
    background: 'var(--color-primary)',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'transform 0.1s'
  }
};
