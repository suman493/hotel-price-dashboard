import React, { useState, useMemo } from 'react';
import { X, Star, MapPin, Wifi, Car, Coffee, Dumbbell, Waves, ExternalLink, ThumbsUp, SortAsc, SortDesc, Filter } from 'lucide-react';

// Generate mock hotel data for a city
const generateMockHotels = (city, starRating, basePrice) => {
  const hotelNames = {
    3: [
      'Comfort Inn & Suites', 'Hampton Inn', 'Holiday Inn Express', 'La Quinta Inn',
      'Best Western Plus', 'Quality Inn', 'Days Inn', 'Super 8', 'Ramada', 'Wyndham Garden'
    ],
    4: [
      'Marriott', 'Hilton Garden Inn', 'Hyatt Place', 'Sheraton', 'DoubleTree',
      'Embassy Suites', 'Crowne Plaza', 'Renaissance', 'Westin', 'Kimpton'
    ],
    5: [
      'Four Seasons', 'Ritz-Carlton', 'St. Regis', 'W Hotel', 'JW Marriott',
      'Waldorf Astoria', 'Park Hyatt', 'Mandarin Oriental', 'Fairmont', 'InterContinental'
    ]
  };

  const amenitiesPool = [
    { icon: Wifi, name: 'Free WiFi' },
    { icon: Car, name: 'Free Parking' },
    { icon: Coffee, name: 'Breakfast Included' },
    { icon: Dumbbell, name: 'Fitness Center' },
    { icon: Waves, name: 'Pool' },
  ];

  const names = hotelNames[starRating] || hotelNames[3];

  return names.map((name, index) => {
    // Price variation around base price
    const priceVariation = 0.7 + Math.random() * 0.6; // 70% to 130% of base
    const price = Math.round(basePrice * priceVariation);

    // Guest rating (higher stars = higher ratings generally)
    const minRating = starRating === 5 ? 4.3 : starRating === 4 ? 3.8 : 3.2;
    const rating = Math.round((minRating + Math.random() * (5 - minRating)) * 10) / 10;

    // Review count
    const reviews = Math.round(100 + Math.random() * 2000);

    // Random amenities (more for higher star)
    const numAmenities = starRating === 5 ? 5 : starRating === 4 ? 4 : 3;
    const shuffled = [...amenitiesPool].sort(() => 0.5 - Math.random());
    const amenities = shuffled.slice(0, numAmenities);

    // Value score (rating / price normalized)
    const valueScore = Math.round((rating / (price / 100)) * 100) / 100;

    return {
      id: `${city}-${starRating}-${index}`,
      name: `${name} ${city}`,
      price,
      rating,
      reviews,
      amenities,
      valueScore,
      distance: `${(0.5 + Math.random() * 5).toFixed(1)} mi from downtown`,
      image: `https://picsum.photos/seed/${city}${starRating}${index}/400/300`
    };
  });
};

const AmenityBadge = ({ icon: Icon, name }) => (
  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
    <Icon className="w-3 h-3" />
    {name}
  </span>
);

