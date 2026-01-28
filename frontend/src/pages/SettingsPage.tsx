import { useState } from 'react'
import { 
  User, 
  Bell, 
  Key, 
  Shield,
  Moon,
  Globe,
  Mail,
  Slack,
  Webhook,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Check
} from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'api-keys', label: 'API Keys', icon: Key },
]

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile')
  const { user } = useAuthStore()
  
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-slate-400 text-sm mt-1">
          Manage your account and preferences
        </p>
      </div>
      
      <div className="flex flex-col md:flex-row gap-6">
        {/* Sidebar */}
        <div className="w-full md:w-64 shrink-0">
          <nav className="card p-2 space-y-1">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors",
                  activeTab === tab.id
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/50"
                )}
              >
                <tab.icon className="w-5 h-5" />
                <span className="text-sm font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>
        
        {/* Content */}
        <div className="flex-1">
          {activeTab === 'profile' && <ProfileSettings user={user} />}
          {activeTab === 'security' && <SecuritySettings />}
          {activeTab === 'notifications' && <NotificationSettings />}
          {activeTab === 'api-keys' && <APIKeySettings />}
        </div>
      </div>
    </div>
  )
}

function ProfileSettings({ user }: { user: any }) {
  const [fullName, setFullName] = useState(user?.full_name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [username, setUsername] = useState(user?.username || '')
  
  const handleSave = () => {
    toast.success('Profile updated')
  }
  
  return (
    <div className="card p-6 space-y-6">
      <div>
        <h2 className="text-lg font-semibold mb-1">Profile Information</h2>
        <p className="text-sm text-slate-500">Update your personal details</p>
      </div>
      
      <div className="flex items-center gap-6">
        <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center">
          <User className="w-10 h-10 text-emerald-400" />
        </div>
        <div>
          <button className="btn-secondary text-sm">Change Avatar</button>
          <p className="text-xs text-slate-500 mt-2">JPG, GIF or PNG. 1MB max.</p>
        </div>
      </div>
      
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">Full Name</label>
          <input 
            type="text" 
            className="input"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">Username</label>
          <input 
            type="text" 
            className="input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-300 mb-2">Email</label>
          <input 
            type="email" 
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>
      
      <div className="pt-4 border-t border-slate-700/50">
        <button onClick={handleSave} className="btn-primary">Save Changes</button>
      </div>
    </div>
  )
}

function SecuritySettings() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)
  
  const handleChangePassword = () => {
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    toast.success('Password changed')
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
  }
  
  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-1">Change Password</h2>
          <p className="text-sm text-slate-500">Update your password regularly for security</p>
        </div>
        
        <div className="space-y-4 max-w-md">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Current Password</label>
            <div className="relative">
              <input 
                type={showPasswords ? 'text' : 'password'}
                className="input pr-10"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPasswords(!showPasswords)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
              >
                {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">New Password</label>
            <input 
              type={showPasswords ? 'text' : 'password'}
              className="input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Confirm New Password</label>
            <input 
              type={showPasswords ? 'text' : 'password'}
              className="input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          
          <button onClick={handleChangePassword} className="btn-primary">
            Update Password
          </button>
        </div>
      </div>
      
      <div className="card p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-1">Two-Factor Authentication</h2>
          <p className="text-sm text-slate-500">Add an extra layer of security to your account</p>
        </div>
        
        <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-slate-400" />
            <div>
              <p className="font-medium">Authenticator App</p>
              <p className="text-sm text-slate-500">Not configured</p>
            </div>
          </div>
          <button className="btn-secondary text-sm">Enable</button>
        </div>
      </div>
      
      <div className="card p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-1">Active Sessions</h2>
          <p className="text-sm text-slate-500">Manage your active login sessions</p>
        </div>
        
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg">
            <div className="flex items-center gap-3">
              <Globe className="w-5 h-5 text-emerald-400" />
              <div>
                <p className="font-medium">Current Session</p>
                <p className="text-xs text-slate-500">Chrome on macOS • Last active now</p>
              </div>
            </div>
            <span className="badge bg-emerald-500/20 text-emerald-400">Active</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function NotificationSettings() {
  const [emailNotifs, setEmailNotifs] = useState(true)
  const [criticalAlerts, setCriticalAlerts] = useState(true)
  const [scanComplete, setScanComplete] = useState(true)
  const [weeklyDigest, setWeeklyDigest] = useState(false)
  
  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-1">Email Notifications</h2>
          <p className="text-sm text-slate-500">Configure when you receive email alerts</p>
        </div>
        
        <div className="space-y-4">
          <label className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg cursor-pointer">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-slate-400" />
              <div>
                <p className="font-medium">Email Notifications</p>
                <p className="text-sm text-slate-500">Receive notifications via email</p>
              </div>
            </div>
            <input 
              type="checkbox"
              checked={emailNotifs}
              onChange={(e) => setEmailNotifs(e.target.checked)}
              className="w-5 h-5 rounded bg-slate-700 border-slate-600 text-emerald-500"
            />
          </label>
          
          <label className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg cursor-pointer">
            <div>
              <p className="font-medium">Critical Vulnerability Alerts</p>
              <p className="text-sm text-slate-500">Immediate alerts for critical findings</p>
            </div>
            <input 
              type="checkbox"
              checked={criticalAlerts}
              onChange={(e) => setCriticalAlerts(e.target.checked)}
              className="w-5 h-5 rounded bg-slate-700 border-slate-600 text-emerald-500"
            />
          </label>
          
          <label className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg cursor-pointer">
            <div>
              <p className="font-medium">Scan Completion</p>
              <p className="text-sm text-slate-500">Notify when scans complete</p>
            </div>
            <input 
              type="checkbox"
              checked={scanComplete}
              onChange={(e) => setScanComplete(e.target.checked)}
              className="w-5 h-5 rounded bg-slate-700 border-slate-600 text-emerald-500"
            />
          </label>
          
          <label className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg cursor-pointer">
            <div>
              <p className="font-medium">Weekly Digest</p>
              <p className="text-sm text-slate-500">Summary of activity each week</p>
            </div>
            <input 
              type="checkbox"
              checked={weeklyDigest}
              onChange={(e) => setWeeklyDigest(e.target.checked)}
              className="w-5 h-5 rounded bg-slate-700 border-slate-600 text-emerald-500"
            />
          </label>
        </div>
      </div>
      
      <div className="card p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-1">Integrations</h2>
          <p className="text-sm text-slate-500">Connect with external services</p>
        </div>
        
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg">
            <div className="flex items-center gap-3">
              <Slack className="w-5 h-5 text-slate-400" />
              <div>
                <p className="font-medium">Slack</p>
                <p className="text-sm text-slate-500">Send alerts to Slack channels</p>
              </div>
            </div>
            <button className="btn-secondary text-sm">Connect</button>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg">
            <div className="flex items-center gap-3">
              <Webhook className="w-5 h-5 text-slate-400" />
              <div>
                <p className="font-medium">Webhooks</p>
                <p className="text-sm text-slate-500">Send events to custom endpoints</p>
              </div>
            </div>
            <button className="btn-secondary text-sm">Configure</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function APIKeySettings() {
  const [showNewKey, setShowNewKey] = useState(false)
  const [newKeyName, setNewKeyName] = useState('')
  const [generatedKey, setGeneratedKey] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  
  const apiKeys = [
    { id: '1', name: 'Production Integration', prefix: 'vsk_prod_', created: '2024-01-15', last_used: '2 hours ago' },
    { id: '2', name: 'CI/CD Pipeline', prefix: 'vsk_cicd_', created: '2024-01-10', last_used: '1 day ago' },
  ]
  
  const handleCreateKey = () => {
    setGeneratedKey('vsk_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15))
  }
  
  const handleCopy = () => {
    if (generatedKey) {
      navigator.clipboard.writeText(generatedKey)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }
  
  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold mb-1">API Keys</h2>
            <p className="text-sm text-slate-500">Manage API keys for integrations</p>
          </div>
          <button 
            onClick={() => setShowNewKey(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            New API Key
          </button>
        </div>
        
        {/* New key form */}
        {showNewKey && (
          <div className="mb-6 p-4 bg-slate-800/50 rounded-lg border border-slate-700">
            {!generatedKey ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Key Name</label>
                  <input 
                    type="text"
                    className="input"
                    placeholder="e.g., Production Integration"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <button onClick={handleCreateKey} className="btn-primary text-sm">
                    Generate Key
                  </button>
                  <button onClick={() => setShowNewKey(false)} className="btn-ghost text-sm">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                  <p className="text-sm text-emerald-400 mb-2">
                    ⚠️ Copy this key now. It won't be shown again.
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 p-2 bg-slate-900 rounded font-mono text-sm break-all">
                      {generatedKey}
                    </code>
                    <button onClick={handleCopy} className="btn-secondary p-2">
                      {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setShowNewKey(false)
                    setGeneratedKey(null)
                    setNewKeyName('')
                  }} 
                  className="btn-primary text-sm"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        )}
        
        {/* Existing keys */}
        <div className="space-y-3">
          {apiKeys.map((key) => (
            <div key={key.id} className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg">
              <div className="flex items-center gap-3">
                <Key className="w-5 h-5 text-slate-400" />
                <div>
                  <p className="font-medium">{key.name}</p>
                  <p className="text-xs text-slate-500 font-mono">{key.prefix}••••••••</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-xs text-slate-500">Last used {key.last_used}</span>
                <button className="text-red-400 hover:text-red-300 p-2">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      <div className="card p-6">
        <h3 className="text-sm font-mono text-slate-400 mb-4">API USAGE</h3>
        <p className="text-slate-400 text-sm">
          Use the API key in the <code className="px-1.5 py-0.5 bg-slate-800 rounded">X-API-Key</code> header:
        </p>
        <pre className="mt-3 p-4 bg-slate-800/50 rounded-lg overflow-x-auto text-sm">
{`curl -X GET "https://api.vulnscan.io/api/v1/assets" \\
  -H "X-API-Key: vsk_your_api_key_here"`}
        </pre>
      </div>
    </div>
  )
}
