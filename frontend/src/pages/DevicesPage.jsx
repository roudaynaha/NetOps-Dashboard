import { useState, useEffect } from 'react'
import { deviceService } from '../services/api'
import toast from 'react-hot-toast'
import {
  Plus, Search, Edit2, Trash2, Wifi, WifiOff,
  HelpCircle, MapPin, Globe, Building2, RefreshCw,
  Router, Server, Shield, Cpu, Radio, X, Save, Info
} from 'lucide-react'

const DEVICE_TYPES = [
  { value: 'router', label: 'Routeur', icon: Router },
  { value: 'switch', label: 'Commutateur', icon: Cpu },
  { value: 'firewall', label: 'Pare-feu', icon: Shield },
  { value: 'server', label: 'Serveur', icon: Server },
  { value: 'access_point', label: 'Point d\'accès', icon: Radio },
  { value: 'other', label: 'Autre', icon: Server },
]

function StatusBadge({ status }) {
  if (status === 'up') return (
    <span className="badge-up"><div className="status-dot-up" />UP</span>
  )
  if (status === 'down') return (
    <span className="badge-down"><div className="status-dot-down" />DOWN</span>
  )
  return <span className="badge-unknown"><div className="status-dot-unknown" />Inconnu</span>
}

function DeviceTypeIcon({ type }) {
  const found = DEVICE_TYPES.find(t => t.value === type)
  const Icon = found?.icon || Server
  return <Icon className="w-5 h-5 text-primary-400" />
}

