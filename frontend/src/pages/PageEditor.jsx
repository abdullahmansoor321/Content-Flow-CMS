import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { useAuth } from '../auth/context';
import './PageEditor.css';

const CharCounter = ({ value, maxLength, label }) => {
  const count = value?.length || 0;
  const isOver = count > maxLength;
  
  return (
    <div className={`char-counter ${isOver ? 'char-counter--over' : ''}`}>
      <span className="char-counter__label">{label}:</span>
      <span className="char-counter__value">{count}</span>
      <span className="char-counter__separator">/</span>
      <span className="char-counter__max">{maxLength}</span>
      {isOver && <span className="char-counter__warning">&nbsp;(too long)</span>}
    </div>
  );
};

const TemplateSelector = ({ value, onChange }) => {
  const templates = [
    { value: 'default', label: 'Default', description: 'Standard page with sidebar' },
    { value: 'full-width', label: 'Full Width', description: 'Content spans full width' },
    { value: 'landing', label: 'Landing Page', description: 'Marketing/promotional layout' },
    { value: 'contact', label: 'Contact', description: 'Contact form and info' },
    { value: 'blank', label: 'Blank', description: 'Minimal layout, no sidebar' }
  ];

  const selectedTemplate = templates.find(t => t.value === value);

  return (
    <div className="template-selector">
      <select
        className="page-editor-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {templates.map(template => (
          <option key={template.value} value={template.value}>
            {template.label}
          </option>
        ))}
      </select>
      {selectedTemplate && (
        <small className="page-editor-help">{selectedTemplate.description}</small>
      )}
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
    <div className="page-editor">
      <div className="page-editor-container">
        {/* Header */}
        <div className="page-editor-header">
          <div className="page-editor-header-content">
            <h1>{isEditing ? 'Edit Page' : 'Create Page'}</h1>
            <p>
              {isEditing ? 'Update your page content and settings' : 'Create a new static page'}
            </p>
          </div>
          {/* Action buttons moved to bottom */}
        </div>

        {error && (
          <div className="page-editor-error">
            {error}
          </div>
        )}

        <div className="page-editor-layout">
          {/* Main Content */}
          <div className="page-editor-main">
            {/* Title */}
            <div className="page-editor-field">
              <label className="page-editor-label">Title</label>
              <input
                className="page-editor-input page-editor-input--large"
                type="text"
                placeholder="Enter page title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            {/* URL Slug */}
            <div className="page-editor-field">
              <label className="page-editor-label">URL Slug</label>
              <input
                className="page-editor-input"
                type="text"
                placeholder="page-url-slug"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugManuallyEdited(true);
                }}
              />
              <small className="page-editor-help">The URL-friendly version of the page title</small>
            </div>

            {/* Content Editor */}
            <div className="page-editor-field">
              <label className="page-editor-label">Content</label>
              <div className="page-editor-richtext">
                <ReactQuill
                  value={content}
                  onChange={setContent}
                  modules={{
                    toolbar: [
                      [{ header: [1, 2, 3, false] }],
                      ['bold', 'italic', 'underline', 'strike'],
                      [{ list: 'ordered' }, { list: 'bullet' }],
                      [{ indent: '-1' }, { indent: '+1' }],
                      ['link', 'image', 'video'],
                      [{ align: [] }],
                      ['clean']
                    ]
                  }}
                  placeholder="Write your page content..."
                />
              </div>
            </div>

            {/* Excerpt */}
            <div className="page-editor-field">
              <label className="page-editor-label">Excerpt</label>
              <textarea
                className="page-editor-textarea"
                placeholder="Brief description of this page (optional)"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                rows={3}
              />
              <CharCounter value={excerpt} maxLength={320} label="Excerpt" />
            </div>

            {/* Navigation */}
            <div className="page-editor-section">
              <h3 className="page-editor-section-title">Navigation</h3>
              
              <div className="page-editor-field">
                <label className="page-editor-checkbox">
                  <input
                    type="checkbox"
                    checked={showInMenu}
                    onChange={(e) => setShowInMenu(e.target.checked)}
                  />
                  <span>Add to navigation menus</span>
                </label>
              </div>

              {showInMenu && (
                <div className="page-editor-field">
                  <label className="page-editor-label">Menu Label</label>
                  <input
                    type="text"
                    className="page-editor-input"
                    value={menuLabel}
                    onChange={(e) => setMenuLabel(e.target.value)}
                    placeholder={title || "Menu text"}
                  />
                  <small className="page-editor-help">Defaults to the page title if left blank.</small>
                </div>
              )}
            </div>

            {/* Featured Image */}
            <div className="page-editor-section">
              <h3 className="page-editor-section-title">Featured Image</h3>
              
              {featuredImage ? (
                <div className="page-editor-image-preview">
                  <img src={featuredImage} alt="Featured" />
                  <div className="page-editor-image-actions">
                    <button 
                      className="btn btn-secondary btn-small"
                      onClick={() => featuredFileRef.current?.click()}
                    >
                      Change
                    </button>
                    <button 
                      className="btn btn-danger btn-small"
                      onClick={() => setFeaturedImage('')}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button 
                  className="page-editor-upload-button"
                  onClick={() => featuredFileRef.current?.click()}
                >
                  📷 Upload Image
                </button>
              )}
              <input
                ref={featuredFileRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => e.target.files[0] && handleFileUpload(e.target.files[0], setFeaturedImage)}
              />
              <div className="page-editor-field">
                <label className="page-editor-label">Image URL</label>
                <input
                  type="url"
                  className="page-editor-input"
                  placeholder="Or paste an image URL"
                  value={featuredImage}
                  onChange={(e) => setFeaturedImage(e.target.value)}
                />
              </div>
            </div>

            {/* SEO Settings */}
            <div className="page-editor-section">
              <h3 className="page-editor-section-title">SEO Settings</h3>
              
              <div className="page-editor-field">
                <label className="page-editor-label">SEO Title</label>
                <input
                  type="text"
                  className="page-editor-input"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder={title || "Page title for search engines"}
                  maxLength={100}
                />
                <CharCounter value={seoTitle} maxLength={100} label="SEO title" />
              </div>

              <div className="page-editor-field">
                <label className="page-editor-label">Meta Description</label>
                <textarea
                  className="page-editor-textarea"
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Brief description for search engines"
                  rows={3}
                  maxLength={160}
                />
                <CharCounter value={metaDescription} maxLength={160} label="Meta description" />
              </div>

              <div className="page-editor-field">
                <label className="page-editor-label">Open Graph Image</label>
                <input
                  type="url"
                  className="page-editor-input"
                  value={ogImage}
                  onChange={(e) => setOgImage(e.target.value)}
                  placeholder="Social sharing image URL"
                />
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="page-editor-sidebar">
            {/* Page Attributes */}
            <div className="page-editor-sidebar-section">
              <h3 className="page-editor-sidebar-title">Page Attributes</h3>
              
              <div className="page-editor-field">
                <label className="page-editor-label">Parent Page</label>
                <select
                  className="page-editor-select"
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
                <small className="page-editor-help">
                  Use parent pages to build nested menus and breadcrumbs.
                </small>
              </div>

              <div className="page-editor-field">
                <label className="page-editor-label">Template</label>
                <TemplateSelector value={template} onChange={setTemplate} />
              </div>

              <div className="page-editor-field">
                <label className="page-editor-label">Menu Order</label>
                <input
                  type="number"
                  className="page-editor-input"
                  value={menuOrder}
                  onChange={(e) => setMenuOrder(e.target.value)}
                  placeholder="0"
                  min="0"
                />
                <small className="page-editor-help">Lower numbers appear first within the same menu level.</small>
              </div>
            </div>

            {/* Visibility */}
            <div className="page-editor-sidebar-section">
              <h3 className="page-editor-sidebar-title">Visibility & Status</h3>
              
              <div className="page-editor-field">
                <label className="page-editor-label">Status</label>
                <select
                  className="page-editor-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="private">Private</option>
                  <option value="pending">Pending Review</option>
                </select>
              </div>

              <div className="page-editor-field">
                <label className="page-editor-label">Visibility</label>
                <select
                  className="page-editor-select"
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value)}
                >
                  <option value="public">Public</option>
                  <option value="private">Private</option>
                  <option value="password">Password Protected</option>
                </select>
              </div>

              {visibility === 'password' && (
                <div className="page-editor-field">
                  <label className="page-editor-label">Password</label>
                  <input
                    type="password"
                    className="page-editor-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                  />
                </div>
              )}
            </div>

            {/* Sections moved to main content area */}
          </div>
        </div>
        
        {/* Action buttons at bottom for better UX */}
        <div className="page-editor-footer">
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
    </div>
  );
}