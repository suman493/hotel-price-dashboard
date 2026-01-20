import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        // Proxy API calls to our local handler during development
        '/api/hotels': {
          target: 'https://serpapi.com',
          changeOrigin: true,
          rewrite: (path) => {
            // Parse the original query params before rewriting
            const url = new URL(path, 'http://localhost');
            const city = url.searchParams.get('city');
            const checkIn = url.searchParams.get('checkIn');
            const checkOut = url.searchParams.get('checkOut');
            const adults = url.searchParams.get('adults') || '2';

            // Build SerpApi query string - filter for hotels only, sort by rating
            const params = new URLSearchParams({
              engine: 'google_hotels',
              q: `${city} hotels`, // More specific query for hotels
              check_in_date: checkIn,
              check_out_date: checkOut,
              adults: adults,
              currency: 'USD',
              gl: 'us',
              hl: 'en',
              sort_by: '3', // Sort by highest rating
              hotel_class: '4,5', // Only 4 and 5 star hotels
              api_key: env.VITE_SERPAPI_KEY
            });

            console.log('Proxying to SerpApi:', { city, checkIn, checkOut });
            return `/search.json?${params.toString()}`;
          },
        },
      },
    },
  }
})
