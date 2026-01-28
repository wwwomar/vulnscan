import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { 
  FileText, 
  Download, 
  Calendar,
  BarChart3,
  PieChart,
  TrendingUp,
  Shield,
  AlertTriangle,
  Server,
  Clock,
  Plus
} from 'lucide-react'
import { reportsApi } from '../api/client'
import { format } from 'date-fns'
import clsx from 'clsx'

const REPORT_TYPES = [
  { 
    id: 'executive', 
    name: 'Executive Summary', 
    description: 'High-level overview for leadership',
    icon: BarChart3
  },
  { 
    id: 'technical', 
    name: 'Technical Report', 
    description: 'Detailed findings with remediation steps',
    icon: FileText
  },
  { 
    id: 'compliance', 
    name: 'Compliance Report', 
    description: 'Compliance status and audit trail',
    icon: Shield
  },
  { 
    id: 'trending', 
    name: 'Trend Analysis', 
    description: 'Vulnerability trends over time',
    icon: TrendingUp
  },
]

export default function ReportsPage() {
  const [selectedType, setSelectedType] = useState<string | null>(null)
  const [dateRange, setDateRange] = useState('30d')
  
  const { data: summary } = useQuery({
    queryKey: ['executive-summary'],
    queryFn: async () => {
      const response = await reportsApi.getExecutiveSummary()
      return response.data
    },
    placeholderData: {
      report_date: new Date().toISOString(),
      total_assets: 247,
      total_findings: 423,
      open_findings: 342,
      resolved_findings: 81,
      findings_by_severity: {
        critical: 12,
        high: 47,
        medium: 156,
        low: 127
      },
      risk_score: 67,
      top_vulnerabilities: [
        { cve_id: 'CVE-2024-1234', count: 12 },
        { cve_id: 'CVE-2024-5678', count: 8 },
        { cve_id: 'CVE-2024-9012', count: 5 },
      ],
      most_vulnerable_assets: [
        { ip_address: '192.168.1.45', hostname: 'web-server-01', finding_count: 15 },
        { ip_address: '192.168.1.102', hostname: 'app-server-01', finding_count: 12 },
        { ip_address: '192.168.1.88', hostname: 'db-server-01', finding_count: 8 },
      ]
    }
  })
  
  const recentReports = [
    { id: '1', name: 'Weekly Security Report', type: 'executive', format: 'pdf', created_at: new Date(Date.now() - 86400000).toISOString(), size: '2.4 MB' },
    { id: '2', name: 'Q1 Compliance Audit', type: 'compliance', format: 'pdf', created_at: new Date(Date.now() - 604800000).toISOString(), size: '5.1 MB' },
    { id: '3', name: 'Technical Assessment - Production', type: 'technical', format: 'pdf', created_at: new Date(Date.now() - 1209600000).toISOString(), size: '8.7 MB' },
  ]
  
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="text-slate-400 text-sm mt-1">
            Generate and export vulnerability reports
          </p>
        </div>
        <button className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Generate Report
        </button>
      </div>
      
      {/* Report types */}
      <div className="grid md:grid-cols-4 gap-4">
        {REPORT_TYPES.map((type) => (
          <button
            key={type.id}
            onClick={() => setSelectedType(type.id)}
            className={clsx(
              "card card-hover p-6 text-left transition-all",
              selectedType === type.id && "border-emerald-500/50 bg-emerald-500/5"
            )}
          >
            <type.icon className={clsx(
              "w-8 h-8 mb-3",
              selectedType === type.id ? "text-emerald-400" : "text-slate-400"
            )} />
            <h3 className="font-medium mb-1">{type.name}</h3>
            <p className="text-sm text-slate-500">{type.description}</p>
          </button>
        ))}
      </div>
      
      {/* Quick summary */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold">Executive Summary Preview</h2>
          <div className="flex items-center gap-2">
            <select 
              className="input w-auto text-sm"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="365d">Last year</option>
            </select>
            <button className="btn-secondary flex items-center gap-2 text-sm">
              <Download className="w-4 h-4" />
              Export PDF
            </button>
          </div>
        </div>
        
        {/* Stats grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
          <div className="p-4 bg-slate-800/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Server className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-500 uppercase">Total Assets</span>
            </div>
            <p className="text-2xl font-bold">{summary?.total_assets}</p>
          </div>
          <div className="p-4 bg-slate-800/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-500 uppercase">Open Findings</span>
            </div>
            <p className="text-2xl font-bold text-amber-400">{summary?.open_findings}</p>
          </div>
          <div className="p-4 bg-slate-800/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-500 uppercase">Resolved</span>
            </div>
            <p className="text-2xl font-bold text-green-400">{summary?.resolved_findings}</p>
          </div>
          <div className="p-4 bg-slate-800/50 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-500 uppercase">Risk Score</span>
            </div>
            <p className={clsx(
              "text-2xl font-bold",
              summary?.risk_score >= 75 ? "text-red-400" :
              summary?.risk_score >= 50 ? "text-amber-400" : "text-green-400"
            )}>
              {summary?.risk_score}/100
            </p>
          </div>
        </div>
        
        {/* Severity breakdown */}
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-sm font-mono text-slate-400 mb-4">FINDINGS BY SEVERITY</h3>
            <div className="space-y-3">
              {Object.entries(summary?.findings_by_severity || {}).map(([severity, count]) => (
                <div key={severity} className="flex items-center gap-3">
                  <span className={`badge-${severity} w-20`}>{severity}</span>
                  <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div 
                      className={clsx(
                        "h-full rounded-full",
                        severity === 'critical' ? "bg-red-500" :
                        severity === 'high' ? "bg-orange-500" :
                        severity === 'medium' ? "bg-yellow-500" : "bg-green-500"
                      )}
                      style={{ width: `${(count as number / (summary?.open_findings || 1)) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-mono w-8 text-right">{count as number}</span>
                </div>
              ))}
            </div>
          </div>
          
          <div>
            <h3 className="text-sm font-mono text-slate-400 mb-4">TOP VULNERABLE ASSETS</h3>
            <div className="space-y-2">
              {summary?.most_vulnerable_assets.map((asset: any, i: number) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                  <div>
                    <p className="font-medium">{asset.hostname || asset.ip_address}</p>
                    <p className="text-xs text-slate-500 font-mono">{asset.ip_address}</p>
                  </div>
                  <span className="text-amber-400 font-mono">{asset.finding_count} findings</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      {/* Recent reports */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800/50">
          <h2 className="text-lg font-semibold">Recent Reports</h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800/50">
              <th className="table-header">Report</th>
              <th className="table-header">Type</th>
              <th className="table-header">Created</th>
              <th className="table-header">Size</th>
              <th className="table-header"></th>
            </tr>
          </thead>
          <tbody>
            {recentReports.map((report) => (
              <tr key={report.id} className="table-row">
                <td className="table-cell">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-slate-400" />
                    <span className="font-medium">{report.name}</span>
                  </div>
                </td>
                <td className="table-cell">
                  <span className="capitalize">{report.type}</span>
                </td>
                <td className="table-cell">
                  <span className="text-slate-400">
                    {format(new Date(report.created_at), 'MMM d, yyyy')}
                  </span>
                </td>
                <td className="table-cell">
                  <span className="text-slate-400">{report.size}</span>
                </td>
                <td className="table-cell text-right">
                  <button className="btn-ghost text-sm flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
