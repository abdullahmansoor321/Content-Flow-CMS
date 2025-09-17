import React, { useState, useEffect } from 'react'
import { useAuth } from '../auth/context'
import { auth } from '../auth/firebase'
import axios from 'axios'
import Button from '../components/ui/Button'
import Dropdown, { DropdownItem, DropdownDivider } from '../components/ui/Dropdown'

export default function AdminUsers() {
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionLoading, setActionLoading] = useState({})

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const token = await auth.currentUser.getIdToken()
      const res = await axios.get(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/users/list`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setUsers(res.data)
    } catch (err) {
      setError(err.response?.data?.error || err.message)
    } finally {
      setLoading(false)
    }
  }

  const handlePromote = async (uid) => {
    setActionLoading({ ...actionLoading, [uid]: 'promoting' })
    try {
      const token = await auth.currentUser.getIdToken()
      await axios.put(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/users/promote/${uid}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      await fetchUsers() // Refresh list
    } catch (err) {
      setError(err.response?.data?.error || err.message)
    } finally {
      setActionLoading({ ...actionLoading, [uid]: null })
    }
  }

  const handleDemote = async (uid) => {
    setActionLoading({ ...actionLoading, [uid]: 'demoting' })
    try {
      const token = await auth.currentUser.getIdToken()
      await axios.put(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/users/demote/${uid}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
      await fetchUsers() // Refresh list
    } catch (err) {
      setError(err.response?.data?.error || err.message)
    } finally {
      setActionLoading({ ...actionLoading, [uid]: null })
    }
  }

  if (loading) return (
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
      <p style={{ color: '#6b7280' }}>Loading users...</p>
    </div>
  )

  const getUserInitials = (name) => {
    if (!name) return '?'
    const parts = name.split(' ')
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
  }

  const getRoleBadgeColor = (role, isSuper) => {
    if (isSuper) return { bg: '#fef3c7', color: '#d97706', border: '#f59e0b' }
    if (role === 'admin') return { bg: '#dbeafe', color: '#1e40af', border: '#3b82f6' }
    return { bg: '#f3f4f6', color: '#374151', border: '#9ca3af' }
  }

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
      <div className="dashboard-header">
        <h1 className="dashboard-title">User Management</h1>
        <p className="dashboard-subtitle">Manage user accounts, roles, and permissions</p>
      </div>

      {error && (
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
          {error}
        </div>
      )}
      
      <div className="page-card" style={{ 
        background: 'white', 
        borderRadius: '12px', 
        overflow: 'hidden',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' 
      }}>
        {/* Header */}
        <div style={{ 
          background: '#f8fafc', 
          padding: '1rem 1.5rem', 
          borderBottom: '1px solid #e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h3 style={{ margin: 0, fontWeight: '600', color: '#111827' }}>
              All Users ({users.length})
            </h3>
            <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>
              Manage roles and permissions for all users
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={fetchUsers}
            loading={loading}
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <polyline points="23,4 23,10 17,10"/>
                <polyline points="1,20 1,14 7,14"/>
                <path d="M20.49,9A9,9,0,0,0,5.64,5.64L1,10m22,4L18.36,18.36A9,9,0,0,1,3.51,15"/>
              </svg>
            }
          >
            Refresh
          </Button>
        </div>

        {/* Users Grid */}
        <div style={{ 
          display: 'grid', 
          gap: '1px', 
          background: '#e5e7eb' 
        }}>
          {users.map(u => {
            const roleBadge = getRoleBadgeColor(u.role, u.isSuper)
            const isCurrentUser = u.uid === user.uid
            
            return (
              <div 
                key={u.uid} 
                style={{ 
                  background: 'white',
                  padding: '1.5rem',
                  display: 'grid',
                  gridTemplateColumns: 'auto 1fr auto',
                  gap: '1rem',
                  alignItems: 'center'
                }}
              >
                {/* Avatar */}
                <div style={{ 
                  width: '48px', 
                  height: '48px', 
                  borderRadius: '12px', 
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  color: 'white', 
                  fontWeight: '700',
                  fontSize: '1rem'
                }}>
                  {getUserInitials(u.fullName)}
                </div>

                {/* User Info */}
                <div>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '0.75rem', 
                    marginBottom: '0.25rem' 
                  }}>
                    <div style={{ 
                      fontWeight: '600', 
                      color: '#111827',
                      fontSize: '1rem'
                    }}>
                      {u.fullName || 'No name'}
                    </div>
                    {isCurrentUser && (
                      <span style={{ 
                        padding: '0.125rem 0.5rem', 
                        background: '#e0e7ff', 
                        color: '#3730a3', 
                        borderRadius: '9999px', 
                        fontSize: '0.75rem',
                        fontWeight: '600'
                      }}>
                        You
                      </span>
                    )}
                  </div>
                  <div style={{ 
                    color: '#6b7280', 
                    fontSize: '0.875rem',
                    marginBottom: '0.5rem'
                  }}>
                    {u.email}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ 
                      padding: '0.25rem 0.75rem', 
                      background: roleBadge.bg, 
                      color: roleBadge.color, 
                      border: `1px solid ${roleBadge.border}`,
                      borderRadius: '9999px', 
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      textTransform: 'capitalize'
                    }}>
                      {u.isSuper ? 'Super Admin' : u.role}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                      Joined {new Date(u.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {!isCurrentUser && (
                    <Dropdown
                      position="bottom-right"
                      trigger={
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={actionLoading[u.uid]}
                          icon={
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                              <circle cx="12" cy="12" r="1"/>
                              <circle cx="19" cy="12" r="1"/>
                              <circle cx="5" cy="12" r="1"/>
                            </svg>
                          }
                        >
                          Actions
                        </Button>
                      }
                    >
                      <DropdownItem
                        icon={
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                            <circle cx="12" cy="7" r="4"/>
                          </svg>
                        }
                        onClick={() => {/* View profile logic */}}
                      >
                        View Profile
                      </DropdownItem>
                      
                      <DropdownItem
                        icon={
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                            <polyline points="22,6 12,13 2,6"/>
                          </svg>
                        }
                        onClick={() => {/* Send email logic */}}
                      >
                        Send Email
                      </DropdownItem>
                      
                      <DropdownDivider />
                      
                      {u.role === 'user' && (
                        <DropdownItem
                          icon={
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                              <polyline points="16,18 22,12 16,6"/>
                              <path d="M8,6H5A2,2,0,0,0,3,8V18a2,2,0,0,0,2,2H8"/>
                              <polyline points="15,14 20,9 15,4"/>
                            </svg>
                          }
                          onClick={() => handlePromote(u.uid)}
                          disabled={actionLoading[u.uid]}
                        >
                          {actionLoading[u.uid] === 'promoting' ? 'Promoting...' : 'Promote to Admin'}
                        </DropdownItem>
                      )}
                      
                      {u.role === 'admin' && !u.isSuper && (
                        <DropdownItem
                          danger
                          icon={
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                              <polyline points="9,14 4,9 9,4"/>
                              <path d="M20,12H8"/>
                            </svg>
                          }
                          onClick={() => handleDemote(u.uid)}
                          disabled={actionLoading[u.uid]}
                        >
                          {actionLoading[u.uid] === 'demoting' ? 'Demoting...' : 'Demote to User'}
                        </DropdownItem>
                      )}
                      
                      {u.isSuper && (
                        <DropdownItem
                          disabled
                          icon={
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                              <circle cx="12" cy="16" r="1"/>
                              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                            </svg>
                          }
                        >
                          Super Admin (Protected)
                        </DropdownItem>
                      )}
                    </Dropdown>
                  )}
                  
                  {actionLoading[u.uid] && (
                    <div style={{ 
                      width: '20px', 
                      height: '20px', 
                      border: '2px solid #f3f3f3', 
                      borderTop: '2px solid #3b82f6', 
                      borderRadius: '50%', 
                      animation: 'spin 1s linear infinite' 
                    }} />
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {users.length === 0 && !loading && (
          <div style={{ 
            padding: '3rem', 
            textAlign: 'center',
            color: '#6b7280'
          }}>
            <svg 
              width="48" 
              height="48" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor"
              style={{ marginBottom: '1rem', opacity: 0.5 }}
            >
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            <h3 style={{ margin: '0 0 0.5rem 0', color: '#374151' }}>No users found</h3>
            <p style={{ margin: 0 }}>There are no users to display at this time.</p>
          </div>
        )}
      </div>
    </div>
  )
}
