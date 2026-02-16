import { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { useDebounce } from '../../utils/hooks';
import SearchResultSkeleton from '../skeletons/SearchResultSkeleton';

/**
 * Reusable searchable dropdown component with autocomplete functionality
 *
 * @param {Object} props
 * @param {Function} props.onSearch - Async function to fetch search results
 * @param {Function} props.onSelect - Callback when an item is selected
 * @param {string} props.placeholder - Placeholder text for input
 * @param {boolean} props.loading - Whether search is loading
 * @param {string} props.noResultsText - Text to show when no results
 * @param {Function} props.getDisplayText - Function to format display text for selected item
 * @param {number} props.minQueryLength - Minimum query length before searching
 * @param {string} props.className - Additional CSS classes
 */
export default function SearchableDropdown({
  onSearch,
  onSelect,
  placeholder = 'Search...',
  loading = false,
  noResultsText = 'No results found',
  getDisplayText,
  minQueryLength = 2,
  className = '',
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);

  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    console.log('Debounced query changed:', debouncedQuery, 'min length:', minQueryLength);
    if (debouncedQuery.length >= minQueryLength) {
      console.log('Triggering search for:', debouncedQuery);
      fetchResults(debouncedQuery);
    } else {
      setResults([]);
      setShowDropdown(false);
    }
  }, [debouncedQuery]);

  const fetchResults = async (searchQuery) => {
    console.log('fetchResults called with:', searchQuery);
    try {
      const response = await onSearch(searchQuery);
      console.log('Search response received:', response);
      // Handle different response formats:
      // 1. Direct array: response = [...]
      // 2. Response with data: response = { data: [...] }
      // 3. Paginated response: response = { data: { results: [...] } }
      let results = [];
      if (Array.isArray(response)) {
        results = response;
      } else if (response?.data) {
        if (Array.isArray(response.data)) {
          results = response.data;
        } else if (response.data.results && Array.isArray(response.data.results)) {
          results = response.data.results;
        }
      }
      console.log('Parsed results:', results);
      setResults(results);
      setShowDropdown(true);
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    }
  };

  const handleSelect = (item) => {
    setSelectedItem(item);
    onSelect(item);
    setShowDropdown(false);
    setQuery('');
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    console.log('Input changed:', value);
    // Clear selected item when user starts typing
    if (selectedItem) {
      setSelectedItem(null);
      onSelect(null);
    }
    setQuery(value);
    if (!value) {
      setResults([]);
      setShowDropdown(false);
    }
  };

  const handleInputClick = () => {
    if (!showDropdown && query) {
      fetchResults(query);
    }
    setShowDropdown(!showDropdown);
  };

  // Determine what to display in the input
  const displayText = getDisplayText && selectedItem ? getDisplayText(selectedItem) :
    selectedItem ? selectedItem.email : '';

  const getDisplayTextForItem = getDisplayText ||
    ((item) => {
      const name = item.full_name || '';
      const email = item.email || '';
      if (name && email) {
        return `${name} (${email})`;
      }
      return email || name || 'Unknown';
    });

  // Input value: prioritize query when user is typing, otherwise show selected item
  const inputValue = query ? query : displayText;

  return (
    <div className={`relative ${className}`}>
      <div
        className="relative cursor-pointer"
        onClick={handleInputClick}
      >
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={() => {
            if (!selectedItem) setShowDropdown(true);
          }}
          placeholder={placeholder}
          className="w-full pl-10 pr-10 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
        />
        {selectedItem && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedItem(null);
              onSelect(null);
              setQuery('');
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            title="Clear selection"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {showDropdown && (
        <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
          {loading ? (
            <div className="max-h-60 overflow-y-auto">
              <SearchResultSkeleton />
            </div>
          ) : results.length > 0 ? (
            <div className="max-h-60 overflow-y-auto">
              {results.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors border-b border-gray-100 dark:border-gray-700 last:border-0"
                  onClick={() => handleSelect(item)}
                >
                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                    {item.full_name || item.email}
                  </div>
                  {item.full_name && item.email && (
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {item.email}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
              {noResultsText}
            </div>
          )}
        </div>
      )}

      {/* Dropdown backdrop - closes dropdown when clicking outside */}
      {showDropdown && (
        <div
          className="fixed inset-0 z-0"
          onClick={() => setShowDropdown(false)}
        />
      )}
    </div>
  );
}
