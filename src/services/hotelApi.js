/**
 * Hotel Price API Service
 * Uses SerpApi Google Hotels API via Vercel serverless function
 */

const SERPAPI_KEY = import.meta.env.VITE_SERPAPI_KEY;
const IS_PRODUCTION = import.meta.env.PROD;

// Check if API key is configured
export const isApiConfigured = () => {
  return SERPAPI_KEY && SERPAPI_KEY !== 'YOUR_API_KEY';
};

/**
 * Fetch hotel prices for a city
 * Uses /api/hotels endpoint (proxied in dev, serverless in production)
 */
export async function fetchHotelPrices(city, checkIn, checkOut, adults = 2) {
  if (!isApiConfigured()) {
    throw new Error('SerpApi key not configured');
  }

  // Always use /api/hotels - Vite proxy handles dev, Vercel handles production
  const params = new URLSearchParams({
    city: city,
    checkIn: checkIn,
    checkOut: checkOut,
    adults: adults.toString(),
  });

  try {
    const response = await fetch(`/api/hotels?${params}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('API response error:', errorText);
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();

    if (data.error) {
      throw new Error(`API error: ${data.error}`);
    }

    // In dev mode, data comes directly from SerpApi via proxy, needs transformation
    // In production, the serverless function already transforms it
    console.log('API Response:', { IS_PRODUCTION, hasProperties: !!data.properties, propCount: data.properties?.length });

    if (!IS_PRODUCTION && data.properties) {
      const transformed = transformResponse(data, city);
      console.log('Transformed data:', {
        city,
        ratings: Object.keys(transformed.ratings).map(k => ({
          star: k,
          hotelCount: transformed.ratings[k]?.hotels?.length || 0
        }))
      });
      return transformed;
    }

    return data;
  } catch (error) {
    console.error(`Failed to fetch ${city}:`, error);
    throw error;
  }
}

/**
 * Transform SerpApi response to our standard format (for dev mode)
 */
function transformResponse(data, city) {
  const properties = data.properties || [];

  // Group by star rating - also keep an "all" bucket for properties without star ratings
  const byStarRating = { 3: [], 4: [], 5: [], all: [] };

  properties.forEach(hotel => {
    // SKIP vacation rentals - only want real hotels
    const hotelType = (hotel.type || '').toLowerCase();
    if (hotelType.includes('vacation') || hotelType.includes('rental') ||
        hotelType.includes('apartment') || hotelType.includes('house') ||
        hotelType.includes('condo') || hotelType.includes('cabin')) {
      return; // Skip this property
    }

    const stars = hotel.hotel_class; // Don't default - keep null for unrated
    let price = null;

    // Try different price fields - prefer extracted values
    if (hotel.rate_per_night?.extracted_lowest) {
      price = hotel.rate_per_night.extracted_lowest;
    } else if (hotel.rate_per_night?.lowest) {
      price = parseInt(hotel.rate_per_night.lowest.replace(/[^0-9]/g, ''));
    } else if (hotel.price) {
      price = parseInt(String(hotel.price).replace(/[^0-9]/g, ''));
    } else if (hotel.total_rate?.extracted_lowest) {
      // For multi-night, divide by nights (assume 2 nights default)
      price = Math.round(hotel.total_rate.extracted_lowest / 2);
    }

    if (price && price > 0) {
      // Get the best image - prefer original, fall back to thumbnail
      const primaryImage = hotel.images?.[0]?.original_image || hotel.images?.[0]?.thumbnail;

      // Get booking source info
      const bookingSource = hotel.prices?.[0];

      // Build Google Hotels link for this property
      const googleHotelsLink = `https://www.google.com/travel/search?q=${encodeURIComponent(hotel.name + ' ' + city)}&ved=0CAAQ5JsGahcKEwj`;

      const hotelData = {
        name: hotel.name,
        price,
        rating: hotel.overall_rating || 0,
        reviews: hotel.reviews || 0,
        amenities: hotel.amenities || [],
        thumbnail: hotel.images?.[0]?.thumbnail,
        originalImage: primaryImage,
        images: hotel.images?.slice(0, 5) || [], // Keep up to 5 images
        bookingSource: bookingSource?.source,
        bookingLogo: bookingSource?.logo,
        link: googleHotelsLink,
        serpApiLink: hotel.serpapi_property_details_link,
        type: hotel.type,
        checkInTime: hotel.check_in_time,
        checkOutTime: hotel.check_out_time,
        locationRating: hotel.location_rating,
        nearbyPlaces: hotel.nearby_places?.slice(0, 3),
        essentialInfo: hotel.essential_info
      };

      // Add to specific star bucket if available, otherwise to "all"
      if (stars && byStarRating[stars]) {
        byStarRating[stars].push(hotelData);
      }
      // Always add to "all" bucket for fallback
      byStarRating.all.push(hotelData);
    }
  });

  // Calculate averages for each star rating
  const ratings = {};

  [3, 4, 5].forEach(stars => {
    const hotels = byStarRating[stars];
    if (hotels.length > 0) {
      const prices = hotels.map(h => h.price);
      ratings[stars] = {
        avgPrice: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
        minPrice: Math.min(...prices),
        maxPrice: Math.max(...prices),
        sampleSize: hotels.length,
        hotels: hotels.sort((a, b) => a.price - b.price).slice(0, 10)
      };
    } else {
      ratings[stars] = null;
    }
  });

  // Sort all hotels by popularity (rating * reviews) - most popular first
  const sortByPopularity = (hotels) => {
    return [...hotels].sort((a, b) => {
      const popA = (a.rating || 0) * Math.log10((a.reviews || 1) + 1);
      const popB = (b.rating || 0) * Math.log10((b.reviews || 1) + 1);
      return popB - popA; // Descending - most popular first
    });
  };

  // Fill in missing ratings using ALL real hotels as fallback (no fake data!)
  const allHotels = sortByPopularity(byStarRating.all);
  const allPrices = allHotels.map(h => h.price);
  const allAvgPrice = allPrices.length > 0 ? Math.round(allPrices.reduce((a, b) => a + b, 0) / allPrices.length) : 150;

  [3, 4, 5].forEach(stars => {
    if (ratings[stars] === null || ratings[stars].hotels.length === 0) {
      // Use ALL real hotels as fallback - these are real properties from the API
      const multiplier = stars === 3 ? 0.7 : stars === 4 ? 1.0 : 1.5;
      const estimatedPrice = Math.round(allAvgPrice * multiplier);

      ratings[stars] = {
        avgPrice: estimatedPrice,
        minPrice: allPrices.length > 0 ? Math.min(...allPrices) : Math.round(estimatedPrice * 0.7),
        maxPrice: allPrices.length > 0 ? Math.max(...allPrices) : Math.round(estimatedPrice * 1.3),
        sampleSize: allHotels.length,
        hotels: allHotels.slice(0, 20), // Most popular real hotels
        estimated: true,
        usingAllHotels: true // Flag that we're showing all properties
      };
    } else {
      // Also sort existing star-rated hotels by popularity
      ratings[stars].hotels = sortByPopularity(ratings[stars].hotels).slice(0, 20);
    }
  });

  return {
    city,
    fetchedAt: new Date().toISOString(),
    ratings,
    totalProperties: properties.length
  };
}

