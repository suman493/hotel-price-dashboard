import React, { useState, useMemo, useCallback } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { TrendingUp, TrendingDown, Minus, MapPin, Star, Calendar, RefreshCw, Grid3X3, LayoutGrid, Loader2, Building2, Zap, AlertCircle, Sparkles, Hotel, ChevronRight } from 'lucide-react';
import PriceHeatmap from './PriceHeatmap';
import CitySelector from './CitySelector';
import HotelDetailModal from './HotelDetailModal';
import MarcoAgent from './MarcoAgent';
import { cities as allCities, getCityByName } from '../data/cities';
import { isApiConfigured, fetchMultipleCities, clearCache } from '../services/hotelApi';

// Generate sample data for specified cities
const generateSampleData = (cityNames) => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const starRatings = [3, 4, 5];

  // Base price multipliers vary by region/city type
  const getBasePriceMultiplier = (cityName) => {
    const city = getCityByName(cityName);
    if (!city) return 1.0;

    // Premium cities
    const premiumCities = ['New York', 'San Francisco', 'Boston', 'Los Angeles', 'Miami', 'Seattle'];
    if (premiumCities.includes(cityName)) return 1.3 + Math.random() * 0.2;

    // Mid-tier cities
    const midTierCities = ['Chicago', 'San Diego', 'Nashville', 'Denver', 'Portland', 'Atlanta'];
    if (midTierCities.includes(cityName)) return 1.0 + Math.random() * 0.15;

    // Budget-friendly cities
    const budgetCities = ['Phoenix', 'Austin', 'Tucson', 'Albuquerque', 'El Paso', 'Kansas City'];
    if (budgetCities.includes(cityName)) return 0.8 + Math.random() * 0.1;

    // Default based on region
    const regionMultipliers = {
      'Northeast': 1.2,
      'West Coast': 1.15,
      'Pacific NW': 1.1,
      'Southeast': 1.0,
      'South': 0.95,
      'Midwest': 0.9,
      'Mountain': 0.95,
      'Southwest': 0.85,
      'International': 1.1,
    };
    return regionMultipliers[city.region] || 1.0;
  };

  // Seasonal patterns (summer and winter holidays more expensive)
  const seasonalMultipliers = {
    'Jan': 0.85, 'Feb': 0.8, 'Mar': 0.9, 'Apr': 0.95,
    'May': 1.0, 'Jun': 1.15, 'Jul': 1.2, 'Aug': 1.15,
    'Sep': 0.95, 'Oct': 1.0, 'Nov': 0.9, 'Dec': 1.1
  };

  // Base prices by star rating
  const starBasePrices = { 3: 120, 4: 180, 5: 320 };

  return cityNames.map(cityName => {
    const cityInfo = getCityByName(cityName);
    const cityData = {
      city: cityName,
      country: cityInfo?.country || 'USA',
      region: cityInfo?.region || 'Unknown',
      state: cityInfo?.state,
      airport: cityInfo?.airport,
      ratings: {}
    };

    const priceMultiplier = getBasePriceMultiplier(cityName);

    starRatings.forEach(stars => {
      const basePrice = starBasePrices[stars] * priceMultiplier;
      const monthlyPrices = months.map(month => {
        const seasonalPrice = basePrice * seasonalMultipliers[month];
        // Add some random variation (±10%)
        const variation = 0.9 + Math.random() * 0.2;
        return Math.round(seasonalPrice * variation);
      });

      const avgPrice = Math.round(monthlyPrices.reduce((a, b) => a + b, 0) / 12);
      const minPrice = Math.min(...monthlyPrices);
      const maxPrice = Math.max(...monthlyPrices);
      const trend = monthlyPrices[11] - monthlyPrices[0]; // Dec vs Jan trend

      cityData.ratings[stars] = {
        avgPrice,
        minPrice,
        maxPrice,
        trend,
        monthlyData: months.map((month, i) => ({
          month,
          price: monthlyPrices[i]
        }))
      };
    });

    return cityData;
  });
};

