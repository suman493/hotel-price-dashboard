# Hotel Price Comparison Dashboard

A React-based tool for comparing hotel prices across cities to help plan team offsites. Features interactive visualizations, dynamic city selection, and hotel drill-down views.

## Features

- **Grid View** - Compare prices across cities and star ratings (3★/4★/5★)
- **Heatmap View** - Visual months × cities heatmap for spotting deals
- **Price Trends** - Line chart comparing price trends across selected cities
- **City Selector** - Search and select from 50+ US cities with preset collections
- **Hotel Drill-Down** - View individual hotels with amenities, ratings, and value scores
- **Color Coding** - Instantly identify best deals and premium pricing
- **Responsive Design** - Works on desktop and mobile

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Environment Variables

Create a `.env` file based on `.env.example`:

```env
# Hotel API (choose one)
VITE_SERPAPI_KEY=your_key_here
VITE_MAKCORPS_KEY=your_key_here

# AI Recommendations (optional)
VITE_ANTHROPIC_API_KEY=your_key_here
```

### API Options

| Provider | Pricing | Best For |
|----------|---------|----------|
| [SerpApi](https://serpapi.com) | $50/mo for 5,000 searches | Production apps |
| [Makcorps](https://www.makcorps.com) | 30-day free trial | Testing & prototyping |

## Tech Stack

- **React** - UI framework
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Recharts** - Charts and visualizations
- **Lucide React** - Icons

## Project Structure

```
src/
├── components/
│   ├── HotelPriceDashboard.jsx   # Main dashboard
│   ├── PriceHeatmap.jsx          # Heatmap visualization
│   ├── CitySelector.jsx          # City search & selection
│   └── HotelDetailModal.jsx      # Hotel drill-down view
├── services/
│   └── hotelApi.js               # API integration
├── data/
│   └── cities.js                 # City database
├── App.jsx
└── main.jsx
```

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project in [Vercel](https://vercel.com)
3. Add environment variables in Vercel dashboard
4. Deploy!

### Netlify

1. Push to GitHub
2. Import project in [Netlify](https://netlify.com)
3. Set build command: `npm run build`
4. Set publish directory: `dist`
5. Add environment variables
6. Deploy!

## Roadmap

- [x] Grid view with price comparison
- [x] Heatmap visualization
- [x] Dynamic city selector
- [x] Hotel drill-down modal
- [ ] Real API integration
- [ ] AI-powered recommendations
- [ ] Price alerts
- [ ] Export to PDF/PNG

## License

MIT