const HotelCard = ({ hotel, isCompact }) => {
  // Use original image if available, fall back to thumbnail, then placeholder
  const imageUrl = hotel.originalImage || hotel.image || hotel.thumbnail || `https://picsum.photos/seed/${hotel.id}/400/300`;

  const handleViewDeal = () => {
    if (hotel.link) {
      window.open(hotel.link, '_blank', 'noopener,noreferrer');
    }
  };

  if (isCompact) {
    return (
      <div
        className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors cursor-pointer"
        onClick={handleViewDeal}
      >
        <div className="flex items-center gap-3">
          <div className="w-16 h-12 bg-gray-200 rounded overflow-hidden flex-shrink-0">
            <img
              src={imageUrl}
              alt={hotel.name}
              className="w-full h-full object-cover"
              onError={(e) => { e.target.src = `https://picsum.photos/seed/${hotel.id}/400/300`; }}
            />
          </div>
          <div>
            <h4 className="font-medium text-gray-900 text-sm">{hotel.name}</h4>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              {hotel.rating > 0 && (
                <span className="flex items-center gap-0.5">
                  <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                  {hotel.rating.toFixed(1)}
                </span>
              )}
              {hotel.reviews > 0 && <span>({hotel.reviews} reviews)</span>}
              {hotel.bookingSource && (
                <span className="text-blue-600">via {hotel.bookingSource}</span>
              )}
            </div>
          </div>
        </div>
        <div className="text-right flex items-center gap-2">
          <div>
            <div className="text-lg font-bold text-gray-900">${hotel.price}</div>
            <div className="text-xs text-gray-500">/night</div>
          </div>
          <ExternalLink className="w-4 h-4 text-gray-400" />
        </div>
      </div>
    );
  }

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-shadow">
      {/* Image */}
      <div className="h-40 bg-gray-200 relative">
        <img
          src={imageUrl}
          alt={hotel.name}
          className="w-full h-full object-cover"
          onError={(e) => { e.target.src = `https://picsum.photos/seed/${hotel.id}/400/300`; }}
        />
        <div className="absolute top-2 right-2 bg-white px-2 py-1 rounded-lg shadow text-sm font-bold">
          ${hotel.price}<span className="text-xs text-gray-500 font-normal">/night</span>
        </div>
        {hotel.type && (
          <div className="absolute top-2 left-2 bg-black/70 text-white px-2 py-0.5 rounded text-xs">
            {hotel.type}
          </div>
        )}
        {hotel.isReal && (
          <div className="absolute bottom-2 left-2 bg-green-500 text-white px-2 py-0.5 rounded text-xs flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>
            Live
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h4 className="font-semibold text-gray-900 line-clamp-1">{hotel.name}</h4>
          {hotel.rating > 0 && (
            <div className="flex items-center gap-1 bg-green-100 px-2 py-0.5 rounded text-green-700 text-sm flex-shrink-0">
              <Star className="w-3 h-3 fill-current" />
              {hotel.rating.toFixed(1)}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 text-xs text-gray-500 mb-3 flex-wrap">
          {hotel.distance && (
            <>
              <MapPin className="w-3 h-3" />
              {hotel.distance}
              <span className="mx-1">•</span>
            </>
          )}
          {hotel.reviews > 0 && (
            <>
              <ThumbsUp className="w-3 h-3" />
              {hotel.reviews} reviews
            </>
          )}
          {hotel.bookingSource && (
            <>
              <span className="mx-1">•</span>
              <span className="text-blue-600">via {hotel.bookingSource}</span>
            </>
          )}
        </div>

        {/* Essential Info (for vacation rentals) */}
        {hotel.essentialInfo && hotel.essentialInfo.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {hotel.essentialInfo.slice(0, 3).map((info, i) => (
              <span key={i} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                {info}
              </span>
            ))}
          </div>
        )}

        {/* Amenities */}
        <div className="flex flex-wrap gap-1 mb-3">
          {hotel.amenities.slice(0, 4).map((amenity, i) => (
            <AmenityBadge key={i} icon={amenity.icon || Wifi} name={typeof amenity === 'string' ? amenity : amenity.name} />
          ))}
          {hotel.amenities.length > 4 && (
            <span className="text-xs text-gray-400">+{hotel.amenities.length - 4} more</span>
          )}
        </div>

        {/* Action Row */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <div className="text-xs text-gray-500">
            {hotel.valueScore > 0 && (
              <>Value Score: <span className="font-medium text-gray-700">{hotel.valueScore}</span></>
            )}
          </div>
          <button
            onClick={handleViewDeal}
            className="flex items-center gap-1 text-blue-600 text-sm font-medium hover:text-blue-800 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors"
          >
            Book Now <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default function HotelDetailModal({ isOpen, onClose, city, starRating, priceData }) {
  const [sortBy, setSortBy] = useState('price'); // 'price', 'rating', 'value'
  const [sortOrder, setSortOrder] = useState('asc');
  const [viewMode, setViewMode] = useState('grid'); // 'grid', 'list'
  const [priceFilter, setPriceFilter] = useState([0, 1000]);

  // Only show REAL hotels from the API - never fake data
  const hotels = useMemo(() => {
    if (!city || !starRating || !priceData) return [];

    // Only use real hotel data from the API
    if (priceData.hotels && priceData.hotels.length > 0) {
      return priceData.hotels.map((hotel, index) => ({
        id: `${city}-${starRating}-${index}`,
        name: hotel.name,
        price: hotel.price,
        rating: hotel.rating || 0,
        reviews: hotel.reviews || 0,
        amenities: (hotel.amenities || []).slice(0, 8),
        valueScore: hotel.rating && hotel.price ? Math.round((hotel.rating / (hotel.price / 100)) * 100) / 100 : 0,
        distance: hotel.nearbyPlaces?.[0] ? `Near ${hotel.nearbyPlaces[0].name}` : null,
        image: hotel.thumbnail,
        thumbnail: hotel.thumbnail,
        originalImage: hotel.originalImage,
        link: hotel.link,
        bookingSource: hotel.bookingSource,
        bookingLogo: hotel.bookingLogo,
        type: hotel.type,
        checkInTime: hotel.checkInTime,
        checkOutTime: hotel.checkOutTime,
        essentialInfo: hotel.essentialInfo,
        isReal: true
      }));
    }

    // No fake data - return empty array if no real hotels
    return [];
  }, [city, starRating, priceData]);

  // Sort and filter hotels
  const displayedHotels = useMemo(() => {
    let filtered = hotels.filter(h => h.price >= priceFilter[0] && h.price <= priceFilter[1]);

    filtered.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'price':
          comparison = a.price - b.price;
          break;
        case 'rating':
          comparison = b.rating - a.rating;
          break;
        case 'value':
          comparison = b.valueScore - a.valueScore;
          break;
        case 'reviews':
          comparison = b.reviews - a.reviews;
          break;
        default:
          comparison = 0;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [hotels, sortBy, sortOrder, priceFilter]);

  if (!isOpen) return null;

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder(field === 'price' ? 'asc' : 'desc');
    }
  };

  const minPrice = hotels.length > 0 ? Math.min(...hotels.map(h => h.price)) : 0;
  const maxPrice = hotels.length > 0 ? Math.max(...hotels.map(h => h.price)) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
          <div>
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-gray-400" />
              {city} Hotels
            </h2>
            <div className="flex items-center gap-1 mt-1">
              {[...Array(starRating)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
              ))}
              <span className="text-sm text-gray-500 ml-2">
                {hotels.length} hotels • Avg ${priceData?.avgPrice}/night
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-200 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Filters & Sort */}
        <div className="px-6 py-3 border-b border-gray-100 flex items-center gap-4 flex-wrap">
          {/* Sort Options */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">Sort:</span>
            {[
              { key: 'price', label: 'Price' },
              { key: 'rating', label: 'Rating' },
              { key: 'value', label: 'Value' },
              { key: 'reviews', label: 'Reviews' },
            ].map(({ key, label }) => (
              <button
                key={key}
                onClick={() => toggleSort(key)}
                className={`px-3 py-1 text-sm rounded-lg flex items-center gap-1 transition-colors
                  ${sortBy === key
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {label}
                {sortBy === key && (
                  sortOrder === 'asc' ? <SortAsc className="w-3 h-3" /> : <SortDesc className="w-3 h-3" />
                )}
              </button>
            ))}
          </div>

          {/* View Toggle */}
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-gray-200' : 'hover:bg-gray-100'}`}
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 16 16">
                <path d="M1 2.5A1.5 1.5 0 0 1 2.5 1h3A1.5 1.5 0 0 1 7 2.5v3A1.5 1.5 0 0 1 5.5 7h-3A1.5 1.5 0 0 1 1 5.5v-3zM2.5 2a.5.5 0 0 0-.5.5v3a.5.5 0 0 0 .5.5h3a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-.5-.5h-3zm6.5.5A1.5 1.5 0 0 1 10.5 1h3A1.5 1.5 0 0 1 15 2.5v3A1.5 1.5 0 0 1 13.5 7h-3A1.5 1.5 0 0 1 9 5.5v-3zm1.5-.5a.5.5 0 0 0-.5.5v3a.5.5 0 0 0 .5.5h3a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-.5-.5h-3zM1 10.5A1.5 1.5 0 0 1 2.5 9h3A1.5 1.5 0 0 1 7 10.5v3A1.5 1.5 0 0 1 5.5 15h-3A1.5 1.5 0 0 1 1 13.5v-3zm1.5-.5a.5.5 0 0 0-.5.5v3a.5.5 0 0 0 .5.5h3a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-.5-.5h-3zm6.5.5A1.5 1.5 0 0 1 10.5 9h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 13.5v-3zm1.5-.5a.5.5 0 0 0-.5.5v3a.5.5 0 0 0 .5.5h3a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-.5-.5h-3z"/>
              </svg>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-gray-200' : 'hover:bg-gray-100'}`}
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 16 16">
                <path fillRule="evenodd" d="M2.5 12a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5z"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Price Range Filter */}
        <div className="px-6 py-2 border-b border-gray-100 flex items-center gap-4">
          <Filter className="w-4 h-4 text-gray-400" />
          <span className="text-sm text-gray-500">Price:</span>
          <span className="text-sm font-medium">${minPrice} - ${maxPrice}</span>
          <span className="text-xs text-gray-400">({displayedHotels.length} hotels)</span>
        </div>

        {/* Hotel List */}
        <div className="flex-1 overflow-y-auto p-6">
          {displayedHotels.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <MapPin className="w-12 h-12 text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-700 mb-2">No live hotel data</h3>
              <p className="text-gray-500 text-sm max-w-md">
                Click "Fetch Live Prices" on the dashboard to load real hotels from Google Hotels with actual photos and booking links.
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayedHotels.map(hotel => (
                <HotelCard key={hotel.id} hotel={hotel} isCompact={false} />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {displayedHotels.map(hotel => (
                <HotelCard key={hotel.id} hotel={hotel} isCompact={true} />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
          <p className="text-xs text-gray-500">
            {hotels.length > 0 && hotels[0]?.isReal ? (
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Live prices from Google Hotels. Click "Book Now" to view on hotel website.
              </span>
            ) : (
              'No live data. Click "Fetch Live Prices" on dashboard first.'
            )}
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
