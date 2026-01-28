import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { 
  Server, 
  Search, 
  Filter, 
  Plus, 
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  AlertTriangle
} from 'lucide-react'
import { assetsApi } from '../api/client'
import clsx from 'clsx'

export default function AssetsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  
  const search = searchParams.get('search') || ''
  const environment = searchParams.get('environment') || ''
  const criticality = searchParams.get('criticality') || ''
  const status = searchParams.get('status') || ''
  
  const { data: assets, isLoading } = useQuery({
    queryKey: ['assets', { search, environment, criticality, status }],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (search) params.search = search
      if (environment) params.environment = environment
      if (criticality) params.criticality = criticality
      if (status) params.status = status
      
      const response = await assetsApi.list(params)
      return response.data
    },
    placeholderData: [
      { id: '1', ip_address: '192.168.1.1', hostname: 'web-server-01', environment: 'production', criticality: 'high', status: 'active', os_family: 'linux', open_findings_count: 5, critical_findings_count: 1 },
      { id: '2', ip_address: '192.168.1.2', hostname: 'db-server-01', environment: 'production', criticality: 'critical', status: 'active', os_family: 'linux', open_findings_count: 3, critical_findings_count: 0 },
      { id: '3', ip_address: '192.168.1.10', hostname: 'app-server-01', environment: 'staging', criticality: 'medium', status: 'active', os_family: 'linux', open_findings_count: 12, critical_findings_count: 2 },
      { id: '4', ip_address: '192.168.1.20', hostname: 'dev-workstation', environment: 'development', criticality: 'low', status: 'active', os_family: 'windows', open_findings_count: 1, critical_findings_count: 0 },
      { id: '5', ip_address: '192.168.1.50', hostname: 'mail-server', environment: 'production', criticality: 'high', status: 'active', os_family: 'linux', open_findings_count: 8, critical_findings_count: 1 },
    ]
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
  
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Assets</h1>
          <p className="text-slate-400 text-sm mt-1">
            {assets?.length || 0} assets discovered
          </p>
        </div>
        <button className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Add Asset
        </button>
      </div>
      
      {/* Search and filters */}
      <div className="card p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search by IP or hostname..."
              className="input pl-10"
              value={search}
              onChange={(e) => updateFilter('search', e.target.value)}
            />
          </div>
          
          {/* Filter toggle */}
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={clsx(
              "btn-secondary flex items-center gap-2",
              showFilters && "bg-slate-700"
            )}
          >
            <Filter className="w-4 h-4" />
            Filters
            {(environment || criticality || status) && (
              <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-400 text-xs rounded">
                Active
              </span>
            )}
          </button>
        </div>
        
        {/* Filter options */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-slate-700/50 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Environment</label>
              <select 
                className="input"
                value={environment}
                onChange={(e) => updateFilter('environment', e.target.value)}
              >
                <option value="">All environments</option>
                <option value="production">Production</option>
                <option value="staging">Staging</option>
                <option value="development">Development</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Criticality</label>
              <select 
                className="input"
                value={criticality}
                onChange={(e) => updateFilter('criticality', e.target.value)}
              >
                <option value="">All criticalities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Status</label>
              <select 
                className="input"
                value={status}
                onChange={(e) => updateFilter('status', e.target.value)}
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="decommissioned">Decommissioned</option>
              </select>
            </div>
          </div>
        )}
      </div>
      
      {/* Assets table */}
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
                  <th className="table-header">Asset</th>
                  <th className="table-header">Environment</th>
                  <th className="table-header">Criticality</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Findings</th>
                  <th className="table-header"></th>
                </tr>
              </thead>
              <tbody>
                {assets?.map((asset: any) => (
                  <tr key={asset.id} className="table-row">
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center">
                          <Server className="w-5 h-5 text-slate-400" />
                        </div>
                        <div>
                          <Link 
                            to={`/assets/${asset.id}`}
                            className="font-medium text-slate-100 hover:text-emerald-400"
                          >
                            {asset.hostname || asset.ip_address}
                          </Link>
                          <p className="text-xs text-slate-500 font-mono">{asset.ip_address}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className="text-sm capitalize">{asset.environment || '—'}</span>
                    </td>
                    <td className="table-cell">
                      <span className={clsx(
                        "badge",
                        asset.criticality === 'critical' && "badge-critical",
                        asset.criticality === 'high' && "badge-high",
                        asset.criticality === 'medium' && "badge-medium",
                        asset.criticality === 'low' && "badge-low"
                      )}>
                        {asset.criticality}
                      </span>
                    </td>
                    <td className="table-cell">
                      <span className={clsx(
                        "inline-flex items-center gap-1.5 text-sm",
                        asset.status === 'active' ? "text-green-400" :
                        asset.status === 'inactive' ? "text-yellow-400" : "text-slate-400"
                      )}>
                        <span className={clsx(
                          "w-2 h-2 rounded-full",
                          asset.status === 'active' ? "bg-green-400" :
                          asset.status === 'inactive' ? "bg-yellow-400" : "bg-slate-400"
                        )} />
                        {asset.status}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        {asset.critical_findings_count > 0 && (
                          <span className="flex items-center gap-1 text-red-400 text-sm">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {asset.critical_findings_count}
                          </span>
                        )}
                        <span className="text-sm text-slate-400">
                          {asset.open_findings_count} open
                        </span>
                      </div>
                    </td>
                    <td className="table-cell text-right">
                      <Link 
                        to={`/assets/${asset.id}`}
                        className="text-slate-400 hover:text-emerald-400 p-2 inline-block"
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
        
        {/* Pagination */}
        <div className="px-6 py-4 border-t border-slate-800/50 flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Showing 1-{assets?.length || 0} of {assets?.length || 0} assets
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
