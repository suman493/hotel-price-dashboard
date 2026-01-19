/**
 * Hotel Price API Service
 *
 * This module provides integrations with hotel pricing APIs.
 * Choose ONE of the following providers based on your needs:
 *
 * RECOMMENDED OPTIONS:
 *
 * 1. SerpApi Google Hotels API (https://serpapi.com/google-hotels-api)
 *    - Pros: Most comprehensive, real Google Hotels data, good documentation
 *    - Cons: $50/mo for 5,000 searches, $0.01 per extra search
 *    - Best for: Production apps with moderate usage
 *
 * 2. Makcorps Hotel Price API (https://www.makcorps.com/)
 *    - Pros: 30-day free trial, aggregates 200+ OTAs, budget-friendly
 *    - Cons: Less documentation, smaller community
 *    - Best for: Startups, testing, price comparison focus
 *
 * 3. SearchAPI Google Hotels (https://www.searchapi.io/google-hotels-api)
 *    - Pros: No credit card for trial, competitive pricing
 *    - Best for: Quick prototyping
 */

// =============================================================================
// SERPAPI INTEGRATION (Recommended for production)
// =============================================================================

const SERPAPI_KEY = import.meta.env.VITE_SERPAPI_KEY || 'YOUR_API_KEY';

/**
 * Fetch hotel prices for a city from SerpApi
 * @param {string} city - City name (e.g., "Austin, TX")
 * @param {string} checkIn - Check-in date (YYYY-MM-DD)
 * @param {string} checkOut - Check-out date (YYYY-MM-DD)
 * @param {number} adults - Number of adults
 */
export async function fetchHotelPricesSerpApi(city, checkIn, checkOut, adults = 2) {
  const params = new URLSearchParams({
    engine: 'google_hotels',
    q: `hotels in ${city}`,
    check_in_date: checkIn,
    check_out_date: checkOut,
    adults: adults.toString(),
    currency: 'USD',
    gl: 'us',
    hl: 'en',
    api_key: SERPAPI_KEY
  });

  const response = await fetch(`https://serpapi.com/search?${params}`);
  const data = await response.json();

  if (data.error) {
    throw new Error(`SerpApi error: ${data.error}`);
  }

  // Transform to our standard format
  return transformSerpApiResponse(data, city);
}

function transformSerpApiResponse(data, city) {
  const properties = data.properties || [];

  // Group by star rating
  const byStarRating = { 3: [], 4: [], 5: [] };

  properties.forEach(hotel => {
    const stars = hotel.hotel_class || 3; // Default to 3 if not specified
    const price = hotel.rate_per_night?.lowest || hotel.price;

    if (price && byStarRating[stars]) {
      byStarRating[stars].push({
        name: hotel.name,
        price: parseInt(price.replace(/[^0-9]/g, '')),
        rating: hotel.overall_rating,
        reviews: hotel.reviews,
        amenities: hotel.amenities
      });
    }
  });

  // Calculate averages
  const result = {
    city,
    fetchedAt: new Date().toISOString(),
    ratings: {}
  };

  [3, 4, 5].forEach(stars => {
    const hotels = byStarRating[stars];
    if (hotels.length > 0) {
      const prices = hotels.map(h => h.price);
      result.ratings[stars] = {
        avgPrice: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
        minPrice: Math.min(...prices),
        maxPrice: Math.max(...prices),
        sampleSize: hotels.length,
        hotels: hotels.slice(0, 5) // Keep top 5 for reference
      };
    }
  });

  return result;
}

// =============================================================================
// MAKCORPS INTEGRATION (Good free tier)
// =============================================================================

const MAKCORPS_KEY = import.meta.env.VITE_MAKCORPS_KEY || 'YOUR_API_KEY';

/**
 * Fetch hotel prices from Makcorps
 * Note: Makcorps uses city IDs, you'll need to look these up first
 */
export async function fetchHotelPricesMakcorps(cityId, checkIn, checkOut) {
  const response = await fetch(
    `https://api.makcorps.com/hotel?api_key=${MAKCORPS_KEY}&cityid=${cityId}&checkin=${checkIn}&checkout=${checkOut}`
  );

  const data = await response.json();
  return transformMakcorpsResponse(data);
}

