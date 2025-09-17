import React, { useState } from 'react'
import { useAuth } from '../auth/context'
import { auth } from '../auth/firebase'
import axios from 'axios'
import FormField from '../components/ui/FormField'
import Button from '../components/ui/Button'

export default function Settings() {
  const { profile, setProfile } = useAuth()
  const [activeTab, setActiveTab] = useState('general')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [success, setSuccess] = useState('')
  
  // General settings
  const [timezone, setTimezone] = useState(profile?.timezone || 'UTC')
  const [language, setLanguage] = useState(profile?.language || 'en')
  const [theme, setTheme] = useState(profile?.theme || 'light')
  
  // Notification settings
  const [emailNotifications, setEmailNotifications] = useState(profile?.emailNotifications ?? true)
  const [pushNotifications, setPushNotifications] = useState(profile?.pushNotifications ?? true)
  const [weeklyDigest, setWeeklyDigest] = useState(profile?.weeklyDigest ?? false)
  
  // Security settings
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(profile?.twoFactorEnabled ?? false)

  const timezoneOptions = [
    { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
    { value: 'America/New_York', label: 'Eastern Time (ET)' },
    { value: 'America/Chicago', label: 'Central Time (CT)' },
    { value: 'America/Denver', label: 'Mountain Time (MT)' },
    { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
    { value: 'Europe/London', label: 'GMT (Greenwich Mean Time)' },
    { value: 'Europe/Paris', label: 'CET (Central European Time)' },
    { value: 'Asia/Tokyo', label: 'JST (Japan Standard Time)' },
    { value: 'Australia/Sydney', label: 'AEST (Australian Eastern Time)' }
  ]

  const languageOptions = [
    { value: 'en', label: 'English' },
    { value: 'es', label: 'Español' },
    { value: 'fr', label: 'Français' },
    { value: 'de', label: 'Deutsch' },
    { value: 'it', label: 'Italiano' },
    { value: 'pt', label: 'Português' },
    { value: 'ja', label: '日本語' },
    { value: 'ko', label: '한국어' },
    { value: 'zh', label: '中文' }
  ]

  const themeOptions = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'auto', label: 'Auto (System)' }
  ]

  const saveGeneralSettings = async () => {
    setLoading(true)
    setErrors({})
    setSuccess('')
    
    try {
      const token = await auth.currentUser.getIdToken()
      const updates = { timezone, language, theme }
      
      const res = await axios.put(
        `${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/users/${profile.uid}`,
        updates,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      
      setProfile(res.data)
      setSuccess('General settings saved successfully!')
    } catch (err) {
      setErrors({ general: err.response?.data?.error || err.message })
    } finally {
      setLoading(false)
    }
  }

  const saveNotificationSettings = async () => {
    setLoading(true)
    setErrors({})
    setSuccess('')
    
    try {
      const token = await auth.currentUser.getIdToken()
      const updates = { emailNotifications, pushNotifications, weeklyDigest }
      
      const res = await axios.put(
        `${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/users/${profile.uid}`,
        updates,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      
      setProfile(res.data)
      setSuccess('Notification settings saved successfully!')
    } catch (err) {
      setErrors({ notifications: err.response?.data?.error || err.message })
    } finally {
      setLoading(false)
    }
  }

  const saveSecuritySettings = async () => {
    setLoading(true)
    setErrors({})
    setSuccess('')
    
    try {
      const token = await auth.currentUser.getIdToken()
      const updates = { twoFactorEnabled }
      
      const res = await axios.put(
        `${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/users/${profile.uid}`,
        updates,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      
      setProfile(res.data)
      setSuccess('Security settings saved successfully!')
    } catch (err) {
      setErrors({ security: err.response?.data?.error || err.message })
    } finally {
      setLoading(false)
    }
  }

  const tabs = [
    { id: 'general', label: 'General', icon: '⚙️' },
    { id: 'notifications', label: 'Notifications', icon: '🔔' },
    { id: 'security', label: 'Security', icon: '🔒' },
    { id: 'account', label: 'Account', icon: '👤' }
  ]

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '2rem' }}>
      <div className="dashboard-header">
        <h1 className="dashboard-title">Settings</h1>
        <p className="dashboard-subtitle">Manage your account settings and preferences</p>
      </div>

      {success && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: '8px',
          padding: '0.75rem 1rem',
          color: '#16a34a',
          fontSize: '0.875rem',
          marginBottom: '1.5rem'
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <polyline points="20,6 9,17 4,12"/>
          </svg>
          {success}
        </div>
      )}

      <div className="page-card" style={{ 
        display: 'grid', 
        gridTemplateColumns: '250px 1fr', 
        gap: '2rem',
        background: 'white',
        borderRadius: '12px',
        overflow: 'hidden',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
      }}>
        {/* Sidebar */}
        <div style={{ 
          background: '#f8fafc', 
          padding: '1.5rem 0',
          borderRight: '1px solid #e2e8f0'
        }}>
          <nav>
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem 1.5rem',
                  border: 'none',
                  background: activeTab === tab.id ? '#e0e7ff' : 'transparent',
                  color: activeTab === tab.id ? '#3730a3' : '#64748b',
                  fontSize: '0.875rem',
                  fontWeight: activeTab === tab.id ? '600' : '500',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  borderLeft: activeTab === tab.id ? '3px solid #3b82f6' : '3px solid transparent'
                }}
              >
                <span style={{ fontSize: '1.2rem' }}>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div style={{ padding: '2rem' }}>
          {activeTab === 'general' && (
            <div>
              <h2 style={{ 
                fontSize: '1.25rem', 
                fontWeight: '600', 
                marginBottom: '1.5rem', 
                color: '#111827' 
              }}>
                General Settings
              </h2>
              
              {errors.general && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '8px',
                  padding: '0.75rem 1rem',
                  color: '#dc2626',
                  fontSize: '0.875rem',
                  marginBottom: '1.5rem'
                }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="15" y1="9" x2="9" y2="15"/>
                    <line x1="9" y1="9" x2="15" y2="15"/>
                  </svg>
                  {errors.general}
                </div>
              )}

              <div style={{ display: 'grid', gap: '1.5rem', marginBottom: '2rem' }}>
                <FormField
                  label="Timezone"
                  type="select"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  options={timezoneOptions}
                  disabled={loading}
                  helperText="Choose your preferred timezone for dates and times"
                />

                <FormField
                  label="Language"
                  type="select"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  options={languageOptions}
                  disabled={loading}
                  helperText="Select your preferred language"
                />

                <FormField
                  label="Theme"
                  type="select"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  options={themeOptions}
                  disabled={loading}
                  helperText="Choose your preferred color theme"
                />
              </div>

              <Button
                variant="primary"
                onClick={saveGeneralSettings}
                loading={loading}
                icon={
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <polyline points="20,6 9,17 4,12"/>
                  </svg>
                }
              >
                Save General Settings
              </Button>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div>
              <h2 style={{ 
                fontSize: '1.25rem', 
                fontWeight: '600', 
                marginBottom: '1.5rem', 
                color: '#111827' 
              }}>
                Notification Preferences
              </h2>
              
              {errors.notifications && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '8px',
                  padding: '0.75rem 1rem',
                  color: '#dc2626',
                  fontSize: '0.875rem',
                  marginBottom: '1.5rem'
                }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="15" y1="9" x2="9" y2="15"/>
                    <line x1="9" y1="9" x2="15" y2="15"/>
                  </svg>
                  {errors.notifications}
                </div>
              )}

              <div style={{ display: 'grid', gap: '1.5rem', marginBottom: '2rem' }}>
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: '1rem',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}>
                  <div>
                    <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>Email Notifications</div>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                      Receive email notifications for important updates
                    </div>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={emailNotifications}
                      onChange={(e) => setEmailNotifications(e.target.checked)}
                      disabled={loading}
                      style={{ 
                        width: '18px', 
                        height: '18px', 
                        accentColor: '#3b82f6',
                        marginRight: '0.5rem'
                      }}
                    />
                    {emailNotifications ? 'Enabled' : 'Disabled'}
                  </label>
                </div>

                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: '1rem',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}>
                  <div>
                    <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>Push Notifications</div>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                      Receive push notifications in your browser
                    </div>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={pushNotifications}
                      onChange={(e) => setPushNotifications(e.target.checked)}
                      disabled={loading}
                      style={{ 
                        width: '18px', 
                        height: '18px', 
                        accentColor: '#3b82f6',
                        marginRight: '0.5rem'
                      }}
                    />
                    {pushNotifications ? 'Enabled' : 'Disabled'}
                  </label>
                </div>

                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: '1rem',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}>
                  <div>
                    <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>Weekly Digest</div>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                      Get a weekly summary of your activity
                    </div>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={weeklyDigest}
                      onChange={(e) => setWeeklyDigest(e.target.checked)}
                      disabled={loading}
                      style={{ 
                        width: '18px', 
                        height: '18px', 
                        accentColor: '#3b82f6',
                        marginRight: '0.5rem'
                      }}
                    />
                    {weeklyDigest ? 'Enabled' : 'Disabled'}
                  </label>
                </div>
              </div>

              <Button
                variant="primary"
                onClick={saveNotificationSettings}
                loading={loading}
                icon={
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <polyline points="20,6 9,17 4,12"/>
                  </svg>
                }
              >
                Save Notification Settings
              </Button>
            </div>
          )}

          {activeTab === 'security' && (
            <div>
              <h2 style={{ 
                fontSize: '1.25rem', 
                fontWeight: '600', 
                marginBottom: '1.5rem', 
                color: '#111827' 
              }}>
                Security Settings
              </h2>
              
              {errors.security && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '8px',
                  padding: '0.75rem 1rem',
                  color: '#dc2626',
                  fontSize: '0.875rem',
                  marginBottom: '1.5rem'
                }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="15" y1="9" x2="9" y2="15"/>
                    <line x1="9" y1="9" x2="15" y2="15"/>
                  </svg>
                  {errors.security}
                </div>
              )}

              <div style={{ display: 'grid', gap: '1.5rem', marginBottom: '2rem' }}>
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: '1rem',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}>
                  <div>
                    <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>Two-Factor Authentication</div>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                      Add an extra layer of security to your account
                    </div>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={twoFactorEnabled}
                      onChange={(e) => setTwoFactorEnabled(e.target.checked)}
                      disabled={loading}
                      style={{ 
                        width: '18px', 
                        height: '18px', 
                        accentColor: '#3b82f6',
                        marginRight: '0.5rem'
                      }}
                    />
                    {twoFactorEnabled ? 'Enabled' : 'Disabled'}
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <Button
                  variant="primary"
                  onClick={saveSecuritySettings}
                  loading={loading}
                  icon={
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <polyline points="20,6 9,17 4,12"/>
                    </svg>
                  }
                >
                  Save Security Settings
                </Button>
                
                <Button
                  variant="outline"
                  onClick={() => {/* Change password logic */}}
                  icon={
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                      <circle cx="12" cy="16" r="1"/>
                      <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                    </svg>
                  }
                >
                  Change Password
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'account' && (
            <div>
              <h2 style={{ 
                fontSize: '1.25rem', 
                fontWeight: '600', 
                marginBottom: '1.5rem', 
                color: '#111827' 
              }}>
                Account Management
              </h2>
              
              <div style={{ 
                display: 'grid', 
                gap: '1.5rem',
                marginBottom: '2rem'
              }}>
                <div style={{ 
                  padding: '1.5rem',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  background: '#fafafa'
                }}>
                  <h3 style={{ 
                    fontSize: '1.125rem', 
                    fontWeight: '600', 
                    marginBottom: '1rem',
                    color: '#111827'
                  }}>
                    Export Your Data
                  </h3>
                  <p style={{ 
                    color: '#6b7280', 
                    marginBottom: '1rem',
                    fontSize: '0.875rem'
                  }}>
                    Download a copy of all your data from our platform.
                  </p>
                  <Button
                    variant="outline"
                    icon={
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="7,10 12,15 17,10"/>
                        <line x1="12" y1="15" x2="12" y2="3"/>
                      </svg>
                    }
                  >
                    Export Data
                  </Button>
                </div>

                <div style={{ 
                  padding: '1.5rem',
                  border: '1px solid #fecaca',
                  borderRadius: '8px',
                  background: '#fef2f2'
                }}>
                  <h3 style={{ 
                    fontSize: '1.125rem', 
                    fontWeight: '600', 
                    marginBottom: '1rem',
                    color: '#dc2626'
                  }}>
                    Delete Account
                  </h3>
                  <p style={{ 
                    color: '#b91c1c', 
                    marginBottom: '1rem',
                    fontSize: '0.875rem'
                  }}>
                    Permanently delete your account and all associated data. This action cannot be undone.
                  </p>
                  <Button
                    variant="danger"
                    icon={
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <polyline points="3,6 5,6 21,6"/>
                        <path d="M19,6v14a2,2 0,0,1-2,2H7a2,2 0,0,1-2-2V6m3,0V4a2,2 0,0,1,2,2h4a2,2 0,0,1,2,2v2"/>
                        <line x1="10" y1="11" x2="10" y2="17"/>
                        <line x1="14" y1="11" x2="14" y2="17"/>
                      </svg>
                    }
                  >
                    Delete Account
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
