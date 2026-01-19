import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, X, Plus, MapPin, ChevronDown, Check, Sparkles } from 'lucide-react';
import { cities, presets, regions, searchCities } from '../data/cities';

export default function CitySelector({ selectedCities, onCitiesChange, maxCities = 10 }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('search'); // 'search', 'regions', 'presets'
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus input when dropdown opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const filteredCities = useMemo(() => {
    if (!searchQuery) return cities.slice(0, 20); // Show first 20 by default
    return searchCities(searchQuery).slice(0, 20);
  }, [searchQuery]);

  const citiesByRegion = useMemo(() => {
    const grouped = {};
    regions.forEach(region => {
      grouped[region] = cities.filter(c => c.region === region);
    });
    return grouped;
  }, []);

  const toggleCity = (cityName) => {
    if (selectedCities.includes(cityName)) {
      onCitiesChange(selectedCities.filter(c => c !== cityName));
    } else if (selectedCities.length < maxCities) {
      onCitiesChange([...selectedCities, cityName]);
    }
  };

  const applyPreset = (presetName) => {
    const presetCities = presets[presetName];
    onCitiesChange(presetCities);
    setIsOpen(false);
  };

  const clearAll = () => {
    onCitiesChange([]);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Selected Cities Display */}
      <div className="flex flex-wrap gap-2 mb-3">
        {selectedCities.map(city => (
          <span
            key={city}
            className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium"
          >
            <MapPin className="w-3 h-3" />
            {city}
            <button
              onClick={() => toggleCity(city)}
              className="ml-1 hover:bg-blue-200 rounded-full p-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        {selectedCities.length === 0 && (
          <span className="text-gray-400 text-sm">No cities selected</span>
        )}
      </div>

      {/* Add City Button / Search Toggle */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium text-gray-700"
        >
          <Plus className="w-4 h-4" />
          Add Cities
          <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {selectedCities.length > 0 && (
          <button
            onClick={clearAll}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            Clear all
          </button>
        )}

        <span className="text-xs text-gray-400 ml-auto">
          {selectedCities.length}/{maxCities} cities
        </span>
      </div>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute z-50 mt-2 w-[500px] bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('search')}
              className={`flex-1 px-4 py-2 text-sm font-medium transition-colors
                ${activeTab === 'search' ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-500' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <Search className="w-4 h-4 inline mr-1" />
              Search
            </button>
            <button
              onClick={() => setActiveTab('regions')}
              className={`flex-1 px-4 py-2 text-sm font-medium transition-colors
                ${activeTab === 'regions' ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-500' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <MapPin className="w-4 h-4 inline mr-1" />
              By Region
            </button>
            <button
              onClick={() => setActiveTab('presets')}
              className={`flex-1 px-4 py-2 text-sm font-medium transition-colors
                ${activeTab === 'presets' ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-500' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <Sparkles className="w-4 h-4 inline mr-1" />
              Presets
            </button>
          </div>

          {/* Search Tab */}
          {activeTab === 'search' && (
            <div>
              <div className="p-3 border-b border-gray-100">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder="Search cities, states, or regions..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto">
                {filteredCities.map(city => {
                  const isSelected = selectedCities.includes(city.name);
                  const isDisabled = !isSelected && selectedCities.length >= maxCities;

                  return (
                    <button
                      key={city.name}
                      onClick={() => !isDisabled && toggleCity(city.name)}
                      disabled={isDisabled}
                      className={`w-full flex items-center justify-between px-4 py-2 text-left transition-colors
                        ${isSelected ? 'bg-blue-50' : isDisabled ? 'bg-gray-50 opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded border flex items-center justify-center
                          ${isSelected ? 'bg-blue-500 border-blue-500' : 'border-gray-300'}`}>
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">{city.name}</div>
                          <div className="text-xs text-gray-500">
                            {city.state ? `${city.state}, ` : ''}{city.country} • {city.region}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs text-gray-400 font-mono">{city.airport}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Regions Tab */}
          {activeTab === 'regions' && (
            <div className="max-h-80 overflow-y-auto">
              {regions.map(region => (
                <div key={region} className="border-b border-gray-100 last:border-0">
                  <div className="px-4 py-2 bg-gray-50 font-medium text-sm text-gray-700 sticky top-0">
                    {region}
                    <button
                      onClick={() => {
                        const regionCities = citiesByRegion[region].map(c => c.name);
                        const newSelected = [...new Set([...selectedCities, ...regionCities])].slice(0, maxCities);
                        onCitiesChange(newSelected);
                      }}
                      className="float-right text-xs text-blue-600 hover:text-blue-800"
                    >
                      Add all
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1 p-2">
                    {citiesByRegion[region].map(city => {
                      const isSelected = selectedCities.includes(city.name);
                      const isDisabled = !isSelected && selectedCities.length >= maxCities;

                      return (
                        <button
                          key={city.name}
                          onClick={() => !isDisabled && toggleCity(city.name)}
                          disabled={isDisabled}
                          className={`flex items-center gap-2 px-2 py-1.5 rounded text-sm text-left transition-colors
                            ${isSelected ? 'bg-blue-100 text-blue-700' : isDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100'}`}
                        >
                          {isSelected ? (
                            <Check className="w-3 h-3 flex-shrink-0" />
                          ) : (
                            <div className="w-3 h-3 flex-shrink-0" />
                          )}
                          <span className="truncate">{city.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Presets Tab */}
          {activeTab === 'presets' && (
            <div className="p-3 space-y-2">
              {Object.entries(presets).map(([name, presetCities]) => (
                <button
                  key={name}
                  onClick={() => applyPreset(name)}
                  className="w-full text-left p-3 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-colors"
                >
                  <div className="font-medium text-gray-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-yellow-500" />
                    {name}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {presetCities.join(' • ')}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Footer */}
          <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 flex justify-between items-center">
            <span className="text-xs text-gray-500">
              {selectedCities.length} of {maxCities} cities selected
            </span>
            <button
              onClick={() => setIsOpen(false)}
              className="px-3 py-1 bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
