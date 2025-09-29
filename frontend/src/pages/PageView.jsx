import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';

export default function PageView() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const base = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

  useEffect(() => {
    fetchPage();
  }, [slug]);

  const fetchPage = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await fetch(`${base}/pages/slug/${encodeURIComponent(slug)}`);
      
      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('application/json')) {
        throw new Error('Page not found or server error');
      }

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.page) {
          setPage(data.page);
          
          // Update document title and meta description
          document.title = data.page.seoTitle || data.page.title || 'Page';
          
          // Update meta description
          const metaDesc = document.querySelector('meta[name="description"]');
          if (metaDesc && data.page.metaDescription) {
            metaDesc.setAttribute('content', data.page.metaDescription);
          }
          
        } else {
          throw new Error(data.error || 'Page not found');
        }
      } else {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.error || 'Page not found');
      }
    } catch (err) {
      console.error('Fetch page error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '50vh',
        fontSize: '1.125rem',
        color: '#6b7280'
      }}>
        Loading page...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ 
        maxWidth: '800px',
        margin: '2rem auto',
        padding: '2rem',
        textAlign: 'center'
      }}>
        <h1 style={{ 
          fontSize: '2rem', 
          fontWeight: 'bold', 
          marginBottom: '1rem',
          color: '#374151'
        }}>
          Page Not Found
        </h1>
        <p style={{ 
          fontSize: '1.125rem', 
          color: '#6b7280',
          marginBottom: '2rem'
        }}>
          {error}
        </p>
        <a 
          href="/" 
          style={{
            display: 'inline-block',
            padding: '0.75rem 1.5rem',
            backgroundColor: '#3b82f6',
            color: 'white',
            textDecoration: 'none',
            borderRadius: '8px',
            fontWeight: '500',
            transition: 'background-color 0.2s'
          }}
        >
          Go Home
        </a>
      </div>
    );
  }

  if (!page) {
    return null;
  }

  const templateStyles = {
    default: {
      maxWidth: '800px',
      margin: '0 auto',
      padding: '2rem'
    },
    'full-width': {
      width: '100%',
      padding: '2rem'
    },
    landing: {
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '2rem'
    },
    contact: {
      maxWidth: '600px',
      margin: '0 auto',
      padding: '2rem'
    },
    blank: {
      width: '100%',
      padding: '1rem'
    }
  };

  const containerStyle = templateStyles[page.template] || templateStyles.default;

  return (
    <div style={containerStyle}>
      {/* Featured Image */}
      {page.featuredImage && (
        <div style={{ marginBottom: '2rem' }}>
          <img 
            src={page.featuredImage} 
            alt={page.title}
            style={{
              width: '100%',
              height: 'auto',
              borderRadius: '12px',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
            }}
          />
        </div>
      )}

      {/* Page Header */}
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{
          fontSize: '2.5rem',
          fontWeight: 'bold',
          lineHeight: '1.2',
          marginBottom: '1rem',
          color: '#111827'
        }}>
          {page.title}
        </h1>
        
        {page.excerpt && (
          <p style={{
            fontSize: '1.25rem',
            lineHeight: '1.6',
            color: '#6b7280',
            fontStyle: 'italic'
          }}>
            {page.excerpt}
          </p>
        )}
      </header>

      {/* Page Content */}
      <div 
        style={{
          fontSize: '1.125rem',
          lineHeight: '1.8',
          color: '#374151'
        }}
        dangerouslySetInnerHTML={{ __html: page.content }}
      />

      {/* Page Footer (metadata) */}
      {page.publishedAt && (
        <footer style={{
          marginTop: '3rem',
          paddingTop: '2rem',
          borderTop: '1px solid #e5e7eb',
          fontSize: '0.875rem',
          color: '#9ca3af',
          textAlign: 'center'
        }}>
          Published on {new Date(page.publishedAt).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}
          {page.authorId?.fullName && (
            <span> by {page.authorId.fullName}</span>
          )}
        </footer>
      )}
    </div>
  );
}