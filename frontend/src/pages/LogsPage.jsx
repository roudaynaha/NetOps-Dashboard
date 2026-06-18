import { useState, useEffect } from 'react'
import { dashboardService } from '../services/api'
import toast from 'react-hot-toast'
import { FileText, RefreshCw, User, Server, Activity, LogIn, LogOut, Plus, Edit2, Trash2, Wifi } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

const ACTION_CONFIG = {
  LOGIN: { icon: LogIn, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  LOGOUT: { icon: LogOut, color: 'text-slate-400', bg: 'bg-slate-400/10' },
  REGISTER: { icon: User, color: 'text-primary-400', bg: 'bg-primary-400/10' },
  CREATE_DEVICE: { icon: Plus, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
  UPDATE_DEVICE: { icon: Edit2, color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
  DELETE_DEVICE: { icon: Trash2, color: 'text-red-400', bg: 'bg-red-400/10' },
  PING_DEVICE: { icon: Wifi, color: 'text-primary-400', bg: 'bg-primary-400/10' },
}

function getActionConfig(action) {
  return ACTION_CONFIG[action] || { icon: Activity, color: 'text-slate-400', bg: 'bg-slate-400/10' }
}

export default function LogsPage() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [limit, setLimit] = useState(50)

  const fetchLogs = async () => {
    try {
      const res = await dashboardService.logs(limit)
      setLogs(res.data)
    } catch {
      toast.error('Erreur lors du chargement des journaux')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs()
  }, [limit])

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Journaux d'activité</h1>
          <p className="text-slate-400 text-sm mt-1">{logs.length} enregistrement(s)</p>
        </div>
        <div className="flex gap-3">
          <select
            value={limit}
            onChange={e => setLimit(Number(e.target.value))}
            className="input-field py-2 w-36"
          >
            {[25, 50, 100, 200].map(v => (
              <option key={v} value={v} style={{ background: '#1a1a2e' }}>
                {v} entrées
              </option>
            ))}
          </select>
          <button onClick={fetchLogs} className="btn-primary">
            <RefreshCw className="w-4 h-4" />
            Actualiser
          </button>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-16 text-slate-500">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">Aucun journal</p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {logs.map((log) => {
              const config = getActionConfig(log.action)
              const Icon = config.icon
              return (
                <div key={log.id} className="flex items-center gap-4 px-6 py-4 hover:bg-white/5 transition-colors">
                  <div className={`w-9 h-9 rounded-xl ${config.bg} flex items-center justify-center flex-shrink-0`}>
                    <Icon className={`w-4 h-4 ${config.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-semibold ${config.color} uppercase tracking-wider`}>
                        {log.action.replace(/_/g, ' ')}
                      </span>
                      {log.resource_type && (
                        <span className="text-xs text-slate-600">• {log.resource_type}</span>
                      )}
                    </div>
                    <p className="text-sm text-slate-300 mt-0.5 truncate">{log.description}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs text-slate-400">
                      {format(new Date(log.created_at), 'dd MMM yyyy', { locale: fr })}
                    </p>
                    <p className="text-xs text-slate-500">
                      {format(new Date(log.created_at), 'HH:mm:ss')}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
