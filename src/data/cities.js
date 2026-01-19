// City database with metadata for the hotel price comparison tool
// Organized by region for easy browsing

export const cities = [
  // Southwest
  { name: 'Austin', state: 'TX', country: 'USA', region: 'Southwest', airport: 'AUS', lat: 30.2672, lng: -97.7431 },
  { name: 'Phoenix', state: 'AZ', country: 'USA', region: 'Southwest', airport: 'PHX', lat: 33.4484, lng: -112.0740 },
  { name: 'Tucson', state: 'AZ', country: 'USA', region: 'Southwest', airport: 'TUS', lat: 32.2226, lng: -110.9747 },
  { name: 'Albuquerque', state: 'NM', country: 'USA', region: 'Southwest', airport: 'ABQ', lat: 35.0844, lng: -106.6504 },
  { name: 'Santa Fe', state: 'NM', country: 'USA', region: 'Southwest', airport: 'SAF', lat: 35.6870, lng: -105.9378 },
  { name: 'El Paso', state: 'TX', country: 'USA', region: 'Southwest', airport: 'ELP', lat: 31.7619, lng: -106.4850 },

  // Mountain
  { name: 'Denver', state: 'CO', country: 'USA', region: 'Mountain', airport: 'DEN', lat: 39.7392, lng: -104.9903 },
  { name: 'Salt Lake City', state: 'UT', country: 'USA', region: 'Mountain', airport: 'SLC', lat: 40.7608, lng: -111.8910 },
  { name: 'Boise', state: 'ID', country: 'USA', region: 'Mountain', airport: 'BOI', lat: 43.6150, lng: -116.2023 },
  { name: 'Colorado Springs', state: 'CO', country: 'USA', region: 'Mountain', airport: 'COS', lat: 38.8339, lng: -104.8214 },

  // Pacific Northwest
  { name: 'Seattle', state: 'WA', country: 'USA', region: 'Pacific NW', airport: 'SEA', lat: 47.6062, lng: -122.3321 },
  { name: 'Portland', state: 'OR', country: 'USA', region: 'Pacific NW', airport: 'PDX', lat: 45.5152, lng: -122.6784 },

  // West Coast
  { name: 'San Diego', state: 'CA', country: 'USA', region: 'West Coast', airport: 'SAN', lat: 32.7157, lng: -117.1611 },
  { name: 'Los Angeles', state: 'CA', country: 'USA', region: 'West Coast', airport: 'LAX', lat: 34.0522, lng: -118.2437 },
  { name: 'San Francisco', state: 'CA', country: 'USA', region: 'West Coast', airport: 'SFO', lat: 37.7749, lng: -122.4194 },
  { name: 'San Jose', state: 'CA', country: 'USA', region: 'West Coast', airport: 'SJC', lat: 37.3382, lng: -121.8863 },
  { name: 'Sacramento', state: 'CA', country: 'USA', region: 'West Coast', airport: 'SMF', lat: 38.5816, lng: -121.4944 },

  // South
  { name: 'Nashville', state: 'TN', country: 'USA', region: 'South', airport: 'BNA', lat: 36.1627, lng: -86.7816 },
  { name: 'Atlanta', state: 'GA', country: 'USA', region: 'South', airport: 'ATL', lat: 33.7490, lng: -84.3880 },
  { name: 'New Orleans', state: 'LA', country: 'USA', region: 'South', airport: 'MSY', lat: 29.9511, lng: -90.0715 },
  { name: 'Charlotte', state: 'NC', country: 'USA', region: 'South', airport: 'CLT', lat: 35.2271, lng: -80.8431 },
  { name: 'Raleigh', state: 'NC', country: 'USA', region: 'South', airport: 'RDU', lat: 35.7796, lng: -78.6382 },
  { name: 'Dallas', state: 'TX', country: 'USA', region: 'South', airport: 'DFW', lat: 32.7767, lng: -96.7970 },
  { name: 'Houston', state: 'TX', country: 'USA', region: 'South', airport: 'IAH', lat: 29.7604, lng: -95.3698 },
  { name: 'San Antonio', state: 'TX', country: 'USA', region: 'South', airport: 'SAT', lat: 29.4241, lng: -98.4936 },

  // Southeast
  { name: 'Miami', state: 'FL', country: 'USA', region: 'Southeast', airport: 'MIA', lat: 25.7617, lng: -80.1918 },
  { name: 'Tampa', state: 'FL', country: 'USA', region: 'Southeast', airport: 'TPA', lat: 27.9506, lng: -82.4572 },
  { name: 'Orlando', state: 'FL', country: 'USA', region: 'Southeast', airport: 'MCO', lat: 28.5383, lng: -81.3792 },
  { name: 'Jacksonville', state: 'FL', country: 'USA', region: 'Southeast', airport: 'JAX', lat: 30.3322, lng: -81.6557 },
  { name: 'Savannah', state: 'GA', country: 'USA', region: 'Southeast', airport: 'SAV', lat: 32.0809, lng: -81.0912 },
  { name: 'Charleston', state: 'SC', country: 'USA', region: 'Southeast', airport: 'CHS', lat: 32.7765, lng: -79.9311 },

  // Midwest
  { name: 'Chicago', state: 'IL', country: 'USA', region: 'Midwest', airport: 'ORD', lat: 41.8781, lng: -87.6298 },
  { name: 'Minneapolis', state: 'MN', country: 'USA', region: 'Midwest', airport: 'MSP', lat: 44.9778, lng: -93.2650 },
  { name: 'Detroit', state: 'MI', country: 'USA', region: 'Midwest', airport: 'DTW', lat: 42.3314, lng: -83.0458 },
  { name: 'Cleveland', state: 'OH', country: 'USA', region: 'Midwest', airport: 'CLE', lat: 41.4993, lng: -81.6944 },
  { name: 'Columbus', state: 'OH', country: 'USA', region: 'Midwest', airport: 'CMH', lat: 39.9612, lng: -82.9988 },
  { name: 'Indianapolis', state: 'IN', country: 'USA', region: 'Midwest', airport: 'IND', lat: 39.7684, lng: -86.1581 },
  { name: 'Kansas City', state: 'MO', country: 'USA', region: 'Midwest', airport: 'MCI', lat: 39.0997, lng: -94.5786 },
  { name: 'St. Louis', state: 'MO', country: 'USA', region: 'Midwest', airport: 'STL', lat: 38.6270, lng: -90.1994 },
  { name: 'Milwaukee', state: 'WI', country: 'USA', region: 'Midwest', airport: 'MKE', lat: 43.0389, lng: -87.9065 },

  // Northeast
  { name: 'Boston', state: 'MA', country: 'USA', region: 'Northeast', airport: 'BOS', lat: 42.3601, lng: -71.0589 },
  { name: 'New York', state: 'NY', country: 'USA', region: 'Northeast', airport: 'JFK', lat: 40.7128, lng: -74.0060 },
  { name: 'Philadelphia', state: 'PA', country: 'USA', region: 'Northeast', airport: 'PHL', lat: 39.9526, lng: -75.1652 },
  { name: 'Pittsburgh', state: 'PA', country: 'USA', region: 'Northeast', airport: 'PIT', lat: 40.4406, lng: -79.9959 },
  { name: 'Baltimore', state: 'MD', country: 'USA', region: 'Northeast', airport: 'BWI', lat: 39.2904, lng: -76.6122 },
  { name: 'Washington', state: 'DC', country: 'USA', region: 'Northeast', airport: 'DCA', lat: 38.9072, lng: -77.0369 },

  // International - Popular offsite destinations
  { name: 'Cancun', state: null, country: 'Mexico', region: 'International', airport: 'CUN', lat: 21.1619, lng: -86.8515 },
  { name: 'Mexico City', state: null, country: 'Mexico', region: 'International', airport: 'MEX', lat: 19.4326, lng: -99.1332 },
  { name: 'Vancouver', state: 'BC', country: 'Canada', region: 'International', airport: 'YVR', lat: 49.2827, lng: -123.1207 },
  { name: 'Toronto', state: 'ON', country: 'Canada', region: 'International', airport: 'YYZ', lat: 43.6532, lng: -79.3832 },
  { name: 'Montreal', state: 'QC', country: 'Canada', region: 'International', airport: 'YUL', lat: 45.5017, lng: -73.5673 },
];

