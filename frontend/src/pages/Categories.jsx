import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth/context';
import './Categories.css';

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const { getToken, profile } = useAuth();

  const base = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

  useEffect(() => {
    fetchCategories();
  }, []);

  async function fetchCategories() {
    setLoading(true);
    try {
      const res = await fetch(`${base}/categories`);
      const data = await res.json();
      setCategories(data || []);
      setError(null);
    } catch (err) {
      console.error('Failed to load categories', err);
      setError('Failed to load categories');
    } finally {
      setLoading(false);
    }
  }

  async function createCategory(e) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError('Category name is required');
    
    setCreating(true);
    try {
      const token = await getToken();
      const res = await fetch(`${base}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: name.trim() })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || err.message || 'Failed to create category');
      }
      setName('');
      fetchCategories();
    } catch (err) {
      setError(err.message || 'Create failed');
    } finally {
      setCreating(false);
    }
  }

  async function deleteCategory(id, categoryName) {
    if (!confirm(`Delete "${categoryName}" category? This action cannot be undone.`)) return;
    
    setDeleting(id);
    try {
      const token = await getToken();
      const res = await fetch(`${base}/categories/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Delete failed');
      fetchCategories();
    } catch (err) {
      setError(err.message || 'Delete failed');
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="categories-page">
      <div className="page-header">
        <h1>Category Management</h1>
        <p className="page-description">Manage article categories for better content organization</p>
      </div>

      <div className="categories-content">
        {/* Create Category Section */}
        <div className="create-category-section">
          <h2>Add New Category</h2>
          <form onSubmit={createCategory} className="create-form">
            <div className="form-group">
              <input 
                type="text"
                value={name} 
                onChange={e => setName(e.target.value)} 
                placeholder="Enter category name" 
                className="category-input"
                disabled={creating}
                maxLength={50}
              />
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={creating || !name.trim()}
              >
                {creating ? 'Creating...' : 'Add Category'}
              </button>
            </div>
          </form>
        </div>

        {/* Error Display */}
        {error && (
          <div className="error-message">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <circle cx="12" cy="12" r="10"/>
              <line x1="15" y1="9" x2="9" y2="15"/>
              <line x1="9" y1="9" x2="15" y2="15"/>
            </svg>
            {error}
          </div>
        )}

        {/* Categories List Section */}
        <div className="categories-list-section">
          <div className="list-header">
            <h2>Existing Categories</h2>
            <span className="category-count">{categories.length} categories</span>
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <span>Loading categories...</span>
            </div>
          ) : categories.length === 0 ? (
            <div className="empty-state">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M9 12l2 2 4-4"/>
                <circle cx="12" cy="12" r="10"/>
              </svg>
              <h3>No categories yet</h3>
              <p>Start by creating your first category above</p>
            </div>
          ) : (
            <div className="categories-grid">
              {categories.map(category => (
                <div key={category._id} className="category-card">
                  <div className="category-info">
                    <h3 className="category-name">{category.name}</h3>
                    <span className="category-date">
                      Created {new Date(category.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {profile?.role === 'admin' && (
                    <button 
                      onClick={() => deleteCategory(category._id, category.name)}
                      className="category-delete-btn"
                      disabled={deleting === category._id}
                      title={`Delete ${category.name}`}
                    >
                      {deleting === category._id ? (
                        <div className="mini-spinner"></div>
                      ) : (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                          <polyline points="3,6 5,6 21,6"/>
                          <path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a2,2,0,0,1,2-2h4a2,2,0,0,1,2,2V6"/>
                          <line x1="10" y1="11" x2="10" y2="17"/>
                          <line x1="14" y1="11" x2="14" y2="17"/>
                        </svg>
                      )}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
