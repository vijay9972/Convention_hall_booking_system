import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import {
  Search, MapPin, Users, DollarSign, Filter, Sparkles,
  ArrowRight, Star, ShieldCheck, CheckCircle2, Calendar,
  Building2, SlidersHorizontal, ChevronRight, Award,
  Clock, Zap, Check, ChevronDown, RefreshCw, Eye
} from 'lucide-react';

import FloatingElements from '../components/FloatingElements';
import SpatialVenueTour from '../components/SpatialVenueTour';
import VenueTransformSlider from '../components/VenueTransformSlider';
import VibeMatchmaker from '../components/VibeMatchmaker';
import InteractiveTiltCard from '../components/InteractiveTiltCard';

const POPULAR_LOCATIONS = ['All Cities', 'New York', 'Chicago', 'San Francisco', 'Los Angeles', 'Dallas', 'Miami'];

const EVENT_CATEGORIES = [
  { id: 'all', label: 'All Spaces', icon: Building2 },
  { id: 'wedding', label: 'Grand Weddings', icon: Sparkles },
  { id: 'corporate', label: 'Corporate Conferences', icon: Award },
  { id: 'banquet', label: 'Banquets & Galas', icon: Users },
  { id: 'rooftop', label: 'Rooftops & Terraces', icon: Star },
];

const FAQS = [
  {
    question: 'How does the conflict-free reservation engine prevent double-booking?',
    answer: 'Our booking microservice executes strict mathematical interval overlap validation (newStart < existingEnd && newEnd > existingStart) within database transactions. A slot is locked the moment confirmation is submitted, ensuring zero accidental double-reservations.'
  },
  {
    question: 'Are there hidden cleaning, staging, or platform surcharges?',
    answer: 'No. All hall prices are strictly all-inclusive per hour. What you see during booking calculation is exactly what is reserved, with zero unexpected cleaning, service, or administrative fees added at checkout.'
  },
  {
    question: 'Can I inspect real-time slot availability for specific dates?',
    answer: 'Yes! When you click into any convention hall, our Real-Time Availability Inspector displays booked time windows alongside open hours for any chosen date in the calendar.'
  },
  {
    question: 'What is the cancellation policy for scheduled reservations?',
    answer: 'Reservations can be managed and cancelled directly from your "My Reservations" customer portal prior to the event date without hassle.'
  }
];