const TrendIndicator = ({ value }) => {
  if (value > 10) return <TrendingUp className="w-4 h-4 text-red-500" />;
  if (value < -10) return <TrendingDown className="w-4 h-4 text-green-500" />;
  return <Minus className="w-4 h-4 text-gray-400" />;
};

const MiniSparkline = ({ data, color }) => (
  <ResponsiveContainer width={80} height={30}>
    <LineChart data={data}>
      <Line
        type="monotone"
        dataKey="price"
        stroke={color}
        strokeWidth={1.5}
        dot={false}
      />
    </LineChart>
  </ResponsiveContainer>
);

// Calculate global price stats for color coding
const calculatePriceStats = (data, starRating) => {
  if (data.length === 0) return { min: 0, max: 0, avg: 0 };
  const allPrices = data.map(d => d.ratings[starRating].avgPrice);
  const min = Math.min(...allPrices);
  const max = Math.max(...allPrices);
  const avg = Math.round(allPrices.reduce((a, b) => a + b, 0) / allPrices.length);
  return { min, max, avg };
};

// Get color based on price relative to average
const getPriceColor = (price, stats) => {
  if (stats.avg === 0) return { bg: 'bg-gray-50', text: 'text-gray-700', badge: null };
  const percentDiff = ((price - stats.avg) / stats.avg) * 100;

  if (percentDiff <= -15) return { bg: 'bg-green-100', text: 'text-green-700', badge: 'Best Deal' };
  if (percentDiff <= -5) return { bg: 'bg-green-50', text: 'text-green-600', badge: null };
  if (percentDiff >= 15) return { bg: 'bg-red-100', text: 'text-red-700', badge: 'Premium' };
  if (percentDiff >= 5) return { bg: 'bg-red-50', text: 'text-red-600', badge: null };
  return { bg: 'bg-gray-50', text: 'text-gray-700', badge: null };
};

const PriceCell = ({ data, isSelected, onClick, starRating, priceStats, rank, onViewHotels }) => {
  const colors = {
    3: '#10b981',
    4: '#3b82f6',
    5: '#8b5cf6'
  };

  const priceColor = getPriceColor(data.avgPrice, priceStats);
  const percentDiff = priceStats.avg > 0 ? Math.round(((data.avgPrice - priceStats.avg) / priceStats.avg) * 100) : 0;
  const hotelCount = data.sampleSize || data.hotels?.length || 0;

  return (
    <td
      className={`px-3 py-3 transition-all border-b border-gray-100 relative
        ${isSelected ? 'ring-2 ring-blue-400 bg-blue-50' : `hover:bg-gray-50 ${priceColor.bg}`}`}
    >
      {/* Rank badge */}
      {rank <= 3 && (
        <div className={`absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold
          ${rank === 1 ? 'bg-yellow-400 text-yellow-900' : rank === 2 ? 'bg-gray-300 text-gray-700' : 'bg-amber-600 text-white'}`}>
          {rank}
        </div>
      )}

      {/* Best deal badge */}
      {priceColor.badge === 'Best Deal' && (
        <div className="absolute -top-1 left-1/2 -translate-x-1/2 bg-green-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-medium">
          Best Deal
        </div>
      )}

      <div className="flex flex-col gap-1">
        {/* Clickable price that opens hotel list */}
        <button
          onClick={onViewHotels}
          className="flex items-center justify-between group"
        >
          <span className={`text-lg font-semibold ${priceColor.text} group-hover:underline`}>${data.avgPrice}</span>
          <TrendIndicator value={data.trend} />
        </button>
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-500">
            ${data.minPrice} - ${data.maxPrice}
          </span>
          <span className={`text-xs font-medium ${percentDiff < 0 ? 'text-green-600' : percentDiff > 0 ? 'text-red-500' : 'text-gray-400'}`}>
            {percentDiff > 0 ? '+' : ''}{percentDiff}%
          </span>
        </div>

        {/* View hotels link */}
        <button
          onClick={onViewHotels}
          className="flex items-center justify-between text-xs text-blue-600 hover:text-blue-800 mt-1 group"
        >
          <span className="flex items-center gap-1">
            <Hotel className="w-3 h-3" />
            {hotelCount > 0 ? `${hotelCount} hotels` : 'View hotels'}
          </span>
          <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
        </button>

        <MiniSparkline data={data.monthlyData} color={colors[starRating]} />
      </div>
    </td>
  );
};

