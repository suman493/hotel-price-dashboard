import React, { useState, useEffect, useRef } from 'react';
import { X, Send, MapPin, Calendar, Users, DollarSign, ArrowRight, Loader2, ChevronRight, Sparkles, CalendarDays } from 'lucide-react';
import { cities, searchCities } from '../data/cities';

const MONTHS = [
  { id: 'jan', label: 'Jan', full: 'January' },
  { id: 'feb', label: 'Feb', full: 'February' },
  { id: 'mar', label: 'Mar', full: 'March' },
  { id: 'apr', label: 'Apr', full: 'April' },
  { id: 'may', label: 'May', full: 'May' },
  { id: 'jun', label: 'Jun', full: 'June' },
  { id: 'jul', label: 'Jul', full: 'July' },
  { id: 'aug', label: 'Aug', full: 'August' },
  { id: 'sep', label: 'Sep', full: 'September' },
  { id: 'oct', label: 'Oct', full: 'October' },
  { id: 'nov', label: 'Nov', full: 'November' },
  { id: 'dec', label: 'Dec', full: 'December' },
];

// Conversational flow - Marco adapts based on responses
const CONVERSATION_STARTERS = [
  "What's on your mind for this trip?",
  "Tell me about what you're planning.",
  "What kind of experience are you after?",
];

// Quick response chips for common intents
const QUICK_RESPONSES = {
  initial: [
    { id: 'have_city', label: "I know where I want to go", intent: 'specific_city' },
    { id: 'need_help', label: "Help me find the perfect spot", intent: 'discovery' },
    { id: 'compare', label: "Compare a few cities", intent: 'comparison' },
  ],
  dates: [
    { id: 'exact', label: "I have exact dates" },
    { id: 'month', label: "I know the month" },
    { id: 'flexible', label: "I'm flexible" },
  ],
  city_selected: [
    { id: 'dates_set', label: "I have my dates locked in" },
    { id: 'dates_flexible', label: "Still figuring out timing" },
  ],
  vibe: [
    { id: 'work_focused', label: "Productive work sessions" },
    { id: 'team_bonding', label: "Team bonding focus" },
    { id: 'mix', label: "Balance of both" },
  ],
  budget: [
    { id: 'budget', label: "Keep it reasonable", subtext: "Under $150/night" },
    { id: 'mid', label: "Comfortable", subtext: "$150-250/night" },
    { id: 'premium', label: "Go premium", subtext: "$250-400/night" },
    { id: 'luxury', label: "The best", subtext: "$400+/night" },
  ],
  group: [
    { id: 'small', label: "Intimate", subtext: "2-10 people" },
    { id: 'medium', label: "Mid-size", subtext: "11-25 people" },
    { id: 'large', label: "Large group", subtext: "26-50 people" },
    { id: 'xlarge', label: "Full company", subtext: "50+ people" },
  ],
};

// Marco's conversational responses
const MARCO_RESPONSES = {
  greeting: "Hey. I'm Marco—I help teams find the perfect offsite destination.",
  ask_intent: "What brings you here today?",
  specific_city: "Great, you know where you're headed. Which city?",
  discovery: "Love it. Let's figure this out together. First—how many people are we planning for?",
  comparison: "Smart approach. Tell me the cities you're considering and I'll break down the options.",
  city_confirmed: (city) => `${city}—solid choice. When are you thinking?`,
  ask_dates: "When are you looking to go?",
  dates_exact: "Perfect. Select your check-in and check-out dates.",
  dates_month: "Got it. Which month works best?",
  dates_flexible: "No problem, we can work with flexible dates. What's your budget looking like per night?",
  dates_confirmed: (dates) => `${dates}—noted. Now, what's your budget per night?`,
  budget_set: "Got it. One more thing—what's the vibe you're going for?",
  vibe_set: "Perfect. Let me pull together some options for you.",
  thinking: "Finding the best matches...",
  results_intro: "Here's what I'd recommend based on what you've told me:",
  results_intro_with_dates: (city, dates) => `Here are the best hotels in ${city} for ${dates}:`,
  comparison_ready: (cities) => `I've got the breakdown for ${cities.join(', ')}. Let me show you.`,
};

