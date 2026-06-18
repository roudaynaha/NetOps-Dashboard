import { useState, useEffect } from 'react'
import { dashboardService, monitoringService } from '../services/api'
import toast from 'react-hot-toast'
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Legend, LineChart, Line, CartesianGrid
} from 'recharts'
import {
  Server, Wifi, WifiOff, HelpCircle, Activity,
  RefreshCw, AlertTriangle, CheckCircle, Clock
} from 'lucide-react'

const COLORS = ['#0ea5e9', '#34d399', '#f87171', '#a78bfa', '#fb923c', '#f472b6']

const DEVICE_TYPE_LABELS = {
  router: 'Routeur', switch: 'Commutateur', firewall: 'Pare-feu',
  server: 'Serveur', access_point: 'Point d\'accès', other: 'Autre'
}

function StatCard({ icon: Icon, label, value, color, subtitle }) {
  return (
    <div className={`stat-card border ${color}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-400 font-medium">{label}</p>
          <p className="text-4xl font-bold mt-1 text-white">{value}</p>
          {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${color.replace('border-', 'bg-').replace('/30', '/20')}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [chartData, setChartData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [checking, setChecking] = useState(false)

  const fetchData = async () => {
    try {
      const [statsRes, chartRes] = await Promise.all([
        dashboardService.stats(),
        dashboardService.chartData(24)
      ])
      setStats(statsRes.data)
      setChartData(chartRes.data)
    } catch (err) {
      toast.error('Erreur de chargement des statistiques')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30000) // refresh toutes les 30s
    return () => clearInterval(interval)
  }, [])

  const handleCheckAll = async () => {
    setChecking(true)
    try {
      const res = await monitoringService.checkAll()
      toast.success(res.data.message)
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

  // Données pour le camembert par type
  const pieData = stats ? Object.entries(stats.devices_by_type || {}).map(([key, val]) => ({
    name: DEVICE_TYPE_LABELS[key] || key,
    value: val
  })) : []

  // Données pour le graphique status
  const statusData = stats ? [
    { name: 'Actifs', value: stats.devices_up, fill: '#34d399' },
    { name: 'Inactifs', value: stats.devices_down, fill: '#f87171' },
    { name: 'Inconnus', value: stats.devices_unknown, fill: '#94a3b8' },
  ] : []

  // Chart historique
  const lineData = chartData ? chartData.labels.map((label, i) => ({
    time: label.split(' ')[1] || label,
    up: chartData.up_series[i] || 0,
    down: chartData.down_series[i] || 0,
  })) : []

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Tableau de bord</h1>
          <p className="text-slate-400 text-sm mt-1">Vue d'ensemble du réseau</p>
        </div>
        <button
          id="check-all-btn"
          onClick={handleCheckAll}
          disabled={checking}
          className="btn-primary"
        >
          <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
          {checking ? 'Vérification...' : 'Vérifier tout'}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Server}
          label="Total équipements"
          value={stats?.total_devices || 0}
          color="border-primary-500/30"
          subtitle="dans l'inventaire"
        />
        <StatCard
          icon={CheckCircle}
          label="Actifs (UP)"
          value={stats?.devices_up || 0}
          color="border-emerald-500/30"
          subtitle={`${stats?.uptime_percentage || 0}% disponibilité`}
        />
        <StatCard
          icon={AlertTriangle}
          label="Inactifs (DOWN)"
          value={stats?.devices_down || 0}
          color="border-red-500/30"
          subtitle="requièrent attention"
        />
        <StatCard
          icon={Clock}
          label="Vérifications aujourd'hui"
          value={stats?.total_checks_today || 0}
          color="border-violet-500/30"
          subtitle="contrôles effectués"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Pie chart - par type */}
        <div className="glass-card p-6">
          <h3 className="text-base font-semibold text-white mb-4">Répartition par type</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(14,165,233,0.2)', borderRadius: '8px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                />
                <Legend formatter={(v) => <span style={{ color: '#94a3b8', fontSize: '12px' }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-slate-500">
              Aucun équipement
            </div>
          )}
        </div>

        {/* Bar chart - statuts */}
        <div className="glass-card p-6">
          <h3 className="text-base font-semibold text-white mb-4">Statuts réseau</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={statusData} barSize={40}>
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(14,165,233,0.2)', borderRadius: '8px' }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {statusData.map((entry, index) => (
                  <Cell key={index} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Line chart - historique */}
        <div className="glass-card p-6">
          <h3 className="text-base font-semibold text-white mb-4">Historique 24h</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={lineData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="time" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(14,165,233,0.2)', borderRadius: '8px' }}
              />
              <Legend formatter={(v) => <span style={{ color: '#94a3b8', fontSize: '12px' }}>{v === 'up' ? 'Actifs' : 'Inactifs'}</span>} />
              <Line type="monotone" dataKey="up" stroke="#34d399" strokeWidth={2} dot={false} name="up" />
              <Line type="monotone" dataKey="down" stroke="#f87171" strokeWidth={2} dot={false} name="down" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Alertes récentes */}
      {stats?.recent_alerts?.length > 0 && (
        <div className="glass-card p-6">
          <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-400" />
            Alertes récentes
          </h3>
          <div className="space-y-3">
            {stats.recent_alerts.map((alert, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="status-dot-down" />
                  <div>
                    <p className="text-sm font-medium text-white">{alert.device_name}</p>
                    <p className="text-xs text-slate-400">{alert.ip_address}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-500">{new Date(alert.checked_at).toLocaleTimeString('fr-FR')}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
