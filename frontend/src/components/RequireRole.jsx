import React from 'react'
import { useAuth } from '../auth/context'

export default function RequireRole({ role, children }) {
  const { loading, profile } = useAuth()
  
  if (loading) return <div className="loading">Loading...</div>
  
  if (!profile) {
    return <div className="error">Profile required</div>
  }
  
  const hasRole = Array.isArray(role) ? role.includes(profile.role) : profile.role === role
  
  if (!hasRole) {
    return (
      <div className="container">
        <div className="card">
          <h1>Access Denied</h1>
          <p>You don't have permission to access this page.</p>
          <p>Required role: {Array.isArray(role) ? role.join(' or ') : role}</p>
          <p>Your role: {profile.role}</p>
        </div>
      </div>
    )
  }
  
  return children
}
