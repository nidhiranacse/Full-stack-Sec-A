export const TECHNOLOGIES = [
  { id: 'react', name: 'React', category: 'Frontend Library', description: 'Declarative UI library for component-based web apps' },
  { id: 'react-router', name: 'React Router', category: 'Routing', description: 'Client-side routing and data loading for React' },
  { id: 'react-query', name: 'TanStack Query', category: 'Data Fetching', description: 'Async state management and caching for React' },
  { id: 'redux', name: 'Redux Toolkit', category: 'State Management', description: 'Predictable global state container for JS apps' },
  { id: 'nextjs', name: 'Next.js', category: 'Full-Stack Framework', description: 'React framework with SSR, SSG, and App Router' },
  { id: 'nodejs', name: 'Node.js', category: 'Runtime', description: 'JavaScript runtime built on Chrome V8 engine' },
  { id: 'express', name: 'Express.js', category: 'Backend Framework', description: 'Minimal and flexible Node.js web application framework' },
  { id: 'typescript', name: 'TypeScript', category: 'Language', description: 'Typed superset of JavaScript that compiles to plain JS' },
  { id: 'tailwind', name: 'Tailwind CSS', category: 'Styling', description: 'Utility-first CSS framework for rapid UI design' },
  { id: 'vite', name: 'Vite', category: 'Build Tool', description: 'Next-generation frontend tooling with instant HMR' },
  { id: 'vitest', name: 'Vitest', category: 'Testing', description: 'Blazing-fast unit test framework powered by Vite' },
  { id: 'vue', name: 'Vue.js', category: 'Frontend Framework', description: 'Progressive JavaScript framework for building UIs' },
  { id: 'angular', name: 'Angular', category: 'Frontend Framework', description: 'Platform and framework for single-page client applications' },
  { id: 'svelte', name: 'Svelte', category: 'Compiler', description: 'Cybernetically enhanced web apps compiled at build time' },
  { id: 'graphql', name: 'GraphQL', category: 'API Query Language', description: 'Query language and runtime for flexible APIs' },
  { id: 'postgresql', name: 'PostgreSQL', category: 'Database', description: 'Advanced open-source relational database system' },
  { id: 'mongodb', name: 'MongoDB', category: 'Database', description: 'Document-oriented NoSQL database for modern apps' },
  { id: 'docker', name: 'Docker', category: 'DevOps', description: 'Containerization platform for consistent deployments' },
];

export const COUNTRIES = [
  { id: 'IN', name: 'India', code: 'IN', region: 'Asia' },
  { id: 'ID', name: 'Indonesia', code: 'ID', region: 'Asia' },
  { id: 'IE', name: 'Ireland', code: 'IE', region: 'Europe' },
  { id: 'IL', name: 'Israel', code: 'IL', region: 'Asia' },
  { id: 'IT', name: 'Italy', code: 'IT', region: 'Europe' },
  { id: 'JP', name: 'Japan', code: 'JP', region: 'Asia' },
  { id: 'US', name: 'United States', code: 'US', region: 'Americas' },
  { id: 'GB', name: 'United Kingdom', code: 'GB', region: 'Europe' },
  { id: 'CA', name: 'Canada', code: 'CA', region: 'Americas' },
  { id: 'AU', name: 'Australia', code: 'AU', region: 'Oceania' },
  { id: 'DE', name: 'Germany', code: 'DE', region: 'Europe' },
  { id: 'FR', name: 'France', code: 'FR', region: 'Europe' },
  { id: 'SG', name: 'Singapore', code: 'SG', region: 'Asia' },
  { id: 'BR', name: 'Brazil', code: 'BR', region: 'Americas' },
  { id: 'AE', name: 'United Arab Emirates', code: 'AE', region: 'Asia' },
];

function createAbortError() {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('The operation was aborted.', 'AbortError');
  }
  const error = new Error('The operation was aborted.');
  error.name = 'AbortError';
  return error;
}

/**
 * Simulates an async network call that strictly honors AbortSignal.
 */
export function abortableSearch({ dataset, query, signal, delayMs = 450, matchFn }) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError());
      return;
    }

    const timer = setTimeout(() => {
      cleanup();
      const normalized = query.trim().toLowerCase();
      const filtered = dataset.filter((item) => matchFn(item, normalized));
      resolve(filtered);
    }, delayMs);

    const onAbort = () => {
      clearTimeout(timer);
      cleanup();
      reject(createAbortError());
    };

    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort);
    };

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function searchTechnologies(query, { signal, delayMs = 450 } = {}) {
  return abortableSearch({
    dataset: TECHNOLOGIES,
    query,
    signal,
    delayMs,
    matchFn: (item, q) =>
      item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q),
  });
}

export async function searchCountries(query, { signal, delayMs = 350, useLiveApi = false } = {}) {
  if (useLiveApi) {
    const response = await fetch(
      `https://restcountries.com/v3.1/name/${encodeURIComponent(query)}?fields=name,cca2,region`,
      { signal }
    );
    if (response.status === 404) {
      return [];
    }
    if (!response.ok) {
      throw new Error(`API error (${response.status})`);
    }
    const data = await response.json();
    return data.slice(0, 10).map((country) => ({
      id: country.cca2,
      name: country.name?.common || country.cca2,
      code: country.cca2,
      region: country.region || 'World',
    }));
  }

  return abortableSearch({
    dataset: COUNTRIES,
    query,
    signal,
    delayMs,
    matchFn: (item, q) =>
      item.name.toLowerCase().includes(q) || item.region.toLowerCase().includes(q),
  });
}
