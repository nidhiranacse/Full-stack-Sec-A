import { useCallback, useState } from "react";
import { Autocomplete } from "./Autocomplete";

type City = {
  name: string;
  country: string;
  region: string;
  tag: string;
};

const cities: City[] = [
  { name: "Kyoto", country: "Japan", region: "East Asia", tag: "Culture" },
  { name: "Lisbon", country: "Portugal", region: "Southern Europe", tag: "Coast" },
  { name: "Copenhagen", country: "Denmark", region: "Northern Europe", tag: "Design" },
  { name: "Marrakech", country: "Morocco", region: "North Africa", tag: "Markets" },
  { name: "Mexico City", country: "Mexico", region: "North America", tag: "Food" },
  { name: "Reykjavik", country: "Iceland", region: "Northern Europe", tag: "Nature" },
  { name: "Cape Town", country: "South Africa", region: "Southern Africa", tag: "Outdoors" },
  { name: "Seoul", country: "South Korea", region: "East Asia", tag: "City life" },
  { name: "Buenos Aires", country: "Argentina", region: "South America", tag: "Culture" },
  { name: "Amsterdam", country: "Netherlands", region: "Western Europe", tag: "Canals" },
  { name: "Mumbai", country: "India", region: "South Asia", tag: "Food" },
  { name: "Vancouver", country: "Canada", region: "North America", tag: "Outdoors" },
];

export function App() {
  const [selectedCity, setSelectedCity] = useState<City | null>(null);
  const fetchCities = useCallback(
    async (query: string, signal: AbortSignal) => {
      await new Promise<void>((resolve, reject) => {
        const handleAbort = () => {
          window.clearTimeout(timeoutId);
          reject(new DOMException("Request aborted", "AbortError"));
        };
        const timeoutId = window.setTimeout(() => {
          signal.removeEventListener("abort", handleAbort);
          resolve();
        }, 280);
        signal.addEventListener("abort", handleAbort, { once: true });

        if (signal.aborted) {
          handleAbort();
        }
      });

      if (signal.aborted) {
        return [];
      }

      const normalizedQuery = query.toLowerCase();
      return cities.filter((city) =>
        `${city.name} ${city.country} ${city.region}`
          .toLowerCase()
          .includes(normalizedQuery),
      );
    },
    [],
  );

  return (
    <div className="page-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Elsewhere home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path
                d="M16 28s10-9.2 10-17a10 10 0 1 0-20 0c0 7.8 10 17 10 17Z"
                stroke="currentColor"
                strokeWidth="2"
              />
              <circle cx="16" cy="11" r="3.5" fill="currentColor" />
            </svg>
          </span>
          <span>elsewhere<span className="brand-period">.</span></span>
        </a>
        <div className="topbar-note">
          <span className="status-dot" />
          A little inspiration goes a long way
        </div>
      </header>

      <main className="main-content">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow"><span>✳</span> THE WORLD, A LITTLE CLOSER</p>
            <h1 id="hero-title">
              Somewhere
              <br />
              <em>good</em> is out there.
            </h1>
            <p className="description">
              Find a place for your next story. Search a city, country, or just
              follow a feeling.
            </p>
          </div>

          <section className="search-card" aria-label="Destination search">
            <div className="search-card-heading">
              <div>
                <p className="field-label">LET'S GET YOU THERE</p>
                <h2>Where to?</h2>
              </div>
              <span className="demo-badge"><span /> INTERACTIVE DEMO</span>
            </div>

            <div className="search-field">
              <svg
                className="search-icon"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
                <path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <Autocomplete
                ariaLabel="Search destinations"
                placeholder="Try “Kyoto” or “Japan”"
                fetchOptions={fetchCities}
                getOptionLabel={(city) => city.name}
                renderOption={(city) => (
                  <>
                    <span className="option-pin" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none">
                        <path
                          d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"
                          stroke="currentColor"
                          strokeWidth="1.7"
                        />
                        <circle cx="12" cy="10" r="2.2" fill="currentColor" />
                      </svg>
                    </span>
                    <span className="option-copy">
                      <span className="option-name">{city.name}</span>
                      <span className="option-region">{city.country} · {city.region}</span>
                    </span>
                    <span className="option-tag">{city.tag}</span>
                  </>
                )}
                onSelect={setSelectedCity}
                className="autocomplete"
                inputClassName="search-input"
                listClassName="suggestion-list"
                optionClassName="suggestion"
              />
              <kbd className="search-shortcut">↵</kbd>
            </div>

            <div className="search-footer">
              <span><span className="sparkle">✦</span> Thoughtful little suggestions</span>
              <span>Start with 1 character</span>
            </div>
          </section>

          {selectedCity ? (
            <section className="selected-card" aria-live="polite">
              <div className="selected-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  />
                  <circle cx="12" cy="10" r="2.2" fill="currentColor" />
                </svg>
              </div>
              <div className="selected-copy">
                <span className="selected-label">YOUR NEXT DESTINATION</span>
                <strong>{selectedCity.name}</strong>
                <span>{selectedCity.country} · {selectedCity.region}</span>
              </div>
              <span className="selected-tag">{selectedCity.tag}</span>
              <span className="selected-check" aria-label="Selected">✓</span>
            </section>
          ) : (
            <p className="keyboard-hint">
              <span className="keycap">↑</span><span className="keycap">↓</span>
              <span>to explore</span>
              <span className="keycap keycap-enter">↵</span><span>to choose</span>
              <span className="keycap">esc</span><span>to close</span>
            </p>
          )}
        </section>
      </main>

      <footer className="page-footer">
        <span>MADE FOR THE MOMENT BEFORE THE JOURNEY</span>
        <span>Built with curiosity <span className="footer-star">✳</span></span>
      </footer>
    </div>
  );
}