/**
 * Fetch prices for a single city for specific dates
 * Returns data in the format expected by the dashboard
 * @param {string} cityName - City name
 * @param {object} cityInfo - City metadata
 * @param {object} dates - { checkIn: 'YYYY-MM-DD', checkOut: 'YYYY-MM-DD' }
 */
export async function fetchCityData(cityName, cityInfo = {}, dates = null) {
  const months = [
    { label: 'Jan', month: 1 }, { label: 'Feb', month: 2 }, { label: 'Mar', month: 3 },
    { label: 'Apr', month: 4 }, { label: 'May', month: 5 }, { label: 'Jun', month: 6 },
    { label: 'Jul', month: 7 }, { label: 'Aug', month: 8 }, { label: 'Sep', month: 9 },
    { label: 'Oct', month: 10 }, { label: 'Nov', month: 11 }, { label: 'Dec', month: 12 }
  ];

  // Use provided dates or default to 2 weeks from now
  let checkIn, checkOut;
  if (dates && dates.checkIn && dates.checkOut) {
    checkIn = dates.checkIn;
    checkOut = dates.checkOut;
  } else {
    const today = new Date();
    const defaultCheckIn = new Date(today);
    defaultCheckIn.setDate(today.getDate() + 14);
    const defaultCheckOut = new Date(defaultCheckIn);
    defaultCheckOut.setDate(defaultCheckIn.getDate() + 2);
    checkIn = defaultCheckIn.toISOString().split('T')[0];
    checkOut = defaultCheckOut.toISOString().split('T')[0];
  }

  try {
    const result = await fetchHotelPrices(cityName, checkIn, checkOut);

    // Build city data structure
    const cityData = {
      city: cityName,
      country: cityInfo.country || 'USA',
      region: cityInfo.region || 'Unknown',
      state: cityInfo.state,
      airport: cityInfo.airport,
      ratings: {},
      isLive: true,
      fetchedAt: result.fetchedAt,
      searchDates: { checkIn, checkOut } // Store the dates these prices are for
    };

    [3, 4, 5].forEach(stars => {
      const ratingData = result.ratings[stars];
      if (ratingData) {
        // Generate monthly variation based on typical seasonal patterns
        const seasonalMultipliers = {
          'Jan': 0.85, 'Feb': 0.8, 'Mar': 0.9, 'Apr': 0.95,
          'May': 1.0, 'Jun': 1.15, 'Jul': 1.2, 'Aug': 1.15,
          'Sep': 0.95, 'Oct': 1.0, 'Nov': 0.9, 'Dec': 1.1
        };

        const monthlyData = months.map(m => ({
          month: m.label,
          price: Math.round(ratingData.avgPrice * seasonalMultipliers[m.label])
        }));

        const prices = monthlyData.map(d => d.price);

        cityData.ratings[stars] = {
          avgPrice: ratingData.avgPrice,
          minPrice: Math.min(...prices),
          maxPrice: Math.max(...prices),
          trend: prices[11] - prices[0],
          monthlyData,
          hotels: ratingData.hotels,
          sampleSize: ratingData.sampleSize,
          estimated: ratingData.estimated
        };
      }
    });

    return cityData;
  } catch (error) {
    console.error(`Error fetching ${cityName}:`, error);
    throw error;
  }
}

