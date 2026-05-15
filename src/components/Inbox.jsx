import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth-context';
import Navbar from './Navbar';
import ChatWindow from './ChatWindow';
import { MessageSquare, ChevronRight, ArrowLeft } from 'lucide-react';

export default function Inbox() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedChat, setSelectedChat] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    loadConversations();
  }, [user, authLoading, navigate]);

  const loadConversations = async () => {
    try {
      setLoading(true);
      // Obtener todos los mensajes donde el usuario es emisor o receptor
      const { data: msgs, error } = await supabase
        .from('mensajes')
        .select(`
          id, created_at, contenido, emisor_id, receptor_id, anuncio_id,
          anuncios ( titulo )
        `)
        .or(`emisor_id.eq.${user.id},receptor_id.eq.${user.id}`)
        .order('created_at', { ascending: false });

      if (error) {
        // En caso de que la tabla 'mensajes' no exista aún o haya error de permisos
        console.error('Error fetching messages:', error);
        setConversations([]);
        return;
      }
      
      if (!msgs || msgs.length === 0) {
        setConversations([]);
        return;
      }

      // Agrupar los mensajes para sacar las conversaciones únicas
      // Una conversación se define por la combinación de anuncio_id y la otra persona
      const convMap = {};
      const otherUserIds = new Set();

      msgs.forEach(msg => {
        const otherUserId = msg.emisor_id === user.id ? msg.receptor_id : msg.emisor_id;
        const key = `${msg.anuncio_id}_${otherUserId}`;
        
        if (!convMap[key]) {
          convMap[key] = {
            anuncioId: msg.anuncio_id,
            tituloAnuncio: msg.anuncios?.titulo || 'Anuncio Eliminado',
            otherUserId,
            lastMessage: msg.contenido,
            lastDate: new Date(msg.created_at)
          };
          otherUserIds.add(otherUserId);
        }
      });

      // Obtener los nombres reales de los usuarios con los que hablo
      let usersMap = {};
      if (otherUserIds.size > 0) {
        const { data: usersData } = await supabase
          .from('usuarios')
          .select('id, nombre')
          .in('id', Array.from(otherUserIds));
          
        if (usersData) {
          usersData.forEach(u => {
            usersMap[u.id] = u.nombre;
          });
        }
      }

      const convList = Object.values(convMap).map(c => ({
        ...c,
        otherUserName: usersMap[c.otherUserId] || 'Usuario'
      }));

      setConversations(convList);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || loading) return <div style={styles.loading}>Cargando mensajes...</div>;

  return (
    <>
      <Navbar />
      <div style={styles.container}>
        <div className="card" style={styles.inboxCard}>
          
          {selectedChat ? (
            <div style={styles.chatContainer}>
              <div style={styles.chatHeader}>
                <button onClick={() => setSelectedChat(null)} style={styles.backBtn}>
                  <ArrowLeft size={20} /> Volver
                </button>
                <div style={styles.chatTitleInfo}>
                  <h3 style={styles.chatUserName}>{selectedChat.otherUserName}</h3>
                  <p style={styles.chatAdTitle}>{selectedChat.tituloAnuncio}</p>
                </div>
              </div>
              <div style={styles.chatWindowWrapper}>
                <ChatWindow 
                  anuncioId={selectedChat.anuncioId} 
                  receptorId={selectedChat.otherUserId} 
                />
              </div>
            </div>
          ) : (
            <div style={styles.listContainer}>
              <div style={styles.header}>
                <MessageSquare size={28} color="var(--color-primary)" />
                <h2 style={styles.title}>Bandeja de Entrada</h2>
              </div>
              
              <div style={styles.list}>
                {conversations.length === 0 ? (
                  <div style={styles.empty}>
                    <MessageSquare size={48} color="#D1D5DB" style={{ marginBottom: '16px' }} />
                    <p style={{ margin: 0 }}>No tienes conversaciones activas aún.</p>
                  </div>
                ) : (
                  conversations.map((conv, idx) => (
                    <div 
                      key={idx} 
                      style={styles.convItem}
                      onClick={() => setSelectedChat(conv)}
                    >
                      <div style={styles.avatar}>
                        {conv.otherUserName.charAt(0).toUpperCase()}
                      </div>
                      <div style={styles.convInfo}>
                        <div style={styles.convHeaderRow}>
                          <h4 style={styles.convName}>{conv.otherUserName}</h4>
                          <span style={styles.convDate}>
                            {conv.lastDate.toLocaleDateString()}
                          </span>
                        </div>
                        <p style={styles.convAdTitle}>{conv.tituloAnuncio}</p>
                        <p style={styles.convLastMsg}>{conv.lastMessage}</p>
                      </div>
                      <ChevronRight size={24} color="#D1D5DB" />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

        </div>
      </div>
    </>
  );
}

const styles = {
  container: {
    maxWidth: '1000px',
    margin: '0 auto',
    padding: '32px 20px',
    height: 'calc(100vh - 80px)', // Ajuste para que ocupe el alto disponible bajo el Navbar
    display: 'flex',
    flexDirection: 'column'
  },
  loading: {
    textAlign: 'center',
    padding: '60px',
    fontSize: '18px',
    color: 'var(--color-text-muted)',
    fontWeight: '500'
  },
  inboxCard: {
    flex: 1,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden', // Para que el ChatWindow respete los bordes
    height: '100%'
  },
  listContainer: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '24px',
    borderBottom: '1px solid #E5E7EB',
    background: '#FFFFFF'
  },
  title: {
    margin: 0,
    fontSize: '22px',
    fontWeight: '700',
    color: 'var(--color-text-main)'
  },
  list: {
    flex: 1,
    overflowY: 'auto',
    background: '#FFFFFF'
  },
  empty: {
    padding: '60px 20px',
    textAlign: 'center',
    color: 'var(--color-text-muted)',
    fontSize: '16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center'
  },
  convItem: {
    display: 'flex',
    alignItems: 'center',
    padding: '20px 24px',
    borderBottom: '1px solid #F3F4F6',
    cursor: 'pointer',
    transition: 'background 0.2s ease'
  },
  avatar: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    background: 'var(--color-accent)',
    color: 'var(--color-primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '18px',
    fontWeight: '700',
    marginRight: '16px',
    flexShrink: 0
  },
  convInfo: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0, // Para que funcione el truncamiento de texto
    paddingRight: '16px'
  },
  convHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: '4px'
  },
  convName: {
    margin: 0,
    fontSize: '16px',
    fontWeight: '600',
    color: 'var(--color-text-main)'
  },
  convDate: {
    fontSize: '12px',
    color: 'var(--color-text-muted)'
  },
  convAdTitle: {
    margin: '0 0 4px 0',
    fontSize: '13px',
    fontWeight: '500',
    color: 'var(--color-primary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  convLastMsg: {
    margin: 0,
    fontSize: '14px',
    color: 'var(--color-text-muted)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  },
  chatContainer: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    background: '#FFFFFF'
  },
  chatHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
    padding: '16px 24px',
    borderBottom: '1px solid #E5E7EB',
    background: '#FFFFFF'
  },
  backBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    background: 'none',
    border: 'none',
    color: 'var(--color-text-muted)',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer',
    padding: '8px 0',
    transition: 'color 0.2s'
  },
  chatTitleInfo: {
    display: 'flex',
    flexDirection: 'column'
  },
  chatUserName: {
    margin: 0,
    fontSize: '18px',
    fontWeight: '700',
    color: 'var(--color-text-main)'
  },
  chatAdTitle: {
    margin: '2px 0 0 0',
    fontSize: '13px',
    fontWeight: '500',
    color: 'var(--color-primary)'
  },
  chatWindowWrapper: {
    flex: 1,
    overflow: 'hidden'
  }
};
