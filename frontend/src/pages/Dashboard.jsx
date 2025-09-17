import React from 'react'
import { useAuth } from '../auth/context'
import { Link } from 'react-router-dom'

export default function Dashboard() {
  const { profile } = useAuth()

  const stats = [
    {
      title: 'Total Users',
      value: '1,234',
      change: '+12%',
      changeType: 'positive',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
      ),
      color: 'blue'
    },
    {
      title: 'Active Sessions',
      value: '892',
      change: '+5%',
      changeType: 'positive',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <circle cx="12" cy="12" r="10"/>
          <polyline points="12,6 12,12 16,14"/>
        </svg>
      ),
      color: 'green'
    },
    {
      title: 'Revenue',
      value: '$45,231',
      change: '+18%',
      changeType: 'positive',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <line x1="12" y1="1" x2="12" y2="23"/>
          <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
        </svg>
      ),
      color: 'purple'
    },
    {
      title: 'Conversion Rate',
      value: '24.5%',
      change: '-2%',
      changeType: 'negative',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <polyline points="22,12 18,12 15,21 9,3 6,12 2,12"/>
        </svg>
      ),
      color: 'orange'
    }
  ]

  const recentActivity = [
    {
      user: 'John Doe',
      action: 'Created new account',
      time: '2 minutes ago'
    },
    {
      user: 'Jane Smith',
      action: 'Updated profile information',
      time: '15 minutes ago'
    },
    {
      user: 'Mike Johnson',
      action: 'Completed purchase',
      time: '1 hour ago'
    },
    {
      user: 'Sarah Wilson',
      action: 'Left feedback',
      time: '2 hours ago'
    }
  ]

  const quickActions = [
    {
      title: 'Add New User',
      description: 'Create a new user account',
      link: '/admin/users/new',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <line x1="19" y1="8" x2="19" y2="14"/>
          <line x1="22" y1="11" x2="16" y2="11"/>
        </svg>
      )
    },
    {
      title: 'Manage Users',
      description: 'View and edit user accounts',
      link: '/admin/users',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
      )
    },
    {
      title: 'View Reports',
      description: 'Access analytics and reports',
      link: '/reports',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <line x1="18" y1="20" x2="18" y2="10"/>
          <line x1="12" y1="20" x2="12" y2="4"/>
          <line x1="6" y1="20" x2="6" y2="14"/>
        </svg>
      )
    },
    {
      title: 'Settings',
      description: 'Configure system settings',
      link: '/settings',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1 1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
      )
    }
  ]

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1 className="dashboard-title">
          Welcome back, {profile?.fullName?.split(' ')[0] || 'User'}!
        </h1>
        <p className="dashboard-subtitle">
          Here's what's happening with your application today.
        </p>
        <div style={{ marginTop: '0.75rem' }}>
          <Link to="/posts/new" className="btn" style={{ background: '#4f46e5', color: '#fff', padding: '.5rem .75rem', borderRadius: 6, textDecoration: 'none' }}>
            New Post
          </Link>
        </div>
      </div>

      {/* Personal Info Card */}
  <div className="personal-card" style={{display: 'flex', alignItems: 'center', gap: '1rem', margin: '1rem 0', padding: '0.75rem 1rem', borderRadius: 8, background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.04)'}}>
        <div className="personal-avatar" style={{width:48, height:48, borderRadius:999, background:'#4f46e5', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700}}>
          {(profile?.fullName && profile.fullName.split(' ').map(n => n[0]).join('').slice(0,2)) || (profile?.email && profile.email[0].toUpperCase()) || 'U'}
        </div>
        <div style={{flex:1}}>
          <div style={{fontWeight:600}}>{profile?.fullName || profile?.email || 'Unknown User'}</div>
          <div style={{fontSize:'0.9rem', color:'#6b7280'}}>{profile?.email || ''} {profile?.role ? `• ${profile.role}` : ''}</div>
        </div>
        <div style={{display:'flex', gap:'.5rem'}}>
          <Link to="/profile" className="btn btn-sm" style={{padding:'.4rem .6rem', background:'#eef2ff', borderRadius:6, color:'#3730a3', textDecoration:'none'}}>View profile</Link>
          <Link to="/settings" className="btn btn-sm" style={{padding:'.4rem .6rem', background:'#f3f4f6', borderRadius:6, color:'#374151', textDecoration:'none'}}>Settings</Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        {stats.map((stat, index) => (
          <div key={index} className="stat-card">
            <div className="stat-header">
              <div className={`stat-icon ${stat.color}`}>
                {stat.icon}
              </div>
              <div className="stat-content">
                <h3 className="stat-title">{stat.title}</h3>
                <p className="stat-value">{stat.value}</p>
                <p className={`stat-change ${stat.changeType}`}>
                  {stat.change} from last month
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      {profile?.role === 'admin' && (
        <div className="quick-actions">
          <h2 className="quick-actions-title">Quick Actions</h2>
          <div className="actions-grid">
            {quickActions.map((action, index) => (
              <Link 
                key={index} 
                to={action.link} 
                className="action-button"
              >
                <div className="action-icon">
                  {action.icon}
                </div>
                <div>
                  <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>
                    {action.title}
                  </div>
                  <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                    {action.description}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="recent-activity">
        <h2 className="activity-title">Recent Activity</h2>
        <ul className="activity-list">
          {recentActivity.map((activity, index) => (
            <li key={index} className="activity-item">
              <div className="activity-avatar">
                {activity.user.split(' ').map(n => n[0]).join('')}
              </div>
              <div className="activity-content">
                <p className="activity-text">
                  <strong>{activity.user}</strong> {activity.action}
                </p>
                <p className="activity-time">{activity.time}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