// Premium city recommendations based on criteria
const getRecommendations = (answers) => {
  let candidates = [...cities];

  // Filter by vibe/intent
  if (answers.vibe === 'work_focused') {
    candidates = candidates.filter(c => ['Austin', 'Denver', 'Seattle', 'San Francisco', 'Boston'].includes(c.name));
  } else if (answers.vibe === 'team_bonding') {
    candidates = candidates.filter(c => ['San Diego', 'Miami', 'Nashville', 'Scottsdale', 'Savannah'].includes(c.name));
  }

  if (candidates.length === 0) candidates = [...cities];

  // Budget-based scoring
  const budgetTargets = {
    budget: 130,
    mid: 190,
    premium: 320,
    luxury: 500,
  };

  const target = budgetTargets[answers.budget] || 190;

  return candidates.slice(0, 3).map((city, i) => ({
    rank: i + 1,
    city: city.name,
    state: city.state,
    region: city.region,
    avgPrice: Math.round(target * (0.85 + Math.random() * 0.3)),
    matchScore: 95 - (i * 7),
    highlights: getHighlights(city.name, answers),
  }));
};

const getHighlights = (cityName, answers) => {
  const base = {
    'Austin': ['Live music scene', 'Tech hub energy', 'Great food'],
    'Denver': ['Mountain backdrop', 'Outdoor activities', 'Craft scene'],
    'Nashville': ['Music & culture', 'Southern hospitality', 'Walkable downtown'],
    'San Diego': ['Perfect weather', 'Beach access', 'Laid-back vibe'],
    'Miami': ['Beach & nightlife', 'Art Deco district', 'International flair'],
    'Seattle': ['Coffee culture', 'Nature nearby', 'Tech community'],
    'San Francisco': ['Iconic city', 'Innovation hub', 'Diverse neighborhoods'],
    'Portland': ['Foodie paradise', 'Quirky culture', 'Outdoor access'],
  };
  return base[cityName] || ['Great destination', 'Quality hotels', 'Easy access'];
};

// Message component
const Message = ({ type, children, isTyping }) => (
  <div className={`flex ${type === 'user' ? 'justify-end' : 'justify-start'} mb-4`}>
    <div className={`max-w-[85%] ${type === 'user'
      ? 'bg-white text-gray-900 rounded-2xl rounded-br-sm'
      : 'text-white'
    } ${type === 'marco' ? '' : 'px-4 py-3'}`}>
      {isTyping ? (
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      ) : (
        <span className={type === 'marco' ? 'text-xl font-light leading-relaxed' : ''}>{children}</span>
      )}
    </div>
  </div>
);

