import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { 
  Shield, 
  AlertTriangle, 
  Server, 
  Activity, 
  ChevronRight,
  Clock,
  Target,
  Zap,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Plus
} from 'lucide-react'
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts'
import { dashboardApi, scansApi, findingsApi } from '../api/client'
import clsx from 'clsx'

const SEVERITY_COLORS = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#22c55e',
  info: '#64748b'
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const response = await dashboardApi.getStats()
      return response.data
    },
    // Use mock data for demo
    placeholderData: {
      total_assets: 247,
      active_assets: 231,
      total_vulnerabilities: 1847,
      open_findings: 342,
      critical_findings: 12,
      high_findings: 47,
      medium_findings: 156,
      low_findings: 127,
      scans_last_7_days: 8,
      findings_resolved_last_7_days: 23
    }
  })
  
  const { data: recentScans } = useQuery({
    queryKey: ['recent-scans'],
    queryFn: async () => {
      const response = await scansApi.list({ limit: '5' })
      return response.data
    },
    placeholderData: [
      { id: '1', name: 'Production Network Scan', status: 'completed', hosts_discovered: 45, vulnerabilities_found: 23, created_at: new Date().toISOString() },
      { id: '2', name: 'DMZ Assessment', status: 'running', progress: 67, hosts_discovered: 12, created_at: new Date().toISOString() },
      { id: '3', name: 'Database Servers', status: 'completed', hosts_discovered: 8, vulnerabilities_found: 7, created_at: new Date().toISOString() },
    ]
  })
  
  const { data: recentFindings } = useQuery({
    queryKey: ['recent-findings'],
    queryFn: async () => {
      const response = await findingsApi.list({ limit: '5' })
      return response.data
    },
    placeholderData: [
      { id: '1', title: 'CVE-2024-1234 - OpenSSH RCE', severity: 'critical', asset_ip: '192.168.1.45', first_found: new Date().toISOString() },
      { id: '2', title: 'CVE-2024-5678 - Apache DoS', severity: 'high', asset_ip: '192.168.1.102', first_found: new Date().toISOString() },
      { id: '3', title: 'CVE-2024-9012 - nginx Info Leak', severity: 'medium', asset_ip: '192.168.1.88', first_found: new Date().toISOString() },
      { id: '4', title: 'CVE-2024-3456 - MySQL Auth Bypass', severity: 'high', asset_ip: '192.168.1.200', first_found: new Date().toISOString() },
      { id: '5', title: 'CVE-2024-7890 - Redis Cache Poison', severity: 'medium', asset_ip: '192.168.1.77', first_found: new Date().toISOString() },
    ]
  })
  
  // Mock trend data
  const trendData = [
    { date: 'Mon', critical: 14, high: 52, medium: 145, low: 120 },
    { date: 'Tue', critical: 13, high: 48, medium: 152, low: 118 },
    { date: 'Wed', critical: 15, high: 51, medium: 148, low: 125 },
    { date: 'Thu', critical: 12, high: 49, medium: 155, low: 122 },
    { date: 'Fri', critical: 11, high: 46, medium: 158, low: 128 },
    { date: 'Sat', critical: 12, high: 47, medium: 156, low: 127 },
    { date: 'Sun', critical: 12, high: 47, medium: 156, low: 127 },
  ]
  
  const pieData = stats ? [
    { name: 'Critical', value: stats.critical_findings, color: SEVERITY_COLORS.critical },
    { name: 'High', value: stats.high_findings, color: SEVERITY_COLORS.high },
    { name: 'Medium', value: stats.medium_findings, color: SEVERITY_COLORS.medium },
    { name: 'Low', value: stats.low_findings, color: SEVERITY_COLORS.low },
  ] : []
  
  const riskScore = 67 // Would be calculated from stats
  
  if (statsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
      </div>
    )
  }
  
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">Security posture overview</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-secondary flex items-center gap-2">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <Link to="/scans" className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            New Scan
          </Link>
        </div>
      </div>
      
      {/* Risk Score Banner */}
      <div className="card p-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(16,185,129,0.1),transparent_50%)]" />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-400 font-mono mb-1">OVERALL RISK SCORE</p>
            <div className="flex items-baseline gap-3">
              <span className={clsx(
                "text-5xl font-bold font-mono tracking-tighter",
                riskScore >= 75 ? "text-red-500" :
                riskScore >= 50 ? "text-amber-500" :
                riskScore >= 25 ? "text-yellow-500" : "text-green-500"
              )}>
                {riskScore}
              </span>
              <span className="text-slate-500 text-sm">/100</span>
            </div>
            <p className="text-sm text-slate-400 mt-2">
              <span className="text-amber-500 font-medium">Moderate Risk</span> — {stats?.critical_findings} critical issues require immediate attention
            </p>
          </div>
          
          <div className="hidden md:flex items-center gap-8">
            <StatBlock 
              value={stats?.open_findings || 0} 
              label="OPEN FINDINGS" 
              trend={-5}
            />
            <div className="w-px h-12 bg-slate-700/50" />
            <StatBlock 
              value={stats?.active_assets || 0} 
              label="ACTIVE ASSETS" 
              trend={3}
            />
            <div className="w-px h-12 bg-slate-700/50" />
            <StatBlock 
              value={stats?.scans_last_7_days || 0} 
              label="SCANS (7D)" 
            />
          </div>
        </div>
      </div>
      
      {/* Severity Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <SeverityCard 
          label="Critical" 
          value={stats?.critical_findings || 0} 
          color="red"
          icon={AlertTriangle}
        />
        <SeverityCard 
          label="High" 
          value={stats?.high_findings || 0} 
          color="orange"
          icon={Zap}
        />
        <SeverityCard 
          label="Medium" 
          value={stats?.medium_findings || 0} 
          color="yellow"
          icon={Target}
        />
        <SeverityCard 
          label="Low" 
          value={stats?.low_findings || 0} 
          color="green"
          icon={Activity}
        />
      </div>
      
      {/* Charts Row */}
      <div className="grid md:grid-cols-3 gap-6">
        {/* Trend Chart */}
        <div className="md:col-span-2 card p-6">
          <h3 className="text-sm font-mono text-slate-400 mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4" />
            VULNERABILITY TREND (7 DAYS)
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="criticalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={SEVERITY_COLORS.critical} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={SEVERITY_COLORS.critical} stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="highGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={SEVERITY_COLORS.high} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={SEVERITY_COLORS.high} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px'
                }}
              />
              <Area type="monotone" dataKey="critical" stroke={SEVERITY_COLORS.critical} fill="url(#criticalGrad)" strokeWidth={2} />
              <Area type="monotone" dataKey="high" stroke={SEVERITY_COLORS.high} fill="url(#highGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        
        {/* Severity Distribution */}
        <div className="card p-6">
          <h3 className="text-sm font-mono text-slate-400 mb-4 flex items-center gap-2">
            <Target className="w-4 h-4" />
            SEVERITY DISTRIBUTION
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 mt-2">
            {pieData.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-xs text-slate-500">{item.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Tables Row */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Recent Findings */}
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800/50 flex items-center justify-between">
            <h3 className="text-sm font-mono text-slate-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              RECENT FINDINGS
            </h3>
            <Link to="/findings" className="text-xs text-emerald-500 hover:text-emerald-400 font-medium flex items-center gap-1">
              View All <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-slate-800/50">
            {recentFindings?.map((finding: any) => (
              <Link 
                key={finding.id} 
                to={`/findings/${finding.id}`}
                className="px-6 py-3 hover:bg-slate-800/30 transition-colors block"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`badge-${finding.severity}`}>
                        {finding.severity}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">{finding.asset_ip}</span>
                    </div>
                    <p className="text-sm text-slate-300 truncate">{finding.title}</p>
                  </div>
                  <span className="text-xs text-slate-500 whitespace-nowrap flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    2h ago
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
        
        {/* Recent Scans */}
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800/50 flex items-center justify-between">
            <h3 className="text-sm font-mono text-slate-400 flex items-center gap-2">
              <Server className="w-4 h-4" />
              RECENT SCANS
            </h3>
            <Link to="/scans" className="text-xs text-emerald-500 hover:text-emerald-400 font-medium flex items-center gap-1">
              View All <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-slate-800/50">
            {recentScans?.map((scan: any) => (
              <Link 
                key={scan.id}
                to={`/scans/${scan.id}`}
                className="px-6 py-3 hover:bg-slate-800/30 transition-colors block"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-300 mb-1">{scan.name}</p>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span>{scan.hosts_discovered} hosts</span>
                      {scan.status === 'completed' && scan.vulnerabilities_found > 0 && (
                        <span className="text-amber-400">{scan.vulnerabilities_found} vulns</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    {scan.status === 'running' ? (
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full transition-all"
                            style={{ width: `${scan.progress}%` }}
                          />
                        </div>
                        <span className="text-xs text-emerald-400 font-mono">{scan.progress}%</span>
                      </div>
                    ) : (
                      <span className={clsx(
                        "text-xs",
                        scan.status === 'completed' ? "text-green-400" :
                        scan.status === 'failed' ? "text-red-400" : "text-slate-400"
                      )}>
                        {scan.status}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// Helper components
function StatBlock({ value, label, trend }: { value: number; label: string; trend?: number }) {
  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-2">
        <span className="text-3xl font-bold font-mono text-slate-100">{value}</span>
        {trend !== undefined && (
          <span className={clsx(
            "flex items-center text-xs",
            trend > 0 ? "text-red-400" : "text-green-400"
          )}>
            {trend > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div className="text-xs text-slate-500 font-mono mt-1">{label}</div>
    </div>
  )
}

function SeverityCard({ label, value, color, icon: Icon }: { 
  label: string
  value: number
  color: 'red' | 'orange' | 'yellow' | 'green'
  icon: any
}) {
  const colorClasses = {
    red: 'text-red-400 bg-red-500/10 border-red-500/20',
    orange: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
    yellow: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
    green: 'text-green-400 bg-green-500/10 border-green-500/20',
  }
  
  return (
    <Link 
      to={`/findings?severity=${label.toLowerCase()}`}
      className="card card-hover p-4 group"
    >
      <div className="flex items-center justify-between mb-3">
        <span className={clsx(
          "text-xs font-mono uppercase tracking-wider",
          color === 'red' ? 'text-red-400' :
          color === 'orange' ? 'text-orange-400' :
          color === 'yellow' ? 'text-yellow-400' : 'text-green-400'
        )}>
          {label}
        </span>
        <Icon className={clsx(
          "w-4 h-4 opacity-50 group-hover:opacity-100 transition-opacity",
          color === 'red' ? 'text-red-500' :
          color === 'orange' ? 'text-orange-500' :
          color === 'yellow' ? 'text-yellow-500' : 'text-green-500'
        )} />
      </div>
      <div className="text-3xl font-bold font-mono">{value}</div>
    </Link>
  )
}
