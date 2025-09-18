import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/context';
import './PostsFeed.css';

function stripHtml(html) {
  if (!html) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
}

function truncate(text, n = 220) {
  if (!text) return '';
  return text.length > n ? text.slice(0, n).trim() + '…' : text;
}

function getThumbnail(post) {
  // prefer featuredImage, fallback to first image attachment
  if (post.featuredImage) {
    // if featuredImage is stored as an internal token like "cloud:PUBLIC_ID" map it to a backend proxy
    if (typeof post.featuredImage === 'string' && post.featuredImage.startsWith('cloud:')) {
      const id = post.featuredImage.slice('cloud:'.length);
      return `${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/uploads/image/${encodeURIComponent(id)}`;
    }
    return post.featuredImage;
  }
  if (Array.isArray(post.attachments)) {
    const img = post.attachments.find(a => a.type && a.type.startsWith('image')) || post.attachments.find(a => /\.(png|jpe?g|gif|webp)$/i.test(a.url || ''));
    if (img) return img.url;
  }
  return null;
}

export default function PostsFeed() {
  const { getToken, profile } = useAuth?.() || {};
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [nextCursor, setNextCursor] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    fetchPosts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchPosts(cursor = null) {
    try {
      const url = new URL(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/posts/feed`);
      if (cursor) url.searchParams.set('cursor', cursor);

      const response = await fetch(url.toString());
      const result = await response.json();

      if (result.success) {
        if (cursor) {
          setPosts(prev => [...prev, ...result.posts]);
        } else {
          setPosts(result.posts || []);
        }
        setNextCursor(result.next);
      } else {
        setError(result.error || 'Failed to fetch posts');
      }
    } catch (err) {
      console.error('Fetch posts error:', err);
      setError('Failed to load posts');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }

  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    await fetchPosts(nextCursor);
  }

  function formatDate(dateString) {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  if (loading) {
    return (
      <div className="posts-feed">
        <div className="loading">Loading posts...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="posts-feed">
        <div className="error">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="posts-feed">
      <div className="posts-header">
        <h1>News & Posts</h1>
        <Link to="/posts/new" className="btn btn-primary">Create Post</Link>
      </div>

      {posts.length === 0 ? (
        <div className="no-posts">
          <p>No posts yet. Be the first to create one!</p>
          <Link to="/posts/new" className="btn btn-primary">Create Post</Link>
        </div>
      ) : (
        <div className="posts-list">
          {posts.map(post => {
            const thumb = getThumbnail(post);
            const excerpt = post.excerpt || truncate(stripHtml(post.content));

            return (
              <article key={post._id} className="post-card news-card">
                <div className="media-col">
                  {thumb ? (
                    <img
                      className="post-thumb"
                      src={thumb}
                      alt={post.title || 'thumbnail'}
                      loading="lazy"
                      width={220}
                      height={140}
                      onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/placeholder-article.svg'; }}
                    />
                  ) : (
                    <div className="post-thumb placeholder">No image</div>
                  )}
                </div>

                <div className="content-col">
                  <div className="post-meta-row">
                    <div className="post-author">
                      <span className="author-name">{post.authorName || 'Admin'}</span>
                      <span className="post-date">{formatDate(post.createdAt)}</span>
                    </div>
                    {post.status === 'draft' && (
                      <span className="status-badge draft">Draft</span>
                    )}
                  </div>

                  <h2 className="post-title">
                    <Link to={`/posts/${post.slug || post._id}`} className="title-link">{post.title}</Link>
                  </h2>

                  <p className="post-excerpt">{excerpt}</p>

                  <div className="post-footer">
                    <div className="meta-left">
                      {post.categories?.slice(0,3).map(cat => (
                        <span key={cat} className="category-tag">{cat}</span>
                      ))}
                    </div>

                    <div className="meta-right">
                      <span className="read-more">
                        <Link to={`/posts/${post.slug || post._id}`}>Read more</Link>
                      </span>
                      {(() => {
                        const userId = profile && profile._id;
                        const isAdmin = profile && profile.role === 'admin';
                        const isOwner = userId && post.author && (post.author.toString ? post.author.toString() === userId.toString() : post.author === userId);
                        if (isOwner || isAdmin) {
                          return (
                            <button
                              className="btn btn-danger delete-btn"
                              onClick={async () => {
                                if (!confirm('Delete this post?')) return;
                                try {
                                  const token = await getToken();
                                  const base = import.meta.env.VITE_API_BASE || 'http://localhost:4000';
                                  const resp = await fetch(`${base}/posts/${post._id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
                                  const json = await resp.json();
                                  if (json.success) {
                                    setPosts(prev => prev.filter(p => p._id !== post._id));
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
              </article>
            );
          })}

          {nextCursor && (
            <div className="load-more">
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="btn btn-secondary"
              >
                {loadingMore ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}