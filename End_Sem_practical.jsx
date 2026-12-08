
import React, { useState, useEffect, useRef } from "react";

function Autocomplete({ fetchSuggestions, onSelect }) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [loading, setLoading] = useState(false);

  const controllerRef = useRef(null);

  // Debouncing and request cancellation
  useEffect(() => {
    if (!query.trim()) {
      setSuggestions([]);
      setActiveIndex(-1);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    controllerRef.current = controller;

    const timer = setTimeout(async () => {
      setLoading(true);

      try {
        const results = await fetchSuggestions(
          query,
          controller.signal
        );

        if (!controller.signal.aborted) {
          setSuggestions(results);
          setActiveIndex(-1);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error(error);
          setSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, fetchSuggestions]);

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        suggestions.length
          ? (prev + 1) % suggestions.length
          : -1
      );
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        suggestions.length
          ? (prev <= 0
              ? suggestions.length - 1
              : prev - 1)
          : -1
      );
    }

    if (e.key === "Enter" && activeIndex >= 0) {
      onSelect(suggestions[activeIndex]);
      setQuery(suggestions[activeIndex].label);
      setSuggestions([]);
    }

    if (e.key === "Escape") {
      setSuggestions([]);
      setActiveIndex(-1);
    }
  };

  return (
    <div>
      <input
        type="text"
        value={query}
        placeholder="Search here..."
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
      />

      {loading && <p>Loading...</p>}

      <ul>
        {suggestions.map((item, index) => (
          <li
            key={item.id}
            onClick={() => {
              onSelect(item);
              setQuery(item.label);
              setSuggestions([]);
            }}
            style={{
              background:
                activeIndex === index ? "#ddd" : "white",
              cursor: "pointer"
            }}
          >
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Autocomplete;