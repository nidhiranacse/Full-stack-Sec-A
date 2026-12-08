import { useEffect, useId, useState } from "react";
import type { ChangeEvent, KeyboardEvent, ReactNode } from "react";

export type AutocompleteProps<T> = {
  ariaLabel: string;
  fetchOptions: (query: string, signal: AbortSignal) => Promise<T[]>;
  getOptionLabel: (option: T) => string;
  renderOption?: (option: T) => ReactNode;
  onSelect: (option: T) => void;
  debounceMs?: number;
  minChars?: number;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  listClassName?: string;
  optionClassName?: string;
};

export function Autocomplete<T>({
  ariaLabel,
  fetchOptions,
  getOptionLabel,
  renderOption,
  onSelect,
  debounceMs = 250,
  minChars = 1,
  placeholder,
  disabled = false,
  className,
  inputClassName,
  listClassName,
  optionClassName,
}: AutocompleteProps<T>) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<T[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const normalizedQuery = query.trim();

    if (!isOpen || normalizedQuery.length < minChars) {
      setOptions([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    let controller: AbortController | undefined;
    const timeoutId = window.setTimeout(() => {
      const requestController = new AbortController();
      controller = requestController;
      setError(null);

      Promise.resolve()
        .then(() => fetchOptions(normalizedQuery, requestController.signal))
        .then((results) => {
          if (!requestController.signal.aborted) {
            setOptions(results);
            setActiveIndex(-1);
          }
        })
        .catch((cause: unknown) => {
          if (!requestController.signal.aborted) {
            setOptions([]);
            setError(
              cause instanceof Error ? cause : new Error(String(cause)),
            );
          }
        })
        .finally(() => {
          if (!requestController.signal.aborted) {
            setIsLoading(false);
          }
        });
    }, Math.max(0, debounceMs));

    return () => {
      window.clearTimeout(timeoutId);
      controller?.abort();
    };
  }, [query, isOpen, minChars, debounceMs, fetchOptions]);

  const selectOption = (option: T) => {
    setQuery(getOptionLabel(option));
    setIsOpen(false);
    setActiveIndex(-1);
    onSelect(option);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextQuery = event.target.value;
    setQuery(nextQuery);
    setOptions([]);
    setError(null);
    setIsLoading(nextQuery.trim().length >= minChars);
    setIsOpen(true);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (isOpen) {
        event.preventDefault();
        setIsOpen(false);
        setActiveIndex(-1);
      }
      return;
    }

    if (event.key === "ArrowDown" && options.length > 0) {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((current) => (current + 1) % options.length);
    } else if (event.key === "ArrowUp" && options.length > 0) {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((current) =>
        current <= 0 ? options.length - 1 : current - 1,
      );
    } else if (
      event.key === "Enter" &&
      isOpen &&
      activeIndex >= 0 &&
      activeIndex < options.length
    ) {
      event.preventDefault();
      selectOption(options[activeIndex]);
    }
  };

  const listId = `${id}-listbox`;
  const activeOptionId =
    isOpen && activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined;
  const showList =
    isOpen &&
    (query.trim().length >= minChars ||
      isLoading ||
      error !== null ||
      options.length > 0);

  return (
    <div className={className}>
      <input
        type="text"
        role="combobox"
        aria-label={ariaLabel}
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={activeOptionId}
        aria-busy={isLoading}
        autoComplete="off"
        spellCheck={false}
        className={inputClassName}
        disabled={disabled}
        placeholder={placeholder}
        value={query}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          setIsOpen(false);
          setActiveIndex(-1);
        }}
        onFocus={() => {
          if (query.trim().length >= minChars) {
            setIsOpen(true);
          }
        }}
      />
      {showList && (
        <div>
          {isLoading && <div role="status">Loading suggestions…</div>}
          {error && <div role="alert">Unable to load suggestions.</div>}
          {!isLoading && !error && options.length === 0 && (
            <div role="status">No suggestions found.</div>
          )}
          {!error && options.length > 0 && (
            <ul id={listId} role="listbox" className={listClassName}>
              {options.map((option, index) => (
                <li
                  id={`${id}-option-${index}`}
                  key={index}
                  role="option"
                  aria-selected={index === activeIndex}
                  className={optionClassName}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectOption(option)}
                >
                  {renderOption ? renderOption(option) : getOptionLabel(option)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
