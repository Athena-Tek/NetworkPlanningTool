import { useRef, useEffect, useState } from 'react';
import { Search, X, Loader2, MapPin } from 'lucide-react';
import { useLocationSearch, NominatimResult } from '../../hooks/useLocationSearch';

interface Props {
  onSelectLocation: (lat: number, lng: number, name: string) => void;
}

export default function LocationSearch({ onSelectLocation }: Props) {
  const { query, setQuery, results, isLoading, error, clearSearch } = useLocationSearch();
  const [showResults, setShowResults] = useState(true);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Show results when they change
  useEffect(() => {
    if (results.length > 0) setShowResults(true);
  }, [results]);

  const handleSelect = (result: NominatimResult) => {
    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);
    onSelectLocation(lat, lng, result.display_name);
    clearSearch();
    setShowResults(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setShowResults(true)}
          placeholder="Search location (e.g., Fort Bragg, Camp Pendleton)"
          className="w-full pl-9 pr-9 py-2 rounded-md border outline-none focus:ring-2 ring-blue-400 text-sm"
        />
        {(query || isLoading) && (
          <button
            onClick={clearSearch}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            {isLoading ? <Loader2 size={16} className="animate-spin" /> : <X size={16} />}
          </button>
        )}
      </div>

      {/* Results Dropdown */}
      {showResults && results.length > 0 && (
        <div className="absolute z-[1000] mt-1 w-full bg-white border rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {results.map((r) => (
            <button
              key={r.place_id}
              onClick={() => handleSelect(r)}
              className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm border-b last:border-b-0 flex items-start gap-2"
            >
              <MapPin size={14} className="text-gray-400 mt-0.5 shrink-0" />
              <span className="text-gray-700 line-clamp-2">{r.display_name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mt-1 text-xs text-red-600">{error}</div>
      )}
    </div>
  );
}
