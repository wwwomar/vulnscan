import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams, Link } from 'react-router-dom'
import { 
  ArrowLeft,
  AlertTriangle,
  Server,
  Calendar,
  User,
  Clock,
  ExternalLink,
  CheckCircle,
  XCircle,
  MessageSquare,
  Link as LinkIcon
} from 'lucide-react'
import { findingsApi } from '../api/client'
import { format, formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const STATUS_OPTIONS = [
  { value: 'open', label: 'Open', color: 'text-red-400' },
  { value: 'in_progress', label: 'In Progress', color: 'text-blue-400' },
  { value: 'resolved', label: 'Resolved', color: 'text-green-400' },
  { value: 'accepted_risk', label: 'Accepted Risk', color: 'text-yellow-400' },
  { value: 'false_positive', label: 'False Positive', color: 'text-slate-400' },
]

export default function FindingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [showResolveModal, setShowResolveModal] = useState(false)
  const queryClient = useQueryClient()
  
  const { data: finding, isLoading } = useQuery({
    queryKey: ['finding', id],
    queryFn: async () => {
      const response = await findingsApi.get(id!)
      return response.data
    },
    placeholderData: {
      id: '1',
      title: 'CVE-2024-1234 - OpenSSH Remote Code Execution',
      description: 'A critical vulnerability in OpenSSH versions prior to 9.0 allows remote attackers to execute arbitrary code via specially crafted authentication packets. This vulnerability can be exploited without authentication and grants full system access.',
      severity: 'critical',
      status: 'open',
      asset_id: '1',
      asset_ip: '192.168.1.45',
      asset_hostname: 'web-server-01',
      cve_id: 'CVE-2024-1234',
      cvss_score: 9.8,
      evidence: 'Port 22 running OpenSSH 8.4p1 - vulnerable version detected via banner grab.',
      affected_component: 'OpenSSH 8.4p1',
      first_found: new Date(Date.now() - 86400000).toISOString(),
      last_found: new Date().toISOString(),
      times_found: 3,
      assigned_to: null,
      due_date: null,
      remediation_notes: null
    }
  })
  
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => findingsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finding', id] })
      toast.success('Finding updated')
    },
    onError: () => {
      toast.error('Failed to update finding')
    }
  })
  
  const resolveMutation = useMutation({
    mutationFn: ({ id, notes }: { id: string; notes?: string }) => findingsApi.resolve(id, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finding', id] })
      setShowResolveModal(false)
      toast.success('Finding resolved')
    },
    onError: () => {
      toast.error('Failed to resolve finding')
    }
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
      <Link to="/findings" className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-100">
        <ArrowLeft className="w-4 h-4" />
        Back to Findings
      </Link>
      
      {/* Header */}
      <div className="card p-6">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className={`badge-${finding.severity}`}>{finding.severity}</span>
              {finding.cve_id && (
                <a 
                  href={`https://nvd.nist.gov/vuln/detail/${finding.cve_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-sm text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                >
                  {finding.cve_id}
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <h1 className="text-2xl font-bold">{finding.title}</h1>
          </div>
          
          <div className="flex items-center gap-2">
            {finding.status !== 'resolved' && (
              <button 
                onClick={() => setShowResolveModal(true)}
                className="btn-primary flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                Resolve
              </button>
            )}
          </div>
        </div>
        
        {/* Status and assignment */}
        <div className="flex flex-wrap items-center gap-6 mt-6 pt-6 border-t border-slate-700/50">
          <div>
            <p className="text-xs text-slate-500 uppercase mb-2">Status</p>
            <select 
              className="input w-auto"
              value={finding.status}
              onChange={(e) => updateMutation.mutate({ id: id!, data: { status: e.target.value } })}
            >
              {STATUS_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          
          <div>
            <p className="text-xs text-slate-500 uppercase mb-2">Assigned To</p>
            <select 
              className="input w-auto"
              value={finding.assigned_to || ''}
              onChange={(e) => updateMutation.mutate({ id: id!, data: { assigned_to: e.target.value || null } })}
            >
              <option value="">Unassigned</option>
              <option value="john">John Doe</option>
              <option value="jane">Jane Smith</option>
            </select>
          </div>
          
          <div>
            <p className="text-xs text-slate-500 uppercase mb-2">Due Date</p>
            <input 
              type="date"
              className="input w-auto"
              value={finding.due_date ? format(new Date(finding.due_date), 'yyyy-MM-dd') : ''}
              onChange={(e) => updateMutation.mutate({ id: id!, data: { due_date: e.target.value || null } })}
            />
          </div>
          
          <div>
            <p className="text-xs text-slate-500 uppercase mb-2">CVSS Score</p>
            <span className={clsx(
              "text-2xl font-bold font-mono",
              finding.cvss_score >= 9 ? "text-red-400" :
              finding.cvss_score >= 7 ? "text-orange-400" :
              finding.cvss_score >= 4 ? "text-yellow-400" : "text-green-400"
            )}>
              {finding.cvss_score?.toFixed(1) || '—'}
            </span>
          </div>
        </div>
      </div>
      
      {/* Details grid */}
      <div className="grid md:grid-cols-3 gap-6">
        {/* Description */}
        <div className="md:col-span-2 space-y-6">
          <div className="card p-6">
            <h3 className="text-sm font-mono text-slate-400 mb-4">DESCRIPTION</h3>
            <p className="text-slate-300 leading-relaxed">{finding.description}</p>
          </div>
          
          {finding.evidence && (
            <div className="card p-6">
              <h3 className="text-sm font-mono text-slate-400 mb-4">EVIDENCE</h3>
              <pre className="text-sm text-slate-300 bg-slate-800/50 p-4 rounded-lg overflow-x-auto font-mono">
                {finding.evidence}
              </pre>
            </div>
          )}
          
          <div className="card p-6">
            <h3 className="text-sm font-mono text-slate-400 mb-4">REMEDIATION</h3>
            <div className="prose prose-invert prose-sm max-w-none">
              <p className="text-slate-300">
                Update OpenSSH to version 9.0 or later. Apply the security patch from your distribution's package manager:
              </p>
              <pre className="text-sm bg-slate-800/50 p-4 rounded-lg overflow-x-auto">
{`# Ubuntu/Debian
sudo apt update && sudo apt upgrade openssh-server

# RHEL/CentOS
sudo yum update openssh-server

# After update, restart the service
sudo systemctl restart sshd`}
              </pre>
            </div>
          </div>
          
          {/* Notes */}
          <div className="card p-6">
            <h3 className="text-sm font-mono text-slate-400 mb-4">NOTES</h3>
            <textarea 
              className="input min-h-[100px]"
              placeholder="Add remediation notes..."
              value={finding.remediation_notes || ''}
              onChange={(e) => updateMutation.mutate({ id: id!, data: { remediation_notes: e.target.value } })}
            />
          </div>
        </div>
        
        {/* Sidebar */}
        <div className="space-y-6">
          {/* Affected Asset */}
          <div className="card p-6">
            <h3 className="text-sm font-mono text-slate-400 mb-4">AFFECTED ASSET</h3>
            <Link 
              to={`/assets/${finding.asset_id}`}
              className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <Server className="w-8 h-8 text-slate-400" />
              <div>
                <p className="font-medium">{finding.asset_hostname || finding.asset_ip}</p>
                <p className="text-xs text-slate-500 font-mono">{finding.asset_ip}</p>
              </div>
            </Link>
            
            {finding.affected_component && (
              <div className="mt-4">
                <p className="text-xs text-slate-500 uppercase mb-1">Affected Component</p>
                <p className="text-sm font-mono">{finding.affected_component}</p>
              </div>
            )}
          </div>
          
          {/* Timeline */}
          <div className="card p-6">
            <h3 className="text-sm font-mono text-slate-400 mb-4">TIMELINE</h3>
            <dl className="space-y-4">
              <div>
                <dt className="text-xs text-slate-500 uppercase">First Found</dt>
                <dd className="mt-1 text-sm">
                  {format(new Date(finding.first_found), 'PPpp')}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 uppercase">Last Found</dt>
                <dd className="mt-1 text-sm">
                  {format(new Date(finding.last_found), 'PPpp')}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 uppercase">Times Detected</dt>
                <dd className="mt-1 text-sm">{finding.times_found}</dd>
              </div>
            </dl>
          </div>
          
          {/* References */}
          <div className="card p-6">
            <h3 className="text-sm font-mono text-slate-400 mb-4">REFERENCES</h3>
            <ul className="space-y-2">
              {finding.cve_id && (
                <li>
                  <a 
                    href={`https://nvd.nist.gov/vuln/detail/${finding.cve_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-emerald-400 hover:text-emerald-300 flex items-center gap-2"
                  >
                    <LinkIcon className="w-4 h-4" />
                    NVD Entry
                  </a>
                </li>
              )}
              {finding.cve_id && (
                <li>
                  <a 
                    href={`https://cve.mitre.org/cgi-bin/cvename.cgi?name=${finding.cve_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-emerald-400 hover:text-emerald-300 flex items-center gap-2"
                  >
                    <LinkIcon className="w-4 h-4" />
                    MITRE CVE
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
      
      {/* Resolve Modal */}
      {showResolveModal && (
        <ResolveModal 
          onClose={() => setShowResolveModal(false)}
          onResolve={(notes) => resolveMutation.mutate({ id: id!, notes })}
          isLoading={resolveMutation.isPending}
        />
      )}
    </div>
  )
}

function ResolveModal({ 
  onClose, 
  onResolve, 
  isLoading 
}: { 
  onClose: () => void
  onResolve: (notes?: string) => void
  isLoading: boolean
}) {
  const [notes, setNotes] = useState('')
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-slate-900 border border-slate-700 rounded-xl w-full max-w-md shadow-2xl">
        <div className="p-6">
          <h2 className="text-xl font-semibold mb-4">Resolve Finding</h2>
          <p className="text-slate-400 text-sm mb-4">
            Please provide details about how this finding was resolved.
          </p>
          <textarea 
            className="input min-h-[120px]"
            placeholder="Describe the remediation steps taken..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div className="flex items-center gap-3 mt-4">
            <button 
              onClick={() => onResolve(notes)}
              className="btn-primary flex-1 flex items-center justify-center gap-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Mark as Resolved
                </>
              )}
            </button>
            <button onClick={onClose} className="btn-secondary">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