function transformMakcorpsResponse(data) {
  // Makcorps returns a different format - transform to match our schema
  // Implementation depends on actual API response structure
  return data;
}

// =============================================================================
// BATCH FETCHING FOR MULTIPLE CITIES
// =============================================================================

/**
 * Fetch prices for multiple cities across multiple months
 * This is the main function you'd use for the dashboard
 */
export async function fetchMultiCityPrices(cities, months, provider = 'serpapi') {
  const fetchFn = provider === 'serpapi' ? fetchHotelPricesSerpApi : fetchHotelPricesMakcorps;
  const results = [];

  for (const city of cities) {
    const cityData = {
      city: city.name,
      country: city.country,
      region: city.region,
      ratings: { 3: { monthlyData: [] }, 4: { monthlyData: [] }, 5: { monthlyData: [] } }
    };

    for (const month of months) {
      const checkIn = month.start; // e.g., "2026-03-01"
      const checkOut = month.end;   // e.g., "2026-03-02"

      try {
        // Add delay to respect rate limits
        await new Promise(resolve => setTimeout(resolve, 1000));

        const monthData = await fetchFn(city.name, checkIn, checkOut);

        [3, 4, 5].forEach(stars => {
          if (monthData.ratings[stars]) {
            cityData.ratings[stars].monthlyData.push({
              month: month.label,
              price: monthData.ratings[stars].avgPrice
            });
          }
        });
      } catch (error) {
        console.error(`Error fetching ${city.name} for ${month.label}:`, error);
      }
    }

    // Calculate aggregates
    [3, 4, 5].forEach(stars => {
      const prices = cityData.ratings[stars].monthlyData.map(d => d.price).filter(Boolean);
      if (prices.length > 0) {
        cityData.ratings[stars].avgPrice = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
        cityData.ratings[stars].minPrice = Math.min(...prices);
        cityData.ratings[stars].maxPrice = Math.max(...prices);
        cityData.ratings[stars].trend = prices[prices.length - 1] - prices[0];
      }
    });

    results.push(cityData);
  }

  return results;
}

// =============================================================================
// CACHING LAYER (Important for production!)
// =============================================================================

const cache = new Map();
const CACHE_TTL = 1000 * 60 * 60 * 24; // 24 hours

export async function fetchWithCache(city, checkIn, checkOut, provider = 'serpapi') {
  const cacheKey = `${provider}:${city}:${checkIn}:${checkOut}`;
  const cached = cache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const fetchFn = provider === 'serpapi' ? fetchHotelPricesSerpApi : fetchHotelPricesMakcorps;
  const data = await fetchFn(city, checkIn, checkOut);

  cache.set(cacheKey, { data, timestamp: Date.now() });
  return data;
}

// =============================================================================
// LOCAL STORAGE PERSISTENCE
// =============================================================================

const STORAGE_KEY = 'hotel_price_cache';

export function saveToLocalStorage(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      data,
      timestamp: Date.now()
    }));
  } catch (e) {
    console.warn('Failed to save to localStorage:', e);
  }
}

export function loadFromLocalStorage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;

    const { data, timestamp } = JSON.parse(stored);

    // Check if cache is still valid (24 hours)
    if (Date.now() - timestamp > CACHE_TTL) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return data;
  } catch (e) {
    console.warn('Failed to load from localStorage:', e);
    return null;
  }
}

// =============================================================================
// COST ESTIMATION
// =============================================================================

/**
 * Estimate API costs before running a batch query
 *
 * SerpApi pricing: $50/mo for 5,000 searches, then $0.01/search
 *
 * For 10 cities × 12 months = 120 API calls
 * Cost: ~$1.20 per full refresh (well within free tier for one-time use)
 */
export function estimateCost(numCities, numMonths, provider = 'serpapi') {
  const totalCalls = numCities * numMonths;

  if (provider === 'serpapi') {
    const costPerCall = 0.01;
    return {
      totalCalls,
      estimatedCost: `$${(totalCalls * costPerCall).toFixed(2)}`,
      note: 'Within $50/mo plan: first 5,000 calls included'
    };
  }

  return { totalCalls, estimatedCost: 'Check Makcorps pricing' };
}
