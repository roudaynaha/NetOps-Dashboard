import { useState, useEffect } from 'react'
import { monitoringService } from '../services/api'
import toast from 'react-hot-toast'
import { RefreshCw, Activity, CheckCircle, XCircle, Clock, Zap } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

function StatusBadge({ status }) {
  if (status === 'up') return <span className="badge-up"><div className="status-dot-up" />UP</span>
  if (status === 'down') return <span className="badge-down"><div className="status-dot-down" />DOWN</span>
  return <span className="badge-unknown"><div className="status-dot-unknown" />Inconnu</span>
}

export default function MonitoringPage() {
  const [status, setStatus] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [checking, setChecking] = useState(false)

  const fetchData = async () => {
    try {
      const [statusRes, alertsRes, historyRes] = await Promise.all([
        monitoringService.status(),
        monitoringService.alerts(20),
        monitoringService.history(24)
      ])
      setStatus(statusRes.data)
      setAlerts(alertsRes.data)
      setHistory(historyRes.data)
    } catch {
      toast.error('Erreur de chargement')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 15000)
    return () => clearInterval(interval)
  }, [])

  const handleCheckAll = async () => {
    setChecking(true)
    try {
      const res = await monitoringService.checkAll()
      toast.success(res.data.message)
      // Show individual results
      res.data.results?.forEach(r => {
        if (r.status === 'down') {
          toast.error(`${r.device_name}: DOWN`, { duration: 3000 })
        }
      })
      await fetchData()
    } catch {
      toast.error('Erreur lors de la vérification')
    } finally {
      setChecking(false)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const uptimePct = status?.uptime_percentage || 0
  const uptimeColor = uptimePct >= 90 ? 'text-emerald-400' : uptimePct >= 70 ? 'text-yellow-400' : 'text-red-400'

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Monitoring réseau</h1>
          <p className="text-slate-400 text-sm mt-1">Surveillance en temps réel</p>
        </div>
        <button
          id="check-all-monitoring-btn"
          onClick={handleCheckAll}
          disabled={checking}
          className="btn-primary"
        >
          <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
          {checking ? 'Vérification...' : 'Tout vérifier'}
        </button>
      </div>

      {/* Status overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card border-primary-500/30 text-center">
          <p className="text-sm text-slate-400">Total</p>
          <p className="text-4xl font-bold text-white mt-1">{status?.total || 0}</p>
          <p className="text-xs text-slate-500 mt-1">équipements</p>
        </div>
        <div className="stat-card border-emerald-500/30 text-center">
          <div className="flex justify-center mb-1">
            <CheckCircle className="w-5 h-5 text-emerald-400" />
          </div>
          <p className="text-4xl font-bold text-emerald-400">{status?.up || 0}</p>
          <p className="text-xs text-slate-500 mt-1">en ligne</p>
        </div>
        <div className="stat-card border-red-500/30 text-center">
          <div className="flex justify-center mb-1">
            <XCircle className="w-5 h-5 text-red-400" />
          </div>
          <p className="text-4xl font-bold text-red-400">{status?.down || 0}</p>
          <p className="text-xs text-slate-500 mt-1">hors ligne</p>
        </div>
        <div className="stat-card border-violet-500/30 text-center">
          <div className="flex justify-center mb-1">
            <Zap className="w-5 h-5 text-violet-400" />
          </div>
          <p className={`text-4xl font-bold ${uptimeColor}`}>{uptimePct}%</p>
          <p className="text-xs text-slate-500 mt-1">disponibilité</p>
        </div>
      </div>

      {/* Uptime bar */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary-400" />
            Taux de disponibilité global
          </h3>
          <span className={`text-2xl font-bold ${uptimeColor}`}>{uptimePct}%</span>
        </div>
        <div className="h-4 bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-1000"
            style={{
              width: `${uptimePct}%`,
              background: uptimePct >= 90
                ? 'linear-gradient(90deg, #34d399, #10b981)'
                : uptimePct >= 70
                ? 'linear-gradient(90deg, #fbbf24, #f59e0b)'
                : 'linear-gradient(90deg, #f87171, #ef4444)'
            }}
          />
        </div>
        <div className="flex justify-between mt-2 text-xs text-slate-500">
          <span>0%</span>
          <span>Objectif: 99.9%</span>
          <span>100%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Alertes DOWN */}
        <div className="glass-card p-6">
          <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <XCircle className="w-5 h-5 text-red-400" />
            Équipements DOWN
          </h3>
          {alerts.length === 0 ? (
            <div className="text-center py-8 text-emerald-400">
              <CheckCircle className="w-10 h-10 mx-auto mb-2 opacity-70" />
              <p className="text-sm font-medium">Tous les équipements sont en ligne !</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {alerts.map((alert, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="status-dot-down" />
                    <div>
                      <p className="text-sm font-medium text-white">{alert.device_name}</p>
                      <code className="text-xs text-slate-400">{alert.ip_address}</code>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">
                      {format(new Date(alert.checked_at), 'HH:mm', { locale: fr })}
                    </p>
                    {alert.error_message && (
                      <p className="text-xs text-red-400">{alert.error_message}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Historique récent */}
        <div className="glass-card p-6">
          <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary-400" />
            Historique récent
          </h3>
          {history.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Activity className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">Aucun enregistrement</p>
              <p className="text-xs mt-1">Lancez une vérification pour commencer</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {history.slice(0, 20).map((record, i) => (
                <div key={i} className="flex items-center justify-between p-2.5 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={record.status} />
                    <span className="text-xs text-slate-400">Device #{record.device_id}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    {record.response_time && (
                      <span className="text-xs text-primary-400 font-mono">{record.response_time.toFixed(0)}ms</span>
                    )}
                    <span className="text-xs text-slate-500">
                      {format(new Date(record.checked_at), 'HH:mm:ss', { locale: fr })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
