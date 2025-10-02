import React, { useState, useRef, useEffect } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import './PostEditor.css';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/context';
import TagInput from '../components/TagInput';


export default function PostEditor() {
  const { getToken } = useAuth();
  const navigate = useNavigate();
  const quillRef = useRef(null);
  const fileInputRef = useRef(null);
  const featuredFileInputRef = useRef(null);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [content, setContent] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [excerptManuallyEdited, setExcerptManuallyEdited] = useState(false);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [featuredImage, setFeaturedImage] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [privacy, setPrivacy] = useState('public');
  const [isBreaking, setIsBreaking] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [validationErrors, setValidationErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Predefined categories for news/blog
  const base = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

  const [availableCategories, setAvailableCategories] = useState([]);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const res = await fetch(`${base}/categories`);
        if (!res.ok) throw new Error('Failed to fetch categories');
        const data = await res.json();
        if (mounted) setAvailableCategories(Array.isArray(data) ? data.map(c => c.name || c) : []);
      } catch (err) {
        console.warn('Could not load categories', err);
        // fallback to empty list; UI will show nothing
      }
    }
    load();
    return () => { mounted = false };
  }, []);

  // Enhanced Rich Text Editor modules
  const modules = {
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      [{ 'indent': '-1'}, { 'indent': '+1' }],
      [{ 'align': [] }],
      ['link', 'image', 'video'],
      ['blockquote', 'code-block'],
      ['clean']
    ],
  };

  // Generate slug from title
  const generateSlug = (titleText) => {
    return titleText
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  };

  // Handle title change and auto-generate slug
  const handleTitleChange = (e) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    if (newTitle && !slugManuallyEdited) {
      setSlug(generateSlug(newTitle));
    }
  };

  // Context-aware, non-AI excerpt generator
  const generateContextAwareExcerpt = (htmlContent, opts = {}) => {
    const { title = '', categories = [], tags = '', attachments = [], maxChars = 180 } = opts;
    
    if (!htmlContent || !htmlContent.trim()) {
      if (attachments && attachments.length) {
        const first = attachments[0];
        return (first.name || first.url || title).slice(0, maxChars);
      }
      return title.slice(0, maxChars);
    }

    const tmp = document.createElement('div');
    tmp.innerHTML = htmlContent;
    let text = (tmp.textContent || tmp.innerText || '').replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
    if (!text) return title.slice(0, maxChars);

    const sentences = text.match(/[^.!?]+[.!?]+[\])'"`\u2019\u201d]*|.+$/g) || [text];
    const keywordSource = `${title} ${categories.join(' ')} ${tags}`.toLowerCase();
    const keywords = Array.from(new Set(keywordSource.split(/\W+/).filter(Boolean)));

    const scoreSentence = (s, index) => {
      const sl = s.toLowerCase();
      let score = 0;
      for (const kw of keywords) {
        if (kw.length > 2 && sl.includes(kw)) score += 3;
      }
      if (s.length <= 120) score += 1;
      score += Math.max(0, 2 - index * 0.2);
      if (s.length > maxChars) score -= 1;
      return score;
    };

    const scored = sentences.map((s, i) => ({ s: s.trim(), score: scoreSentence(s, i), idx: i }));
    scored.sort((a, b) => (b.score - a.score) || (a.idx - b.idx));

    const chosen = [];
    let used = 0;
    for (const item of scored) {
      const candidate = item.s;
      if (!candidate) continue;
      const extra = (chosen.length ? 1 : 0);
      if (used + candidate.length + extra <= maxChars) {
        chosen.push(candidate);
        used += candidate.length + extra;
      }
      if (used >= Math.min(maxChars, 140)) break;
    }

    let excerptText = chosen.length ? chosen.join(' ') : text.slice(0, maxChars);
    excerptText = excerptText.trim();
    if (excerptText.length < text.length) excerptText = excerptText.replace(/\s+$/,'') + '…';
    return excerptText;
  };

  // Handle content change and auto-generate excerpt
  const handleContentChange = (value) => {
    setContent(value);
    if (!excerptManuallyEdited) {
      const generated = generateContextAwareExcerpt(value, { title, categories, tags, attachments, maxChars: 180 });
      setExcerpt(generated);
    }
  };

  // Handle category selection
  const handleCategoryChange = (category) => {
    setCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  // Validate form
  const validateForm = () => {
    const errors = {};
    
    if (!title.trim()) errors.title = 'Title is required';
    if (!content.trim()) errors.content = 'Content is required';
    if (!excerpt.trim()) errors.excerpt = 'Excerpt is required';
    if (categories.length === 0) errors.categories = 'At least one category is required';
    if (title.length > 100) errors.title = 'Title must be less than 100 characters';
    if (excerpt.length > 300) errors.excerpt = 'Excerpt must be less than 300 characters';

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Upload files function
  async function uploadFiles(files) {
    if (!files || files.length === 0) return [];
    
    setUploading(true);
    try {
      const token = await getToken();
      const fileArray = Array.from(files);
      
      const allowedTypes = [
        'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
        'video/mp4', 'video/quicktime', 'video/webm',
        'application/pdf', 'text/plain', 'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ];
      
      for (let file of fileArray) {
        if (!allowedTypes.includes(file.type)) {
          throw new Error(`File type ${file.type} not allowed`);
        }
        if (file.size > 10 * 1024 * 1024) {
          throw new Error(`File ${file.name} exceeds 10MB limit`);
        }
      }

      const filesMetadata = fileArray.map(file => ({
        name: file.name,
        type: file.type,
        size: file.size
      }));

      const signResponse = await fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/uploads/sign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ files: filesMetadata })
      });

      if (!signResponse.ok) {
        throw new Error('Failed to get upload signatures');
      }

  const signJson = await signResponse.json();
  console.debug('Upload sign response', signJson);
      const signatures = signJson.signatures;
      const upload_url = signJson.upload_url;

      const uploadPromises = fileArray.map((file, index) => {
        const signature = signatures[index];
        
        return new Promise((resolve, reject) => {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('signature', signature.signature);
          formData.append('timestamp', signature.timestamp);
          formData.append('api_key', signature.api_key);
          formData.append('public_id', signature.public_id);
          formData.append('folder', signature.folder);
          formData.append('resource_type', signature.resource_type);
          
          if (signature.transformation) {
            formData.append('transformation', signature.transformation);
          }

          const xhr = new XMLHttpRequest();
          
          xhr.upload.addEventListener('progress', (e) => {
            if (e.lengthComputable) {
              const fileProgress = Math.round((e.loaded / e.total) * 100);
              setUploadProgress(prev => {
                const baseProgress = (index / fileArray.length) * 100;
                const currentFileProgress = (fileProgress / fileArray.length);
                return Math.min(baseProgress + currentFileProgress, 100);
              });
            }
          });
          
          xhr.onload = () => {
            if (xhr.status === 200) {
              try {
                resolve(JSON.parse(xhr.responseText));
              } catch (e) {
                resolve(xhr.responseText);
              }
            } else {
              let body = xhr.responseText || '';
              try {
                const parsed = JSON.parse(body);
                if (parsed && parsed.error && parsed.error.message) body = parsed.error.message;
              } catch (e) { /* ignore */ }
              console.error('Cloudinary upload failed', { status: xhr.status, body });
              reject(new Error(`Cloudinary ${xhr.status}: ${body}`));
            }
          };

          xhr.onerror = () => reject(new Error('Upload failed'));
          xhr.open('POST', upload_url);
          xhr.send(formData);
        });
      });

      const cloudinaryResults = await Promise.all(uploadPromises);
      
      const validateResponse = await fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/uploads/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ files: cloudinaryResults })
      });

      if (!validateResponse.ok) {
        throw new Error('Failed to validate uploads');
      }

      const { files: validatedFiles } = await validateResponse.json();
      return validatedFiles;
    
    } catch (err) {
      console.error('Upload error:', err);
      // If direct upload failed with 401 (signature/Auth) try server proxy fallback
      if (err && err.message && err.message.includes('401')) {
        console.warn('Direct upload unauthorized, attempting proxy fallback');
        try {
          setUploadProgress(0);
          const proxyResults = [];
          for (let file of files) {
            const form = new FormData();
            form.append('file', file);
            const token = await getToken();
            const proxyResp = await fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/uploads/proxy`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${token}` },
              body: form
            });
            if (!proxyResp.ok) {
              const text = await proxyResp.text();
              throw new Error(`Proxy upload failed: ${proxyResp.status} ${text}`);
            }
            const json = await proxyResp.json();
            proxyResults.push(json.result);
          }
          const token2 = await getToken();
          const validateResponse = await fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/uploads/complete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token2}` },
            body: JSON.stringify({ files: proxyResults })
          });
          if (!validateResponse.ok) throw new Error('Failed to validate proxy uploads');
          const { files: validatedFiles } = await validateResponse.json();
          return validatedFiles;
        } catch (proxyErr) {
          console.error('Proxy fallback error:', proxyErr);
          alert('File upload failed (proxy fallback): ' + proxyErr.message);
          return [];
        } finally {
          setUploading(false);
          setUploadProgress(0);
        }
      }

      alert('File upload failed: ' + (err.message || err));
      return [];
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }

  async function handleFileSelect(event) {
    const files = Array.from(event.target.files);
    if (files.length > 0) {
      const uploadedFiles = await uploadFiles(files);
      if (uploadedFiles.length > 0) {
        setAttachments(prev => [...prev, ...uploadedFiles]);
      }
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleFeaturedFileSelect(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    
    try {
      const uploaded = await uploadFiles(files);
      if (uploaded && uploaded.length > 0) {
        const first = uploaded[0];
        const url = first.url || first.secure_url || first.path || (typeof first === 'string' ? first : '');
        if (url) {
          setFeaturedImage(url);
        }
      }
    } catch (err) {
      console.error('Featured image upload failed', err);
      alert('Featured image upload failed: ' + (err.message || err));
    } finally {
      if (featuredFileInputRef.current) featuredFileInputRef.current.value = '';
    }
  }

  function removeAttachment(index) {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  }



  async function saveDraft() {
    if (!title.trim() || !content.trim()) {
      alert('Title and content are required for drafts');
      return;
    }

    setSaving(true);
    try {
      const token = await getToken();
      const finalSlug = slug?.trim() ? generateSlug(slug) : generateSlug(title);
      const finalExcerpt = excerpt?.trim() ? excerpt.trim() : generateContextAwareExcerpt(content, { title, categories, tags, attachments, maxChars: 180 });
      
      const payload = {
        title: title.trim(),
        slug: finalSlug,
        content,
        excerpt: finalExcerpt,
        categories,
        tags: Array.isArray(tags) ? tags.map(t => (typeof t === 'string' ? t.trim() : '')).filter(Boolean) : [],
        featuredImage,
        attachments,
        privacy,
        isBreaking,
        isFeatured,
        status: 'draft'
      };

      const response = await fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/posts`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error((result && (result.error || result.message)) || `Server returned ${response.status}`);
      }

      alert('Draft saved successfully');
      if (result && result.post && result.post.slug) {
        setSlug(result.post.slug);
      }
    } catch (err) {
      console.error('Save error:', err);
      alert('Failed to save draft: ' + err.message);
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    if (!validateForm()) {
      alert('Please fix the validation errors before publishing');
      return;
    }

    setSaving(true);
    try {
      const token = await getToken();
      const finalSlug = slug?.trim() ? generateSlug(slug) : generateSlug(title);
      const finalExcerpt = excerpt?.trim() ? excerpt.trim() : generateContextAwareExcerpt(content, { title, categories, tags, attachments, maxChars: 180 });
      
      const payload = {
        title: title.trim(),
        slug: finalSlug,
        content,
        excerpt: finalExcerpt,
        categories,
        tags: Array.isArray(tags) ? tags.map(t => (typeof t === 'string' ? t.trim() : '')).filter(Boolean) : [],
        featuredImage,
        attachments,
        privacy,
        isBreaking,
        isFeatured,
        status: 'published'
      };

      const response = await fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/posts`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error((result && (result.error || result.message)) || `Server returned ${response.status}`);
      }

      alert('Post published successfully');
      navigate('/posts');
    } catch (err) {
      console.error('Publish error:', err);
      alert('Failed to publish post: ' + err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="news-editor-container">
      {/* Header */}
      <div className="editor-header">
        <div className="header-left">
          <h1 className="editor-title">Create Article</h1>
          <p className="editor-subtitle">Write and publish your news story</p>
        </div>
        {/* Actions moved to footer */}
      </div>

      <div className="editor-layout">
        {/* Main Content Area */}
        <div className="editor-main">
          {/* Title Section */}
          <div className="title-section">
            <input 
              className={`title-input ${validationErrors.title ? 'error' : ''}`}
              value={title} 
              onChange={handleTitleChange} 
              placeholder="Enter your headline..." 
              maxLength="100"
            />
            {validationErrors.title && <span className="error-message">{validationErrors.title}</span>}
            <div className="title-meta">
              <span className="char-counter">{title.length}/100 characters</span>
            </div>
          </div>

          {/* Slug Section */}
          <div className="slug-section">
            <label className="section-label">URL Slug</label>
            <div className="slug-input-group">
              <input 
                className="slug-input" 
                value={slug} 
                onChange={e => { setSlug(e.target.value); setSlugManuallyEdited(true); }} 
                placeholder="auto-generated-from-title" 
              />
              <button 
                type="button" 
                className="btn btn-ghost" 
                onClick={() => { 
                  const s = generateSlug(title || ''); 
                  setSlug(s); 
                  setSlugManuallyEdited(false); 
                }}
              >
                Reset
              </button>
            </div>
          </div>

          {/* Excerpt Section */}
          <div className="excerpt-section">
            <div className="section-header">
              <label className="section-label">Article Summary</label>
              <button 
                type="button" 
                className="btn btn-link"
                onClick={() => { 
                  const gen = generateContextAwareExcerpt(content, { title, categories, tags, attachments, maxChars: 180 }); 
                  setExcerpt(gen); 
                  setExcerptManuallyEdited(false); 
                }}
                disabled={!content}
              >
                Auto-generate
              </button>
            </div>
            <textarea 
              className={`excerpt-textarea ${validationErrors.excerpt ? 'error' : ''}`}
              value={excerpt} 
              onChange={e => { setExcerpt(e.target.value); setExcerptManuallyEdited(true); }} 
              placeholder="Write a brief summary that will appear in article previews..."
              maxLength="300"
              rows="3"
            />
            {validationErrors.excerpt && <span className="error-message">{validationErrors.excerpt}</span>}
            <div className="excerpt-meta">
              <span className="char-counter">{excerpt.length}/300 characters</span>
            </div>
          </div>

          {/* Content Editor */}
          <div className="content-section">
            <label className="section-label">Article Content</label>
            <div className="editor-wrapper">
              <ReactQuill 
                className={`content-editor ${validationErrors.content ? 'error' : ''}`}
                ref={quillRef} 
                value={content} 
                onChange={handleContentChange} 
                modules={modules} 
                placeholder="Start writing your article..."
              />
              {validationErrors.content && <span className="error-message">{validationErrors.content}</span>}
            </div>
          </div>

          {/* Categories */}
          <div className="categories-section">
            <label className="section-label">Categories</label>
            <div className={`categories-grid ${validationErrors.categories ? 'error' : ''}`}>
              {availableCategories.map(category => (
                <label key={category} className={`category-chip ${categories.includes(category) ? 'selected' : ''}`}>
                  <input
                    type="checkbox"
                    checked={categories.includes(category)}
                    onChange={() => handleCategoryChange(category)}
                    style={{ display: 'none' }}
                  />
                  <span>{category}</span>
                </label>
              ))}
            </div>
            {validationErrors.categories && <span className="error-message">{validationErrors.categories}</span>}
            <div className="selected-summary">
              {categories.length > 0 ? `Selected: ${categories.join(', ')}` : 'Select at least one category'}
            </div>
          </div>

          {/* Tags */}
          <div className="tags-section">
            <label className="section-label">Tags</label>
            <TagInput
              tags={tags}
              onTagsChange={setTags}
              placeholder="Add tags for better discoverability"
              maxTags={10}
            />
          </div>
        </div>

        {/* Sidebar */}
        <div className="editor-sidebar">
          {/* Featured Image */}
          <div className="sidebar-section">
            <h3 className="sidebar-title">Featured Image</h3>
            <div className="featured-image-upload">
              {featuredImage ? (
                <div className="featured-preview">
                  <img src={featuredImage} alt="Featured" />
                  <div className="featured-overlay">
                    <button 
                      className="btn btn-small"
                      onClick={() => featuredFileInputRef.current?.click()}
                    >
                      Change
                    </button>
                    <button 
                      className="btn btn-small btn-danger"
                      onClick={() => setFeaturedImage('')}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div className="upload-placeholder" onClick={() => featuredFileInputRef.current?.click()}>
                  <div className="upload-icon">📷</div>
                  <p>Click to upload featured image</p>
                </div>
              )}
              <input 
                ref={featuredFileInputRef} 
                type="file" 
                accept="image/*" 
                style={{ display: 'none' }} 
                onChange={handleFeaturedFileSelect} 
              />
            </div>
            <div className="featured-url-input">
              <input 
                className="url-input" 
                value={featuredImage} 
                onChange={e => setFeaturedImage(e.target.value)} 
                placeholder="Or paste image URL" 
              />
            </div>
          </div>

          {/* Post Options */}
          <div className="sidebar-section">
            <h3 className="sidebar-title">Article Options</h3>
            <div className="options-list">
              <label className="option-item">
                <input
                  type="checkbox"
                  checked={isBreaking}
                  onChange={e => setIsBreaking(e.target.checked)}
                />
                <span className="option-label">Breaking News</span>
              </label>
              <label className="option-item">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={e => setIsFeatured(e.target.checked)}
                />
                <span className="option-label">Featured Article</span>
              </label>
            </div>
          </div>

          {/* Privacy */}
          <div className="sidebar-section">
            <h3 className="sidebar-title">Visibility</h3>
            <select 
              className="privacy-select"
              value={privacy} 
              onChange={e => setPrivacy(e.target.value)}
            >
              <option value="public">Public - Everyone can read</option>
              <option value="private">Private - Only you can read</option>
              <option value="followers">Followers - Your followers only</option>
            </select>
          </div>

          {/* Media Attachments */}
          <div className="sidebar-section">
            <h3 className="sidebar-title">Media Files</h3>
            <div className="media-upload">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,video/*,.pdf,.doc,.docx"
                onChange={handleFileSelect}
                style={{ display: 'none' }}
              />
              <button 
                className="upload-btn"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? 'Uploading...' : '+ Add Files'}
              </button>
              
              {uploading && uploadProgress > 0 && (
                <div className="upload-progress">
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                  <span className="progress-text">{uploadProgress}%</span>
                </div>
              )}
              
              {attachments.length > 0 && (
                <div className="attachments-list">
                  {attachments.map((attachment, index) => (
                    <div key={index} className="attachment-item">
                      <span className="attachment-name">{attachment.name}</span>
                      <button 
                        className="remove-btn"
                        onClick={() => removeAttachment(index)}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* Action buttons at bottom for better UX */}
      <div className="editor-footer">
        <button 
          onClick={saveDraft} 
          className="btn btn-secondary"
          disabled={uploading || saving}
        >
          {saving ? 'Saving...' : 'Save Draft'}
        </button>
        <button 
          onClick={publish} 
          className="btn btn-primary"
          disabled={uploading || saving}
        >
          {saving ? 'Publishing...' : 'Publish Now'}
        </button>
      </div>
    </div>
  );
}
