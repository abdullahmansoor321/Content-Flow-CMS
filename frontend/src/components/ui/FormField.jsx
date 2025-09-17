import React, { useState } from 'react'
import './FormField.css'

export default function FormField({
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = false,
  error,
  helperText,
  disabled = false,
  options = [], // for select
  multiple = false,
  icon,
  className = '',
  ...props
}) {
  const [focused, setFocused] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (e) => {
    if (type === 'select' && multiple) {
      const values = Array.from(e.target.selectedOptions, option => option.value)
      onChange({ target: { name: e.target.name, value: values } })
    } else {
      onChange(e)
    }
  }

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword)
  }

  const fieldId = `field-${Math.random().toString(36).substr(2, 9)}`

  if (type === 'select') {
    return (
      <div className={`form-field ${error ? 'error' : ''} ${disabled ? 'disabled' : ''} ${className}`}>
        {label && (
          <label htmlFor={fieldId} className="form-label">
            {label}
            {required && <span className="required">*</span>}
          </label>
        )}
        <div className="select-wrapper">
          <select
            id={fieldId}
            value={value}
            onChange={handleChange}
            disabled={disabled}
            multiple={multiple}
            className={`form-select ${focused ? 'focused' : ''}`}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            {...props}
          >
            {placeholder && !multiple && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <div className="select-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <polyline points="6,9 12,15 18,9"></polyline>
            </svg>
          </div>
        </div>
        {error && <span className="form-error">{error}</span>}
        {helperText && !error && <span className="form-helper">{helperText}</span>}
      </div>
    )
  }

  if (type === 'textarea') {
    return (
      <div className={`form-field ${error ? 'error' : ''} ${disabled ? 'disabled' : ''} ${className}`}>
        {label && (
          <label htmlFor={fieldId} className="form-label">
            {label}
            {required && <span className="required">*</span>}
          </label>
        )}
        <div className="input-wrapper">
          {icon && <div className="input-icon">{icon}</div>}
          <textarea
            id={fieldId}
            value={value}
            onChange={handleChange}
            placeholder={placeholder}
            disabled={disabled}
            className={`form-textarea ${focused ? 'focused' : ''} ${icon ? 'with-icon' : ''}`}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            {...props}
          />
        </div>
        {error && <span className="form-error">{error}</span>}
        {helperText && !error && <span className="form-helper">{helperText}</span>}
      </div>
    )
  }

  return (
    <div className={`form-field ${error ? 'error' : ''} ${disabled ? 'disabled' : ''} ${className}`}>
      {label && (
        <label htmlFor={fieldId} className="form-label">
          {label}
          {required && <span className="required">*</span>}
        </label>
      )}
      <div className="input-wrapper">
        {icon && <div className="input-icon">{icon}</div>}
        <input
          id={fieldId}
          type={type === 'password' && showPassword ? 'text' : type}
          value={value}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
          className={`form-input ${focused ? 'focused' : ''} ${icon ? 'with-icon' : ''} ${type === 'password' ? 'with-password-toggle' : ''}`}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...props}
        />
        {type === 'password' && (
          <button
            type="button"
            className="password-toggle"
            onClick={togglePasswordVisibility}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                <line x1="1" y1="1" x2="23" y2="23"></line>
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            )}
          </button>
        )}
      </div>
      {error && <span className="form-error">{error}</span>}
      {helperText && !error && <span className="form-helper">{helperText}</span>}
    </div>
  )
}
