import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { useAuth } from '../auth/context';
import './PostEditor.css';
import './Pages.css';

const CharCounter = ({ value, maxLength, label }) => {
  const count = value?.length || 0;
  const isOver = count > maxLength;
  
  return (
    <div style={{ 
      fontSize: '0.75rem', 
      color: isOver ? '#ef4444' : '#6b7280',
      marginTop: '0.25rem'
    }}>
      {label}: {count}/{maxLength} {isOver && '(too long)'}
    </div>
  );
};

const TemplateSelector = ({ value, onChange }) => {
  const templates = [
    { value: 'default', label: 'Default', description: 'Standard page with sidebar' },
    { value: 'full-width', label: 'Full Width', description: 'Content spans full width' },
    { value: 'landing', label: 'Landing Page', description: 'Marketing/promotional layout' },
    { value: 'contact', label: 'Contact', description: 'Contact form and info' },
    { value: 'blank', label: 'Blank', description: 'Minimal layout, no sidebar' },
    { value: 'sidebar-left', label: 'Left Sidebar', description: 'Sidebar on the left' },
    { value: 'sidebar-right', label: 'Right Sidebar', description: 'Sidebar on the right' }
  ];

  return (
    <div className="template-selector">
      {templates.map(template => (
        <label key={template.value} className="template-option">
          <input
            type="radio"
            name="template"
            value={template.value}
            checked={value === template.value}
            onChange={(e) => onChange(e.target.value)}
          />
          <div className="template-info">
            <div className="template-name">{template.label}</div>
            <div className="template-desc">{template.description}</div>
          </div>
        </label>
      ))}
      
      <style jsx>{`
        .template-selector {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
        .template-option {
          display: flex;
          gap: 0.75rem;
          padding: 0.75rem;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .template-option:hover {
          border-color: #3b82f6;
          background: #f8fafc;
        }
        .template-option input:checked + .template-info {
          color: #3b82f6;
        }
        .template-name {
          font-weight: 600;
          margin-bottom: 0.25rem;
        }
        .template-desc {
          font-size: 0.875rem;
          color: #6b7280;
        }
      `}</style>
    </div>
  );
};

