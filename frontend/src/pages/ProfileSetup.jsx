import React, { useState } from 'react'
import axios from 'axios'
import { useAuth } from '../auth/context'
import { useNavigate } from 'react-router-dom'
import { auth } from '../auth/firebase'
import FormField from '../components/ui/FormField'
import Button from '../components/ui/Button'
import './ProfileSetup.css'

export default function ProfileSetup() {
  const { user, setProfileExists, setProfile } = useAuth()
  const [form, setForm] = useState({ fullName: '', dateOfBirth: '', phone: '', address: '', role: '', department: '' })
  const [errors, setErrors] = useState({})

  const validateForm = () => {
    const newErrors = {}
    
    if (!form.fullName.trim()) {
      newErrors.fullName = 'Full name is required'
    } else if (form.fullName.trim().length < 2) {
      newErrors.fullName = 'Full name must be at least 2 characters'
    }
    
    if (form.dateOfBirth && new Date(form.dateOfBirth) > new Date()) {
      newErrors.dateOfBirth = 'Date of birth cannot be in the future'
    }
    
    if (form.phone && !/^\+?[\d\s\-\(\)]+$/.test(form.phone)) {
      newErrors.phone = 'Please enter a valid phone number'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }
  const [loading, setLoading] = useState(false)
  const [roleOptions, setRoleOptions] = useState([
    { value: '', label: 'Select a role' },
    { value: 'user', label: 'User' },
    { value: 'admin', label: 'Administrator' },
    { value: 'manager', label: 'Manager' },
    { value: 'editor', label: 'Editor' }
  ])

  // Check if this is the first user (very small probe). If not first user, restrict role to 'user' only in UI.
  React.useEffect(() => {
    let mounted = true
    const checkFirst = async () => {
      try {
        const token = await auth.currentUser.getIdToken()
        // backend may expose a users count endpoint; this is best-effort and will silently fail if missing
        const res = await axios.get(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/users/count`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        if (!mounted) return
        const count = res.data?.count ?? 0
        if (count > 0) {
          setRoleOptions([{ value: 'user', label: 'User' }])
          setForm((f) => ({ ...f, role: 'user' }))
        }
      } catch (e) {
        // fallback: restrict by default (safer). If you want the opposite behavior, change this.
        if (!mounted) return
        setRoleOptions([{ value: 'user', label: 'User' }])
        setForm((f) => ({ ...f, role: 'user' }))
      }
    }
    checkFirst()
    return () => { mounted = false }
  }, [])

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

  const submit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }
    
    setLoading(true)
    setErrors({})
    
    try {
      const token = await auth.currentUser.getIdToken()
      const res = await axios.post(
        `${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/users`, 
        { uid: user.uid, email: user.email, ...form }, 
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setProfile(res.data)
      setProfileExists(true)
      navigate('/dashboard')
    } catch (err) {
      setErrors({ general: err.response?.data?.error || err.message })
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="profile-setup-container">
      <div className="profile-setup-card">
        <div className="profile-setup-header">
          <div className="setup-logo">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          <h1 className="setup-title">Complete your profile</h1>
          <p className="setup-subtitle">
            Please provide your information to set up your account
          </p>
        </div>

        {errors.general && (
          <div className="error-banner">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <circle cx="12" cy="12" r="10"/>
              <line x1="15" y1="9" x2="9" y2="15"/>
              <line x1="9" y1="9" x2="15" y2="15"/>
            </svg>
            {errors.general}
          </div>
        )}

        <form onSubmit={submit} className="setup-form">
          <div className="form-grid">
            <FormField
              label="Full Name"
              type="text"
              placeholder="Enter your full name"
              value={form.fullName}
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
              label="Date of Birth"
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              error={errors.dateOfBirth}
              disabled={loading}
              helperText="Optional - used for age verification"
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
              label="Phone Number"
              type="tel"
              placeholder="+1 (555) 123-4567"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              error={errors.phone}
              disabled={loading}
              helperText="Optional - for account security"
              icon={
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
              }
            />

            <FormField
              label="Address"
              type="textarea"
              placeholder="Enter your address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              error={errors.address}
              disabled={loading}
              helperText="Optional - for shipping and billing"
              icon={
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                  <circle cx="12" cy="10" r="3"/>
                </svg>
              }
            />

            <FormField
              label="Role"
              type="select"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              error={errors.role}
              disabled={loading}
              options={roleOptions}
              placeholder="Select your role"
              helperText="This will determine your access level"
            />

            <FormField
              label="Department"
              type="select"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              error={errors.department}
              disabled={loading}
              options={departmentOptions}
              placeholder="Select your department"
              helperText="Choose the department you work in"
            />
          </div>

          <div className="form-actions">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              icon={
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <polyline points="20,6 9,17 4,12"/>
                </svg>
              }
            >
              Complete Setup
            </Button>
          </div>
        </form>

        <div className="setup-footer">
          <p>
            By completing your profile, you agree to our{' '}
            <a href="/terms" target="_blank" rel="noopener noreferrer">
              Terms of Service
            </a>{' '}
            and{' '}
            <a href="/privacy" target="_blank" rel="noopener noreferrer">
              Privacy Policy
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
