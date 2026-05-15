import React, { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import { Car, Home as HomeIcon, ImagePlus, X } from 'lucide-react'

export default function CreateAnuncio({ onClose, onSuccess }) {
  const { user } = useAuth()
  const [formData, setFormData] = useState({
    tipo: 'vehiculo',
    titulo: '',
    descripcion: '',
    precio: '',
    ubicacion: '',
    ciudad: 'Medellín'
  })
  const [fotos, setFotos] = useState([])
  const [caracteristicas, setCaracteristicas] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleFotoChange = async (e) => {
    const files = Array.from(e.target.files)
    if (files.length + fotos.length > 5) {
      setError('Máximo 5 fotos')
      return
    }

    const fotosBase64 = await Promise.all(
      files.map(file => new Promise((resolve) => {
        const reader = new FileReader()
        reader.onloadend = () => resolve(reader.result)
        reader.readAsDataURL(file)
      }))
    )
    setFotos(prev => [...prev, ...fotosBase64])
  }

  const removeFoto = (index) => {
    setFotos(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (!user) throw new Error('Usuario no identificado')
      if (fotos.length === 0) throw new Error('Debes subir al menos una foto')

      const { data: anuncio, error: anuncioError } = await supabase
        .from('anuncios')
        .insert({
          usuario_id: user.id,
          tipo: formData.tipo,
          titulo: formData.titulo,
          descripcion: formData.descripcion,
          precio: Number(formData.precio),
          ubicacion: formData.ubicacion,
          ciudad: formData.ciudad,
          fotos: fotos,
          estado: 'disponible'
        })
        .select().single()

      if (anuncioError) throw anuncioError

      const caracteristicasArray = Object.entries(caracteristicas)
        .filter(([, valor]) => valor)
        .map(([nombre]) => ({
          anuncio_id: anuncio.id,
          nombre: nombre,
          valor: true
        }))

      if (caracteristicasArray.length > 0) {
        const { error: cError } = await supabase.from('caracteristicas').insert(caracteristicasArray)
        if (cError) throw cError
      }

      onSuccess()
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const caracteristicasPorTipo = {
    vehiculo: ['Aire acondicionado', 'Radio/Multimedia', 'Bluetooth', 'Airbags', 'ABS'],
    inmueble: ['Cocina amueblada', 'WiFi incluido', 'Estacionamiento', 'Piscina', 'Ascensor']
  }

  return (
    <div style={styles.modal} onClick={onClose}>
      <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <h2 style={styles.modalTitle}>Crear Anuncio</h2>
          <button onClick={onClose} style={styles.closeBtn}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.group}>
            <div style={styles.roleContainer}>
              <div
                style={{ ...styles.roleCard, borderColor: formData.tipo === 'vehiculo' ? '#E67E6E' : '#E5E7EB' }}
                onClick={() => setFormData({ ...formData, tipo: 'vehiculo' })}
              >
                <Car size={24} color={formData.tipo === 'vehiculo' ? '#E67E6E' : '#6B7280'} />
                <span>Vehículo</span>
              </div>
              <div
                style={{ ...styles.roleCard, borderColor: formData.tipo === 'inmueble' ? '#E67E6E' : '#E5E7EB' }}
                onClick={() => setFormData({ ...formData, tipo: 'inmueble' })}
              >
                <HomeIcon size={24} color={formData.tipo === 'inmueble' ? '#E67E6E' : '#6B7280'} />
                <span>Inmueble</span>
              </div>
            </div>
          </div>

          {/* SECCIÓN DE FOTOS RESTAURADA */}
          <div style={styles.group}>
            <label style={styles.label}>Fotos ({fotos.length}/5)</label>
            <div style={styles.fotosPreview}>
              {fotos.map((foto, idx) => (
                <div key={idx} style={styles.fotoItem}>
                  <img src={foto} alt="Preview" style={styles.fotoImg} />
                  <button type="button" onClick={() => removeFoto(idx)} style={styles.btnRemove}><X size={12} /></button>
                </div>
              ))}
              {fotos.length < 5 && (
                <div style={styles.uploadPlaceholder}>
                  <input type="file" multiple accept="image/*" onChange={handleFotoChange} style={styles.fileInput} />
                  <ImagePlus size={24} color="#9CA3AF" />
                  <span style={styles.uploadText}>Añadir</span>
                </div>
              )}
            </div>
          </div>

          <div style={styles.row}>
            <div style={{ ...styles.group, flex: 2 }}>
              <label style={styles.label}>Título del anuncio</label>
              <input name="titulo" value={formData.titulo} onChange={handleInputChange} style={styles.input} required />
            </div>
            <div style={{ ...styles.group, flex: 1 }}>
              <label style={styles.label}>Precio ($)</label>
              <input type="number" name="precio" value={formData.precio} onChange={handleInputChange} style={styles.input} required />
            </div>
          </div>

          <div style={styles.group}>
            <label style={styles.label}>Descripción</label>
            <textarea name="descripcion" value={formData.descripcion} onChange={handleInputChange} style={styles.textarea} required />
          </div>

          <div style={styles.row}>
            <div style={{ ...styles.group, flex: 1 }}>
              <label style={styles.label}>Ciudad</label>
              <select name="ciudad" value={formData.ciudad} onChange={handleInputChange} style={styles.input}>
                <option value="Medellín">Medellín</option>
                <option value="Rionegro">Rionegro</option>
              </select>
            </div>
            <div style={{ ...styles.group, flex: 1 }}>
              <label style={styles.label}>Barrio</label>
              <input name="ubicacion" value={formData.ubicacion} onChange={handleInputChange} style={styles.input} required />
            </div>
          </div>

          <div style={styles.group}>
            <label style={styles.label}>Características</label>
            <div style={styles.characteristicsList}>
              {caracteristicasPorTipo[formData.tipo].map(caract => (
                <label key={caract} style={styles.checkboxWrapper}>
                  <input
                    type="checkbox"
                    checked={caracteristicas[caract] || false}
                    onChange={() => setCaracteristicas({ ...caracteristicas, [caract]: !caracteristicas[caract] })}
                  />
                  <span style={styles.checkboxText}>{caract}</span>
                </label>
              ))}
            </div>
          </div>

          {error && <p style={styles.error}>{error}</p>}

          <button type="submit" disabled={loading} style={styles.btnSubmit}>
            {loading ? 'Publicando...' : 'Publicar Anuncio'}
          </button>
        </form>
      </div>
    </div>
  )
}

const styles = {
  modal: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  modalContent: { background: '#FFF', borderRadius: '16px', width: '90%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto' },
  header: { padding: '16px 24px', borderBottom: '1px solid #EEE', display: 'flex', justifyContent: 'space-between' },
  modalTitle: { margin: 0, fontSize: '1.2rem', fontWeight: '700' },
  closeBtn: { background: 'none', border: 'none', cursor: 'pointer' },
  form: { padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' },
  row: { display: 'flex', gap: '12px' },
  group: { display: 'flex', flexDirection: 'column', gap: '4px' },
  label: { fontSize: '0.9rem', fontWeight: '600', color: '#374151' },
  roleContainer: { display: 'flex', gap: '10px' },
  roleCard: { flex: 1, border: '2px solid', borderRadius: '12px', padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.95rem', fontWeight: '600' },
  input: { padding: '10px', border: '1px solid #DDD', borderRadius: '8px', fontFamily: 'inherit', fontSize: '0.95rem' },
  textarea: { padding: '10px', border: '1px solid #DDD', borderRadius: '8px', fontFamily: 'inherit', fontSize: '0.95rem', minHeight: '80px', resize: 'none' },
  fotosPreview: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
  fotoItem: { position: 'relative', width: '70px', height: '70px', borderRadius: '8px', overflow: 'hidden' },
  fotoImg: { width: '100%', height: '100%', objectFit: 'cover' },
  btnRemove: { position: 'absolute', top: '2px', right: '2px', background: '#EF4444', color: 'white', border: 'none', borderRadius: '50%', width: '18px', height: '18px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  uploadPlaceholder: { width: '70px', height: '70px', border: '2px dashed #DDD', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', position: 'relative' },
  uploadText: { fontSize: '0.7rem', color: '#999', marginTop: '2px' },
  fileInput: { position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' },
  characteristicsList: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' },
  checkboxWrapper: { display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' },
  checkboxText: { fontSize: '0.85rem' },
  btnSubmit: { padding: '12px', background: '#E67E6E', color: 'white', border: 'none', borderRadius: '10px', fontWeight: '600', cursor: 'pointer', marginTop: '10px' },
  error: { color: '#EF4444', background: '#FEF2F2', padding: '10px', borderRadius: '8px', fontSize: '0.8rem' }
}