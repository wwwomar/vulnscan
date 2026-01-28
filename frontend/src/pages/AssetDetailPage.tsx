import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'react-router-dom'
import { 
  Server, 
  ArrowLeft,
  Globe,
  Cpu,
  HardDrive,
  Clock,
  Tag,
  User,
  AlertTriangle,
  Shield,
  Activity,
  ExternalLink,
  Edit,
  Trash2
} from 'lucide-react'
import { assetsApi } from '../api/client'
import { format, formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'

export default function AssetDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [activeTab, setActiveTab] = useState<'services' | 'findings' | 'history'>('services')
  
  const { data: asset, isLoading } = useQuery({
    queryKey: ['asset', id],
    queryFn: async () => {
      const response = await assetsApi.get(id!)
      return response.data
    },
    placeholderData: {
      id: '1',
      ip_address: '192.168.1.1',
      hostname: 'web-server-01',
      mac_address: 'AA:BB:CC:DD:EE:FF',
      os_family: 'linux',
      os_version: 'Ubuntu 22.04 LTS',
      environment: 'production',
      criticality: 'high',
      status: 'active',
      owner: 'DevOps Team',
      tags: ['web', 'frontend', 'public'],
      first_seen: '2024-01-01T00:00:00Z',
      last_seen: new Date().toISOString(),
      open_findings_count: 5,
      critical_findings_count: 1
    }
  })
  
  const { data: services } = useQuery({
    queryKey: ['asset-services', id],
    queryFn: async () => {
      const response = await assetsApi.getServices(id!)
      return response.data
    },
    placeholderData: [
      { id: '1', port: 22, protocol: 'tcp', state: 'open', service_name: 'ssh', product: 'OpenSSH', version: '8.9p1', cpe: 'cpe:/a:openbsd:openssh:8.9p1' },
      { id: '2', port: 80, protocol: 'tcp', state: 'open', service_name: 'http', product: 'nginx', version: '1.24.0', cpe: 'cpe:/a:nginx:nginx:1.24.0' },
      { id: '3', port: 443, protocol: 'tcp', state: 'open', service_name: 'https', product: 'nginx', version: '1.24.0', cpe: 'cpe:/a:nginx:nginx:1.24.0' },
      { id: '4', port: 3306, protocol: 'tcp', state: 'filtered', service_name: 'mysql', product: null, version: null },
    ]
  })
  
  const { data: findings } = useQuery({
    queryKey: ['asset-findings', id],
    queryFn: async () => {
      const response = await assetsApi.getFindings(id!)
      return response.data
    },
    placeholderData: [
      { id: '1', title: 'CVE-2024-1234 - OpenSSH RCE', severity: 'critical', status: 'open', cve_id: 'CVE-2024-1234', cvss_score: 9.8, first_found: new Date().toISOString() },
      { id: '2', title: 'SSL Certificate Weak Cipher', severity: 'medium', status: 'open', cve_id: null, cvss_score: 5.3, first_found: new Date().toISOString() },
      { id: '3', title: 'nginx Information Disclosure', severity: 'low', status: 'in_progress', cve_id: 'CVE-2024-9012', cvss_score: 3.1, first_found: new Date().toISOString() },
    ]
  })
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-emerald-500"></div>
      </div>
    )
  }
  
  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link to="/assets" className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-100">
        <ArrowLeft className="w-4 h-4" />
        Back to Assets
      </Link>
      
      {/* Header */}
      <div className="card p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-xl bg-slate-800 flex items-center justify-center">
              <Server className="w-8 h-8 text-slate-400" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold">{asset.hostname || asset.ip_address}</h1>
                <span className={clsx(
                  "inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium",
                  asset.status === 'active' ? "bg-green-500/20 text-green-400" :
                  asset.status === 'inactive' ? "bg-yellow-500/20 text-yellow-400" : "bg-slate-500/20 text-slate-400"
                )}>
                  <span className={clsx(
                    "w-1.5 h-1.5 rounded-full",
                    asset.status === 'active' ? "bg-green-400" :
                    asset.status === 'inactive' ? "bg-yellow-400" : "bg-slate-400"
                  )} />
                  {asset.status}
                </span>
              </div>
              <p className="text-slate-400 font-mono mt-1">{asset.ip_address}</p>
              
              {/* Tags */}
              <div className="flex items-center gap-2 mt-3">
                {asset.tags?.map((tag: string) => (
                  <span key={tag} className="px-2 py-0.5 bg-slate-800 text-slate-300 text-xs rounded">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button className="btn-secondary flex items-center gap-2">
              <Edit className="w-4 h-4" />
              Edit
            </button>
            <button className="btn-ghost text-red-400 hover:text-red-300 hover:bg-red-500/10">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
        
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-6 pt-6 border-t border-slate-700/50">
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Environment</p>
            <p className="text-sm font-medium capitalize">{asset.environment || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Criticality</p>
            <span className={`badge-${asset.criticality}`}>{asset.criticality}</span>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">OS</p>
            <p className="text-sm font-medium">{asset.os_version || asset.os_family || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Owner</p>
            <p className="text-sm font-medium">{asset.owner || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Last Seen</p>
            <p className="text-sm font-medium">{formatDistanceToNow(new Date(asset.last_seen), { addSuffix: true })}</p>
          </div>
        </div>
        
        {/* Findings summary */}
        {asset.open_findings_count > 0 && (
          <div className="mt-6 p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              <div>
                <p className="text-sm font-medium text-amber-400">
                  {asset.open_findings_count} open findings
                  {asset.critical_findings_count > 0 && (
                    <span className="text-red-400"> ({asset.critical_findings_count} critical)</span>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Tabs */}
      <div className="border-b border-slate-800">
        <nav className="flex gap-6">
          {['services', 'findings', 'history'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={clsx(
                "px-1 py-3 text-sm font-medium border-b-2 transition-colors capitalize",
                activeTab === tab
                  ? "border-emerald-500 text-emerald-400"
                  : "border-transparent text-slate-400 hover:text-slate-100"
              )}
            >
              {tab}
              {tab === 'services' && services && (
                <span className="ml-2 px-1.5 py-0.5 bg-slate-800 text-slate-400 text-xs rounded">
                  {services.length}
                </span>
              )}
              {tab === 'findings' && findings && (
                <span className="ml-2 px-1.5 py-0.5 bg-slate-800 text-slate-400 text-xs rounded">
                  {findings.length}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>
      
      {/* Tab content */}
      {activeTab === 'services' && (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-800/50">
                <th className="table-header">Port</th>
                <th className="table-header">Service</th>
                <th className="table-header">Product</th>
                <th className="table-header">Version</th>
                <th className="table-header">State</th>
              </tr>
            </thead>
            <tbody>
              {services?.map((service: any) => (
                <tr key={service.id} className="table-row">
                  <td className="table-cell">
                    <span className="font-mono">{service.port}/{service.protocol}</span>
                  </td>
                  <td className="table-cell">
                    <span className="text-slate-100">{service.service_name || '—'}</span>
                  </td>
                  <td className="table-cell">
                    {service.product || '—'}
                  </td>
                  <td className="table-cell">
                    <span className="font-mono text-sm">{service.version || '—'}</span>
                  </td>
                  <td className="table-cell">
                    <span className={clsx(
                      "badge",
                      service.state === 'open' ? "bg-green-500/20 text-green-400" :
                      service.state === 'filtered' ? "bg-yellow-500/20 text-yellow-400" :
                      "bg-red-500/20 text-red-400"
                    )}>
                      {service.state}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      
      {activeTab === 'findings' && (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-800/50">
                <th className="table-header">Finding</th>
                <th className="table-header">Severity</th>
                <th className="table-header">Status</th>
                <th className="table-header">CVSS</th>
                <th className="table-header"></th>
              </tr>
            </thead>
            <tbody>
              {findings?.map((finding: any) => (
                <tr key={finding.id} className="table-row">
                  <td className="table-cell">
                    <Link 
                      to={`/findings/${finding.id}`}
                      className="text-slate-100 hover:text-emerald-400"
                    >
                      {finding.title}
                    </Link>
                    {finding.cve_id && (
                      <p className="text-xs text-slate-500 font-mono mt-0.5">{finding.cve_id}</p>
                    )}
                  </td>
                  <td className="table-cell">
                    <span className={`badge-${finding.severity}`}>{finding.severity}</span>
                  </td>
                  <td className="table-cell">
                    <span className={clsx(
                      "badge",
                      finding.status === 'open' ? "bg-red-500/20 text-red-400" :
                      finding.status === 'in_progress' ? "bg-blue-500/20 text-blue-400" :
                      "bg-green-500/20 text-green-400"
                    )}>
                      {finding.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="table-cell">
                    <span className="font-mono">{finding.cvss_score?.toFixed(1) || '—'}</span>
                  </td>
                  <td className="table-cell text-right">
                    <Link 
                      to={`/findings/${finding.id}`}
                      className="text-slate-400 hover:text-emerald-400"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      
      {activeTab === 'history' && (
        <div className="card p-6">
          <p className="text-slate-400 text-center py-8">Scan history coming soon...</p>
        </div>
      )}
    </div>
  )
}