// Quick response chip
const ResponseChip = ({ label, subtext, onClick, selected }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2.5 rounded-full border transition-all text-left
      ${selected
        ? 'bg-white text-gray-900 border-white'
        : 'bg-transparent text-white border-white/30 hover:border-white/60 hover:bg-white/5'
      }`}
  >
    <span className="font-medium">{label}</span>
    {subtext && <span className="text-sm opacity-70 ml-2">{subtext}</span>}
  </button>
);

// City search with dark theme
const CitySearch = ({ onSelect }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (query.length >= 2) {
      setResults(searchCities(query).slice(0, 5));
    } else {
      setResults([]);
    }
  }, [query]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setFocused(true)}
        placeholder="Type a city..."
        className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/50 outline-none focus:border-white/40 transition-colors"
      />
      {focused && (results.length > 0 || query.length < 2) && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-gray-900 border border-white/10 rounded-xl overflow-hidden shadow-2xl">
          {results.length > 0 ? (
            results.map(city => (
              <button
                key={city.name}
                onClick={() => onSelect(city)}
                className="w-full px-4 py-3 text-left hover:bg-white/5 flex items-center gap-3 border-b border-white/5 last:border-0"
              >
                <MapPin className="w-4 h-4 text-white/40" />
                <div>
                  <div className="text-white font-medium">{city.name}</div>
                  <div className="text-white/50 text-sm">{city.state}</div>
                </div>
              </button>
            ))
          ) : (
            <>
              <div className="px-4 py-2 text-white/40 text-xs uppercase tracking-wide">Popular</div>
              {cities.slice(0, 4).map(city => (
                <button
                  key={city.name}
                  onClick={() => onSelect(city)}
                  className="w-full px-4 py-3 text-left hover:bg-white/5 flex items-center gap-3 border-b border-white/5 last:border-0"
                >
                  <MapPin className="w-4 h-4 text-white/40" />
                  <div>
                    <div className="text-white font-medium">{city.name}</div>
                    <div className="text-white/50 text-sm">{city.state}</div>
                  </div>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
};

// Month picker component
const MonthPicker = ({ onSelect }) => {
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  return (
    <div className="grid grid-cols-4 gap-2">
      {MONTHS.map((month, i) => {
        const isPast = i < currentMonth;
        const year = isPast ? currentYear + 1 : currentYear;
        return (
          <button
            key={month.id}
            onClick={() => onSelect({ month: month.full, year })}
            className="px-3 py-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl text-white text-center transition-all"
          >
            <div className="font-medium">{month.label}</div>
            <div className="text-xs text-white/40">{year}</div>
          </button>
        );
      })}
    </div>
  );
};

// Date range picker component
const DateRangePicker = ({ onSelect }) => {
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');

  const today = new Date().toISOString().split('T')[0];

  const handleSubmit = () => {
    if (checkIn && checkOut) {
      const checkInDate = new Date(checkIn);
      const checkOutDate = new Date(checkOut);
      const options = { month: 'short', day: 'numeric' };
      const formatted = `${checkInDate.toLocaleDateString('en-US', options)} - ${checkOutDate.toLocaleDateString('en-US', options)}`;
      onSelect({ checkIn, checkOut, formatted });
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-white/50 text-xs mb-1.5 uppercase tracking-wide">Check in</label>
          <input
            type="date"
            value={checkIn}
            min={today}
            onChange={(e) => setCheckIn(e.target.value)}
            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white outline-none focus:border-white/40 [color-scheme:dark]"
          />
        </div>
        <div>
          <label className="block text-white/50 text-xs mb-1.5 uppercase tracking-wide">Check out</label>
          <input
            type="date"
            value={checkOut}
            min={checkIn || today}
            onChange={(e) => setCheckOut(e.target.value)}
            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white outline-none focus:border-white/40 [color-scheme:dark]"
          />
        </div>
      </div>
      {checkIn && checkOut && (
        <button
          onClick={handleSubmit}
          className="w-full py-3 bg-white text-gray-900 rounded-xl font-medium hover:bg-white/90 transition-colors flex items-center justify-center gap-2"
        >
          Confirm dates <ArrowRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

// Recommendation card
const RecommendationCard = ({ rec, onSelect }) => (
  <button
    onClick={() => onSelect(rec)}
    className="w-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-2xl p-5 text-left transition-all group"
  >
    <div className="flex items-start justify-between mb-3">
      <div>
        <div className="flex items-center gap-2">
          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
            ${rec.rank === 1 ? 'bg-white text-gray-900' : 'bg-white/20 text-white'}`}>
            {rec.rank}
          </span>
          <h3 className="text-xl font-medium text-white">{rec.city}</h3>
        </div>
        <p className="text-white/50 text-sm mt-1">{rec.state}</p>
      </div>
      <div className="text-right">
        <div className="text-2xl font-light text-white">${rec.avgPrice}</div>
        <div className="text-white/40 text-xs">avg/night</div>
      </div>
    </div>

    <div className="flex flex-wrap gap-2 mb-4">
      {rec.highlights.map((h, i) => (
        <span key={i} className="px-2.5 py-1 bg-white/10 text-white/70 text-xs rounded-full">
          {h}
        </span>
      ))}
    </div>

    <div className="flex items-center justify-between">
      <span className="text-white/50 text-sm">{rec.matchScore}% match</span>
      <span className="text-white flex items-center gap-1 text-sm font-medium group-hover:gap-2 transition-all">
        View hotels <ArrowRight className="w-4 h-4" />
      </span>
    </div>
  </button>
);

