import React, { useState, useRef, useEffect } from 'react';
import './TagInput.css';

const TagInput = ({ 
  tags = [], 
  onTagsChange, 
  placeholder = "Add tags...",
  maxTags = 10,
  disabled = false 
}) => {
  const [inputValue, setInputValue] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const inputRef = useRef(null);
  const suggestionsRef = useRef(null);
  const containerRef = useRef(null);

  // Debounced search for tag suggestions
  useEffect(() => {
    if (inputValue.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const searchTimeout = setTimeout(async () => {
      setIsLoading(true);
      try {
        const base = import.meta.env.VITE_API_BASE || 'http://localhost:4000';
        const response = await fetch(`${base}/tags/search?q=${encodeURIComponent(inputValue)}`);
        if (response.ok) {
          const data = await response.json();
          const filteredSuggestions = data.tags.filter(
            tag => !tags.some(existingTag => existingTag.toLowerCase() === tag.name.toLowerCase())
          );
          setSuggestions(filteredSuggestions);
          setShowSuggestions(filteredSuggestions.length > 0);
        }
      } catch (error) {
        console.error('Error fetching tag suggestions:', error);
      }
      setIsLoading(false);
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [inputValue, tags]);

  const addTag = (tagText) => {
    const trimmedTag = tagText.trim();
    if (!trimmedTag || tags.length >= maxTags) return;
    
    // Check for duplicates (case-insensitive)
    if (tags.some(tag => tag.toLowerCase() === trimmedTag.toLowerCase())) {
      return;
    }

    onTagsChange([...tags, trimmedTag]);
    setInputValue('');
    setSuggestions([]);
    setShowSuggestions(false);
    setActiveSuggestionIndex(-1);
  };

  const removeTag = (indexToRemove) => {
    onTagsChange(tags.filter((_, index) => index !== indexToRemove));
  };

  const handleInputChange = (e) => {
    setInputValue(e.target.value);
    setActiveSuggestionIndex(-1);
  };

  const handleInputKeyDown = (e) => {
    switch (e.key) {
      case 'Enter':
        e.preventDefault();
        if (activeSuggestionIndex >= 0 && suggestions[activeSuggestionIndex]) {
          addTag(suggestions[activeSuggestionIndex].displayName);
        } else if (inputValue.trim()) {
          addTag(inputValue);
        }
        break;
        
      case 'Tab':
        if (showSuggestions && activeSuggestionIndex >= 0) {
          e.preventDefault();
          addTag(suggestions[activeSuggestionIndex].displayName);
        } else if (inputValue.trim()) {
          e.preventDefault();
          addTag(inputValue);
        }
        break;
        
      case 'Escape':
        setShowSuggestions(false);
        setActiveSuggestionIndex(-1);
        break;
        
      case 'ArrowDown':
        e.preventDefault();
        if (showSuggestions) {
          setActiveSuggestionIndex(prev => 
            prev < suggestions.length - 1 ? prev + 1 : 0
          );
        }
        break;
        
      case 'ArrowUp':
        e.preventDefault();
        if (showSuggestions) {
          setActiveSuggestionIndex(prev => 
            prev > 0 ? prev - 1 : suggestions.length - 1
          );
        }
        break;
        
      case 'Backspace':
        if (!inputValue && tags.length > 0) {
          removeTag(tags.length - 1);
        }
        break;
        
      case ',':
      case ';':
        e.preventDefault();
        if (inputValue.trim()) {
          addTag(inputValue);
        }
        break;
    }
  };

  const handleSuggestionClick = (suggestion) => {
    addTag(suggestion.displayName);
    inputRef.current?.focus();
  };

  const handleContainerClick = () => {
    inputRef.current?.focus();
  };

  const updateSuggestionsPosition = () => {
    if (containerRef.current && suggestionsRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const suggestions = suggestionsRef.current;
      
      suggestions.style.left = `${rect.left}px`;
      suggestions.style.top = `${rect.bottom + 8}px`;
      suggestions.style.width = `${rect.width}px`;
    }
  };

  // Update position when suggestions show/hide or window resizes
  useEffect(() => {
    if (showSuggestions) {
      updateSuggestionsPosition();
      
      const handleResize = () => updateSuggestionsPosition();
      const handleScroll = () => updateSuggestionsPosition();
      
      window.addEventListener('resize', handleResize);
      window.addEventListener('scroll', handleScroll, true);
      
      return () => {
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('scroll', handleScroll, true);
      };
    }
  }, [showSuggestions]);

  return (
    <div className="tag-input-container" ref={containerRef}>
      <div 
        className={`tag-input-field ${disabled ? 'disabled' : ''}`}
        onClick={handleContainerClick}
      >
        {tags.map((tag, index) => (
          <span key={index} className="tag-pill">
            {tag}
            {!disabled && (
              <button
                type="button"
                className="tag-remove"
                onClick={(e) => {
                  e.stopPropagation();
                  removeTag(index);
                }}
                aria-label={`Remove tag ${tag}`}
              >
                ×
              </button>
            )}
          </span>
        ))}
        
        {!disabled && tags.length < maxTags && (
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleInputKeyDown}
            onFocus={() => inputValue.length >= 2 && setShowSuggestions(suggestions.length > 0)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            placeholder={tags.length === 0 ? placeholder : ''}
            className="tag-input"
          />
        )}
      </div>

      {showSuggestions && (
        <div className="tag-suggestions" ref={suggestionsRef}>
          {isLoading ? (
            <div className="suggestion-item loading">Searching...</div>
          ) : (
            suggestions.map((suggestion, index) => (
              <div
                key={suggestion._id}
                className={`suggestion-item ${index === activeSuggestionIndex ? 'active' : ''}`}
                onClick={() => handleSuggestionClick(suggestion)}
              >
                <span className="suggestion-name">{suggestion.displayName}</span>
                <div className="suggestion-meta">
                  {suggestion.isOfficial && <span className="official-badge">Official</span>}
                  <span className="usage-count">{suggestion.usageCount} uses</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tags.length >= maxTags && (
        <div className="tag-limit-message">
          Maximum {maxTags} tags allowed
        </div>
      )}
    </div>
  );
};

export default TagInput;