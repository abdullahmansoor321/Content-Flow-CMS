import React from 'react'
import { useAuth } from '../auth/context'
import { useNavigate } from 'react-router-dom'
import Dropdown, { DropdownItem, DropdownDivider, DropdownHeader } from './ui/Dropdown'

export default function Navbar({ onToggleSidebar }) {
  const { profile, signOut, user } = useAuth()
  const navigate = useNavigate()

  const getInitials = (name) => {
  const source = name || user?.email || ''
  if (!source) return '?'
  const parts = source.split(' ')
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
  }

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch (error) {
      console.error('Sign out error:', error)
    }
  }

  const goTo = (path) => {
    navigate(path)
  }

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <button 
          className="sidebar-toggle"
          onClick={onToggleSidebar}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <line x1="3" y1="6" x2="21" y2="6"/>
            <line x1="3" y1="12" x2="21" y2="12"/>
            <line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
        </button>
        <h1 className="navbar-title">Dashboard</h1>
      </div>

      <div className="navbar-right">
        <Dropdown
          position="bottom-right"
          trigger={
            <div className="user-menu-button">
              <div className="user-avatar">
                {getInitials(profile?.fullName)}
              </div>
              <div className="user-info">
                <div className="user-name">{profile?.fullName || user?.email || 'User'}</div>
                <div className="user-role">{profile?.role || 'user'}</div>
              </div>
              <svg className="dropdown-arrow" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          }
        >
          <DropdownHeader>
            <div className="dropdown-header">
              <div className="profile-avatar">{getInitials(profile?.fullName)}</div>
              <div className="dropdown-header-text">
                <div className="dropdown-header-name">{profile?.fullName || user?.email || 'User'}</div>
                <div className="dropdown-header-role">{profile?.role ? `${profile.role}${profile?.isSuper ? ' · Super' : ''}` : 'User'}</div>
                {user?.email && <div className="dropdown-header-email">{user.email}</div>}
              </div>
            </div>
          </DropdownHeader>
          
          <DropdownDivider />
          
          <DropdownItem 
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            }
            onClick={() => goTo('/profile')}
          >
            View Profile
          </DropdownItem>
          
          <DropdownItem 
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <circle cx="12" cy="12" r="3"/>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1 1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
              </svg>
            }
            onClick={() => goTo('/settings')}
          >
            Settings
          </DropdownItem>
          
          <DropdownDivider />
          
          <DropdownItem 
            danger
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16,17 21,12 16,7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            }
            onClick={handleSignOut}
          >
            Sign Out
          </DropdownItem>
        </Dropdown>
      </div>
    </nav>
  )
}