function DeviceModal({ device, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: device?.name || '',
    ip_address: device?.ip_address || '',
    device_type: device?.device_type || 'other',
    location: device?.location || '',
    description: device?.description || '',
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (device) {
        await deviceService.update(device.id, form)
        toast.success('Équipement modifié avec succès')
      } else {
        await deviceService.create(form)
        toast.success('Équipement ajouté avec succès')
      }
      onSaved()
      onClose()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Erreur lors de la sauvegarde')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="glass-card w-full max-w-lg p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-white">
            {device ? 'Modifier l\'équipement' : 'Ajouter un équipement'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Nom *</label>
              <input
                id="device-name"
                type="text"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="input-field"
                placeholder="Router-Core-01"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Adresse IP *</label>
              <input
                id="device-ip"
                type="text"
                value={form.ip_address}
                onChange={e => setForm({ ...form, ip_address: e.target.value })}
                className="input-field"
                placeholder="192.168.1.1"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Type</label>
              <select
                id="device-type"
                value={form.device_type}
                onChange={e => setForm({ ...form, device_type: e.target.value })}
                className="input-field"
              >
                {DEVICE_TYPES.map(t => (
                  <option key={t.value} value={t.value} style={{ background: '#1a1a2e' }}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Localisation</label>
              <input
                id="device-location"
                type="text"
                value={form.location}
                onChange={e => setForm({ ...form, location: e.target.value })}
                className="input-field"
                placeholder="Salle serveur A"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Description</label>
            <textarea
              id="device-description"
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              className="input-field resize-none"
              rows={3}
              placeholder="Description optionnelle..."
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 btn-ghost justify-center border border-white/10">
              Annuler
            </button>
            <button
              id="save-device-btn"
              type="submit"
              disabled={loading}
              className="flex-1 btn-primary justify-center disabled:opacity-50"
            >
              {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
              {device ? 'Modifier' : 'Ajouter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function IpInfoModal({ device, onClose }) {
  const [info, setInfo] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    deviceService.ipInfo(device.id)
      .then(res => setInfo(res.data))
      .catch(() => toast.error('Impossible de récupérer les infos IP'))
      .finally(() => setLoading(false))
  }, [device.id])

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="glass-card w-full max-w-md p-6 animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-primary-400" />
            Infos IP — {device.name}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : info && !info.message ? (
          <div className="space-y-3">
            {[
              { label: 'Pays', value: info.country, icon: Globe },
              { label: 'Ville', value: info.city, icon: MapPin },
              { label: 'Région', value: info.region, icon: MapPin },
              { label: 'Fournisseur (ISP)', value: info.isp, icon: Building2 },
              { label: 'Organisation', value: info.org, icon: Building2 },
              { label: 'Coordonnées', value: info.latitude ? `${info.latitude}, ${info.longitude}` : null, icon: MapPin },
              { label: 'Fuseau horaire', value: info.timezone, icon: Info },
            ].filter(row => row.value).map(({ label, value, icon: Icon }) => (
              <div key={label} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                <Icon className="w-4 h-4 text-primary-400 flex-shrink-0" />
                <div>
                  <p className="text-xs text-slate-400">{label}</p>
                  <p className="text-sm text-white font-medium">{value}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-400 text-center py-8">
            {info?.message || 'Aucune information disponible'}
          </p>
        )}
        <button onClick={onClose} className="w-full btn-ghost justify-center mt-4 border border-white/10">
          Fermer
        </button>
      </div>
    </div>
  )
}

export default function DevicesPage() {
  const [devices, setDevices] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editDevice, setEditDevice] = useState(null)
  const [ipInfoDevice, setIpInfoDevice] = useState(null)
  const [pingingId, setPingingId] = useState(null)

  const fetchDevices = async () => {
    try {
      const res = await deviceService.list({ search, device_type: typeFilter, status: statusFilter })
      setDevices(res.data)
    } catch {
      toast.error('Erreur lors du chargement')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDevices()
  }, [search, typeFilter, statusFilter])

  const handlePing = async (id) => {
    setPingingId(id)
    try {
      const res = await deviceService.ping(id)
      const status = res.data.status
      if (status === 'up') {
        toast.success(`${res.data.device_name}: UP (${res.data.response_time?.toFixed(0)}ms)`)
      } else {
        toast.error(`${res.data.device_name}: DOWN`)
      }
      fetchDevices()
    } catch {
      toast.error('Erreur lors du ping')
    } finally {
      setPingingId(null)
    }
  }

  const handleDelete = async (device) => {
    if (!confirm(`Supprimer "${device.name}" ?`)) return
    try {
      await deviceService.delete(device.id)
      toast.success('Équipement supprimé')
      fetchDevices()
    } catch {
      toast.error('Erreur lors de la suppression')
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Équipements réseau</h1>
          <p className="text-slate-400 text-sm mt-1">{devices.length} équipement(s) dans l'inventaire</p>
        </div>
        <button id="add-device-btn" onClick={() => { setEditDevice(null); setShowModal(true) }} className="btn-primary">
          <Plus className="w-4 h-4" />
          Ajouter
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            id="search-devices"
            type="text"
            placeholder="Rechercher par nom, IP, localisation..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-10 py-2"
          />
        </div>
        <select
          id="filter-type"
          value={typeFilter}
          onChange={e => setTypeFilter(e.target.value)}
          className="input-field py-2 sm:w-48"
        >
          <option value="">Tous les types</option>
          {DEVICE_TYPES.map(t => <option key={t.value} value={t.value} style={{ background: '#1a1a2e' }}>{t.label}</option>)}
        </select>
        <select
          id="filter-status"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="input-field py-2 sm:w-40"
        >
          <option value="">Tous les statuts</option>
          <option value="up" style={{ background: '#1a1a2e' }}>UP</option>
          <option value="down" style={{ background: '#1a1a2e' }}>DOWN</option>
          <option value="unknown" style={{ background: '#1a1a2e' }}>Inconnu</option>
        </select>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : devices.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            <Server className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">Aucun équipement trouvé</p>
            <p className="text-sm mt-1">Ajoutez votre premier équipement réseau</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5 text-left">
                  <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Équipement</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Adresse IP</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Localisation</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Pays/ISP</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Statut</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {devices.map(device => (
                  <tr key={device.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary-600/20 flex items-center justify-center">
                          <DeviceTypeIcon type={device.device_type} />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">{device.name}</p>
                          {device.description && (
                            <p className="text-xs text-slate-500 truncate max-w-[200px]">{device.description}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <code className="text-sm text-primary-300 bg-primary-900/30 px-2 py-1 rounded">
                        {device.ip_address}
                      </code>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-slate-300">
                        {DEVICE_TYPES.find(t => t.value === device.device_type)?.label || device.device_type}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {device.location ? (
                        <div className="flex items-center gap-1.5 text-sm text-slate-300">
                          <MapPin className="w-3.5 h-3.5 text-slate-500" />
                          {device.location}
                        </div>
                      ) : <span className="text-slate-600">—</span>}
                    </td>
                    <td className="px-6 py-4">
                      {device.country ? (
                        <div>
                          <p className="text-sm text-slate-300">{device.country}{device.city ? `, ${device.city}` : ''}</p>
                          {device.isp && <p className="text-xs text-slate-500 truncate max-w-[150px]">{device.isp}</p>}
                        </div>
                      ) : <span className="text-slate-600">—</span>}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={device.status} />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handlePing(device.id)}
                          disabled={pingingId === device.id}
                          className="p-2 rounded-lg text-slate-400 hover:text-primary-400 hover:bg-primary-400/10 transition-all"
                          title="Ping"
                        >
                          {pingingId === device.id
                            ? <div className="w-4 h-4 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />
                            : <RefreshCw className="w-4 h-4" />
                          }
                        </button>
                        <button
                          onClick={() => setIpInfoDevice(device)}
                          className="p-2 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-400/10 transition-all"
                          title="Infos IP"
                        >
                          <Globe className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => { setEditDevice(device); setShowModal(true) }}
                          className="p-2 rounded-lg text-slate-400 hover:text-yellow-400 hover:bg-yellow-400/10 transition-all"
                          title="Modifier"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(device)}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-400/10 transition-all"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <DeviceModal
          device={editDevice}
          onClose={() => setShowModal(false)}
          onSaved={fetchDevices}
        />
      )}
      {ipInfoDevice && (
        <IpInfoModal device={ipInfoDevice} onClose={() => setIpInfoDevice(null)} />
      )}
    </div>
  )
}
