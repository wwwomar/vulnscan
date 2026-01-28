import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { 
  Bug, 
  Search, 
  Filter, 
  ExternalLink,
  AlertTriangle,
  Shield,
  Calendar
} from 'lucide-react'
import { vulnerabilitiesApi } from '../api/client'
import { formatDistanceToNow, format } from 'date-fns'
import clsx from 'clsx'

export default function VulnerabilitiesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  
  const search = searchParams.get('search') || ''
  const severity = searchParams.get('severity') || ''
  const exploitAvailable = searchParams.get('exploit') || ''
  
  const { data: vulnerabilities, isLoading } = useQuery({
    queryKey: ['vulnerabilities', { search, severity, exploitAvailable }],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (search) params.search = search
      if (severity) params.severity = severity
      if (exploitAvailable) params.exploit_available = exploitAvailable
      
      const response = await vulnerabilitiesApi.list(params)
      return response.data
    },
    placeholderData: [
      { id: '1', cve_id: 'CVE-2024-1234', title: 'OpenSSH Remote Code Execution', description: 'A critical vulnerability in OpenSSH allows remote attackers to execute arbitrary code via specially crafted packets.', cvss_v3_score: 9.8, severity: 'critical', exploit_available: true, patch_available: true, affected_assets_count: 12, published_date: '2024-01-15T00:00:00Z' },
      { id: '2', cve_id: 'CVE-2024-5678', title: 'Apache HTTP Server Denial of Service', description: 'Apache HTTP Server is vulnerable to a denial of service attack via malformed HTTP/2 requests.', cvss_v3_score: 7.5, severity: 'high', exploit_available: true, patch_available: true, affected_assets_count: 8, published_date: '2024-01-10T00:00:00Z' },
      { id: '3', cve_id: 'CVE-2024-9012', title: 'nginx Information Disclosure', description: 'nginx is vulnerable to information disclosure via specific URI patterns that bypass access controls.', cvss_v3_score: 5.3, severity: 'medium', exploit_available: false, patch_available: true, affected_assets_count: 5, published_date: '2024-01-08T00:00:00Z' },
      { id: '4', cve_id: 'CVE-2024-3456', title: 'MySQL Authentication Bypass', description: 'MySQL server allows authentication bypass in certain configurations due to improper input validation.', cvss_v3_score: 8.1, severity: 'high', exploit_available: true, patch_available: false, affected_assets_count: 3, published_date: '2024-01-05T00:00:00Z' },
      { id: '5', cve_id: 'CVE-2024-7890', title: 'Redis Cache Poisoning', description: 'Redis is vulnerable to cache poisoning attacks that can lead to data corruption or denial of service.', cvss_v3_score: 6.5, severity: 'medium', exploit_available: false, patch_available: true, affected_assets_count: 2, published_date: '2024-01-02T00:00:00Z' },
      { id: '6', cve_id: 'CVE-2024-2345', title: 'PostgreSQL SQL Injection', description: 'PostgreSQL is vulnerable to SQL injection in specific stored procedures under certain conditions.', cvss_v3_score: 9.1, severity: 'critical', exploit_available: true, patch_available: true, affected_assets_count: 4, published_date: '2023-12-28T00:00:00Z' },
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
          <h1 className="text-2xl font-bold">Vulnerabilities</h1>
          <p className="text-slate-400 text-sm mt-1">
            CVE database and known vulnerabilities
          </p>
        </div>
      </div>
      
      {/* Search and filters */}
      <div className="card p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search by CVE ID or description..."
              className="input pl-10"
              value={search}
              onChange={(e) => updateFilter('search', e.target.value)}
            />
          </div>
          
          <select 
            className="input w-auto"
            value={severity}
            onChange={(e) => updateFilter('severity', e.target.value)}
          >
            <option value="">All severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={clsx(
              "btn-secondary flex items-center gap-2",
              showFilters && "bg-slate-700"
            )}
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>
        </div>
        
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-slate-700/50 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Exploit Available</label>
              <select 
                className="input"
                value={exploitAvailable}
                onChange={(e) => updateFilter('exploit', e.target.value)}
              >
                <option value="">Any</option>
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Patch Available</label>
              <select className="input">
                <option value="">Any</option>
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">CVSS Score</label>
              <select className="input">
                <option value="">Any score</option>
                <option value="9-10">9.0 - 10.0 (Critical)</option>
                <option value="7-9">7.0 - 8.9 (High)</option>
                <option value="4-7">4.0 - 6.9 (Medium)</option>
                <option value="0-4">0.1 - 3.9 (Low)</option>
              </select>
            </div>
          </div>
        )}
      </div>
      
      {/* Vulnerabilities grid */}
      {isLoading ? (
        <div className="card p-12 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-emerald-500"></div>
        </div>
      ) : (
        <div className="grid gap-4">
          {vulnerabilities?.map((vuln: any) => (
            <div key={vuln.id} className="card card-hover p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`badge-${vuln.severity}`}>
                      {vuln.severity}
                    </span>
                    <span className="font-mono text-sm text-emerald-400">{vuln.cve_id}</span>
                    {vuln.exploit_available && (
                      <span className="badge bg-red-500/20 text-red-400 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Exploit
                      </span>
                    )}
                    {vuln.patch_available && (
                      <span className="badge bg-green-500/20 text-green-400 flex items-center gap-1">
                        <Shield className="w-3 h-3" />
                        Patch
                      </span>
                    )}
                  </div>
                  
                  <h3 className="text-lg font-medium text-slate-100 mb-2">
                    {vuln.title}
                  </h3>
                  
                  <p className="text-sm text-slate-400 line-clamp-2 mb-3">
                    {vuln.description}
                  </p>
                  
                  <div className="flex items-center gap-6 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">CVSS:</span>
                      <span className={clsx(
                        "font-mono font-medium",
                        vuln.cvss_v3_score >= 9 ? "text-red-400" :
                        vuln.cvss_v3_score >= 7 ? "text-orange-400" :
                        vuln.cvss_v3_score >= 4 ? "text-yellow-400" : "text-green-400"
                      )}>
                        {vuln.cvss_v3_score.toFixed(1)}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">Affected Assets:</span>
                      <span className={clsx(
                        "font-medium",
                        vuln.affected_assets_count > 0 ? "text-amber-400" : "text-slate-400"
                      )}>
                        {vuln.affected_assets_count}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2 text-slate-500">
                      <Calendar className="w-4 h-4" />
                      Published {format(new Date(vuln.published_date), 'MMM d, yyyy')}
                    </div>
                  </div>
                </div>
                
                <a 
                  href={`https://nvd.nist.gov/vuln/detail/${vuln.cve_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost flex items-center gap-2 text-sm"
                >
                  NVD
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