// Preset collections for quick selection
export const presets = {
  'West Coast Tech Hubs': ['San Francisco', 'Seattle', 'San Jose', 'Los Angeles', 'Portland'],
  'Budget-Friendly': ['Phoenix', 'Austin', 'Denver', 'Nashville', 'Portland'],
  'Beach Destinations': ['San Diego', 'Miami', 'Tampa', 'Cancun', 'Savannah'],
  'Major Metros': ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix'],
  'East Coast': ['Boston', 'New York', 'Philadelphia', 'Washington', 'Miami'],
  'Mountain & Outdoor': ['Denver', 'Salt Lake City', 'Boise', 'Colorado Springs', 'Albuquerque'],
};

// Get unique regions
export const regions = [...new Set(cities.map(c => c.region))];

// Helper to get city by name
export const getCityByName = (name) => cities.find(c => c.name === name);

// Helper to get cities by region
export const getCitiesByRegion = (region) => cities.filter(c => c.region === region);

// Search cities by name or state
export const searchCities = (query) => {
  const q = query.toLowerCase();
  return cities.filter(c =>
    c.name.toLowerCase().includes(q) ||
    (c.state && c.state.toLowerCase().includes(q)) ||
    c.country.toLowerCase().includes(q) ||
    c.region.toLowerCase().includes(q)
  );
};
