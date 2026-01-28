import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  AlertTriangle, 
  Server, 
  Activity, 
  Search, 
  RefreshCw,
  ChevronRight,
  Clock,
  Target,
  Zap
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

// Severity color palette - high contrast for security context
const SEVERITY_COLORS = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#22c55e',
  info: '#64748b'
};

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [recentFindings, setRecentFindings] = useState([]);
  const [recentScans, setRecentScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  // Simulated data - replace with actual API calls
  useEffect(() => {
    const fetchData = async () => {
      // In production, replace with actual API calls:
      // const statsResponse = await fetch('/api/v1/dashboard/stats');
      // const stats = await statsResponse.json();
      
      setStats({
        total_assets: 247,
        active_assets: 231,
        total_vulnerabilities: 1847,
        open_findings: 342,
        critical_findings: 12,
        high_findings: 47,
        medium_findings: 156,
        low_findings: 127,
        scans_last_7_days: 8,
        risk_score: 67
      });

      setRecentFindings([
        { id: 1, title: 'CVE-2024-1234 - OpenSSH RCE', severity: 'critical', asset: '192.168.1.45', time: '2 hours ago' },
        { id: 2, title: 'CVE-2024-5678 - Apache DoS', severity: 'high', asset: '192.168.1.102', time: '4 hours ago' },
        { id: 3, title: 'CVE-2024-9012 - nginx Info Leak', severity: 'medium', asset: '192.168.1.88', time: '6 hours ago' },
        { id: 4, title: 'CVE-2024-3456 - MySQL Auth Bypass', severity: 'high', asset: '192.168.1.200', time: '8 hours ago' },
        { id: 5, title: 'CVE-2024-7890 - Redis Cache Poison', severity: 'medium', asset: '192.168.1.77', time: '12 hours ago' },
      ]);

      setRecentScans([
        { id: 1, name: 'Production Network Scan', status: 'completed', hosts: 45, vulns: 23, time: '1 hour ago' },
        { id: 2, name: 'DMZ Assessment', status: 'running', progress: 67, hosts: 12, time: 'In progress' },
        { id: 3, name: 'Database Servers', status: 'completed', hosts: 8, vulns: 7, time: '6 hours ago' },
      ]);

      setLoading(false);
    };

    fetchData();
  }, []);

  const trendData = [
    { date: 'Mon', critical: 14, high: 52, medium: 145, low: 120 },
    { date: 'Tue', critical: 13, high: 48, medium: 152, low: 118 },
    { date: 'Wed', critical: 15, high: 51, medium: 148, low: 125 },
    { date: 'Thu', critical: 12, high: 49, medium: 155, low: 122 },
    { date: 'Fri', critical: 11, high: 46, medium: 158, low: 128 },
    { date: 'Sat', critical: 12, high: 47, medium: 156, low: 127 },
    { date: 'Sun', critical: 12, high: 47, medium: 156, low: 127 },
  ];

  const pieData = stats ? [
    { name: 'Critical', value: stats.critical_findings, color: SEVERITY_COLORS.critical },
    { name: 'High', value: stats.high_findings, color: SEVERITY_COLORS.high },
    { name: 'Medium', value: stats.medium_findings, color: SEVERITY_COLORS.medium },
    { name: 'Low', value: stats.low_findings, color: SEVERITY_COLORS.low },
  ] : [];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <Shield className="w-16 h-16 text-emerald-500 animate-pulse" />
            <div className="absolute inset-0 bg-emerald-500/20 blur-xl rounded-full animate-ping" />
          </div>
          <span className="text-slate-400 font-mono text-sm tracking-wider">INITIALIZING VULNSCAN...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Subtle grid background */}
      <div className="fixed inset-0 bg-[linear-gradient(rgba(30,41,59,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(30,41,59,0.5)_1px,transparent_1px)] bg-[size:44px_44px] pointer-events-none" />
      
      {/* Header */}
      <header className="relative border-b border-slate-800/50 bg-slate-900/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Shield className="w-8 h-8 text-emerald-500" />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full animate-pulse" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight font-mono">VULNSCAN</h1>
                <p className="text-xs text-slate-500 font-mono">VULNERABILITY MANAGEMENT PLATFORM</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search assets, CVEs..."
                  className="pl-10 pr-4 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 w-64 placeholder-slate-500"
                />
              </div>
              <button className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-medium transition-colors">
                <RefreshCw className="w-4 h-4" />
                New Scan
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative max-w-7xl mx-auto px-6 py-8">
        {/* Risk Score Banner */}
        <div className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800/50 to-slate-900 border border-slate-700/30 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(16,185,129,0.1),transparent_50%)]" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400 font-mono mb-1">OVERALL RISK SCORE</p>
              <div className="flex items-baseline gap-3">
                <span className="text-5xl font-bold font-mono tracking-tighter text-amber-500">{stats.risk_score}</span>
                <span className="text-slate-500 text-sm">/100</span>
              </div>
              <p className="text-sm text-slate-400 mt-2">
                <span className="text-amber-500 font-medium">Moderate Risk</span> — 12 critical issues require immediate attention
              </p>
            </div>
            <div className="hidden md:flex items-center gap-8">
              <div className="text-center">
                <div className="text-3xl font-bold font-mono text-slate-100">{stats.open_findings}</div>
                <div className="text-xs text-slate-500 font-mono mt-1">OPEN FINDINGS</div>
              </div>
              <div className="w-px h-12 bg-slate-700/50" />
              <div className="text-center">
                <div className="text-3xl font-bold font-mono text-slate-100">{stats.active_assets}</div>
                <div className="text-xs text-slate-500 font-mono mt-1">ACTIVE ASSETS</div>
              </div>
              <div className="w-px h-12 bg-slate-700/50" />
              <div className="text-center">
                <div className="text-3xl font-bold font-mono text-slate-100">{stats.scans_last_7_days}</div>
                <div className="text-xs text-slate-500 font-mono mt-1">SCANS (7D)</div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Critical', value: stats.critical_findings, color: 'red', icon: AlertTriangle },
            { label: 'High', value: stats.high_findings, color: 'orange', icon: Zap },
            { label: 'Medium', value: stats.medium_findings, color: 'yellow', icon: Target },
            { label: 'Low', value: stats.low_findings, color: 'green', icon: Activity },
          ].map((item) => (
            <div
              key={item.label}
              className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/50 hover:border-slate-700/50 transition-colors group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-3">
                <span className={`text-xs font-mono uppercase tracking-wider ${
                  item.color === 'red' ? 'text-red-400' :
                  item.color === 'orange' ? 'text-orange-400' :
                  item.color === 'yellow' ? 'text-yellow-400' : 'text-green-400'
                }`}>
                  {item.label}
                </span>
                <item.icon className={`w-4 h-4 ${
                  item.color === 'red' ? 'text-red-500' :
                  item.color === 'orange' ? 'text-orange-500' :
                  item.color === 'yellow' ? 'text-yellow-500' : 'text-green-500'
                } opacity-50 group-hover:opacity-100 transition-opacity`} />
              </div>
              <div className="text-3xl font-bold font-mono">{item.value}</div>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {/* Trend Chart */}
          <div className="md:col-span-2 p-6 rounded-xl bg-slate-900/50 border border-slate-800/50">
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
          <div className="p-6 rounded-xl bg-slate-900/50 border border-slate-800/50">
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
          <div className="rounded-xl bg-slate-900/50 border border-slate-800/50 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800/50 flex items-center justify-between">
              <h3 className="text-sm font-mono text-slate-400 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                RECENT FINDINGS
              </h3>
              <button className="text-xs text-emerald-500 hover:text-emerald-400 font-medium flex items-center gap-1">
                View All <ChevronRight className="w-3 h-3" />
              </button>
            </div>
            <div className="divide-y divide-slate-800/50">
              {recentFindings.map((finding) => (
                <div key={finding.id} className="px-6 py-3 hover:bg-slate-800/30 transition-colors cursor-pointer">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          finding.severity === 'critical' ? 'bg-red-500/20 text-red-400' :
                          finding.severity === 'high' ? 'bg-orange-500/20 text-orange-400' :
                          finding.severity === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                          'bg-green-500/20 text-green-400'
                        }`}>
                          {finding.severity}
                        </span>
                        <span className="text-xs text-slate-500 font-mono">{finding.asset}</span>
                      </div>
                      <p className="text-sm text-slate-300 truncate">{finding.title}</p>
                    </div>
                    <span className="text-xs text-slate-500 whitespace-nowrap flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {finding.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Scans */}
          <div className="rounded-xl bg-slate-900/50 border border-slate-800/50 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800/50 flex items-center justify-between">
              <h3 className="text-sm font-mono text-slate-400 flex items-center gap-2">
                <Server className="w-4 h-4" />
                RECENT SCANS
              </h3>
              <button className="text-xs text-emerald-500 hover:text-emerald-400 font-medium flex items-center gap-1">
                View All <ChevronRight className="w-3 h-3" />
              </button>
            </div>
            <div className="divide-y divide-slate-800/50">
              {recentScans.map((scan) => (
                <div key={scan.id} className="px-6 py-3 hover:bg-slate-800/30 transition-colors cursor-pointer">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-300 mb-1">{scan.name}</p>
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span>{scan.hosts} hosts</span>
                        {scan.status === 'completed' && (
                          <span className="text-amber-400">{scan.vulns} vulns</span>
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
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {scan.time}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
