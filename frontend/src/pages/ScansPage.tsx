import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { 
  Radar, 
  Plus, 
  Play,
  Square,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronRight,
  X,
  Loader2
} from 'lucide-react'
import { scansApi } from '../api/client'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'
import clsx from 'clsx'

export default function ScansPage() {
  const [showNewScan, setShowNewScan] = useState(false)
  const queryClient = useQueryClient()
  
  const { data: scans, isLoading } = useQuery({
    queryKey: ['scans'],
    queryFn: async () => {
      const response = await scansApi.list()
      return response.data
    },
    placeholderData: [
      { id: '1', name: 'Production Network Scan', targets: ['192.168.1.0/24'], status: 'completed', progress: 100, hosts_discovered: 45, services_found: 127, vulnerabilities_found: 23, created_at: new Date(Date.now() - 3600000).toISOString(), completed_at: new Date().toISOString() },
      { id: '2', name: 'DMZ Assessment', targets: ['10.0.0.0/24'], status: 'running', progress: 67, hosts_discovered: 12, services_found: 34, vulnerabilities_found: 0, created_at: new Date(Date.now() - 1800000).toISOString() },
      { id: '3', name: 'Database Servers', targets: ['192.168.2.10', '192.168.2.11'], status: 'completed', progress: 100, hosts_discovered: 8, services_found: 24, vulnerabilities_found: 7, created_at: new Date(Date.now() - 86400000).toISOString(), completed_at: new Date(Date.now() - 82800000).toISOString() },
      { id: '4', name: 'Weekly Scan', targets: ['10.10.0.0/16'], status: 'failed', progress: 23, hosts_discovered: 5, services_found: 12, vulnerabilities_found: 0, error_message: 'Connection timeout', created_at: new Date(Date.now() - 172800000).toISOString() },
      { id: '5', name: 'External Perimeter', targets: ['203.0.113.0/24'], status: 'pending', progress: 0, hosts_discovered: 0, services_found: 0, vulnerabilities_found: 0, created_at: new Date().toISOString() },
    ]
  })
  
  const cancelMutation = useMutation({
    mutationFn: (id: string) => scansApi.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scans'] })
      toast.success('Scan cancelled')
    },
    onError: () => {
      toast.error('Failed to cancel scan')
    }
  })
  
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-400" />
      case 'running':
        return <Loader2 className="w-5 h-5 text-emerald-400 animate-spin" />
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-400" />
      case 'cancelled':
        return <AlertCircle className="w-5 h-5 text-yellow-400" />
      default:
        return <Clock className="w-5 h-5 text-slate-400" />
    }
  }
  
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Scans</h1>
          <p className="text-slate-400 text-sm mt-1">
            Vulnerability scanning and discovery
          </p>
        </div>
        <button 
          onClick={() => setShowNewScan(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          New Scan
        </button>
      </div>
      
      {/* Scans list */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="card p-12 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-emerald-500"></div>
          </div>
        ) : (
          scans?.map((scan: any) => (
            <div key={scan.id} className="card card-hover p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="mt-1">
                    {getStatusIcon(scan.status)}
                  </div>
                  <div>
                    <Link 
                      to={`/scans/${scan.id}`}
                      className="text-lg font-medium text-slate-100 hover:text-emerald-400"
                    >
                      {scan.name}
                    </Link>
                    <div className="flex items-center gap-4 mt-1 text-sm text-slate-500">
                      <span className="font-mono">{scan.targets.join(', ')}</span>
                      <span>•</span>
                      <span>{formatDistanceToNow(new Date(scan.created_at), { addSuffix: true })}</span>
                    </div>
                    
                    {/* Progress bar for running scans */}
                    {scan.status === 'running' && (
                      <div className="mt-3 flex items-center gap-3">
                        <div className="w-48 h-2 bg-slate-700 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-emerald-500 rounded-full transition-all"
                            style={{ width: `${scan.progress}%` }}
                          />
                        </div>
                        <span className="text-sm text-emerald-400 font-mono">{scan.progress}%</span>
                      </div>
                    )}
                    
                    {/* Error message for failed scans */}
                    {scan.status === 'failed' && scan.error_message && (
                      <p className="mt-2 text-sm text-red-400">
                        Error: {scan.error_message}
                      </p>
                    )}
                    
                    {/* Stats */}
                    <div className="flex items-center gap-6 mt-3">
                      <div className="text-sm">
                        <span className="text-slate-500">Hosts: </span>
                        <span className="text-slate-300 font-medium">{scan.hosts_discovered}</span>
                      </div>
                      <div className="text-sm">
                        <span className="text-slate-500">Services: </span>
                        <span className="text-slate-300 font-medium">{scan.services_found}</span>
                      </div>
                      {scan.status === 'completed' && (
                        <div className="text-sm">
                          <span className="text-slate-500">Vulnerabilities: </span>
                          <span className={clsx(
                            "font-medium",
                            scan.vulnerabilities_found > 0 ? "text-amber-400" : "text-green-400"
                          )}>
                            {scan.vulnerabilities_found}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  {scan.status === 'running' && (
                    <button 
                      onClick={() => cancelMutation.mutate(scan.id)}
                      className="btn-danger flex items-center gap-2 text-sm"
                    >
                      <Square className="w-3 h-3" />
                      Cancel
                    </button>
                  )}
                  {scan.status === 'pending' && (
                    <button className="btn-primary flex items-center gap-2 text-sm">
                      <Play className="w-3 h-3" />
                      Start
                    </button>
                  )}
                  <Link 
                    to={`/scans/${scan.id}`}
                    className="btn-ghost flex items-center gap-1 text-sm"
                  >
                    Details
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      
      {/* New Scan Modal */}
      {showNewScan && (
        <NewScanModal onClose={() => setShowNewScan(false)} />
      )}
    </div>
  )
}

function NewScanModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('')
  const [targets, setTargets] = useState('')
  const [portRange, setPortRange] = useState('1-1000')
  const [scanType, setScanType] = useState('full')
  const queryClient = useQueryClient()
  
  const createMutation = useMutation({
    mutationFn: (data: any) => scansApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scans'] })
      toast.success('Scan started')
      onClose()
    },
    onError: () => {
      toast.error('Failed to create scan')
    }
  })
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMutation.mutate({
      name,
      targets: targets.split('\n').map(t => t.trim()).filter(Boolean),
      port_range: portRange,
      scan_type: scanType
    })
  }
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-slate-900 border border-slate-700 rounded-xl w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
          <h2 className="text-xl font-semibold">New Vulnerability Scan</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Scan Name
            </label>
            <input
              type="text"
              className="input"
              placeholder="e.g., Production Network Scan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Targets
            </label>
            <textarea
              className="input min-h-[100px] font-mono text-sm"
              placeholder="Enter IP addresses, hostnames, or CIDR ranges (one per line)&#10;e.g.,&#10;192.168.1.0/24&#10;10.0.0.1&#10;server.example.com"
              value={targets}
              onChange={(e) => setTargets(e.target.value)}
              required
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Scan Type
              </label>
              <select 
                className="input"
                value={scanType}
                onChange={(e) => setScanType(e.target.value)}
              >
                <option value="quick">Quick (Top 100 ports)</option>
                <option value="full">Full (All specified ports)</option>
                <option value="stealth">Stealth (Slower, less detectable)</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Port Range
              </label>
              <input
                type="text"
                className="input font-mono"
                placeholder="1-1000"
                value={portRange}
                onChange={(e) => setPortRange(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex items-center gap-3 pt-4">
            <button 
              type="submit" 
              className="btn-primary flex-1 flex items-center justify-center gap-2"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Starting...
                </>
              ) : (
                <>
                  <Radar className="w-4 h-4" />
                  Start Scan
                </>
              )}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