const HomePage = () => {
  const [halls, setHalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters state
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [minCapacity, setMinCapacity] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeVibeId, setActiveVibeId] = useState('all');

  // Sorting
  const [sortBy, setSortBy] = useState('recommended');

  // Interactive Calculator state
  const [calcGuests, setCalcGuests] = useState(300);
  const [calcHours, setCalcHours] = useState(5);

  // FAQ open state
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  const fetchHalls = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (location.trim() && location !== 'All Cities') params.location = location.trim();
      if (minCapacity) params.minCapacity = minCapacity;
      if (maxPrice) params.maxPrice = maxPrice;

      const response = await api.get('/halls', { params });
      setHalls(response.data || []);
    } catch (err) {
      console.error(err);
      setError('Unable to connect to Venue Catalog service. Please ensure API Gateway (:8080) and Hall Service (:8082) are running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHalls();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchHalls();
  };

  const handleResetFilters = () => {
    setSearch('');
    setLocation('');
    setMinCapacity('');
    setMaxPrice('');
    setActiveCategory('all');
    setActiveVibeId('all');
    setSortBy('recommended');

    api.get('/halls')
      .then(res => setHalls(res.data || []))
      .catch(console.error);
  };

  const handleSelectVibe = (vibe) => {
    setActiveVibeId(vibe.id);
    if (vibe.keyword) {
      setSearch(vibe.keyword);
      const params = {};
      params.search = vibe.keyword;
      if (location.trim() && location !== 'All Cities') params.location = location.trim();
      if (minCapacity) params.minCapacity = minCapacity;
      if (maxPrice) params.maxPrice = maxPrice;
      api.get('/halls', { params }).then(res => setHalls(res.data || [])).catch(console.error);

      // Smooth scroll to catalog
      const catalogEl = document.getElementById('venues-catalog');
      if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      handleResetFilters();
    }
  };

  // Filtered & Sorted halls
  const displayedHalls = useMemo(() => {
    let list = [...halls];

    // Category filter simulation based on name or description
    if (activeCategory !== 'all') {
      list = list.filter((h) => {
        const text = `${h.name} ${h.description} ${h.amenities}`.toLowerCase();
        if (activeCategory === 'wedding') return text.includes('ballroom') || text.includes('palace') || text.includes('wedding') || text.includes('majestic');
        if (activeCategory === 'corporate') return text.includes('auditorium') || text.includes('conference') || text.includes('sapphire');
        if (activeCategory === 'banquet') return text.includes('banquet') || text.includes('dining') || text.includes('reception');
        if (activeCategory === 'rooftop') return text.includes('rooftop') || text.includes('terrace') || text.includes('atrium') || text.includes('glasshouse');
        return true;
      });
    }

    // Sort
    if (sortBy === 'price-low') {
      list.sort((a, b) => a.pricePerHour - b.pricePerHour);
    } else if (sortBy === 'price-high') {
      list.sort((a, b) => b.pricePerHour - a.pricePerHour);
    } else if (sortBy === 'capacity') {
      list.sort((a, b) => b.capacity - a.capacity);
    }

    return list;
  }, [halls, activeCategory, sortBy]);

  // Estimated budget calculation
  const avgHourlyRate = useMemo(() => {
    if (!halls.length) return 180;
    const sum = halls.reduce((acc, h) => acc + (h.pricePerHour || 0), 0);
    return Math.round(sum / halls.length);
  }, [halls]);

  const estimatedBudget = calcHours * avgHourlyRate;

  return (
    <div className="flex-1 pb-20 selection:bg-emerald-500 selection:text-white">
      {/* CINEMATIC HERO SECTION WITH FLOATING PARTICLES */}
      <section className="relative bg-[#090d16] text-white pt-16 pb-28 md:pt-24 md:pb-36 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Floating golden/champagne particles (Inspired by Image 2 - Apotheke botanical floating petals) */}
        <FloatingElements />

        {/* Ambient Gradient Blobs */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-gradient-to-tr from-emerald-950/40 via-teal-900/30 to-slate-900/0 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -top-24 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-10 w-80 h-80 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center relative z-10 space-y-6">
          {/* Top Announcement Badge */}
          <div className="inline-flex items-center space-x-2 bg-emerald-950/80 text-emerald-300 border border-emerald-500/30 px-4 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md shadow-lg shadow-emerald-950/50 animate-float">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>The Premier Microservices Venue Network</span>
            <span className="text-emerald-500 font-bold">&bull;</span>
            <span className="text-emerald-200">Zero Double-Booking Guarantee</span>
          </div>

          {/* Main Title */}
          <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1] text-white">
            Reserve Extraordinary Venues for{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-200">
              Unforgettable
            </span>{' '}
            Occasions
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-xl text-slate-300 max-w-2xl mx-auto font-light leading-relaxed">
            Curated convention halls, majestic ballrooms, and conference auditoriums. Powered by Spring Cloud microservices with real-time schedule conflict prevention.
          </p>

          {/* Key Value Stat Counters */}
          <div className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto text-left">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-3.5">
              <div className="text-xl sm:text-2xl font-bold text-white font-serif">50+</div>
              <div className="text-xs text-slate-400">Curated Spaces</div>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-3.5">
              <div className="text-xl sm:text-2xl font-bold text-emerald-400 font-serif">100%</div>
              <div className="text-xs text-slate-400">Conflict-Free Engine</div>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-3.5">
              <div className="text-xl sm:text-2xl font-bold text-amber-300 font-serif">4.98 ★</div>
              <div className="text-xs text-slate-400">Client Rating</div>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-3.5">
              <div className="text-xl sm:text-2xl font-bold text-white font-serif">Instant</div>
              <div className="text-xs text-slate-400">Slot Availability</div>
            </div>
          </div>
        </div>
      </section>

      {/* FLOATING SMART SEARCH WIDGET */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 sm:-mt-20 relative z-20">
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/90 p-4 sm:p-6 backdrop-blur-xl">
          <form onSubmit={handleSearchSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              {/* Venue Search */}
              <div className="md:col-span-4 bg-slate-50 border border-slate-200 rounded-2xl p-3 hover:border-emerald-500 transition-colors">
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">
                  Venue Name / Keyword
                </label>
                <div className="flex items-center">
                  <Search className="w-4 h-4 text-emerald-600 mr-2 shrink-0" />
                  <input
                    type="text"
                    placeholder="e.g. Grand Ballroom, Atrium..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-slate-900 focus:outline-none placeholder:text-slate-400 placeholder:font-normal"
                  />
                </div>
              </div>

              {/* City / Location */}
              <div className="md:col-span-3 bg-slate-50 border border-slate-200 rounded-2xl p-3 hover:border-emerald-500 transition-colors">
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">
                  Location / City
                </label>
                <div className="flex items-center">
                  <MapPin className="w-4 h-4 text-emerald-600 mr-2 shrink-0" />
                  <input
                    type="text"
                    placeholder="Any location or city..."
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold text-slate-900 focus:outline-none placeholder:text-slate-400 placeholder:font-normal"
                  />
                </div>
              </div>

              {/* Capacity Selector */}
              <div className="md:col-span-2 bg-slate-50 border border-slate-200 rounded-2xl p-3 hover:border-emerald-500 transition-colors">
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">
                  Min Capacity
                </label>
                <div className="flex items-center">
                  <Users className="w-4 h-4 text-emerald-600 mr-1.5 shrink-0" />
                  <select
                    value={minCapacity}
                    onChange={(e) => setMinCapacity(e.target.value)}
                    className="w-full bg-transparent text-xs font-semibold text-slate-900 focus:outline-none"
                  >
                    <option value="">Any Size</option>
                    <option value="200">200+ Guests</option>
                    <option value="400">400+ Guests</option>
                    <option value="600">600+ Guests</option>
                    <option value="1000">1000+ Guests</option>
                  </select>
                </div>
              </div>

              {/* Max Hourly Rate */}
              <div className="md:col-span-3 flex flex-col justify-between">
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 hover:border-emerald-500 transition-colors mb-2">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">
                    Budget / Rate
                  </label>
                  <div className="flex items-center">
                    <DollarSign className="w-4 h-4 text-emerald-600 mr-1.5 shrink-0" />
                    <select
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      className="w-full bg-transparent text-xs font-semibold text-slate-900 focus:outline-none"
                    >
                      <option value="">Any Hourly Rate</option>
                      <option value="150">Up to $150 / hr</option>
                      <option value="250">Up to $250 / hr</option>
                      <option value="350">Up to $350 / hr</option>
                      <option value="500">Up to $500 / hr</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-semibold py-3 px-6 rounded-2xl transition-all shadow-lg shadow-emerald-700/25 flex items-center justify-center space-x-2 transform hover:-translate-y-0.5"
                >
                  <Search className="w-4 h-4" />
                  <span>Discover Venues</span>
                </button>
              </div>
            </div>

            {/* Popular City Quick Filter Chips */}
            <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-semibold text-[11px] uppercase tracking-wider">
                Trending Cities:
              </span>
              {POPULAR_LOCATIONS.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => {
                    const locVal = city === 'All Cities' ? '' : city;
                    setLocation(locVal);
                    const params = {};
                    if (search.trim()) params.search = search.trim();
                    if (locVal) params.location = locVal;
                    if (minCapacity) params.minCapacity = minCapacity;
                    if (maxPrice) params.maxPrice = maxPrice;
                    api.get('/halls', { params }).then(res => setHalls(res.data || [])).catch(console.error);
                  }}
                  className={`px-3 py-1 rounded-full border transition text-xs font-medium ${
                    (city === 'All Cities' && !location) || location === city
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300 font-semibold'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          </form>
        </div>
      </div>

      {/* EVENT VIBE MATCHMAKER (Fun Mood Selector) */}
      <VibeMatchmaker activeVibeId={activeVibeId} onSelectVibe={handleSelectVibe} />

      {/* SPATIAL VENUE EXPLORER (Inspired by Image 1 - Vantara Interactive Map) */}
      <SpatialVenueTour />

      {/* VENUE TRANSFORMATION SLIDER (Inspired by Image 2 & 3 - Apotheke & Lando Norris Reveals) */}
      <VenueTransformSlider />

      {/* MAIN CATALOG SECTION */}
      <main id="venues-catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-24">
        {/* Category Filter Tabs */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-4 border-b border-slate-200 mb-8 scrollbar-none">
          {EVENT_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center space-x-2 px-5 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-md'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-emerald-400' : 'text-slate-400'}`} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Refine & Sort Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <span className="font-serif font-bold text-lg text-slate-900">
              {displayedHalls.length}
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Verified Convention Spaces Available
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Sorting Dropdown */}
            <div className="flex items-center space-x-1.5 text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600" />
              <span className="font-medium text-slate-400">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent font-semibold text-slate-800 focus:outline-none"
              >
                <option value="recommended">Curated / Default</option>
                <option value="price-low">Price: Lowest First</option>
                <option value="price-high">Price: Highest First</option>
                <option value="capacity">Capacity: Largest First</option>
              </select>
            </div>

            {/* Reset Filter Button */}
            {(search || location || minCapacity || maxPrice || activeCategory !== 'all' || activeVibeId !== 'all') && (
              <button
                onClick={handleResetFilters}
                className="inline-flex items-center space-x-1 text-xs text-rose-600 hover:text-rose-700 font-semibold bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-xl transition"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reset All Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Error notification */}
        {error && (
          <div className="p-5 mb-8 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start space-x-3">
            <div className="w-2 h-2 rounded-full bg-rose-500 mt-2 shrink-0 animate-ping" />
            <div>
              <p className="font-bold">Catalog Connection Alert</p>
              <p className="text-xs text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* LISTING CARDS GRID WITH 3D PERSPECTIVE TILT */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm animate-pulse">
                <div className="h-60 bg-slate-200 relative overflow-hidden">
                  <div className="absolute inset-0 shimmer-bg animate-shimmer" />
                </div>
                <div className="p-6 space-y-4">
                  <div className="h-5 bg-slate-200 rounded-md w-3/4" />
                  <div className="h-4 bg-slate-200 rounded-md w-1/2" />
                  <div className="h-12 bg-slate-100 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : displayedHalls.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4 text-slate-400">
              <Building2 className="w-8 h-8" />
            </div>
            <h3 className="font-serif text-2xl font-bold text-slate-800">No Convention Halls Found</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mt-2">
              We couldn't find venues matching your exact parameters. Try widening your price filter or reducing capacity thresholds.
            </p>
            <button
              onClick={handleResetFilters}
              className="mt-6 inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-md transition"
            >
              <span>Reset Criteria</span>
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {displayedHalls.map((hall) => (
              <InteractiveTiltCard key={hall.id}>
                <article className="bg-white rounded-3xl overflow-hidden border border-slate-200/90 shadow-sm hover:shadow-2xl hover:border-emerald-500/40 transition-all duration-300 flex flex-col h-full group">
                  {/* Hero Photo with Badges */}
                  <div className="relative h-64 overflow-hidden bg-slate-900">
                    <img
                      src={hall.imageUrl || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80'}
                      alt={hall.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                      loading="lazy"
                      onError={(e) => {
                        e.target.src = 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent opacity-80" />

                    {/* Top Badges */}
                    <div className="absolute top-4 left-4 flex items-center space-x-2">
                      <span className="bg-slate-900/80 backdrop-blur-md text-amber-300 text-[11px] font-semibold px-3 py-1 rounded-full border border-amber-400/30 flex items-center space-x-1 shadow-md">
                        <Star className="w-3 h-3 fill-amber-300" />
                        <span>4.96</span>
                      </span>
                      {hall.status === 'INACTIVE' ? (
                        <span className="bg-rose-600 text-white text-[10px] uppercase font-bold px-2 py-0.5 rounded-full">
                          Maintenance
                        </span>
                      ) : (
                        <span className="bg-emerald-600/90 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center space-x-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Verified Space</span>
                        </span>
                      )}
                    </div>

                    {/* Price Tag Overlay */}
                    <div className="absolute bottom-4 right-4 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-2xl shadow-xl text-slate-900">
                      <span className="font-serif text-lg font-bold text-emerald-800">
                        ${hall.pricePerHour}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium"> / hr</span>
                    </div>

                    {/* Location Chip on Image */}
                    <div className="absolute bottom-4 left-4 flex items-center text-xs text-white/90 drop-shadow-md space-x-1 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate max-w-[200px]">{hall.location}</span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <Link to={`/halls/${hall.id}`}>
                        <h3 className="font-serif text-xl font-bold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                          {hall.name}
                        </h3>
                      </Link>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed font-light">
                        {hall.description}
                      </p>
                    </div>

                    {/* Specs & Amenities */}
                    <div className="space-y-3 pt-3 border-t border-slate-100">
                      <div className="flex items-center justify-between text-xs text-slate-600">
                        <span className="flex items-center font-medium">
                          <Users className="w-4 h-4 text-emerald-600 mr-1.5" />
                          Up to <strong className="ml-1 text-slate-900 font-bold">{hall.capacity}</strong> guests
                        </span>
                        <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full">
                          Instant Booking
                        </span>
                      </div>

                      {hall.amenities && (
                        <div className="flex flex-wrap gap-1.5">
                          {hall.amenities.split(',').slice(0, 3).map((amenity, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] bg-slate-100 text-slate-600 font-medium px-2 py-0.5 rounded-md"
                            >
                              {amenity.trim()}
                            </span>
                          ))}
                          {hall.amenities.split(',').length > 3 && (
                            <span className="text-[10px] text-slate-400 px-1 py-0.5 font-medium">
                              +{hall.amenities.split(',').length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Action Link */}
                    <Link
                      to={`/halls/${hall.id}`}
                      className="w-full mt-2 inline-flex items-center justify-center bg-slate-900 hover:bg-emerald-700 text-white font-semibold text-xs py-3 rounded-2xl transition-all duration-200 shadow-sm group-hover:shadow-md space-x-1.5"
                    >
                      <span>View Venue & Reserve</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </article>
              </InteractiveTiltCard>
            ))}
          </div>
        )}

        {/* WHY GRANDVENUE: ENTERPRISE VALUE PROP SECTION */}
        <section className="mt-28 pt-16 border-t border-slate-200">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200/60">
              Architectural Excellence
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900">
              Why Premier Event Organizers Trust GrandVenue
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed font-light">
              Engineered from the ground up for high-stakes banquets, international summits, and grand wedding galas.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mt-14">
            <div className="bg-white p-7 rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-xl transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-xs">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-lg font-bold text-slate-900">Conflict-Free Engine</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-light">
                Mathematical overlap detection prevents double-booking across concurrent client sessions. If a slot is taken, the system guarantees instant isolation.
              </p>
            </div>

            <div className="bg-white p-7 rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-xl transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center shadow-xs">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-lg font-bold text-slate-900">Resilience-Backed Uptime</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-light">
                Distributed Spring Cloud OpenFeign services with Resilience4j circuit breakers ensure 99.9% uptime, seamless failover, and high availability.
              </p>
            </div>

            <div className="bg-white p-7 rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-xl transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shadow-xs">
                <DollarSign className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-lg font-bold text-slate-900">Transparent All-Inclusive</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-light">
                Zero surprise service additions or post-event cleaning surcharges. Live calculations transparently compute total costs by the hour.
              </p>
            </div>

            <div className="bg-white p-7 rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-xl transition-all duration-300 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
                <Calendar className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-lg font-bold text-slate-900">Live Schedule Inspector</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-light">
                Inspect 24-hour booked schedules for any date before submitting inquiries. Instant confirmation for available calendar slots.
              </p>
            </div>
          </div>
        </section>

        {/* INTERACTIVE EVENT ESTIMATOR WIDGET */}
        <section className="mt-28 bg-gradient-to-br from-slate-900 via-[#0e1626] to-slate-950 text-white rounded-3xl p-8 sm:p-12 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center space-x-1.5 bg-emerald-950/80 text-emerald-400 px-3 py-1 rounded-full text-xs font-semibold border border-emerald-500/30">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Interactive Budget Estimator</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Plan Your Event Budget in Real Time
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 font-light leading-relaxed">
                Adjust expected attendees and event duration to compute instant ballpark quotes across our network of verified convention halls.
              </p>

              <div className="space-y-6 pt-4">
                {/* Guest Slider */}
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-2">
                    <span className="text-slate-300">Expected Guests:</span>
                    <span className="text-emerald-400 font-bold">{calcGuests} Attendees</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="1500"
                    step="50"
                    value={calcGuests}
                    onChange={(e) => setCalcGuests(Number(e.target.value))}
                    className="w-full accent-emerald-500 h-2 bg-slate-700 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                    <span>Intimate (50)</span>
                    <span>Ballroom (500)</span>
                    <span>Grand Pavilion (1,500)</span>
                  </div>
                </div>

                {/* Duration Slider */}
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-2">
                    <span className="text-slate-300">Reservation Duration:</span>
                    <span className="text-emerald-400 font-bold">{calcHours} Hours</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="14"
                    step="1"
                    value={calcHours}
                    onChange={(e) => setCalcHours(Number(e.target.value))}
                    className="w-full accent-emerald-500 h-2 bg-slate-700 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                    <span>1 Hour (Meeting)</span>
                    <span>5 Hours (Reception)</span>
                    <span>14 Hours (Full Day Gala)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Calculated Quote Card */}
            <div className="lg:col-span-6 bg-white/10 backdrop-blur-xl border border-white/15 rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex justify-between items-start pb-4 border-b border-white/10">
                <div>
                  <span className="text-xs text-slate-400 uppercase tracking-wider block">Estimated Range</span>
                  <div className="font-serif text-3xl sm:text-4xl font-bold text-white mt-1">
                    ${estimatedBudget}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] bg-emerald-500/20 text-emerald-300 font-bold px-2.5 py-1 rounded-full border border-emerald-500/30">
                    ~${avgHourlyRate}/hr avg
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-300">
                <div className="flex justify-between">
                  <span>Guest Capacity Tier:</span>
                  <span className="font-semibold text-white">{calcGuests > 500 ? 'Grand Arena / Pavilion' : 'Classic Ballroom'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cleaning & Setup Hours:</span>
                  <span className="font-semibold text-emerald-400">Complimentary 1 Hr Included</span>
                </div>
                <div className="flex justify-between">
                  <span>Audiovisual Package:</span>
                  <span className="font-semibold text-white">Full HD Projectors & Sound</span>
                </div>
              </div>

              <Link
                to="/"
                onClick={() => {
                  setMinCapacity(String(calcGuests));
                  fetchHalls();
                }}
                className="w-full inline-flex items-center justify-center space-x-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-3.5 rounded-2xl transition shadow-lg shadow-emerald-500/30 text-xs"
              >
                <span>Filter Venues for {calcGuests} Guests</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* TESTIMONIALS / SOCIAL PROOF */}
        <section className="mt-28">
          <div className="text-center max-w-2xl mx-auto space-y-2 mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200/60">
              Client Experiences
            </span>
            <h2 className="font-serif text-3xl font-bold text-slate-900">
              Endorsed by Top Event Planners
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-7 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
              <div className="flex text-amber-400 space-x-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed italic font-light">
                "The Starlight Pavilion was breathtaking for our global tech summit. The automated schedule lock meant our 800 guests had flawless arrival logistics with zero vendor confusion."
              </p>
              <div className="pt-2 border-t border-slate-100 flex items-center space-x-3">
                <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center">
                  CW
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Claire Washington</div>
                  <div className="text-[10px] text-slate-400">Lead Producer, Apex Summits</div>
                </div>
              </div>
            </div>

            <div className="bg-white p-7 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
              <div className="flex text-amber-400 space-x-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed italic font-light">
                "As a wedding designer, double-booking is our worst nightmare. GrandVenue's instant slot verification gives my team and couples absolute peace of mind."
              </p>
              <div className="pt-2 border-t border-slate-100 flex items-center space-x-3">
                <div className="w-9 h-9 rounded-full bg-teal-100 text-teal-800 font-bold text-xs flex items-center justify-center">
                  ML
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Marcus Laurent</div>
                  <div className="text-[10px] text-slate-400">Creative Director, Laurent Nuptials</div>
                </div>
              </div>
            </div>

            <div className="bg-white p-7 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
              <div className="flex text-amber-400 space-x-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400" />
                ))}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed italic font-light">
                "Transparent pricing without endless back-and-forth email quotes. We booked the Crystal Atrium within five minutes and had approval confirmation immediately."
              </p>
              <div className="pt-2 border-t border-slate-100 flex items-center space-x-3">
                <div className="w-9 h-9 rounded-full bg-purple-100 text-purple-800 font-bold text-xs flex items-center justify-center">
                  SK
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Samantha Kumar</div>
                  <div className="text-[10px] text-slate-400">VP Operations, InnovateX Corp</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ ACCORDION SECTION */}
        <section className="mt-28 max-w-4xl mx-auto">
          <div className="text-center space-y-2 mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200/60">
              Common Questions
            </span>
            <h2 className="font-serif text-3xl font-bold text-slate-900">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden transition-all shadow-xs"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    className="w-full text-left p-5 flex items-center justify-between text-sm font-bold text-slate-900 hover:text-emerald-700 transition"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-emerald-600' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3 animate-fadeUp">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* BOTTOM CALL TO ACTION BANNER */}
        <section className="mt-28 bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-900 text-white rounded-3xl p-10 sm:p-14 text-center space-y-5 shadow-2xl relative overflow-hidden">
          <div className="max-w-2xl mx-auto space-y-4">
            <h2 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight">
              Ready to Host Your Landmark Celebration?
            </h2>
            <p className="text-sm text-emerald-100 font-light leading-relaxed">
              Explore available dates and schedule conflict-free reservations for your wedding, gala, or summit today.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={() => {
                  window.scrollTo({ top: 300, behavior: 'smooth' });
                }}
                className="w-full sm:w-auto bg-white text-emerald-900 hover:bg-emerald-50 font-bold px-7 py-3.5 rounded-2xl text-xs shadow-xl transition transform hover:-translate-y-0.5"
              >
                Browse All Venues
              </button>
              <Link
                to="/register"
                className="w-full sm:w-auto bg-emerald-950/60 hover:bg-emerald-950 border border-emerald-400/30 text-white font-semibold px-7 py-3.5 rounded-2xl text-xs transition backdrop-blur-sm"
              >
                Create Free Client Account
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default HomePage;
