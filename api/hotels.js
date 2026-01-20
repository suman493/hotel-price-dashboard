/**
 * Vercel Serverless Function - Hotel Prices Proxy
 * Proxies requests to SerpApi to avoid CORS issues
 */

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const { city, checkIn, checkOut, adults = '2' } = req.query;

  if (!city) {
    return res.status(400).json({ error: 'City parameter required' });
  }

  const apiKey = process.env.SERPAPI_KEY || process.env.VITE_SERPAPI_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'API key not configured' });
  }

  // Default dates if not provided
  const today = new Date();
  const defaultCheckIn = checkIn || formatDate(today);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const defaultCheckOut = checkOut || formatDate(tomorrow);

  const params = new URLSearchParams({
    engine: 'google_hotels',
    q: `${city} hotels`, // More specific query for hotels
    check_in_date: defaultCheckIn,
    check_out_date: defaultCheckOut,
    adults: adults,
    currency: 'USD',
    gl: 'us',
    hl: 'en',
    sort_by: '3', // Sort by highest rating
    hotel_class: '4,5', // Only 4 and 5 star hotels
    api_key: apiKey
  });

  try {
    const response = await fetch(`https://serpapi.com/search.json?${params}`);
    const data = await response.json();

    if (data.error) {
      return res.status(400).json({ error: data.error });
    }

    // Transform the response
    const transformed = transformResponse(data, city);
    return res.status(200).json(transformed);
  } catch (error) {
    console.error('SerpApi error:', error);
    return res.status(500).json({ error: 'Failed to fetch hotel data' });
  }
}

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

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
      price = Math.round(hotel.total_rate.extracted_lowest / 2);
    }

    if (price && price > 0) {
      // Get the best image - prefer original, fall back to thumbnail
      const primaryImage = hotel.images?.[0]?.original_image || hotel.images?.[0]?.thumbnail;

      // Get booking source info
      const bookingSource = hotel.prices?.[0];

      // Build Google Hotels link for this property
      const googleHotelsLink = `https://www.google.com/travel/search?q=${encodeURIComponent(hotel.name + ' ' + city)}`;

      const hotelData = {
        name: hotel.name,
        price,
        rating: hotel.overall_rating || 0,
        reviews: hotel.reviews || 0,
        amenities: hotel.amenities || [],
        thumbnail: hotel.images?.[0]?.thumbnail,
        originalImage: primaryImage,
        images: hotel.images?.slice(0, 5) || [],
        bookingSource: bookingSource?.source,
        bookingLogo: bookingSource?.logo,
        link: googleHotelsLink,
        type: hotel.type,
        checkInTime: hotel.check_in_time,
        checkOutTime: hotel.check_out_time,
        locationRating: hotel.location_rating,
        nearbyPlaces: hotel.nearby_places?.slice(0, 3),
        essentialInfo: hotel.essential_info
      };

      // Add to specific star bucket if available
      if (stars && byStarRating[stars]) {
        byStarRating[stars].push(hotelData);
      }
      // Always add to "all" bucket for fallback
      byStarRating.all.push(hotelData);
    }
  });

  // Sort by popularity (rating * log(reviews))
  const sortByPopularity = (hotels) => {
    return [...hotels].sort((a, b) => {
      const popA = (a.rating || 0) * Math.log10((a.reviews || 1) + 1);
      const popB = (b.rating || 0) * Math.log10((b.reviews || 1) + 1);
      return popB - popA;
    });
  };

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
        hotels: sortByPopularity(hotels).slice(0, 20)
      };
    } else {
      ratings[stars] = null;
    }
  });

  // Fill in missing ratings using ALL real hotels as fallback (no fake data!)
  const allHotels = sortByPopularity(byStarRating.all);
  const allPrices = allHotels.map(h => h.price);
  const allAvgPrice = allPrices.length > 0 ? Math.round(allPrices.reduce((a, b) => a + b, 0) / allPrices.length) : 150;

  [3, 4, 5].forEach(stars => {
    if (ratings[stars] === null || ratings[stars].hotels.length === 0) {
      const multiplier = stars === 3 ? 0.7 : stars === 4 ? 1.0 : 1.5;
      const estimatedPrice = Math.round(allAvgPrice * multiplier);

      ratings[stars] = {
        avgPrice: estimatedPrice,
        minPrice: allPrices.length > 0 ? Math.min(...allPrices) : Math.round(estimatedPrice * 0.7),
        maxPrice: allPrices.length > 0 ? Math.max(...allPrices) : Math.round(estimatedPrice * 1.3),
        sampleSize: allHotels.length,
        hotels: allHotels.slice(0, 20),
        estimated: true,
        usingAllHotels: true
      };
    }
  });

  return {
    city,
    fetchedAt: new Date().toISOString(),
    ratings,
    totalProperties: properties.length
  };
}
