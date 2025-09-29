import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/context';
import './PostDetail.css';

export default function PostDetail() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { profile, getToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchPost();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  async function fetchPost() {
    try {
      setLoading(true);
      const base = import.meta.env.VITE_API_BASE || 'http://localhost:4000';
      const res = await fetch(`${base}/posts/slug/${encodeURIComponent(slug)}`);

      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('application/json')) {
        const text = await res.text();
        throw new Error(`Expected JSON but received ${contentType || 'text/html'}: ${text.slice(0, 300)}`);
      }

      const json = await res.json();
      if (json && json.success) {
        setPost(json.post);
      } else {
        setError((json && (json.error || json.message)) || 'Post not found');
      }
    } catch (err) {
      console.error('Fetch post error', err);
      setError('Failed to load post');
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div className="post-detail">Loading...</div>;
  if (error) return <div className="post-detail">Error: {error}</div>;
  if (!post) return null;

  // Prefer first image attachment if present (safer), then featuredImage, then placeholder
  const resolveAttachmentUrl = (a) => a && (a.url || a.secure_url || a.path || (typeof a === 'string' ? a : null));
  const firstImg = post.attachments && post.attachments.find(a => {
    const u = resolveAttachmentUrl(a);
    return u && /\.(jpg|jpeg|png|gif|webp|avif|bmp|svg)(\?.*)?$|^data:image\//i.test(u);
  });
  const resolveFeatured = (f) => {
    if (!f) return f;
    if (typeof f === 'string' && f.startsWith('cloud:')) {
      const id = f.slice('cloud:'.length);
      return `${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/uploads/image/${encodeURIComponent(id)}`;
    }
    return f;
  };

  const thumb = (firstImg && resolveAttachmentUrl(firstImg)) || resolveFeatured(post.featuredImage) || '/placeholder-article.svg';

  return (
    <div className="post-detail page">
      <div className="container">
        <div className="post-card detail-card">
          <div className="detail-header">
            <div className="meta-left">
              <span className="author">{post.authorName || 'Admin'}</span>
              <span className="dot">•</span>
              <span className="date">{new Date(post.createdAt).toLocaleString()}</span>
            </div>
            {post.isBreaking && <span className="badge breaking">Breaking</span>}
          </div>

          <h1 className="detail-title">{post.title}</h1>

          <img src={thumb} alt={post.title || 'thumbnail'} className="detail-thumb" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/placeholder-article.svg'; }} />

          <div className="detail-excerpt">{post.excerpt}</div>

          <div className="detail-content" dangerouslySetInnerHTML={{ __html: post.content }} />

          {/* Attachments removed per request */}

          <div className="detail-footer">
            <Link to="/posts" className="btn btn-secondary">Back to posts</Link>
            {(() => {
              // show delete button if current user is author or admin
              const userId = profile && profile._id;
              const isAdmin = profile && profile.role === 'admin';
              const isOwner = userId && post.author && (post.author.toString ? post.author.toString() === userId.toString() : post.author === userId);
              if (isOwner || isAdmin) {
                return (
                  <button
                    className="btn btn-danger delete-btn"
                    onClick={async () => {
                      if (!confirm('Delete this post? This action cannot be undone.')) return;
                      try {
                        const token = await getToken();
                        const base = import.meta.env.VITE_API_BASE || 'http://localhost:4000';
                        const resp = await fetch(`${base}/posts/${post._id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
                        const json = await resp.json();
                        if (json.success) {
                          navigate('/posts');
                        } else {
                          alert(json.error || 'Failed to delete post');
                        }
                      } catch (err) {
                        console.error('Delete error', err);
                        alert('Failed to delete post');
                      }
                    }}
                  >
                    Delete
                  </button>
                );
              }
              return null;
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
