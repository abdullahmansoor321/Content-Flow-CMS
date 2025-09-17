import React, { useState, useEffect } from 'react'
import { useAuth } from '../auth/context'
import { auth } from '../auth/firebase'
import axios from 'axios'
import FormField from '../components/ui/FormField'
import Button from '../components/ui/Button'

export default function Profile() {
  const { profile, setProfile } = useAuth()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => setForm(profile), [profile])

  const validateForm = () => {
    const newErrors = {}

    if (!form || !form.fullName?.trim()) {
      newErrors.fullName = 'Full name is required'
    }

    if (form?.phone && !/^\+?[\d\s\-\(\)]+$/.test(form.phone)) {
      newErrors.phone = 'Please enter a valid phone number'
    }

    if (form?.dateOfBirth && new Date(form.dateOfBirth) > new Date()) {
      newErrors.dateOfBirth = 'Date of birth cannot be in the future'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const save = async () => {
    if (!form || !validateForm()) return

    setLoading(true)
    setErrors({})

    try {
      const token = await auth.currentUser.getIdToken()
      const res = await axios.put(
        `${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/users/${profile.uid}`,
        form,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setProfile(res.data)
      setEditing(false)
    } catch (err) {
      setErrors({ general: err.response?.data?.error || err.message })
    } finally {
      setLoading(false)
    }
  }

  const departmentOptions = [
    { value: '', label: 'Select a department' },
    { value: 'engineering', label: 'Engineering' },
    { value: 'design', label: 'Design' },
    { value: 'marketing', label: 'Marketing' },
    { value: 'sales', label: 'Sales' },
    { value: 'hr', label: 'Human Resources' },
    { value: 'finance', label: 'Finance' },
    { value: 'operations', label: 'Operations' },
    { value: 'other', label: 'Other' }
  ]

  if (!profile) return (
    <div style={{ 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      minHeight: '50vh',
      flexDirection: 'column',
      gap: '1rem'
    }}>
      <div style={{ 
        width: '40px', 
        height: '40px', 
        border: '3px solid #f3f3f3', 
        borderTop: '3px solid #3b82f6', 
        borderRadius: '50%', 
        animation: 'spin 1s linear infinite' 
      }} />
      <p style={{ color: '#6b7280' }}>Loading profile...</p>
    </div>
  )

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem' }}>
      <div className="page-card" style={{ 
        background: 'white', 
        borderRadius: '12px', 
        padding: '2rem', 
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' 
      }}>
        <div style={{ marginBottom: '2rem' }}>
              <div className="dashboard-header">
                <h1 className="dashboard-title">My Profile</h1>
                <p className="dashboard-subtitle">Manage your personal information and account settings</p>
              </div>
        </div>

        {errors.general && (
          <div className="error-banner" style={{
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

        {!editing ? (
          <div>
            <div style={{ 
              display: 'grid', 
              gap: '1.5rem', 
              marginBottom: '2rem',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))'
            }}>
              {Object.keys(profile || {}).filter(key => !['id','_id','__v','_v','uid','isSuper'].includes(key)).map((key) => {
                let value = profile[key]
                // format dates
                if (key.toLowerCase().includes('date') || key === 'createdAt') {
                  try {
                    value = value ? new Date(value).toLocaleDateString() : 'Not set'
                  } catch (e) {
                    value = String(value)
                  }
                } else if (value === null || value === undefined || value === '') {
                  value = 'Not set'
                } else if (typeof value === 'object') {
                  value = JSON.stringify(value)
                }

                const label = key
                  .replace(/([A-Z])/g, ' $1')
                  .replace(/[_-]/g, ' ')
                  .replace(/(^|\s)\S/g, (t) => t.toUpperCase())

                return (
                  <div key={key} style={{ 
                    padding: '1rem', 
                    border: '1px solid #e5e7eb', 
                    borderRadius: '8px',
                    background: '#f9fafb'
                  }}>
                    <div style={{ fontWeight: '600', color: '#374151', marginBottom: '0.5rem' }}>
                      {label}
                    </div>
                    <div style={{ color: '#111827', wordBreak: 'break-word' }}>
                      {value}
                    </div>
                  </div>
                )
              })}
            </div>

            <Button
              variant="primary"
              onClick={() => setEditing(true)}
            >
              Edit Profile
            </Button>
          </div>
        ) : (
          <div>
            <div style={{ 
              display: 'grid', 
              gap: '1rem', 
              marginBottom: '2rem',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))'
            }}>
              <FormField
                label="Full Name"
                type="text"
                placeholder="Enter your full name"
                value={form?.fullName || ''}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                error={errors.fullName}
                disabled={loading}
                required
                icon={
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                    <circle cx="12" cy="7" r="4"/>
                  </svg>
                }
              />

              <FormField
                label="Phone Number"
                type="tel"
                placeholder="+1 (555) 123-4567"
                value={form?.phone || ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                error={errors.phone}
                disabled={loading}
                icon={
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                  </svg>
                }
              />

              <FormField
                label="Date of Birth"
                type="date"
                value={form?.dateOfBirth || ''}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                error={errors.dateOfBirth}
                disabled={loading}
                icon={
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                    <line x1="16" y1="2" x2="16" y2="6"/>
                    <line x1="8" y1="2" x2="8" y2="6"/>
                    <line x1="3" y1="10" x2="21" y2="10"/>
                  </svg>
                }
              />

              <FormField
                label="Address"
                type="textarea"
                placeholder="Enter your address"
                value={form?.address || ''}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                error={errors.address}
                disabled={loading}
                icon={
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                    <circle cx="12" cy="10" r="3"/>
                  </svg>
                }
              />

              <FormField
                label="Department"
                type="select"
                value={form?.department || ''}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                error={errors.department}
                disabled={loading}
                options={departmentOptions}
                placeholder="Select your department"
                helperText="Choose the department you work in"
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <Button
                variant="primary"
                onClick={save}
                loading={loading}
                icon={
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <polyline points="20,6 9,17 4,12"/>
                  </svg>
                }
              >
                Save Changes
              </Button>
              
              <Button
                variant="secondary"
                onClick={() => { 
                  setEditing(false); 
                  setForm(profile); 
                  setErrors({});
                }}
                disabled={loading}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
