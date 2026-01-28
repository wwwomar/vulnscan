import { useQuery } from '@tanstack/react-query'
import { useParams, Link } from 'react-router-dom'
import { 
  ArrowLeft,
  Radar,
  Clock,
  Server,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
  Download,
  RefreshCw
} from 'lucide-react'
import { scansApi } from '../api/client'
import { format, formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'

export default function ScanDetailPage() {
  const { id } = useParams<{ id: string }>()
  
  const { data: scan, isLoading } = useQuery({
    queryKey: ['scan', id],
    queryFn: async () => {
      const response = await scansApi.get(id!)
      return response.data
    },
    placeholderData: {
      id: '1',
      name: 'Production Network Scan',
      targets: ['192.168.1.0/24', '192.168.2.0/24'],
      excluded_targets: ['192.168.1.1'],
      scan_type: 'full',
      port_range: '1-65535',
      status: 'completed',
      progress: 100,
      hosts_discovered: 45,
      services_found: 127,
      vulnerabilities_found: 23,
      started_at: new Date(Date.now() - 3600000).toISOString(),
      completed_at: new Date().toISOString(),
      duration_seconds: 3420,
      created_at: new Date(Date.now() - 7200000).toISOString(),
      initiated_by: 'admin'
    },
    refetchInterval: (data) => 
      data?.status === 'running' ? 5000 : false
  })
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-6 h-6 text-green-400" />
      case 'running':
        return <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
      case 'failed':
        return <XCircle className="w-6 h-6 text-red-400" />
      default:
        return <Clock className="w-6 h-6 text-slate-400" />
    }
  }
  
  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`
    }
    if (minutes > 0) {
      return `${minutes}m ${secs}s`
    }
    return `${secs}s`
  }
  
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
      <Link to="/scans" className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-100">
        <ArrowLeft className="w-4 h-4" />
        Back to Scans
      </Link>
      
      {/* Header */}
      <div className="card p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div className="mt-1">{getStatusIcon(scan.status)}</div>
            <div>
              <h1 className="text-2xl font-bold">{scan.name}</h1>
              <p className="text-slate-400 mt-1">
                Created {formatDistanceToNow(new Date(scan.created_at), { addSuffix: true })}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {scan.status === 'completed' && (
              <button className="btn-secondary flex items-center gap-2">
                <Download className="w-4 h-4" />
                Export
              </button>
            )}
            <button className="btn-primary flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Rescan
            </button>
          </div>
        </div>
        
        {/* Progress bar for running scans */}
        {scan.status === 'running' && (
          <div className="mt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-400">Scanning in progress...</span>
              <span className="text-sm font-mono text-emerald-400">{scan.progress}%</span>
            </div>
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
              <div 
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${scan.progress}%` }}
              />
            </div>
          </div>
        )}
        
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-6 pt-6 border-t border-slate-700/50">
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Hosts Discovered</p>
            <p className="text-3xl font-bold font-mono">{scan.hosts_discovered}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Services Found</p>
            <p className="text-3xl font-bold font-mono">{scan.services_found}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Vulnerabilities</p>
            <p className={clsx(
              "text-3xl font-bold font-mono",
              scan.vulnerabilities_found > 0 ? "text-amber-400" : "text-green-400"
            )}>
              {scan.vulnerabilities_found}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Duration</p>
            <p className="text-3xl font-bold font-mono">
              {scan.duration_seconds ? formatDuration(scan.duration_seconds) : '—'}
            </p>
          </div>
        </div>
      </div>
      
      {/* Scan details */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="text-sm font-mono text-slate-400 mb-4">SCAN CONFIGURATION</h3>
          <dl className="space-y-4">
            <div>
              <dt className="text-xs text-slate-500 uppercase">Targets</dt>
              <dd className="mt-1 font-mono text-sm">
                {scan.targets.map((t: string) => (
                  <div key={t}>{t}</div>
                ))}
              </dd>
            </div>
            {scan.excluded_targets?.length > 0 && (
              <div>
                <dt className="text-xs text-slate-500 uppercase">Excluded</dt>
                <dd className="mt-1 font-mono text-sm text-slate-400">
                  {scan.excluded_targets.join(', ')}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-xs text-slate-500 uppercase">Scan Type</dt>
              <dd className="mt-1 capitalize">{scan.scan_type}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 uppercase">Port Range</dt>
              <dd className="mt-1 font-mono text-sm">{scan.port_range}</dd>
            </div>
          </dl>
        </div>
        
        <div className="card p-6">
          <h3 className="text-sm font-mono text-slate-400 mb-4">TIMELINE</h3>
          <dl className="space-y-4">
            <div>
              <dt className="text-xs text-slate-500 uppercase">Created</dt>
              <dd className="mt-1">
                {format(new Date(scan.created_at), 'PPpp')}
              </dd>
            </div>
            {scan.started_at && (
              <div>
                <dt className="text-xs text-slate-500 uppercase">Started</dt>
                <dd className="mt-1">
                  {format(new Date(scan.started_at), 'PPpp')}
                </dd>
              </div>
            )}
            {scan.completed_at && (
              <div>
                <dt className="text-xs text-slate-500 uppercase">Completed</dt>
                <dd className="mt-1">
                  {format(new Date(scan.completed_at), 'PPpp')}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-xs text-slate-500 uppercase">Initiated By</dt>
              <dd className="mt-1">{scan.initiated_by || 'System'}</dd>
            </div>
          </dl>
        </div>
      </div>
      
      {/* Discovered hosts preview */}
      {scan.status === 'completed' && scan.hosts_discovered > 0 && (
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800/50 flex items-center justify-between">
            <h3 className="text-sm font-mono text-slate-400">DISCOVERED HOSTS</h3>
            <Link to={`/assets?scan_id=${scan.id}`} className="text-xs text-emerald-400 hover:text-emerald-300">
              View All
            </Link>
          </div>
          <div className="p-6">
            <p className="text-slate-400 text-center py-4">
              {scan.hosts_discovered} hosts discovered. View the Assets page for details.
            </p>
          </div>
        </div>
      )}
      
      {/* Error message */}
      {scan.status === 'failed' && scan.error_message && (
        <div className="card p-6 bg-red-500/10 border-red-500/20">
          <h3 className="text-sm font-mono text-red-400 mb-2">ERROR</h3>
          <p className="text-red-300">{scan.error_message}</p>
        </div>
      )}
    </div>
  )
}
