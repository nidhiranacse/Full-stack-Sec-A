import React, { useCallback, useRef, useState } from 'react';
import Autocomplete, { HighlightMatch } from './components/Autocomplete';
import { searchCountries, searchTechnologies } from './data/mockApi';
import './App.css';

export default function App() {
  const [selectedTech, setSelectedTech] = useState(null);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [useLiveCountryApi, setUseLiveCountryApi] = useState(false);
  const [simulatedLatency, setSimulatedLatency] = useState(500);
  const [requestLogs, setRequestLogs] = useState([]);
  const requestIdRef = useRef(0);

  const appendLog = useCallback((entry) => {
    setRequestLogs((prev) => [entry, ...prev].slice(0, 10));
  }, []);

  const updateLogStatus = useCallback((id, status, detail) => {
    setRequestLogs((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status, detail } : item))
    );
  }, []);

  const fetchTechWithLogging = useCallback(
    async (query, { signal }) => {
      const id = ++requestIdRef.current;
      const timestamp = new Date().toLocaleTimeString();

      appendLog({
        id,
        query,
        status: 'PENDING',
        detail: `Fetching (${simulatedLatency}ms)...`,
        timestamp,
      });

      const onAbort = () => {
        updateLogStatus(id, 'ABORTED', 'Cancelled by AbortController');
      };
      signal.addEventListener('abort', onAbort, { once: true });

      try {
        const items = await searchTechnologies(query, {
          signal,
          delayMs: simulatedLatency,
        });
        updateLogStatus(id, 'COMPLETED', `${items.length} match(es)`);
        return items;
      } catch (err) {
        if (err?.name !== 'AbortError') {
          updateLogStatus(id, 'ERROR', err?.message || 'Request failed');
        }
        throw err;
      } finally {
        signal.removeEventListener('abort', onAbort);
      }
    },
    [appendLog, simulatedLatency, updateLogStatus]
  );

  const fetchCountrySuggestions = useCallback(
    (query, { signal }) =>
      searchCountries(query, {
        signal,
        delayMs: 320,
        useLiveApi: useLiveCountryApi,
      }),
    [useLiveCountryApi]
  );

  return (
    <div className="page-shell">
      <header className="hero">
        <div className="badge-row">
          <span className="badge">End Sem Practical 42</span>
          <span className="badge badge-secondary">Rahul Raj &bull; Full-Stack Sec A</span>
        </div>
        <h1>Reusable Autocomplete (Typeahead)</h1>
        <p className="subtitle">
          Accessible WAI-ARIA combobox featuring debounced input, automatic{' '}
          <code>AbortController</code> request cancellation, and full keyboard navigation.
        </p>
      </header>

      <main className="grid-layout">
        <section className="card">
          <div className="card-header">
            <div>
              <h2>1. Tech Stack Search</h2>
              <p className="card-desc">
                Debounce: <code>300ms</code> &bull; Simulated API latency: <code>{simulatedLatency}ms</code>
              </p>
            </div>
            <label className="latency-control">
              <span>Latency:</span>
              <input
                type="range"
                min="150"
                max="1200"
                step="50"
                value={simulatedLatency}
                onChange={(e) => setSimulatedLatency(Number(e.target.value))}
              />
            </label>
          </div>

          <Autocomplete
            id="tech-autocomplete"
            label="Search frameworks, libraries, or databases"
            placeholder="Try typing: react, node, type, sql..."
            debounceMs={300}
            minQueryLength={1}
            fetchSuggestions={fetchTechWithLogging}
            getOptionLabel={(item) => item.name}
            getOptionKey={(item) => item.id}
            onSelect={(item) => setSelectedTech(item)}
            renderOption={(item, { query }) => (
              <div className="tech-option">
                <div className="tech-option-top">
                  <span className="tech-name">
                    <HighlightMatch text={item.name} query={query} />
                  </span>
                  <span className="tech-category">{item.category}</span>
                </div>
                <span className="tech-desc">{item.description}</span>
              </div>
            )}
          />

          {selectedTech && (
            <div className="selection-banner" data-testid="selected-tech">
              <strong>Selected:</strong> {selectedTech.name} ({selectedTech.category})
            </div>
          )}

          <div className="keyboard-hints">
            <span><kbd>&uarr;</kbd> <kbd>&darr;</kbd> Navigate</span>
            <span><kbd>Enter</kbd> Select</span>
            <span><kbd>Esc</kbd> Close / Clear</span>
            <span><kbd>Home</kbd> / <kbd>End</kbd> Jump</span>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2>2. Reusable Country Picker</h2>
              <p className="card-desc">
                Same <code>&lt;Autocomplete /&gt;</code> component with different data shape &amp; <code>minQueryLength=2</code>
              </p>
            </div>
            <label className="toggle-pill">
              <input
                type="checkbox"
                checked={useLiveCountryApi}
                onChange={(e) => setUseLiveCountryApi(e.target.checked)}
              />
              <span>Live REST API</span>
            </label>
          </div>

          <Autocomplete
            id="country-autocomplete"
            label="Search country (min 2 characters)"
            placeholder="Try typing: in, un, ger, jap..."
            debounceMs={200}
            minQueryLength={2}
            fetchSuggestions={fetchCountrySuggestions}
            getOptionLabel={(item) => item.name}
            getOptionKey={(item) => item.id}
            onSelect={(item) => setSelectedCountry(item)}
            renderOption={(item, { query }) => (
              <div className="country-option">
                <span>
                  <HighlightMatch text={item.name} query={query} />
                </span>
                <span className="country-meta">
                  {item.code} &bull; {item.region}
                </span>
              </div>
            )}
          />

          {selectedCountry && (
            <div className="selection-banner" data-testid="selected-country">
              <strong>Selected:</strong> {selectedCountry.name} [{selectedCountry.code}] — {selectedCountry.region}
            </div>
          )}
        </section>

        <section className="card card-wide">
          <div className="card-header">
            <div>
              <h2>AbortController Request Inspector</h2>
              <p className="card-desc">
                Type rapidly in Tech Stack Search or increase latency above <code>500ms</code> to watch stale requests cancel in real time.
              </p>
            </div>
            {requestLogs.length > 0 && (
              <button type="button" className="clear-logs-btn" onClick={() => setRequestLogs([])}>
                Clear Logs
              </button>
            )}
          </div>

          {requestLogs.length === 0 ? (
            <p className="empty-logs">No requests fired yet. Start typing in the search box above.</p>
          ) : (
            <ul className="log-list">
              {requestLogs.map((log) => (
                <li key={log.id} className={`log-item status-${log.status.toLowerCase()}`}>
                  <span className="log-id">#{log.id}</span>
                  <span className="log-query">&ldquo;{log.query}&rdquo;</span>
                  <span className="log-status">{log.status}</span>
                  <span className="log-detail">{log.detail}</span>
                  <span className="log-time">{log.timestamp}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
