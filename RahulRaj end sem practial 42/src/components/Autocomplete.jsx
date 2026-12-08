import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import './Autocomplete.css';

const defaultGetOptionLabel = (option) => {
  if (option == null) return '';
  if (typeof option === 'string') return option;
  return option.label ?? option.name ?? option.title ?? String(option);
};

const defaultGetOptionKey = (option, index) => {
  if (option != null && typeof option === 'object' && option.id != null) {
    return option.id;
  }
  return `${defaultGetOptionLabel(option)}-${index}`;
};

/**
 * Highlights all case-insensitive occurrences of `query` inside `text`.
 */
export function HighlightMatch({ text, query }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'ig');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) =>
        idx % 2 === 1 ? (
          <mark key={idx} className="ac-highlight">
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

/**
 * Reusable Autocomplete (Typeahead) component featuring:
 * - Debounced async search
 * - Automatic request cancellation via AbortController
 * - Full WAI-ARIA combobox keyboard navigation (ArrowUp, ArrowDown, Enter, Escape, Home, End)
 * - Customizable option rendering, keys, and labels
 */
export default function Autocomplete({
  fetchSuggestions,
  onSelect,
  onChange,
  getOptionLabel = defaultGetOptionLabel,
  getOptionKey = defaultGetOptionKey,
  renderOption,
  debounceMs = 300,
  minQueryLength = 1,
  initialValue = '',
  placeholder = 'Type to search...',
  label,
  id,
  disabled = false,
  noResultsText = 'No matching results found',
  loadingText = 'Searching...',
  className = '',
}) {
  const generatedId = useId();
  const inputId = id || `ac-input-${generatedId}`;
  const listboxId = `ac-listbox-${generatedId}`;

  const [inputValue, setInputValue] = useState(initialValue);
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const optionRefs = useRef([]);
  const debounceTimerRef = useRef(null);
  const abortControllerRef = useRef(null);

  const cancelPending = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
  }, []);

  // Cancel timers and in-flight requests on unmount
  useEffect(() => {
    return () => {
      cancelPending();
    };
  }, [cancelPending]);

  // Close dropdown when clicking outside the component
  useEffect(() => {
    const handlePointerDownOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener('mousedown', handlePointerDownOutside);
    return () => {
      document.removeEventListener('mousedown', handlePointerDownOutside);
    };
  }, []);

  // Keep keyboard-highlighted option scrolled into view
  useEffect(() => {
    if (activeIndex >= 0 && optionRefs.current[activeIndex]) {
      const el = optionRefs.current[activeIndex];
      if (typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [activeIndex]);

  const executeSearch = useCallback(
    async (query) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setError(null);
      setIsOpen(true);

      try {
        const result = await fetchSuggestions(query, { signal: controller.signal });
        if (controller.signal.aborted) return;

        const items = Array.isArray(result) ? result : [];
        setSuggestions(items);
        setActiveIndex(-1);
        setIsOpen(true);
      } catch (err) {
        if (err?.name === 'AbortError' || controller.signal.aborted) {
          return;
        }
        setError(err?.message || 'Unable to load suggestions');
        setSuggestions([]);
        setActiveIndex(-1);
        setIsOpen(true);
      } finally {
        if (abortControllerRef.current === controller && !controller.signal.aborted) {
          setIsLoading(false);
          abortControllerRef.current = null;
        }
      }
    },
    [fetchSuggestions]
  );

  const handleInputChange = (event) => {
    const nextValue = event.target.value;
    setInputValue(nextValue);
    onChange?.(nextValue);

    cancelPending();

    const trimmed = nextValue.trim();
    if (trimmed.length < minQueryLength) {
      setSuggestions([]);
      setError(null);
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      executeSearch(trimmed);
    }, debounceMs);
  };

  const selectOption = useCallback(
    (option) => {
      cancelPending();
      const nextLabel = getOptionLabel(option);
      setInputValue(nextLabel);
      setIsOpen(false);
      setActiveIndex(-1);
      setError(null);
      onChange?.(nextLabel);
      onSelect?.(option);
    },
    [cancelPending, getOptionLabel, onChange, onSelect]
  );

  const handleClear = () => {
    cancelPending();
    setInputValue('');
    setSuggestions([]);
    setError(null);
    setIsOpen(false);
    setActiveIndex(-1);
    onChange?.('');
    inputRef.current?.focus();
  };

  const handleKeyDown = (event) => {
    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault();
        if (!isOpen) {
          if (suggestions.length > 0) {
            setIsOpen(true);
            setActiveIndex(0);
          }
          return;
        }
        if (suggestions.length > 0) {
          setActiveIndex((prev) => (prev + 1) % suggestions.length);
        }
        break;
      }

      case 'ArrowUp': {
        event.preventDefault();
        if (!isOpen) {
          if (suggestions.length > 0) {
            setIsOpen(true);
            setActiveIndex(suggestions.length - 1);
          }
          return;
        }
        if (suggestions.length > 0) {
          setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
        }
        break;
      }

      case 'Home': {
        if (isOpen && suggestions.length > 0) {
          event.preventDefault();
          setActiveIndex(0);
        }
        break;
      }

      case 'End': {
        if (isOpen && suggestions.length > 0) {
          event.preventDefault();
          setActiveIndex(suggestions.length - 1);
        }
        break;
      }

      case 'Enter': {
        if (isOpen && activeIndex >= 0 && activeIndex < suggestions.length) {
          event.preventDefault();
          selectOption(suggestions[activeIndex]);
        }
        break;
      }

      case 'Escape': {
        event.preventDefault();
        cancelPending();
        if (isOpen) {
          setIsOpen(false);
          setActiveIndex(-1);
        } else if (inputValue) {
          setInputValue('');
          setSuggestions([]);
          setError(null);
          onChange?.('');
        }
        break;
      }

      case 'Tab': {
        setIsOpen(false);
        setActiveIndex(-1);
        break;
      }

      default:
        break;
    }
  };

  const handleFocus = () => {
    if (
      !isOpen &&
      inputValue.trim().length >= minQueryLength &&
      (suggestions.length > 0 || error)
    ) {
      setIsOpen(true);
    }
  };

  const activeOptionId =
    isOpen && activeIndex >= 0 && activeIndex < suggestions.length
      ? `${listboxId}-option-${activeIndex}`
      : undefined;

  return (
    <div ref={containerRef} className={`ac-root ${className}`.trim()}>
      {label && (
        <label htmlFor={inputId} className="ac-label">
          {label}
        </label>
      )}

      <div className={`ac-input-wrapper ${isOpen ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''}`}>
        <span className="ac-search-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </span>

        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          aria-busy={isLoading}
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          value={inputValue}
          placeholder={placeholder}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          className="ac-input"
        />

        {isLoading && (
          <span className="ac-spinner" role="status" aria-label={loadingText}>
            <span className="ac-spinner-ring" />
          </span>
        )}

        {inputValue && !disabled && (
          <button
            type="button"
            className="ac-clear-btn"
            onClick={handleClear}
            aria-label="Clear search"
            title="Clear"
          >
            &times;
          </button>
        )}
      </div>

      {isOpen && (
        <div className="ac-dropdown-panel">
          {isLoading && suggestions.length === 0 && (
            <div className="ac-status-row" role="status" aria-live="polite">
              {loadingText}
            </div>
          )}

          {!isLoading && error && (
            <div className="ac-status-row ac-error-row" role="alert">
              {error}
            </div>
          )}

          {!isLoading && !error && suggestions.length === 0 && (
            <div className="ac-status-row" role="status" aria-live="polite">
              {noResultsText}
            </div>
          )}

          {suggestions.length > 0 && (
            <ul id={listboxId} role="listbox" className="ac-listbox">
              {suggestions.map((item, index) => {
                const isHighlighted = index === activeIndex;
                const optionLabel = getOptionLabel(item);
                const key = getOptionKey(item, index);

                return (
                  <li
                    key={key}
                    id={`${listboxId}-option-${index}`}
                    ref={(el) => {
                      optionRefs.current[index] = el;
                    }}
                    role="option"
                    aria-selected={isHighlighted}
                    className={`ac-option ${isHighlighted ? 'is-active' : ''}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseDown={(event) => {
                      // Prevent input blur before click finishes
                      event.preventDefault();
                      selectOption(item);
                    }}
                  >
                    {renderOption ? (
                      renderOption(item, { isHighlighted, query: inputValue })
                    ) : (
                      <HighlightMatch text={optionLabel} query={inputValue} />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