export default function PageEditor() {
  const { getToken } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;

  // Basic fields
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [content, setContent] = useState('');
  const [excerpt, setExcerpt] = useState('');

  // Page attributes
  const [parent, setParent] = useState('');
  const [template, setTemplate] = useState('default');
  const [status, setStatus] = useState('draft');
  const [visibility, setVisibility] = useState('public');
  const [password, setPassword] = useState('');
  
  // SEO
  const [seoTitle, setSeoTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');
  const [ogImage, setOgImage] = useState('');
  
  // Navigation
  const [showInMenu, setShowInMenu] = useState(true);
  const [menuLabel, setMenuLabel] = useState('');
  const [menuOrder, setMenuOrder] = useState(0);

  // State
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEditing);
  const [error, setError] = useState('');
  const [availableParents, setAvailableParents] = useState([]);

  const base = import.meta.env.VITE_API_BASE || 'http://localhost:4000';
  const featuredFileRef = useRef(null);

  useEffect(() => {
    fetchAvailableParents();
    if (isEditing) {
      fetchPage();
    }
  }, [id]);

  // Auto-generate slug from title
  useEffect(() => {
    if (!slugManuallyEdited && title) {
      const generatedSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim('-');
      setSlug(generatedSlug);
    }
  }, [title, slugManuallyEdited]);

  const fetchAvailableParents = async () => {
    try {
      const token = await getToken();
      const response = await fetch(`${base}/pages?status=published&limit=100`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        // Filter out current page to prevent circular references
        const parents = data.pages?.filter(p => p._id !== id) || [];
        setAvailableParents(parents);
      }
    } catch (err) {
      console.error('Error fetching parents:', err);
    }
  };

  const fetchPage = async () => {
    try {
      setLoading(true);
      const token = await getToken();
      const response = await fetch(`${base}/pages/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('application/json')) {
        throw new Error('Expected JSON response from server');
      }

      if (response.ok) {
        const data = await response.json();
        const page = data.page;
        
        setTitle(page.title || '');
        setSlug(page.slug || '');
        setContent(page.content || '');
        setExcerpt(page.excerpt || '');
        setParent(page.parent?._id || '');
        setTemplate(page.template || 'default');
        setStatus(page.status || 'draft');
        setVisibility(page.visibility || 'public');
        setPassword(page.password || '');
        setSeoTitle(page.seoTitle || '');
        setMetaDescription(page.metaDescription || '');
        setFeaturedImage(page.featuredImage || '');
        setOgImage(page.ogImage || '');
        setShowInMenu(page.showInMenu !== false);
        setMenuLabel(page.menuLabel || '');
        setMenuOrder(page.menuOrder || 0);
        setSlugManuallyEdited(true);
      } else {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.error || 'Failed to load page');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    if (!title.trim()) {
      alert('Title is required');
      return false;
    }
    if (!slug.trim()) {
      alert('URL slug is required');
      return false;
    }
    if (seoTitle && seoTitle.length > 100) {
      alert('SEO title must be 100 characters or less');
      return false;
    }
    if (metaDescription && metaDescription.length > 160) {
      alert('Meta description must be 160 characters or less');
      return false;
    }
    return true;
  };

  const savePage = async (saveStatus = status) => {
    if (!validateForm()) return;

    setSaving(true);
    setError('');

    try {
      const token = await getToken();
      const payload = {
        title: title.trim(),
        slug: slug.trim(),
        content,
        excerpt,
        parent: parent || null,
        template,
        status: saveStatus,
        visibility,
        password,
        seoTitle,
        metaDescription,
        featuredImage,
        ogImage,
        showInMenu,
        menuLabel: menuLabel || title,
        menuOrder: parseInt(menuOrder) || 0
      };

      const url = isEditing ? `${base}/pages/${id}` : `${base}/pages`;
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const data = await response.json();
        if (!isEditing) {
          navigate(`/pages/${data.page._id}`);
        } else {
          alert('Page saved successfully!');
        }
      } else {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.error || 'Failed to save page');
      }
    } catch (err) {
      setError(err.message);
      alert('Error: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (file, setter) => {
    // Integrate with your existing upload system
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      const token = await getToken();
      const response = await fetch(`${base}/uploads/proxy`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      
      if (response.ok) {
        const data = await response.json();
        setter(data.result?.secure_url || data.result?.url);
      }
    } catch (err) {
      alert('Upload failed: ' + err.message);
    }
  };

  if (loading) {
    return <div className="news-editor-container"><div className="loading">Loading page...</div></div>;
  }

  return (
    <div className="pages-dashboard">
      <div className="pages-wrap">
        <div className="news-editor-container">
      {/* Header */}
      <div className="editor-header">
        <div className="header-left">
          <h1 className="editor-title">{isEditing ? 'Edit Page' : 'Create Page'}</h1>
          <p className="editor-subtitle">
            {isEditing ? 'Update your page content and settings' : 'Create a new static page'}
          </p>
        </div>
        <div className="header-actions">
          <button 
            onClick={() => savePage('draft')} 
            className="btn btn-secondary"
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Draft'}
          </button>
          <button 
            onClick={() => savePage('published')} 
            className="btn btn-primary"
            disabled={saving}
          >
            {saving ? 'Publishing...' : 'Publish'}
          </button>
        </div>
      </div>

      {error && (
        <div style={{ 
          background: '#fee', 
          color: '#c53030', 
          padding: '1rem', 
          borderRadius: '8px', 
          marginBottom: '1rem' 
        }}>
          {error}
        </div>
      )}

      <div className="editor-layout">
        {/* Main Content */}
        <div className="editor-main">
          {/* Title */}
          <div className="title-section">
            <input
              className="title-input"
              type="text"
              placeholder="Enter page title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {/* URL Slug */}
          <div className="slug-section">
            <label className="section-label">URL Slug</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ color: '#6b7280' }}>/{parent && availableParents.find(p => p._id === parent)?.path + '/' }</span>
              <input
                className="slug-input"
                type="text"
                placeholder="page-url-slug"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugManuallyEdited(true);
                }}
              />
            </div>
          </div>

          {/* Content Editor */}
          <div className="content-section">
            <label className="section-label">Content</label>
            <ReactQuill
              value={content}
              onChange={setContent}
              modules={{
                toolbar: [
                  [{ 'header': [1, 2, 3, false] }],
                  ['bold', 'italic', 'underline', 'strike'],
                  [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                  [{ 'indent': '-1'}, { 'indent': '+1' }],
                  ['link', 'image', 'video'],
                  [{ 'align': [] }],
                  ['clean']
                ]
              }}
              placeholder="Write your page content..."
            />
          </div>

          {/* Excerpt */}
          <div className="excerpt-section">
            <label className="section-label">Excerpt</label>
            <textarea
              className="excerpt-textarea"
              placeholder="Brief description of this page (optional)"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              rows={3}
            />
            <CharCounter value={excerpt} maxLength={320} label="Excerpt" />
          </div>
        </div>

        {/* Sidebar */}
        <div className="editor-sidebar">
          {/* Page Attributes */}
          <div className="sidebar-section">
            <h3 className="sidebar-title">Page Attributes</h3>
            
            <div style={{ marginBottom: '1rem' }}>
              <label className="sidebar-label">Parent Page</label>
              <select
                className="sidebar-select"
                value={parent}
                onChange={(e) => setParent(e.target.value)}
              >
                <option value="">None (Top Level)</option>
                {availableParents.map(p => (
                  <option key={p._id} value={p._id}>
                    {'—'.repeat(p.level || 0)} {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="sidebar-label">Template</label>
              <TemplateSelector value={template} onChange={setTemplate} />
            </div>

            <div>
              <label className="sidebar-label">Menu Order</label>
              <input
                type="number"
                className="sidebar-input"
                value={menuOrder}
                onChange={(e) => setMenuOrder(e.target.value)}
                placeholder="0"
                min="0"
              />
            </div>
          </div>

          {/* Visibility */}
          <div className="sidebar-section">
            <h3 className="sidebar-title">Visibility & Status</h3>
            
            <div style={{ marginBottom: '1rem' }}>
              <label className="sidebar-label">Status</label>
              <select
                className="sidebar-select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="private">Private</option>
                <option value="pending">Pending Review</option>
              </select>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="sidebar-label">Visibility</label>
              <select
                className="sidebar-select"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
                <option value="password">Password Protected</option>
              </select>
            </div>

            {visibility === 'password' && (
              <div>
                <label className="sidebar-label">Password</label>
                <input
                  type="password"
                  className="sidebar-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                />
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="sidebar-section">
            <h3 className="sidebar-title">Navigation</h3>
            
            <div style={{ marginBottom: '1rem' }}>
              <label className="sidebar-checkbox">
                <input
                  type="checkbox"
                  checked={showInMenu}
                  onChange={(e) => setShowInMenu(e.target.checked)}
                />
                <span>Show in navigation menu</span>
              </label>
            </div>

            {showInMenu && (
              <div>
                <label className="sidebar-label">Menu Label</label>
                <input
                  type="text"
                  className="sidebar-input"
                  value={menuLabel}
                  onChange={(e) => setMenuLabel(e.target.value)}
                  placeholder={title || "Menu text"}
                />
              </div>
            )}
          </div>

          {/* Featured Image */}
          <div className="sidebar-section">
            <h3 className="sidebar-title">Featured Image</h3>
            {featuredImage ? (
              <div className="image-preview">
                <img src={featuredImage} alt="Featured" style={{ width: '100%', borderRadius: '8px' }} />
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <button 
                    className="btn btn-secondary"
                    onClick={() => featuredFileRef.current?.click()}
                  >
                    Change
                  </button>
                  <button 
                    className="btn btn-danger"
                    onClick={() => setFeaturedImage('')}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <button 
                  className="btn btn-secondary"
                  onClick={() => featuredFileRef.current?.click()}
                >
                  Select Image
                </button>
                <input
                  ref={featuredFileRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => e.target.files[0] && handleFileUpload(e.target.files[0], setFeaturedImage)}
                />
              </div>
            )}
            <div style={{ marginTop: '0.5rem' }}>
              <input
                type="url"
                className="sidebar-input"
                placeholder="Or paste image URL"
                value={featuredImage}
                onChange={(e) => setFeaturedImage(e.target.value)}
              />
            </div>
          </div>

          {/* SEO */}
          <div className="sidebar-section">
            <h3 className="sidebar-title">SEO Settings</h3>
            
            <div style={{ marginBottom: '1rem' }}>
              <label className="sidebar-label">SEO Title</label>
              <input
                type="text"
                className="sidebar-input"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder={title || "Page title for search engines"}
                maxLength={100}
              />
              <CharCounter value={seoTitle} maxLength={100} label="SEO title" />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label className="sidebar-label">Meta Description</label>
              <textarea
                className="sidebar-textarea"
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="Brief description for search engines"
                rows={3}
                maxLength={160}
              />
              <CharCounter value={metaDescription} maxLength={160} label="Meta description" />
            </div>

            <div>
              <label className="sidebar-label">Open Graph Image</label>
              <input
                type="url"
                className="sidebar-input"
                value={ogImage}
                onChange={(e) => setOgImage(e.target.value)}
                placeholder="Social sharing image URL"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
      </div>
    </div>
  );
}