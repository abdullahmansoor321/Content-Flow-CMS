import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/context';
import './Tags.css';

const Tags = () => {
  const { getToken, profile } = useAuth();
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selectedTags, setSelectedTags] = useState(new Set());
  const [bulkAction, setBulkAction] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const base = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

  useEffect(() => {
    fetchTags();
  }, [filter]);

  const fetchTags = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${base}/tags?filter=${filter}&limit=100`);
      if (response.ok) {
        const data = await response.json();
        setTags(data);
      } else {
        setError('Failed to fetch tags');
      }
    } catch (err) {
      setError('Error loading tags: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const promoteToOfficial = async (tagId) => {
    try {
      const token = await getToken();
      const response = await fetch(`${base}/tags/${tagId}/official`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setSuccess('Tag promoted to official');
        fetchTags();
      } else {
        setError('Failed to promote tag');
      }
    } catch (err) {
      setError('Error promoting tag: ' + err.message);
    }
  };

  const deleteTag = async (tagId) => {
    if (!confirm('Are you sure you want to delete this tag? This action cannot be undone.')) {
      return;
    }

    try {
      const token = await getToken();
      const response = await fetch(`${base}/tags/${tagId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setSuccess('Tag deleted successfully');
        fetchTags();
      } else {
        setError('Failed to delete tag');
      }
    } catch (err) {
      setError('Error deleting tag: ' + err.message);
    }
  };

  const handleBulkAction = async () => {
    if (bulkAction === 'delete-unused') {
      await handleDeleteUnused();
      return;
    }
    if (selectedTags.size === 0) return;
    if (bulkAction === 'delete-selected' && !window.confirm('Are you sure you want to delete the selected tags? This cannot be undone.')) return;
    try {
      const token = await getToken();
      const tagIds = Array.from(selectedTags);
      const response = await fetch(`${base}/tags/bulk-process`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: bulkAction, tagIds })
      });
      if (response.ok) {
        const result = await response.json();
        setSuccess(result.message);
        setSelectedTags(new Set());
        fetchTags();
      } else {
        setError('Bulk action failed');
      }
    } catch (err) {
      setError('Error performing bulk action: ' + err.message);
    }
  };

  const handleDeleteUnused = async () => {
    if (!window.confirm('Delete all unused tags? This cannot be undone.')) return;
    try {
      const token = await getToken();
      const response = await fetch(`${base}/tags/bulk-process`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'delete-unused' })
      });
      if (response.ok) {
        const result = await response.json();
        setSuccess(result.message);
        fetchTags();
      } else {
        setError('Delete unused tags failed');
      }
    } catch (err) {
      setError('Error deleting unused tags: ' + err.message);
    }
  };

  const toggleTagSelection = (tagId) => {
    const newSelection = new Set(selectedTags);
    if (newSelection.has(tagId)) {
      newSelection.delete(tagId);
    } else {
      newSelection.add(tagId);
    }
    setSelectedTags(newSelection);
  };

  const selectAllTags = () => {
    if (selectedTags.size === tags.length) {
      setSelectedTags(new Set());
    } else {
      setSelectedTags(new Set(tags.map(tag => tag._id)));
    }
  };

  if (!profile || profile.role !== 'admin') {
    return (
      <div className="tags-page">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You need admin privileges to manage tags.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="tags-page">
      <div className="tags-header">
        <h1>Tag Management</h1>
        <p>Manage and organize content tags across your platform</p>
      </div>

      {error && (
        <div className="alert alert-error">
          {error}
          <button onClick={() => setError('')} className="alert-close">×</button>
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          {success}
          <button onClick={() => setSuccess('')} className="alert-close">×</button>
        </div>
      )}

      <div className="tags-controls">
        <div className="filter-section">
          <label>Filter:</label>
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Tags</option>
            <option value="popular">Popular Tags</option>
            <option value="official">Official Tags</option>
            <option value="user-created">User Created</option>
          </select>
        </div>

        <div className="bulk-actions">
          <button 
            onClick={selectAllTags}
            className="btn btn-secondary"
          >
            {selectedTags.size === tags.length ? 'Deselect All' : 'Select All'}
          </button>
          <select 
            value={bulkAction}
            onChange={e => setBulkAction(e.target.value)}
            className="bulk-select"
          >
            <option value="" disabled>Choose Action…</option>
            <option value="promote-official">Promote to Official</option>
            <option value="delete-selected">Delete Selected</option>
            <option value="delete-unused">Delete Unused Tags</option>
          </select>
          <button 
            onClick={handleBulkAction}
            disabled={(!bulkAction || (bulkAction !== 'delete-unused' && selectedTags.size === 0))}
            className="btn btn-primary"
          >
            Apply
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading tags...</p>
        </div>
      ) : (
        <div className="tags-grid">
          {tags.length === 0 ? (
            <div className="empty-state">
              <h3>No tags found</h3>
              <p>No tags match the current filter criteria.</p>
            </div>
          ) : (
            tags.map(tag => (
              <div key={tag._id} className="tag-card">
                <div className="tag-card-header">
                  <input
                    type="checkbox"
                    checked={selectedTags.has(tag._id)}
                    onChange={() => toggleTagSelection(tag._id)}
                    className="tag-checkbox"
                  />
                  <div className="tag-info">
                    <h3 className="tag-name">{tag.displayName}</h3>
                    <div className="tag-meta">
                      <span className="tag-usage">{tag.usageCount} uses</span>
                      {tag.isOfficial && <span className="official-badge">Official</span>}
                    </div>
                  </div>
                </div>
                
                <div className="tag-actions">
                  {!tag.isOfficial && (
                    <button
                      onClick={() => promoteToOfficial(tag._id)}
                      className="btn btn-promote"
                      title="Promote to Official"
                    >
                      ⭐ Promote
                    </button>
                  )}
                  <button
                    onClick={() => deleteTag(tag._id)}
                    className="btn btn-delete"
                    title="Delete Tag"
                  >
                    🗑 Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <div className="tags-stats">
        <div className="stat-item">
          <span className="stat-label">Total Tags:</span>
          <span className="stat-value">{tags.length}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Selected:</span>
          <span className="stat-value">{selectedTags.size}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Official Tags:</span>
          <span className="stat-value">{tags.filter(t => t.isOfficial).length}</span>
        </div>
      </div>
    </div>
  );
};

export default Tags;