/**
 * Fetch prices for multiple cities
 * Includes rate limiting and caching
 * @param {Array} cities - Array of city objects with name and metadata
 * @param {Function} onProgress - Progress callback
 * @param {Object} dates - { checkIn: 'YYYY-MM-DD', checkOut: 'YYYY-MM-DD' }
 */
export async function fetchMultipleCities(cities, onProgress, dates = null) {
  const results = [];
  const errors = [];

  for (let i = 0; i < cities.length; i++) {
    const city = cities[i];

    if (onProgress) {
      onProgress({ current: i + 1, total: cities.length, city: city.name });
    }

    try {
      // Check cache first (include dates in cache key for accuracy)
      const cacheKey = dates ? `${city.name}_${dates.checkIn}_${dates.checkOut}` : city.name;
      const cached = getCachedData(cacheKey);
      if (cached) {
        console.log(`Using cached data for ${city.name}`, { hotelCount: cached.ratings?.[3]?.hotels?.length });
        results.push(cached);
        continue;
      }

      const data = await fetchCityData(city.name, city, dates);
      setCachedData(cacheKey, data);
      results.push(data);

      // Rate limit: wait 1 second between requests
      if (i < cities.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    } catch (error) {
      console.error(`Failed to fetch ${city.name}:`, error);
      errors.push({ city: city.name, error: 'Failed to fetch' });
    }
  }

  return { results, errors };
}

// =============================================================================
// CACHING
// =============================================================================

const CACHE_KEY = 'hotel_price_cache';
const CACHE_TTL = 1000 * 60 * 60 * 4; // 4 hours

function getCachedData(cityName) {
  try {
    const cached = localStorage.getItem(`${CACHE_KEY}_${cityName}`);
    if (!cached) return null;

    const { data, timestamp } = JSON.parse(cached);
    if (Date.now() - timestamp > CACHE_TTL) {
      localStorage.removeItem(`${CACHE_KEY}_${cityName}`);
      return null;
    }

    return data;
  } catch (e) {
    return null;
  }
}

function setCachedData(cityName, data) {
  try {
    localStorage.setItem(`${CACHE_KEY}_${cityName}`, JSON.stringify({
      data,
      timestamp: Date.now()
    }));
  } catch (e) {
    console.warn('Failed to cache:', e);
  }
}

export function clearCache() {
  try {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(CACHE_KEY));
    keys.forEach(k => localStorage.removeItem(k));
  } catch (e) {
    console.warn('Failed to clear cache:', e);
  }
}

// =============================================================================
// COST ESTIMATION
// =============================================================================

export function estimateCost(numCities) {
  // SerpApi: 100 free searches, then $50/mo for 5,000
  return {
    searches: numCities,
    estimatedCost: numCities <= 100 ? 'Free (within trial)' : `~$${(numCities * 0.01).toFixed(2)}`,
    note: 'Each city = 1 API call (fetching current month prices)'
  };
}
