import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/context';
import './Pages.css';

export default function PagesList() {
  const { getToken } = useAuth();
  const debounceRef = useRef(null);
  const abortRef = useRef(null);
  const [pages, setPages] = useState([]);
  const [userMap, setUserMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    status: 'all',
    search: '',
    page: 1,
    limit: 20
  });
  const [pagination, setPagination] = useState({ current: 1, total: 1, count: 0 });
  const [statusCounts, setStatusCounts] = useState({});
  const [selectedPages, setSelectedPages] = useState([]);
  const [bulkAction, setBulkAction] = useState('');

  useEffect(() => {
    // debounce filter changes (300ms)
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchPages();
    }, 300);

    return () => {
      clearTimeout(debounceRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
    // depend on primitive filter fields to avoid object identity issues
  }, [filters.status, filters.search, filters.page, filters.limit]);

  const fetchPages = async () => {
    try {
      setLoading(true);
      const token = await getToken();
      const params = new URLSearchParams(filters).toString();

      // cancel any previous request
      if (abortRef.current) abortRef.current.abort();
      abortRef.current = new AbortController();

      const response = await fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/pages?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        signal: abortRef.current.signal
      });

      if (!response.ok) {
        throw new Error('Failed to fetch pages');
      }

      const data = await response.json();
      setPages(data.pages);
      setPagination(data.pagination);
      setStatusCounts(data.statusCounts || {});

      // server now attaches minimal author info on page.author { uid, fullName, email }
      setUserMap({});
    } catch (err) {
      // Ignore expected aborts from rapid filter changes
      if (err.name === 'AbortError') return;
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1 // Reset to first page when filters change
    }));
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedPages(pages.map(page => page._id));
    } else {
      setSelectedPages([]);
    }
  };

  const handleSelectPage = (pageId, checked) => {
    if (checked) {
      setSelectedPages(prev => [...prev, pageId]);
    } else {
      setSelectedPages(prev => prev.filter(id => id !== pageId));
    }
  };

  const handleBulkAction = async () => {
    if (!bulkAction || selectedPages.length === 0) return;

    try {
      const token = await getToken();
      const response = await fetch(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/pages/bulk-action`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          action: bulkAction,
          pageIds: selectedPages
        })
      });

      if (!response.ok) {
        throw new Error('Failed to perform bulk action');
      }

      // Refresh the list
      fetchPages();
      setSelectedPages([]);
      setBulkAction('');
    } catch (err) {
      setError(err.message);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="pages-dashboard">
        <div className="pages-wrap">
          <div style={{ padding: '20px', textAlign: 'center' }}>Loading pages...</div>
        </div>
      </div>
    );
  }

  const totalCount = Object.values(statusCounts).reduce((sum, count) => sum + count, 0);

  return (
    <div className="pages-dashboard">
      <div className="pages-wrap">
        {/* Header with title and Add New button */}
        <div className="pages-header">
          <h1 className="pages-title">Pages</h1>
          <Link to="/pages/new" className="add-new-btn">Add New</Link>
        </div>

        {/* Status tabs */}
        <ul className="subsubsub">
          <li>
            <a 
              href="#" 
              className={filters.status === 'all' ? 'current' : ''}
              onClick={(e) => { e.preventDefault(); handleFilterChange('status', 'all'); }}
            >
              All <span className="count">({totalCount})</span>
            </a>
          </li>
          <li>
            <a 
              href="#" 
              className={filters.status === 'published' ? 'current' : ''}
              onClick={(e) => { e.preventDefault(); handleFilterChange('status', 'published'); }}
            >
              Published <span className="count">({statusCounts.published || 0})</span>
            </a>
          </li>
          <li>
            <a 
              href="#" 
              className={filters.status === 'draft' ? 'current' : ''}
              onClick={(e) => { e.preventDefault(); handleFilterChange('status', 'draft'); }}
            >
              Draft <span className="count">({statusCounts.draft || 0})</span>
            </a>
          </li>
          <li>
            <a 
              href="#" 
              className={filters.status === 'trash' ? 'current' : ''}
              onClick={(e) => { e.preventDefault(); handleFilterChange('status', 'trash'); }}
            >
              Trash <span className="count">({statusCounts.trash || 0})</span>
            </a>
          </li>
        </ul>

        {/* Table navigation and bulk actions */}
        <div className="tablenav tablenav-top">
          <div className="alignleft actions">
            <select 
              className="bulk-actions"
              value={bulkAction}
              onChange={(e) => setBulkAction(e.target.value)}
            >
              <option value="">Bulk Actions</option>
              <option value="publish">Publish</option>
              <option value="draft">Move to Draft</option>
              <option value="trash">Move to Trash</option>
              {filters.status === 'trash' && (
                <option value="restore">Restore</option>
              )}
            </select>
            <button 
              className="action-btn"
              onClick={handleBulkAction}
              disabled={!bulkAction || selectedPages.length === 0}
            >
              Apply
            </button>
          </div>

          <div className="search-box">
            <input
              type="text"
              placeholder="Search pages..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="search-input"
            />
            <button className="search-submit">Search</button>
          </div>
        </div>

        {error && (
          <div style={{ 
            background: '#fcf8e3', 
            border: '1px solid #faebcc', 
            color: '#8a6d3b',
            padding: '15px',
            margin: '20px'
          }}>
            {error}
          </div>
        )}

        {/* Pages table */}
        <table className="wp-list-table widefat fixed striped pages">
          <thead>
            <tr>
              <th scope="col" className="check-column">
                <input
                  type="checkbox"
                  checked={selectedPages.length === pages.length && pages.length > 0}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                />
              </th>
              <th scope="col" className="column-title">Title</th>
              <th scope="col" className="column-author">Author</th>
              <th scope="col" className="column-parent">Parent</th>
              <th scope="col" className="column-date">Date</th>
            </tr>
          </thead>
          <tbody>
            {pages.length === 0 ? (
              <tr>
                <td colSpan="5" className="no-items">
                  {filters.search ? 'No pages found.' : 'No pages found. Create your first page!'}
                  {!filters.search && (
                    <div style={{ marginTop: '10px' }}>
                      <Link to="/pages/new" className="add-new-btn">Add New Page</Link>
                    </div>
                  )}
                </td>
              </tr>
            ) : (
              pages.map(page => (
                <tr key={page._id}>
                  <th scope="row" className="check-column">
                    <input
                      type="checkbox"
                      checked={selectedPages.includes(page._id)}
                      onChange={(e) => handleSelectPage(page._id, e.target.checked)}
                    />
                  </th>
                  <td className="column-title">
                    <Link to={`/pages/${page._id}`} className="row-title">
                      {page.title}
                      {page.status === 'draft' && <span className="post-state status-draft"> — Draft</span>}
                      {page.status === 'trash' && <span className="post-state status-trash"> — Trash</span>}
                    </Link>
                    <div className="page-slug">{page.slug}</div>
                    <div className="row-actions">
                      <span>
                        <Link to={`/pages/${page._id}`}>Edit</Link>
                      </span>
                      {page.status === 'published' && (
                        <span>
                          <a 
                            href={`/page/${page.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            View
                          </a>
                        </span>
                      )}
                      {page.status !== 'trash' && (
                        <span>
                          <a 
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              // Handle trash action
                            }}
                            style={{ color: '#a00' }}
                          >
                            Trash
                          </a>
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="column-author">
                    {page.author?.fullName || page.authorId || 'Unknown'}
                  </td>
                  <td className="column-parent">
                    {page.parentId?.title || '—'}
                  </td>
                  <td className="column-date">
                    {page.status === 'published' ? 'Published' : 'Last Modified'}
                    <br />
                    <abbr title={formatDate(page.status === 'published' && page.publishedAt ? page.publishedAt : page.updatedAt)}>
                      {new Date(page.status === 'published' && page.publishedAt ? page.publishedAt : page.updatedAt).toLocaleDateString()}
                    </abbr>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Bottom table navigation with pagination */}
        {pagination.total > 1 && (
          <div className="tablenav tablenav-bottom">
            <div className="tablenav-pages">
              <span className="displaying-num">{pagination.count} items</span>
              <span className="pagination-links">
                {Array.from({ length: pagination.total }, (_, i) => i + 1).map(pageNum => (
                  pageNum === pagination.current ? (
                    <span key={pageNum} className="current">{pageNum}</span>
                  ) : (
                    <a 
                      key={pageNum}
                      href="#"
                      onClick={(e) => { e.preventDefault(); handleFilterChange('page', pageNum); }}
                    >
                      {pageNum}
                    </a>
                  )
                ))}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}