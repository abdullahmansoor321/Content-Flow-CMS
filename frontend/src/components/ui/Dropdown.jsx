import React, { useState, useRef, useEffect } from 'react'
import './Dropdown.css'

export default function Dropdown({
  trigger,
  children,
  position = 'bottom-left',
  offset = 8,
  closeOnClick = true,
  className = '',
  disabled = false,
  onOpen,
  onClose
}) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)
  const triggerRef = useRef(null)

  const toggleDropdown = () => {
    if (disabled) return
    
    const newState = !isOpen
    setIsOpen(newState)
    
    if (newState) {
      onOpen?.()
    } else {
      onClose?.()
    }
  }

  const closeDropdown = () => {
    setIsOpen(false)
    onClose?.()
  }

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        closeDropdown()
      }
    }

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        closeDropdown()
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleEscape)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  const handleContentClick = (e) => {
    if (closeOnClick) {
      // Check if the clicked element or its parent has the 'no-close' class
      if (!e.target.closest('.no-close')) {
        closeDropdown()
      }
    }
  }

  const getPositionClasses = () => {
    const [vertical, horizontal] = position.split('-')
    return `dropdown-${vertical} dropdown-${horizontal}`
  }

  return (
    <div 
      ref={dropdownRef} 
      className={`dropdown ${isOpen ? 'dropdown-open' : ''} ${disabled ? 'dropdown-disabled' : ''} ${className}`}
    >
      <div 
        ref={triggerRef}
        className="dropdown-trigger" 
        onClick={toggleDropdown}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            toggleDropdown()
          }
        }}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        {trigger}
      </div>
      
      {isOpen && (
        <div 
          className={`dropdown-content ${getPositionClasses()}`}
          onClick={handleContentClick}
          style={{ '--offset': `${offset}px` }}
        >
          <div className="dropdown-inner">
            {children}
          </div>
        </div>
      )}
    </div>
  )
}

// Dropdown item component
export function DropdownItem({ 
  children, 
  onClick, 
  disabled = false, 
  danger = false,
  icon,
  className = '',
  ...props 
}) {
  const handleClick = (e) => {
    if (disabled) return
    onClick?.(e)
  }

  return (
    <div 
      className={`dropdown-item ${disabled ? 'disabled' : ''} ${danger ? 'danger' : ''} ${className}`}
      onClick={handleClick}
      role="menuitem"
      tabIndex={disabled ? -1 : 0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          handleClick(e)
        }
      }}
      {...props}
    >
      {icon && <span className="dropdown-item-icon">{icon}</span>}
      <span className="dropdown-item-text">{children}</span>
    </div>
  )
}

// Dropdown divider component
export function DropdownDivider({ className = '' }) {
  return <div className={`dropdown-divider ${className}`} role="separator" />
}

// Dropdown header component
export function DropdownHeader({ children, className = '' }) {
  return (
    <div className={`dropdown-header ${className}`} role="presentation">
      {children}
    </div>
  )
}
