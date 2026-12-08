
import React, { useState, useEffect } from "react";

function App() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(-1);

  useEffect(() => {
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      if (!query) return;

      try {
        const res = await fetch(
          `/api/search?q=${query}`,
          { signal: controller.signal }
        );
        setResults(await res.json());
      } catch (err) {
        if (err.name !== "AbortError") console.log(err);
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleKey = (e) => {
    if (e.key === "ArrowDown")
      setSelected(p => Math.min(p + 1, results.length - 1));

    if (e.key === "ArrowUp")
      setSelected(p => Math.max(p - 1, 0));

    if (e.key === "Enter" && selected >= 0) {
      setQuery(results[selected]);
      setResults([]);
    }

    if (e.key === "Escape") setResults([]);
  };

  return (
    <div>
      <input
        value={query}
        onChange={e => setQuery(e.target.value)}
        onKeyDown={handleKey}
        placeholder="Search..."
      />

      {results.map((item, i) => (
        <p key={i} onClick={() => setQuery(item)}>
          {item}
        </p>
      ))}
    </div>
  );
}

export default App;
