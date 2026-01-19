import React, { useMemo, useState } from 'react';
import { Tooltip } from 'recharts';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Color scale from green (cheap) to yellow (mid) to red (expensive)
const getHeatmapColor = (price, min, max) => {
  const range = max - min;
  const normalized = (price - min) / range; // 0 to 1

  if (normalized < 0.25) {
    // Green zone
    return `rgb(${Math.round(34 + normalized * 4 * 100)}, ${Math.round(197 - normalized * 4 * 30)}, ${Math.round(94 - normalized * 4 * 30)})`;
  } else if (normalized < 0.5) {
    // Green to yellow
    const t = (normalized - 0.25) * 4;
    return `rgb(${Math.round(134 + t * 111)}, ${Math.round(167 + t * 37)}, ${Math.round(64 - t * 44)})`;
  } else if (normalized < 0.75) {
    // Yellow to orange
    const t = (normalized - 0.5) * 4;
    return `rgb(${Math.round(245 + t * 4)}, ${Math.round(204 - t * 70)}, ${Math.round(20 - t * 20)})`;
  } else {
    // Orange to red
    const t = (normalized - 0.75) * 4;
    return `rgb(${Math.round(249 - t * 20)}, ${Math.round(134 - t * 70)}, ${Math.round(0 + t * 70)})`;
  }
};

const HeatmapCell = ({ price, min, max, city, month, isLowest, isHighest, onClick }) => {
  const [isHovered, setIsHovered] = useState(false);
  const bgColor = getHeatmapColor(price, min, max);

  return (
    <td
      className="relative cursor-pointer transition-transform"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
    >
      <div
        className={`h-12 flex items-center justify-center text-sm font-medium transition-all
          ${isHovered ? 'scale-110 z-10 shadow-lg' : ''}
          ${isLowest ? 'ring-2 ring-green-500 ring-inset' : ''}
          ${isHighest ? 'ring-2 ring-red-500 ring-inset' : ''}`}
        style={{ backgroundColor: bgColor }}
      >
        <span className={`${price > (min + max) / 2 ? 'text-white' : 'text-gray-900'}`}>
          ${price}
        </span>

        {/* Best deal indicator */}
        {isLowest && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
            <span className="text-white text-[10px] font-bold">!</span>
          </span>
        )}
      </div>

      {/* Tooltip */}
      {isHovered && (
        <div className="absolute z-20 bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg whitespace-nowrap shadow-xl">
          <div className="font-semibold">{city} - {month}</div>
          <div className="text-gray-300">${price}/night</div>
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-gray-900"></div>
        </div>
      )}
    </td>
  );
};