const DetailPanel = ({ city, data, starRating, onClose, onViewHotels }) => {
  if (!city || !data) return null;

  const colors = {
    3: '#10b981',
    4: '#3b82f6',
    5: '#8b5cf6'
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 mb-6">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-gray-400" />
            {city}
          </h3>
          <div className="flex items-center gap-1 mt-1">
            {[...Array(starRating)].map((_, i) => (
              <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
            ))}
            <span className="text-sm text-gray-500 ml-2">Hotels</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onViewHotels}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition-colors"
          >
            <Building2 className="w-4 h-4" />
            View Hotels
          </button>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl font-light"
          >
            ×
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-50 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-gray-900">${data.avgPrice}</div>
          <div className="text-xs text-gray-500">Average/night</div>
        </div>
        <div className="bg-green-50 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-green-600">${data.minPrice}</div>
          <div className="text-xs text-gray-500">Best price</div>
        </div>
        <div className="bg-red-50 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-red-600">${data.maxPrice}</div>
          <div className="text-xs text-gray-500">Peak price</div>
        </div>
      </div>

      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.monthlyData}>
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} domain={['dataMin - 20', 'dataMax + 20']} />
            <Tooltip
              formatter={(value) => [`$${value}`, 'Price/night']}
              contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
            />
            <Bar dataKey="price" radius={[4, 4, 0, 0]}>
              {data.monthlyData.map((entry, index) => (
                <Cell
                  key={index}
                  fill={entry.price === data.minPrice ? '#10b981' :
                        entry.price === data.maxPrice ? '#ef4444' :
                        colors[starRating]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const ComparisonView = ({ data, selectedCities, selectedRating }) => {
  const filteredData = data.filter(d => selectedCities.includes(d.city));

  if (filteredData.length === 0) return null;

  const chartData = filteredData[0].ratings[selectedRating].monthlyData.map((_, monthIndex) => {
    const point = { month: filteredData[0].ratings[selectedRating].monthlyData[monthIndex].month };
    filteredData.forEach(cityData => {
      point[cityData.city] = cityData.ratings[selectedRating].monthlyData[monthIndex].price;
    });
    return point;
  });

  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#14b8a6'];

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 mb-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
        <Calendar className="w-5 h-5 text-gray-400" />
        Price Trends Comparison ({selectedRating}★ Hotels)
      </h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} domain={['dataMin - 20', 'dataMax + 20']} />
            <Tooltip
              formatter={(value, name) => [`$${value}`, name]}
              contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb' }}
            />
            {filteredData.map((cityData, i) => (
              <Line
                key={cityData.city}
                type="monotone"
                dataKey={cityData.city}
                stroke={colors[i % colors.length]}
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-3 mt-4">
        {filteredData.map((cityData, i) => (
          <div key={cityData.city} className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: colors[i % colors.length] }}
            />
            <span className="text-sm text-gray-600">{cityData.city}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// Empty state component
const EmptyState = () => (
  <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-12 text-center">
    <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-4" />
    <h3 className="text-lg font-medium text-gray-900 mb-2">No cities selected</h3>
    <p className="text-gray-500 mb-4">Add cities using the selector above to compare hotel prices</p>
  </div>
);

export default function HotelPriceDashboard() {
  // Cities that are actively being displayed in the grid
  const [activeCities, setActiveCities] = useState(['Austin', 'Denver', 'Nashville', 'Portland', 'San Diego']);
  // Cities selected for comparison chart
  const [comparisonCities, setComparisonCities] = useState(['Austin', 'Denver', 'Nashville']);
  const [selectedCell, setSelectedCell] = useState(null);
  const [comparisonRating, setComparisonRating] = useState(4);
  const [sortBy, setSortBy] = useState('city');
  const [sortOrder, setSortOrder] = useState('asc');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'heatmap'
  const [isLoading, setIsLoading] = useState(false);
  const [hotelModalOpen, setHotelModalOpen] = useState(false);
  const [liveData, setLiveData] = useState(null); // Store live API data
  const [fetchProgress, setFetchProgress] = useState(null); // { current, total, city }
  const [fetchErrors, setFetchErrors] = useState([]);
  const [dataMode, setDataMode] = useState('sample'); // 'sample' or 'live'
  const [marcoOpen, setMarcoOpen] = useState(false); // Marco AI agent modal
  const [visibleStars, setVisibleStars] = useState([3, 4, 5]); // Which star ratings to show

  // Date selection for price queries
  const getDefaultDates = () => {
    const today = new Date();
    const checkIn = new Date(today);
    checkIn.setDate(today.getDate() + 14); // 2 weeks from now
    const checkOut = new Date(checkIn);
    checkOut.setDate(checkIn.getDate() + 2); // 2 night stay
    return {
      checkIn: checkIn.toISOString().split('T')[0],
      checkOut: checkOut.toISOString().split('T')[0]
    };
  };
  const [searchDates, setSearchDates] = useState(getDefaultDates);

  // Generate data for active cities (sample or live)
  const data = useMemo(() => {
    if (activeCities.length === 0) return [];

    // If we have live data, use it
    if (dataMode === 'live' && liveData) {
      return liveData.filter(d => activeCities.includes(d.city));
    }

    // Otherwise use sample data
    return generateSampleData(activeCities);
  }, [activeCities, liveData, dataMode]);

  // Fetch live prices from API
  const fetchLivePrices = useCallback(async () => {
    if (!isApiConfigured()) {
      alert('API key not configured. Add VITE_SERPAPI_KEY to your .env file.');
      return;
    }

    setIsLoading(true);
    setFetchProgress({ current: 0, total: activeCities.length, city: '' });
    setFetchErrors([]);

    try {
      const citiesToFetch = activeCities.map(name => {
        const cityInfo = getCityByName(name);
        return { name, ...cityInfo };
      });

      const { results, errors } = await fetchMultipleCities(citiesToFetch, (progress) => {
        setFetchProgress(progress);
      }, searchDates);

      if (results.length > 0) {
        setLiveData(results);
        setDataMode('live');
      }

      if (errors.length > 0) {
        setFetchErrors(errors);
      }
    } catch (error) {
      console.error('Failed to fetch live prices:', error);
      setFetchErrors([{ city: 'All', error: error.message }]);
    } finally {
      setIsLoading(false);
      setFetchProgress(null);
    }
  }, [activeCities, searchDates]);

  // Clear cache and refetch
  const handleRefresh = useCallback(() => {
    clearCache();
    fetchLivePrices();
  }, [fetchLivePrices]);

  // Handle Marco's city selection
  const handleMarcoSelectCity = useCallback((cityName) => {
    if (!activeCities.includes(cityName)) {
      setActiveCities(prev => [...prev, cityName].slice(0, 10));
    }
    setComparisonCities(prev => {
      if (!prev.includes(cityName)) {
        return [...prev, cityName];
      }
      return prev;
    });
  }, [activeCities]);

  // Handle city selection changes
  const handleCitiesChange = useCallback((newCities) => {
    setIsLoading(true);
    // Simulate API loading
    setTimeout(() => {
      setActiveCities(newCities);
      // Update comparison cities to include only cities that are still active
      setComparisonCities(prev => prev.filter(c => newCities.includes(c)));
      setIsLoading(false);
    }, 300);
  }, []);

  // Toggle city in comparison chart
  const toggleComparisonCity = useCallback((city) => {
    setComparisonCities(prev =>
      prev.includes(city)
        ? prev.filter(c => c !== city)
        : [...prev, city]
    );
  }, []);

  // Calculate price stats for each rating
  const priceStats = useMemo(() => {
    if (data.length === 0) return { 3: { min: 0, max: 0, avg: 0 }, 4: { min: 0, max: 0, avg: 0 }, 5: { min: 0, max: 0, avg: 0 } };
    return {
      3: calculatePriceStats(data, 3),
      4: calculatePriceStats(data, 4),
      5: calculatePriceStats(data, 5),
    };
  }, [data]);

  // Calculate ranks for each rating
  const ranks = useMemo(() => {
    const result = {};
    [3, 4, 5].forEach(rating => {
      const sorted = [...data].sort((a, b) => a.ratings[rating].avgPrice - b.ratings[rating].avgPrice);
      result[rating] = {};
      sorted.forEach((cityData, index) => {
        result[rating][cityData.city] = index + 1;
      });
    });
    return result;
  }, [data]);

  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'city') {
        comparison = a.city.localeCompare(b.city);
      } else {
        const rating = parseInt(sortBy);
        comparison = a.ratings[rating].avgPrice - b.ratings[rating].avgPrice;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [data, sortBy, sortOrder]);

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  const SortButton = ({ column, label }) => (
    <button
      onClick={() => handleSort(column)}
      className={`flex items-center gap-1 font-semibold transition-colors
        ${sortBy === column ? 'text-blue-600' : 'text-gray-700 hover:text-gray-900'}`}
    >
      {label}
      {sortBy === column && (
        <span className="text-xs">{sortOrder === 'asc' ? '↑' : '↓'}</span>
      )}
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Hotel Price Comparison</h1>
            <p className="text-gray-500 mt-1">Compare average nightly rates across cities and star ratings</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Ask Marco Button */}
            <button
              onClick={() => setMarcoOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-lg font-medium hover:from-violet-600 hover:to-purple-700 transition-all shadow-md hover:shadow-lg"
            >
              <Sparkles className="w-4 h-4" />
              Ask Marco
            </button>

            {/* Star Rating Filter */}
            <div className="flex items-center gap-1 bg-white rounded-lg p-1 shadow-sm border border-gray-200">
              <span className="text-xs text-gray-500 px-2">Show:</span>
              {[3, 4, 5].map(stars => (
                <button
                  key={stars}
                  onClick={() => {
                    setVisibleStars(prev =>
                      prev.includes(stars)
                        ? prev.filter(s => s !== stars)
                        : [...prev, stars].sort()
                    );
                  }}
                  className={`px-2.5 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-1
                    ${visibleStars.includes(stars)
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'text-gray-400 hover:bg-gray-100'}`}
                >
                  {stars}<Star className="w-3 h-3 fill-current" />
                </button>
              ))}
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-2 bg-white rounded-lg p-1 shadow-sm border border-gray-200">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-1.5
                  ${viewMode === 'grid' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}
              >
                <LayoutGrid className="w-4 h-4" />
                Grid
              </button>
              <button
                onClick={() => setViewMode('heatmap')}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-1.5
                  ${viewMode === 'heatmap' ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-100'}`}
              >
                <Grid3X3 className="w-4 h-4" />
                Heatmap
              </button>
            </div>
          </div>
        </div>

        {/* City Selector */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
          <CitySelector
            selectedCities={activeCities}
            onCitiesChange={handleCitiesChange}
            maxCities={10}
          />
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            <span className="ml-2 text-gray-500">Loading prices...</span>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && data.length === 0 && <EmptyState />}

        {/* Main Content */}
        {!isLoading && data.length > 0 && (
          <>
            {/* Comparison Filter */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span className="text-sm font-medium text-gray-700">Compare in chart:</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {data.map(d => (
                    <button
                      key={d.city}
                      onClick={() => toggleComparisonCity(d.city)}
                      className={`px-3 py-1 rounded-full text-sm font-medium transition-all
                        ${comparisonCities.includes(d.city)
                          ? 'bg-blue-100 text-blue-700 ring-2 ring-blue-400'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                    >
                      {d.city}
                    </button>
                  ))}
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <span className="text-sm text-gray-500">Rating:</span>
                  {[3, 4, 5].map(rating => (
                    <button
                      key={rating}
                      onClick={() => setComparisonRating(rating)}
                      className={`px-3 py-1 rounded-lg text-sm font-medium transition-all flex items-center gap-1
                        ${comparisonRating === rating
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                    >
                      {rating}<Star className="w-3 h-3 fill-current" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Comparison Chart */}
            {comparisonCities.length > 0 && (
              <ComparisonView
                data={data}
                selectedCities={comparisonCities}
                selectedRating={comparisonRating}
              />
            )}

            {/* Detail Panel */}
            {selectedCell && (
              <DetailPanel
                city={selectedCell.city}
                data={selectedCell.data}
                starRating={selectedCell.rating}
                onClose={() => setSelectedCell(null)}
                onViewHotels={() => setHotelModalOpen(true)}
              />
            )}

            {/* Hotel Detail Modal */}
            <HotelDetailModal
              isOpen={hotelModalOpen}
              onClose={() => setHotelModalOpen(false)}
              city={selectedCell?.city}
              starRating={selectedCell?.rating}
              priceData={selectedCell?.data}
            />

            {/* Main Content - Grid or Heatmap */}
            {viewMode === 'heatmap' ? (
              <PriceHeatmap
                data={data}
                selectedRating={comparisonRating}
                selectedCities={comparisonCities}
              />
            ) : (
              /* Main Grid */
              <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
                {/* Legend */}
                <div className="px-4 py-2 bg-gray-50 border-b border-gray-200 flex items-center gap-4 text-xs flex-wrap">
                  <span className="text-gray-500">Price vs Average:</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-100"></span> Best Deal (-15%+)</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-50"></span> Good Value</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-gray-50 border border-gray-200"></span> Average</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-50"></span> Above Avg</span>
                  <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-100"></span> Premium (+15%+)</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200">
                        <th className="px-4 py-3 text-left sticky left-0 bg-gray-50 z-10">
                          <SortButton column="city" label="City" />
                        </th>
                        <th className="px-4 py-3 text-left">
                          <span className="text-xs text-gray-500">Region</span>
                        </th>
                        <th className="px-3 py-3 text-center">
                          <span className="text-xs text-gray-500">Hotels</span>
                        </th>
                        {visibleStars.includes(3) && (
                          <th className="px-3 py-3 text-center min-w-[140px]">
                            <SortButton column="3" label={
                              <span className="flex items-center gap-1 justify-center">
                                3<Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                              </span>
                            } />
                            <div className="text-[10px] text-gray-400 font-normal mt-0.5">avg ${priceStats[3].avg}</div>
                          </th>
                        )}
                        {visibleStars.includes(4) && (
                          <th className="px-3 py-3 text-center min-w-[140px]">
                            <SortButton column="4" label={
                              <span className="flex items-center gap-1 justify-center">
                                4<Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                              </span>
                            } />
                            <div className="text-[10px] text-gray-400 font-normal mt-0.5">avg ${priceStats[4].avg}</div>
                          </th>
                        )}
                        {visibleStars.includes(5) && (
                          <th className="px-3 py-3 text-center min-w-[140px]">
                            <SortButton column="5" label={
                              <span className="flex items-center gap-1 justify-center">
                                5<Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                              </span>
                            } />
                            <div className="text-[10px] text-gray-400 font-normal mt-0.5">avg ${priceStats[5].avg}</div>
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {sortedData.map((cityData) => (
                        <tr key={cityData.city} className="border-b border-gray-100 last:border-0">
                          <td className="px-4 py-3 sticky left-0 bg-white">
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={comparisonCities.includes(cityData.city)}
                                onChange={() => toggleComparisonCity(cityData.city)}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                              />
                              <div>
                                <span className="font-medium text-gray-900">{cityData.city}</span>
                                {cityData.state && (
                                  <span className="text-xs text-gray-400 ml-1">{cityData.state}</span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-sm text-gray-500">{cityData.region}</span>
                          </td>
                          <td className="px-3 py-3">
                            <button
                              onClick={() => {
                                // Default to 4-star for the modal, or first visible star rating
                                const defaultRating = visibleStars.includes(4) ? 4 : visibleStars[0];
                                setSelectedCell({
                                  city: cityData.city,
                                  rating: defaultRating,
                                  data: cityData.ratings[defaultRating]
                                });
                                setHotelModalOpen(true);
                              }}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500 text-white text-xs font-medium rounded-lg hover:bg-blue-600 transition-colors whitespace-nowrap"
                            >
                              <Hotel className="w-3.5 h-3.5" />
                              Browse
                            </button>
                          </td>
                          {visibleStars.map(rating => (
                            <PriceCell
                              key={rating}
                              data={cityData.ratings[rating]}
                              starRating={rating}
                              priceStats={priceStats[rating]}
                              rank={ranks[rating][cityData.city]}
                              isSelected={selectedCell?.city === cityData.city && selectedCell?.rating === rating}
                              onClick={() => setSelectedCell({
                                city: cityData.city,
                                rating,
                                data: cityData.ratings[rating]
                              })}
                              onViewHotels={() => {
                                setSelectedCell({
                                  city: cityData.city,
                                  rating,
                                  data: cityData.ratings[rating]
                                });
                                setHotelModalOpen(true);
                              }}
                            />
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* Date Selection & Data Source Banner */}
        <div className="mt-6 bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          {/* Date Selection Row */}
          <div className="flex items-center gap-4 mb-4 pb-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-500" />
              <span className="font-medium text-gray-700">Prices for:</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-500">Check-in</label>
                <input
                  type="date"
                  value={searchDates.checkIn}
                  onChange={(e) => setSearchDates(prev => ({ ...prev, checkIn: e.target.value }))}
                  min={new Date().toISOString().split('T')[0]}
                  className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-500">Check-out</label>
                <input
                  type="date"
                  value={searchDates.checkOut}
                  onChange={(e) => setSearchDates(prev => ({ ...prev, checkOut: e.target.value }))}
                  min={searchDates.checkIn}
                  className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <span className="text-sm text-gray-400">
                ({Math.ceil((new Date(searchDates.checkOut) - new Date(searchDates.checkIn)) / (1000 * 60 * 60 * 24))} nights)
              </span>
            </div>
          </div>

          {/* Data Source Row */}
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              {dataMode === 'live' ? (
                <div className="flex items-center gap-2 text-green-600">
                  <Zap className="w-5 h-5" />
                  <span className="font-medium">Live Data</span>
                  <span className="text-xs text-gray-500">
                    (fetched {liveData?.[0]?.fetchedAt ? new Date(liveData[0].fetchedAt).toLocaleTimeString() : 'recently'})
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-gray-500">
                  <RefreshCw className="w-5 h-5" />
                  <span className="font-medium">Sample Data</span>
                  <span className="text-xs">(estimated prices - fetch live data for selected dates)</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              {dataMode === 'live' && (
                <button
                  onClick={() => setDataMode('sample')}
                  className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800"
                >
                  Show Sample Data
                </button>
              )}

              {isApiConfigured() ? (
                <button
                  onClick={dataMode === 'live' ? handleRefresh : fetchLivePrices}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {fetchProgress ? `Fetching ${fetchProgress.city}... (${fetchProgress.current}/${fetchProgress.total})` : 'Loading...'}
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      {dataMode === 'live' ? 'Refresh Prices' : 'Fetch Live Prices'}
                    </>
                  )}
                </button>
              ) : (
                <div className="text-sm text-gray-500">
                  Add VITE_SERPAPI_KEY to enable live prices
                </div>
              )}
            </div>
          </div>

          {/* Fetch Errors */}
          {fetchErrors.length > 0 && (
            <div className="mt-3 p-3 bg-red-50 rounded-lg">
              <div className="flex items-center gap-2 text-red-700 text-sm">
                <AlertCircle className="w-4 h-4" />
                <span className="font-medium">Some cities failed to load:</span>
              </div>
              <ul className="mt-1 text-xs text-red-600">
                {fetchErrors.map((err, i) => (
                  <li key={i}>{err.city}: {err.error}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 text-center text-sm text-gray-400">
          <p>Click any price cell for detailed monthly breakdown • Select cities to compare trends</p>
        </div>

        {/* Marco AI Agent */}
        <MarcoAgent
          isOpen={marcoOpen}
          onClose={() => setMarcoOpen(false)}
          onSelectCity={handleMarcoSelectCity}
        />
      </div>
    </div>
  );
}
