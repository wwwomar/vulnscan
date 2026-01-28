import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { 
  AlertTriangle, 
  Search, 
  Filter, 
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Clock,
  User,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { findingsApi } from '../api/client'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const SEVERITY_OPTIONS = ['critical', 'high', 'medium', 'low', 'info']
const STATUS_OPTIONS = ['open', 'in_progress', 'resolved', 'accepted_risk', 'false_positive']

export default function FindingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  const [selectedFindings, setSelectedFindings] = useState<string[]>([])
  const queryClient = useQueryClient()
  
  const severity = searchParams.get('severity') || ''
  const status = searchParams.get('status') || ''
  const assetId = searchParams.get('asset_id') || ''
  
  const { data: findings, isLoading } = useQuery({
    queryKey: ['findings', { severity, status, assetId }],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (severity) params.severity = severity
      if (status) params.status = status
      if (assetId) params.asset_id = assetId
      
      const response = await findingsApi.list(params)
      return response.data
    },
    placeholderData: [
      { id: '1', title: 'CVE-2024-1234 - OpenSSH Remote Code Execution', severity: 'critical', status: 'open', asset_ip: '192.168.1.45', asset_hostname: 'web-server-01', cve_id: 'CVE-2024-1234', cvss_score: 9.8, first_found: new Date(Date.now() - 7200000).toISOString(), assigned_to: null },
      { id: '2', title: 'CVE-2024-5678 - Apache HTTP Server DoS', severity: 'high', status: 'in_progress', asset_ip: '192.168.1.102', asset_hostname: 'app-server-01', cve_id: 'CVE-2024-5678', cvss_score: 7.5, first_found: new Date(Date.now() - 86400000).toISOString(), assigned_to: 'John Doe' },
      { id: '3', title: 'CVE-2024-9012 - nginx Information Disclosure', severity: 'medium', status: 'open', asset_ip: '192.168.1.88', asset_hostname: 'proxy-01', cve_id: 'CVE-2024-9012', cvss_score: 5.3, first_found: new Date(Date.now() - 172800000).toISOString(), assigned_to: null },
      { id: '4', title: 'CVE-2024-3456 - MySQL Authentication Bypass', severity: 'high', status: 'resolved', asset_ip: '192.168.1.200', asset_hostname: 'db-server-01', cve_id: 'CVE-2024-3456', cvss_score: 8.1, first_found: new Date(Date.now() - 604800000).toISOString(), assigned_to: 'Jane Smith' },
      { id: '5', title: 'CVE-2024-7890 - Redis Cache Poisoning', severity: 'medium', status: 'accepted_risk', asset_ip: '192.168.1.77', asset_hostname: 'cache-01', cve_id: 'CVE-2024-7890', cvss_score: 6.5, first_found: new Date(Date.now() - 259200000).toISOString(), assigned_to: null },
      { id: '6', title: 'SSL Certificate Expiring Soon', severity: 'low', status: 'open', asset_ip: '192.168.1.10', asset_hostname: 'gateway-01', cve_id: null, cvss_score: 3.1, first_found: new Date(Date.now() - 3600000).toISOString(), assigned_to: null },
    ]
  })
  
  const resolveMutation = useMutation({
    mutationFn: ({ id, notes }: { id: string; notes?: string }) => findingsApi.resolve(id, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['findings'] })
      toast.success('Finding resolved')
    }
  })
  
  const updateFilter = (key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams)
    if (value) {
      newParams.set(key, value)
    } else {
      newParams.delete(key)
    }
    setSearchParams(newParams)
  }
  
  const toggleSelection = (id: string) => {
    setSelectedFindings(prev => 
      prev.includes(id) 
        ? prev.filter(f => f !== id)
        : [...prev, id]
    )
  }
  
  const selectAll = () => {
    if (selectedFindings.length === findings?.length) {
      setSelectedFindings([])
    } else {
      setSelectedFindings(findings?.map((f: any) => f.id) || [])
    }
  }
  
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-400 bg-red-500/10 border-red-500/20'
      case 'high': return 'text-orange-400 bg-orange-500/10 border-orange-500/20'
      case 'medium': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20'
      case 'low': return 'text-green-400 bg-green-500/10 border-green-500/20'
      default: return 'text-slate-400 bg-slate-500/10 border-slate-500/20'
    }
  }
  
  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      open: 'bg-red-500/20 text-red-400',
      in_progress: 'bg-blue-500/20 text-blue-400',
      resolved: 'bg-green-500/20 text-green-400',
      accepted_risk: 'bg-yellow-500/20 text-yellow-400',
      false_positive: 'bg-slate-500/20 text-slate-400',
    }
    return styles[status] || styles.open
  }
  
  const openCount = findings?.filter((f: any) => f.status === 'open').length || 0
  const criticalCount = findings?.filter((f: any) => f.severity === 'critical' && f.status === 'open').length || 0
  
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Findings</h1>
          <p className="text-slate-400 text-sm mt-1">
            {openCount} open findings{criticalCount > 0 && `, ${criticalCount} critical`}
          </p>
        </div>
        
        {selectedFindings.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-400">
              {selectedFindings.length} selected
            </span>
            <button className="btn-secondary text-sm">
              Assign
            </button>
            <button 
              onClick={() => selectedFindings.forEach(id => resolveMutation.mutate({ id }))}
              className="btn-primary text-sm flex items-center gap-2"
            >
              <CheckCircle className="w-4 h-4" />
              Resolve
            </button>
          </div>
        )}
      </div>
      
      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search findings..."
              className="input pl-10"
            />
          </div>
          
          {/* Quick severity filters */}
          <div className="flex items-center gap-2">
            {SEVERITY_OPTIONS.slice(0, 4).map(sev => (
              <button
                key={sev}
                onClick={() => updateFilter('severity', severity === sev ? '' : sev)}
                className={clsx(
                  "px-3 py-1.5 rounded-lg text-xs font-medium uppercase transition-colors",
                  severity === sev 
                    ? getSeverityColor(sev) + ' border'
                    : 'text-slate-400 hover:bg-slate-800'
                )}
              >
                {sev}
              </button>
            ))}
          </div>
          
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={clsx(
              "btn-secondary flex items-center gap-2",
              showFilters && "bg-slate-700"
            )}
          >
            <Filter className="w-4 h-4" />
            More
          </button>
        </div>
        
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-slate-700/50 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Status</label>
              <select 
                className="input"
                value={status}
                onChange={(e) => updateFilter('status', e.target.value)}
              >
                <option value="">All statuses</option>
                {STATUS_OPTIONS.map(s => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Assigned To</label>
              <select className="input">
                <option value="">Anyone</option>
                <option value="unassigned">Unassigned</option>
                <option value="me">Assigned to me</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Time Range</label>
              <select className="input">
                <option value="">All time</option>
                <option value="24h">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
              </select>
            </div>
          </div>
        )}
      </div>
      
      {/* Findings table */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-emerald-500"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-800/50">
                  <th className="table-header w-12">
                    <input 
                      type="checkbox"
                      checked={selectedFindings.length === findings?.length && findings?.length > 0}
                      onChange={selectAll}
                      className="w-4 h-4 rounded bg-slate-800 border-slate-600"
                    />
                  </th>
                  <th className="table-header">Finding</th>
                  <th className="table-header">Asset</th>
                  <th className="table-header">Severity</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">CVSS</th>
                  <th className="table-header">Found</th>
                  <th className="table-header"></th>
                </tr>
              </thead>
              <tbody>
                {findings?.map((finding: any) => (
                  <tr 
                    key={finding.id} 
                    className={clsx(
                      "table-row",
                      selectedFindings.includes(finding.id) && "bg-emerald-500/5"
                    )}
                  >
                    <td className="table-cell">
                      <input 
                        type="checkbox"
                        checked={selectedFindings.includes(finding.id)}
                        onChange={() => toggleSelection(finding.id)}
                        className="w-4 h-4 rounded bg-slate-800 border-slate-600"
                      />
                    </td>
                    <td className="table-cell max-w-md">
                      <Link 
                        to={`/findings/${finding.id}`}
                        className="font-medium text-slate-100 hover:text-emerald-400 block truncate"
                      >
                        {finding.title}
                      </Link>
                      {finding.cve_id && (
                        <span className="text-xs text-slate-500 font-mono">{finding.cve_id}</span>
                      )}
                    </td>
                    <td className="table-cell">
                      <Link 
                        to={`/assets/${finding.asset_id}`}
                        className="text-sm hover:text-emerald-400"
                      >
                        {finding.asset_hostname || finding.asset_ip}
                      </Link>
                      <p className="text-xs text-slate-500 font-mono">{finding.asset_ip}</p>
                    </td>
                    <td className="table-cell">
                      <span className={`badge-${finding.severity}`}>
                        {finding.severity}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={clsx(
                        "badge",
                        getStatusBadge(finding.status)
                      )}>
                        {finding.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="table-cell">
                      {finding.cvss_score && (
                        <span className={clsx(
                          "font-mono text-sm",
                          finding.cvss_score >= 9 ? "text-red-400" :
                          finding.cvss_score >= 7 ? "text-orange-400" :
                          finding.cvss_score >= 4 ? "text-yellow-400" : "text-green-400"
                        )}>
                          {finding.cvss_score.toFixed(1)}
                        </span>
                      )}
                    </td>
                    <td className="table-cell">
                      <span className="text-sm text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(finding.first_found), { addSuffix: true })}
                      </span>
                    </td>
                    <td className="table-cell text-right">
                      <div className="flex items-center justify-end gap-2">
                        {finding.assigned_to ? (
                          <span className="text-xs text-slate-500 flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {finding.assigned_to}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-600">Unassigned</span>
                        )}
                        <Link 
                          to={`/findings/${finding.id}`}
                          className="text-slate-400 hover:text-emerald-400 p-2"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        
        {/* Pagination */}
        <div className="px-6 py-4 border-t border-slate-800/50 flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Showing 1-{findings?.length || 0} of {findings?.length || 0} findings
          </p>
          <div className="flex items-center gap-2">
            <button className="btn-ghost p-2" disabled>
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button className="btn-ghost px-3 py-1 bg-emerald-500/20 text-emerald-400">1</button>
            <button className="btn-ghost p-2" disabled>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
