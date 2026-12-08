# End Sem Practical 42 — Reusable Autocomplete (Typeahead) Component

**Student:** Rahul Raj (`cu24250116`)  
**Course:** Full-Stack Web Development (Section A)

## Problem Statement
> Build a reusable autocomplete (typeahead) component with debounced input, request cancellation using `AbortController`, and full keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`).

---

## Implemented Features

1. **Reusable `<Autocomplete />` Component** (`src/components/Autocomplete.jsx`)
   - Accepts any async `fetchSuggestions(query, { signal })` function (works with `fetch(url, { signal })` or custom async services).
   - Configurable `debounceMs`, `minQueryLength`, `getOptionLabel`, `getOptionKey`, `renderOption`, `onSelect`, `onChange`, `loadingText`, and `noResultsText`.
   - Includes a built-in `<HighlightMatch />` helper to highlight matched substrings.

2. **Debounced Input**
   - Delays API calls by `debounceMs` (default `300ms`) so rapid typing only triggers one request for the latest query.
   - Automatically skips requests when trimmed input length is below `minQueryLength`.

3. **Request Cancellation with `AbortController`**
   - Creates a fresh `AbortController` per request and passes `{ signal }` to `fetchSuggestions`.
   - Aborts any pending in-flight request when:
     - The user types a new query
     - The user clears the input or presses `Escape`
     - An option is selected
     - The component unmounts
   - Gracefully ignores `AbortError` so cancelled requests never overwrite newer results or trigger false error messages.

4. **Full Keyboard Navigation & WAI-ARIA Accessibility**
   - `ArrowDown` / `ArrowUp`: Navigate through suggestions with wrap-around and auto-scroll into view.
   - `Home` / `End`: Jump to the first or last suggestion.
   - `Enter`: Select the highlighted suggestion without firing a duplicate search.
   - `Escape`: Close the dropdown if open; clear the input if already closed.
   - Proper `role="combobox"`, `role="listbox"`, `role="option"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, and `aria-selected` attributes.

5. **Interactive Demo & Live Request Inspector** (`src/App.jsx`)
   - Demonstrates two independent instances of `<Autocomplete />` (Tech Stack Search + Country Picker with optional live REST API toggle).
   - Real-time `AbortController` request inspector showing `PENDING`, `ABORTED`, and `COMPLETED` statuses.

---

## Running Locally

```bash
cd "RahulRaj end sem practial 42"
npm install
npm run dev
```

## Running Tests & Production Build

```bash
npm test
npm run build
```
