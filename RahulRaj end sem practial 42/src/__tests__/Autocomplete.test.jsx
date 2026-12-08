import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Autocomplete from '../components/Autocomplete';

describe('Autocomplete component', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('debounces rapid input and only fetches once with the latest query', async () => {
    const fetchSuggestions = vi.fn().mockResolvedValue(['React', 'React Router']);

    render(
      <Autocomplete
        label="Search tech"
        debounceMs={300}
        fetchSuggestions={fetchSuggestions}
      />
    );

    const input = screen.getByRole('combobox', { name: 'Search tech' });

    fireEvent.change(input, { target: { value: 'r' } });
    act(() => vi.advanceTimersByTime(100));
    fireEvent.change(input, { target: { value: 're' } });
    act(() => vi.advanceTimersByTime(100));
    fireEvent.change(input, { target: { value: 'rea' } });

    expect(fetchSuggestions).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(300);
      await Promise.resolve();
    });

    expect(fetchSuggestions).toHaveBeenCalledTimes(1);
    expect(fetchSuggestions).toHaveBeenCalledWith('rea', {
      signal: expect.any(AbortSignal),
    });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(2);
  });

  it('does not fetch when trimmed input is shorter than minQueryLength', () => {
    const fetchSuggestions = vi.fn().mockResolvedValue([]);

    render(
      <Autocomplete
        label="Country"
        minQueryLength={2}
        debounceMs={200}
        fetchSuggestions={fetchSuggestions}
      />
    );

    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: ' a ' } });

    act(() => vi.advanceTimersByTime(500));
    expect(fetchSuggestions).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('aborts in-flight request via AbortController when query changes and ignores AbortError', async () => {
    const signals = [];
    const resolvers = [];

    const fetchSuggestions = vi.fn((query, { signal }) => {
      signals.push(signal);
      return new Promise((resolve, reject) => {
        signal.addEventListener(
          'abort',
          () => {
            const abortErr = new DOMException('Aborted', 'AbortError');
            reject(abortErr);
          },
          { once: true }
        );
        resolvers.push({ query, resolve });
      });
    });

    render(
      <Autocomplete
        label="Search"
        debounceMs={200}
        fetchSuggestions={fetchSuggestions}
      />
    );

    const input = screen.getByRole('combobox');

    // First query triggers first request
    fireEvent.change(input, { target: { value: 're' } });
    await act(async () => {
      vi.advanceTimersByTime(200);
    });

    expect(fetchSuggestions).toHaveBeenCalledTimes(1);
    expect(signals[0].aborted).toBe(false);

    // Typing a new query immediately aborts the first in-flight request
    fireEvent.change(input, { target: { value: 'node' } });
    expect(signals[0].aborted).toBe(true);

    // Wait for second debounce and resolve second request
    await act(async () => {
      vi.advanceTimersByTime(200);
    });

    expect(fetchSuggestions).toHaveBeenCalledTimes(2);
    expect(signals[1].aborted).toBe(false);

    await act(async () => {
      resolvers[1].resolve(['Node.js']);
      await Promise.resolve();
    });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('option')).toHaveTextContent('Node.js');
  });

  it('aborts pending request when component unmounts', async () => {
    let capturedSignal;
    const fetchSuggestions = vi.fn(
      (_query, { signal }) =>
        new Promise(() => {
          capturedSignal = signal;
        })
    );

    const { unmount } = render(
      <Autocomplete label="Unmount test" debounceMs={100} fetchSuggestions={fetchSuggestions} />
    );

    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'vue' } });

    await act(async () => {
      vi.advanceTimersByTime(100);
    });

    expect(capturedSignal.aborted).toBe(false);
    unmount();
    expect(capturedSignal.aborted).toBe(true);
  });

  it('supports full keyboard navigation: ArrowDown, ArrowUp, Home, End, Enter, Escape', async () => {
    const items = [
      { id: 1, name: 'React' },
      { id: 2, name: 'Redux' },
      { id: 3, name: 'Remix' },
    ];
    const onSelect = vi.fn();
    const fetchSuggestions = vi.fn().mockResolvedValue(items);

    render(
      <Autocomplete
        label="Framework"
        debounceMs={150}
        fetchSuggestions={fetchSuggestions}
        getOptionLabel={(item) => item.name}
        onSelect={onSelect}
      />
    );

    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 're' } });

    await act(async () => {
      vi.advanceTimersByTime(150);
      await Promise.resolve();
    });

    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(3);

    // ArrowDown highlights first option (index 0)
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', options[0].id);

    // ArrowDown twice moves to index 2, then wraps to index 0
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(options[2]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(options[0]).toHaveAttribute('aria-selected', 'true');

    // ArrowUp wraps from index 0 back to last option (index 2)
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(options[2]).toHaveAttribute('aria-selected', 'true');

    // Home jumps to first, End jumps to last
    fireEvent.keyDown(input, { key: 'Home' });
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(input, { key: 'End' });
    expect(options[2]).toHaveAttribute('aria-selected', 'true');

    // Escape closes dropdown while keeping input text
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).toHaveValue('re');

    // ArrowDown re-opens dropdown and highlights first item
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true');

    // Move to second option ("Redux") and press Enter to select
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(items[1]);
    expect(input).toHaveValue('Redux');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(fetchSuggestions).toHaveBeenCalledTimes(1);

    // Pressing Escape when dropdown is already closed clears the input
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveValue('');
  });

  it('supports custom renderOption, mouse selection, empty state, and error handling', async () => {
    const fetchSuggestions = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error('Network offline'))
      .mockResolvedValueOnce([{ id: 'vite', title: 'Vite' }]);

    const onSelect = vi.fn();

    render(
      <Autocomplete
        label="Custom Picker"
        debounceMs={100}
        noResultsText="Nothing matched"
        fetchSuggestions={fetchSuggestions}
        getOptionLabel={(item) => item.title}
        renderOption={(item) => <span data-testid="custom-item">Custom: {item.title}</span>}
        onSelect={onSelect}
      />
    );

    const input = screen.getByRole('combobox');

    // Empty state
    fireEvent.change(input, { target: { value: 'zzz' } });
    await act(async () => {
      vi.advanceTimersByTime(100);
      await Promise.resolve();
    });
    expect(screen.getByText('Nothing matched')).toBeInTheDocument();

    // Error state
    fireEvent.change(input, { target: { value: 'err' } });
    await act(async () => {
      vi.advanceTimersByTime(100);
      await Promise.resolve();
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Network offline');

    // Custom option rendering & mouse selection
    fireEvent.change(input, { target: { value: 'vi' } });
    await act(async () => {
      vi.advanceTimersByTime(100);
      await Promise.resolve();
    });
    const customOption = screen.getByTestId('custom-item');
    expect(customOption).toHaveTextContent('Custom: Vite');

    fireEvent.mouseDown(customOption.closest('[role="option"]'));
    expect(onSelect).toHaveBeenCalledWith({ id: 'vite', title: 'Vite' });
    expect(input).toHaveValue('Vite');
  });
});
