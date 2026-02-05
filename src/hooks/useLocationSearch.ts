import { useState, useEffect, useCallback } from 'react';
import { useDebounce } from './useDebounce';

export interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  boundingbox: [string, string, string, string];
  type: string;
  class: string;
}

export function useLocationSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const debouncedQuery = useDebounce(query, 1000);

  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.trim().length < 2) {
      setResults([]);
      setError(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    fetch(
      `https://nominatim.openstreetmap.org/search?` +
        new URLSearchParams({
          q: debouncedQuery.trim(),
          format: 'json',
          limit: '5',
          addressdetails: '1',
        }),
      {
        headers: {
          'User-Agent': 'NetworkPlanningAI/1.0 (network-planning-tool)',
        },
      }
    )
      .then((res) => {
        if (!res.ok) throw new Error(`Geocoding failed: ${res.status}`);
        return res.json();
      })
      .then((data: NominatimResult[]) => {
        if (!cancelled) setResults(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  const clearSearch = useCallback(() => {
    setQuery('');
    setResults([]);
    setError(null);
  }, []);

  return { query, setQuery, results, isLoading, error, clearSearch };
}