// Free text input
const TextInput = ({ onSend, placeholder }) => {
  const [text, setText] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (text.trim()) {
      onSend(text);
      setText('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder || "Type your response..."}
        className="flex-1 bg-white/10 border border-white/20 rounded-full px-5 py-3 text-white placeholder-white/40 outline-none focus:border-white/40"
      />
      <button
        type="submit"
        disabled={!text.trim()}
        className="w-12 h-12 rounded-full bg-white text-gray-900 flex items-center justify-center hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
      >
        <Send className="w-5 h-5" />
      </button>
    </form>
  );
};

export default function MarcoAgent({ isOpen, onClose, onSelectCity }) {
  const [messages, setMessages] = useState([]);
  const [stage, setStage] = useState('greeting'); // greeting, intent, city_search, dates_type, dates_exact, dates_month, group, budget, vibe, thinking, results
  const [answers, setAnswers] = useState({});
  const [isTyping, setIsTyping] = useState(false);
  const [recommendations, setRecommendations] = useState(null);
  const chatEndRef = useRef(null);

  // Auto-scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Reset on open
  useEffect(() => {
    if (isOpen) {
      setMessages([]);
      setStage('greeting');
      setAnswers({});
      setIsTyping(false);
      setRecommendations(null);

      // Start conversation
      setTimeout(() => {
        setMessages([
          { type: 'marco', text: MARCO_RESPONSES.greeting },
        ]);
        setTimeout(() => {
          setMessages(prev => [...prev, { type: 'marco', text: MARCO_RESPONSES.ask_intent }]);
          setStage('intent');
        }, 800);
      }, 300);
    }
  }, [isOpen]);

  const addMarcoMessage = (text, delay = 600) => {
    setIsTyping(true);
    setTimeout(() => {
      setMessages(prev => [...prev, { type: 'marco', text }]);
      setIsTyping(false);
    }, delay);
  };

  const addUserMessage = (text) => {
    setMessages(prev => [...prev, { type: 'user', text }]);
  };

  const handleIntentSelect = (intent) => {
    const labels = {
      specific_city: "I know where I want to go",
      discovery: "Help me find the perfect spot",
      comparison: "I want to compare cities",
    };
    addUserMessage(labels[intent] || intent);
    setAnswers(prev => ({ ...prev, intent }));

    if (intent === 'specific_city') {
      addMarcoMessage(MARCO_RESPONSES.specific_city);
      setStage('city_search');
    } else if (intent === 'discovery') {
      addMarcoMessage(MARCO_RESPONSES.discovery);
      setStage('group');
    } else if (intent === 'comparison') {
      addMarcoMessage(MARCO_RESPONSES.comparison);
      setStage('city_search');
    }
  };

  const handleCitySelect = (city) => {
    addUserMessage(city.name);
    setAnswers(prev => ({ ...prev, city: city.name }));
    addMarcoMessage(MARCO_RESPONSES.city_confirmed(city.name));
    setStage('dates_type');
  };

  const handleDatesTypeSelect = (type) => {
    const labels = { exact: 'I have exact dates', month: 'I know the month', flexible: "I'm flexible" };
    addUserMessage(labels[type]);
    setAnswers(prev => ({ ...prev, datesType: type }));

    if (type === 'exact') {
      addMarcoMessage(MARCO_RESPONSES.dates_exact);
      setStage('dates_exact');
    } else if (type === 'month') {
      addMarcoMessage(MARCO_RESPONSES.dates_month);
      setStage('dates_month');
    } else {
      addMarcoMessage(MARCO_RESPONSES.dates_flexible);
      setStage('budget');
    }
  };

  const handleExactDatesSelect = (dates) => {
    addUserMessage(dates.formatted);
    setAnswers(prev => ({ ...prev, dates: dates }));
    addMarcoMessage(MARCO_RESPONSES.dates_confirmed(dates.formatted));
    setStage('budget');
  };

  const handleMonthSelect = (monthData) => {
    const display = `${monthData.month} ${monthData.year}`;
    addUserMessage(display);
    setAnswers(prev => ({ ...prev, dates: { month: monthData.month, year: monthData.year, formatted: display } }));
    addMarcoMessage(MARCO_RESPONSES.dates_confirmed(display));
    setStage('budget');
  };

  const handleGroupSelect = (groupId) => {
    const labels = { small: 'Small team (2-10)', medium: 'Mid-size (11-25)', large: 'Large group (26-50)', xlarge: 'Full company (50+)' };
    addUserMessage(labels[groupId]);
    setAnswers(prev => ({ ...prev, group: groupId }));
    addMarcoMessage("Nice. And what's your budget looking like per person, per night?");
    setStage('budget');
  };

  const handleBudgetSelect = (budgetId) => {
    const labels = { budget: 'Keep it reasonable', mid: 'Comfortable', premium: 'Go premium', luxury: 'The best' };
    addUserMessage(labels[budgetId]);
    setAnswers(prev => ({ ...prev, budget: budgetId }));
    addMarcoMessage(MARCO_RESPONSES.budget_set);
    setStage('vibe');
  };

  const handleVibeSelect = (vibeId) => {
    const labels = { work_focused: 'Productive work sessions', team_bonding: 'Team bonding focus', mix: 'Balance of both' };
    addUserMessage(labels[vibeId]);
    const newAnswers = { ...answers, vibe: vibeId };
    setAnswers(newAnswers);

    addMarcoMessage(MARCO_RESPONSES.vibe_set);
    setStage('thinking');

    // Generate recommendations
    setTimeout(() => {
      const recs = getRecommendations(newAnswers);
      setRecommendations(recs);
      addMarcoMessage(MARCO_RESPONSES.results_intro, 400);
      setStage('results');
    }, 1500);
  };

  const handleSelectRecommendation = (rec) => {
    onSelectCity(rec.city);
    onClose();
  };

  const handleFreeText = (text) => {
    addUserMessage(text);

    // Simple intent detection from free text
    const lower = text.toLowerCase();
    if (lower.includes('austin') || lower.includes('denver') || lower.includes('miami') || lower.includes('nashville')) {
      const cityName = cities.find(c => lower.includes(c.name.toLowerCase()))?.name;
      if (cityName) {
        setAnswers(prev => ({ ...prev, city: cityName }));
        addMarcoMessage(MARCO_RESPONSES.city_confirmed(cityName));
        setStage('budget');
        return;
      }
    }

    // Default response
    addMarcoMessage("Got it. Let me help narrow things down. How many people are we planning for?");
    setStage('group');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-lg h-[85vh] max-h-[700px] bg-gray-950 rounded-3xl overflow-hidden flex flex-col shadow-2xl border border-white/10">
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-gray-900" />
            </div>
            <div>
              <h2 className="text-white font-medium">Marco</h2>
              <p className="text-white/50 text-sm">Travel concierge</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5 text-white/60" />
          </button>
        </div>

        {/* Chat area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-2">
          {messages.map((msg, i) => (
            <Message key={i} type={msg.type}>{msg.text}</Message>
          ))}

          {isTyping && <Message type="marco" isTyping />}

          {/* Quick responses based on stage */}
          {stage === 'intent' && !isTyping && (
            <div className="flex flex-wrap gap-2 mt-4">
              {QUICK_RESPONSES.initial.map(r => (
                <ResponseChip
                  key={r.id}
                  label={r.label}
                  onClick={() => handleIntentSelect(r.intent)}
                />
              ))}
            </div>
          )}

          {stage === 'city_search' && !isTyping && (
            <div className="mt-4">
              <CitySearch onSelect={handleCitySelect} />
            </div>
          )}

          {stage === 'dates_type' && !isTyping && (
            <div className="flex flex-wrap gap-2 mt-4">
              {QUICK_RESPONSES.dates.map(r => (
                <ResponseChip
                  key={r.id}
                  label={r.label}
                  onClick={() => handleDatesTypeSelect(r.id)}
                />
              ))}
            </div>
          )}

          {stage === 'dates_exact' && !isTyping && (
            <div className="mt-4">
              <DateRangePicker onSelect={handleExactDatesSelect} />
            </div>
          )}

          {stage === 'dates_month' && !isTyping && (
            <div className="mt-4">
              <MonthPicker onSelect={handleMonthSelect} />
            </div>
          )}

          {stage === 'group' && !isTyping && (
            <div className="flex flex-wrap gap-2 mt-4">
              {QUICK_RESPONSES.group.map(r => (
                <ResponseChip
                  key={r.id}
                  label={r.label}
                  subtext={r.subtext}
                  onClick={() => handleGroupSelect(r.id)}
                />
              ))}
            </div>
          )}

          {stage === 'budget' && !isTyping && (
            <div className="flex flex-wrap gap-2 mt-4">
              {QUICK_RESPONSES.budget.map(r => (
                <ResponseChip
                  key={r.id}
                  label={r.label}
                  subtext={r.subtext}
                  onClick={() => handleBudgetSelect(r.id)}
                />
              ))}
            </div>
          )}

          {stage === 'vibe' && !isTyping && (
            <div className="flex flex-wrap gap-2 mt-4">
              {QUICK_RESPONSES.vibe.map(r => (
                <ResponseChip
                  key={r.id}
                  label={r.label}
                  onClick={() => handleVibeSelect(r.id)}
                />
              ))}
            </div>
          )}

          {stage === 'thinking' && (
            <div className="flex items-center gap-3 mt-4 text-white/50">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>{MARCO_RESPONSES.thinking}</span>
            </div>
          )}

          {stage === 'results' && recommendations && (
            <div className="space-y-3 mt-4">
              {recommendations.map(rec => (
                <RecommendationCard
                  key={rec.city}
                  rec={rec}
                  onSelect={handleSelectRecommendation}
                />
              ))}
              <button
                onClick={() => {
                  setStage('intent');
                  setAnswers({});
                  setRecommendations(null);
                  addMarcoMessage("No problem. What else can I help you with?");
                }}
                className="w-full text-center text-white/50 hover:text-white/70 py-2 text-sm transition-colors"
              >
                Start over with different criteria
              </button>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input area - always show text input for conversational feel */}
        {stage !== 'results' && stage !== 'thinking' && (
          <div className="p-4 border-t border-white/10">
            <TextInput
              onSend={handleFreeText}
              placeholder={
                stage === 'city_search' ? "Or type any city..." :
                stage === 'intent' ? "Or tell me what you're thinking..." :
                "Type your response..."
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}