export default function PriceHeatmap({ data, selectedRating, selectedCities }) {
  const [hoveredRow, setHoveredRow] = useState(null);

  // Filter data by selected cities (if any selected, otherwise show all)
  const filteredData = useMemo(() => {
    if (selectedCities.length === 0) return data;
    return data.filter(d => selectedCities.includes(d.city));
  }, [data, selectedCities]);

  // Calculate global min/max for color scale
  const { globalMin, globalMax, cellStats } = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    const stats = {};

    filteredData.forEach(cityData => {
      stats[cityData.city] = { lowest: Infinity, lowestMonth: null, highest: -Infinity, highestMonth: null };

      cityData.ratings[selectedRating].monthlyData.forEach(monthData => {
        const price = monthData.price;
        if (price < min) min = price;
        if (price > max) max = price;

        if (price < stats[cityData.city].lowest) {
          stats[cityData.city].lowest = price;
          stats[cityData.city].lowestMonth = monthData.month;
        }
        if (price > stats[cityData.city].highest) {
          stats[cityData.city].highest = price;
          stats[cityData.city].highestMonth = monthData.month;
        }
      });
    });

    return { globalMin: min, globalMax: max, cellStats: stats };
  }, [filteredData, selectedRating]);

  // Find the absolute best deal across all cities/months
  const bestDeal = useMemo(() => {
    let best = { price: Infinity, city: null, month: null };

    filteredData.forEach(cityData => {
      cityData.ratings[selectedRating].monthlyData.forEach(monthData => {
        if (monthData.price < best.price) {
          best = { price: monthData.price, city: cityData.city, month: monthData.month };
        }
      });
    });

    return best;
  }, [filteredData, selectedRating]);

  // Sort cities by average price
  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) =>
      a.ratings[selectedRating].avgPrice - b.ratings[selectedRating].avgPrice
    );
  }, [filteredData, selectedRating]);

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">
          Price Heatmap - {selectedRating}★ Hotels
        </h3>
        <p className="text-sm text-gray-500 mt-1">
          Green = cheapest, Red = most expensive. Cities sorted by average price.
        </p>
      </div>

      {/* Best Deal Banner */}
      <div className="px-4 py-2 bg-green-50 border-b border-green-100 flex items-center gap-2">
        <span className="text-green-800 font-medium text-sm">Best Deal:</span>
        <span className="text-green-700 text-sm">
          {bestDeal.city} in {bestDeal.month} at ${bestDeal.price}/night
        </span>
      </div>

      {/* Legend */}
      <div className="px-4 py-2 border-b border-gray-100 flex items-center gap-4">
        <span className="text-xs text-gray-500">Price Scale:</span>
        <div className="flex items-center gap-1">
          <span className="text-xs text-gray-600">${globalMin}</span>
          <div className="w-32 h-3 rounded-full overflow-hidden flex">
            {[0, 0.25, 0.5, 0.75, 1].map((n, i) => (
              <div
                key={i}
                className="flex-1 h-full"
                style={{ backgroundColor: getHeatmapColor(globalMin + (globalMax - globalMin) * n, globalMin, globalMax) }}
              />
            ))}
          </div>
          <span className="text-xs text-gray-600">${globalMax}</span>
        </div>
        <div className="flex items-center gap-3 ml-4">
          <span className="flex items-center gap-1 text-xs">
            <span className="w-4 h-4 border-2 border-green-500 rounded"></span>
            City's lowest
          </span>
          <span className="flex items-center gap-1 text-xs">
            <span className="w-4 h-4 border-2 border-red-500 rounded"></span>
            City's highest
          </span>
        </div>
      </div>

      {/* Heatmap Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-700 sticky left-0 bg-gray-50 z-10">
                City
              </th>
              <th className="px-2 py-2 text-center text-xs font-medium text-gray-500 w-16">
                Avg
              </th>
              {months.map(month => (
                <th key={month} className="px-1 py-2 text-center text-xs font-medium text-gray-500 w-16">
                  {month}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedData.map((cityData, rowIndex) => (
              <tr
                key={cityData.city}
                className={`border-t border-gray-100 ${hoveredRow === rowIndex ? 'bg-blue-50' : ''}`}
                onMouseEnter={() => setHoveredRow(rowIndex)}
                onMouseLeave={() => setHoveredRow(null)}
              >
                <td className="px-4 py-2 text-sm font-medium text-gray-900 sticky left-0 bg-white z-10">
                  <div className="flex items-center gap-2">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold
                      ${rowIndex === 0 ? 'bg-yellow-400 text-yellow-900' :
                        rowIndex === 1 ? 'bg-gray-300 text-gray-700' :
                        rowIndex === 2 ? 'bg-amber-600 text-white' :
                        'bg-gray-100 text-gray-500'}`}>
                      {rowIndex + 1}
                    </span>
                    <span>{cityData.city}</span>
                  </div>
                </td>
                <td className="px-2 py-2 text-center">
                  <span className="text-sm font-semibold text-gray-700">
                    ${cityData.ratings[selectedRating].avgPrice}
                  </span>
                </td>
                {cityData.ratings[selectedRating].monthlyData.map(monthData => (
                  <HeatmapCell
                    key={`${cityData.city}-${monthData.month}`}
                    price={monthData.price}
                    min={globalMin}
                    max={globalMax}
                    city={cityData.city}
                    month={monthData.month}
                    isLowest={monthData.price === cellStats[cityData.city].lowest}
                    isHighest={monthData.price === cellStats[cityData.city].highest}
                    onClick={() => {
                      // Could trigger a detail view here
                    }}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Summary */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 grid grid-cols-3 gap-4 text-center">
        <div>
          <div className="text-lg font-bold text-gray-900">${globalMin}</div>
          <div className="text-xs text-gray-500">Lowest Price</div>
        </div>
        <div>
          <div className="text-lg font-bold text-gray-900">
            ${Math.round((globalMin + globalMax) / 2)}
          </div>
          <div className="text-xs text-gray-500">Average</div>
        </div>
        <div>
          <div className="text-lg font-bold text-gray-900">${globalMax}</div>
          <div className="text-xs text-gray-500">Highest Price</div>
        </div>
      </div>
    </div>
  );
}
