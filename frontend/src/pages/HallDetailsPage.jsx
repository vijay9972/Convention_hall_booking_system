import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  MapPin, Users, DollarSign, Calendar, Clock,
  CheckCircle2, AlertCircle, Sparkles, ArrowLeft,
  Share2, ShieldCheck, Check, Info, Star, Printer
} from 'lucide-react';

const HallDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { addToast } = useToast();

  const [hall, setHall] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Availability state
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(tomorrow);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  // Booking Form State
  const [eventName, setEventName] = useState('');
  const [eventType, setEventType] = useState('Wedding');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('14:00');
  const [guestCount, setGuestCount] = useState(100);
  const [submitting, setSubmitting] = useState(false);

  // Fetch hall details
  useEffect(() => {
    const fetchHall = async () => {
      setLoading(true);
      try {
        const response = await api.get(`/halls/${id}`);
        setHall(response.data);
      } catch (err) {
        console.error(err);
        setError('Venue not found or catalog service is unavailable.');
      } finally {
        setLoading(false);
      }
    };
    fetchHall();
  }, [id]);

  // Fetch availability when selectedDate or hall changes
  const checkAvailability = async (dateStr) => {
    if (!id || !dateStr) return;
    setCheckingAvailability(true);
    try {
      const response = await api.get('/bookings/availability', {
        params: { hallId: id, date: dateStr }
      });
      setBookedSlots(response.data || []);
    } catch (err) {
      console.error('Error fetching availability:', err);
    } finally {
      setCheckingAvailability(false);
    }
  };

  useEffect(() => {
    if (hall && selectedDate) {
      checkAvailability(selectedDate);
    }
  }, [hall, selectedDate]);

  // Calculate duration and total amount dynamically
  const calculateTotal = () => {
    if (!startTime || !endTime || !hall) return { hours: 0, total: '0.00' };
    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);
    const startMins = startH * 60 + startM;
    const endMins = endH * 60 + endM;

    if (endMins <= startMins) return { hours: 0, total: '0.00' };
    const hours = (endMins - startMins) / 60;
    const total = (hours * hall.pricePerHour).toFixed(2);
    return { hours: hours.toFixed(1), total };
  };

  const { hours, total } = calculateTotal();

  const handleBookingSubmit = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      addToast('Please login to reserve this venue', 'info');
      navigate('/login', { state: { from: { pathname: `/halls/${id}` } } });
      return;
    }

    if (Number(guestCount) > hall.capacity) {
      addToast(`Guest count exceeds maximum hall capacity (${hall.capacity})`, 'error');
      return;
    }

    if (Number(hours) < 1) {
      addToast('End time must be at least 1 hour after start time', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        hallId: Number(id),
        eventName,
        eventType,
        eventDate: selectedDate,
        startTime: `${startTime}:00`,
        endTime: `${endTime}:00`,
        guestCount: Number(guestCount)
      };

      await api.post('/bookings', payload);
      addToast('Reservation confirmed! Our team will review shortly.', 'success');
      navigate('/my-bookings');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to submit booking. Check for time slot conflicts.';
      addToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      addToast('Venue link copied to clipboard!', 'info');
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center py-32">
        <div className="flex flex-col items-center space-y-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          <span className="text-xs text-slate-500 font-medium">Loading venue specifications...</span>
        </div>
      </div>
    );
  }

  if (error || !hall) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <div className="w-16 h-16 rounded-3xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="font-serif text-2xl font-bold text-slate-800">{error || 'Venue Not Found'}</h2>
        <p className="text-sm text-slate-500 mt-2">The requested venue could not be located in our catalog.</p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center space-x-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to All Venues</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex-1">
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 gap-3 border-b border-slate-200">
        <div className="flex items-center space-x-2 text-xs text-slate-500">
          <Link to="/" className="hover:text-emerald-700 font-medium transition flex items-center">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            <span>All Venues</span>
          </Link>
          <span>/</span>
          <span className="text-slate-900 font-semibold truncate max-w-xs">{hall.name}</span>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleShare}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition shadow-xs"
          >
            <Share2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Share Venue</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mt-8">
        {/* Left Column: Visuals & Specifications */}
        <div className="lg:col-span-7 space-y-8">
          {/* Main Hero Photo */}
          <div className="rounded-3xl overflow-hidden shadow-xl border border-slate-200 relative bg-slate-900 h-[380px] sm:h-[460px] group">
            <img
              src={hall.imageUrl || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80'}
              alt={hall.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              onError={(e) => {
                e.target.src = 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80';
              }}
            />
            {/* Top Rating Badge */}
            <div className="absolute top-4 left-4 bg-slate-900/80 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-semibold text-amber-300 border border-amber-400/30 flex items-center space-x-1.5 shadow-lg">
              <Star className="w-3.5 h-3.5 fill-amber-300" />
              <span>4.98 &bull; 64 Reviews</span>
            </div>

            {/* Price Badge */}
            <div className="absolute bottom-4 right-4 bg-white/95 backdrop-blur-md px-5 py-2.5 rounded-2xl shadow-xl text-slate-900">
              <span className="font-serif text-2xl font-bold text-emerald-800">${hall.pricePerHour}</span>
              <span className="text-xs text-slate-500 font-medium"> / hour</span>
            </div>
          </div>

          {/* Title & Location */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-3 py-0.5 rounded-full uppercase tracking-wider">
                {hall.status === 'ACTIVE' ? 'Verified Venue' : 'Maintenance'}
              </span>
              <span className="text-xs text-slate-400 font-mono">Reference #{hall.id}</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              {hall.name}
            </h1>
            <div className="flex items-center text-slate-500 text-sm space-x-1.5">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{hall.location}</span>
            </div>
          </div>

          {/* Quick Specifications Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
            <div className="flex items-center space-x-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Max Capacity</span>
                <span className="text-sm font-bold text-slate-900">{hall.capacity} Guests</span>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Hourly Rate</span>
                <span className="text-sm font-bold text-slate-900">${hall.pricePerHour} / hr</span>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Minimum Booking</span>
                <span className="text-sm font-bold text-slate-900">1 Hour Minimum</span>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="bg-white p-7 rounded-3xl border border-slate-200/90 shadow-xs space-y-3">
            <h3 className="font-serif text-lg font-bold text-slate-900">About this Venue</h3>
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line font-light">
              {hall.description}
            </p>
          </div>

          {/* Amenities & Features */}
          {hall.amenities && (
            <div className="bg-white p-7 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
              <h3 className="font-serif text-lg font-bold text-slate-900">Included Amenities</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {hall.amenities.split(',').map((amenity, idx) => (
                  <div key={idx} className="flex items-center space-x-2.5 text-xs sm:text-sm text-slate-700 font-medium">
                    <div className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                    <span>{amenity.trim()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REAL-TIME AVAILABILITY TIMELINE INSPECTOR */}
          <div className="bg-white p-7 rounded-3xl border border-slate-200/90 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900 flex items-center space-x-2">
                  <Calendar className="w-5 h-5 text-emerald-600" />
                  <span>Real-Time Availability Inspector</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Direct live query to Booking Microservice (:8083) for chosen date.
                </p>
              </div>

              <input
                type="date"
                value={selectedDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="text-xs bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-slate-800"
              />
            </div>

            {checkingAvailability ? (
              <div className="py-8 text-center text-xs text-slate-400 flex items-center justify-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-emerald-600"></div>
                <span>Checking date schedule...</span>
              </div>
            ) : bookedSlots.length === 0 ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs flex items-center space-x-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span className="font-medium">
                  The entire schedule for <strong className="font-bold">{selectedDate}</strong> is currently wide open! No conflicting reservations.
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-700 block">
                  Active Booked Slots on {selectedDate}:
                </span>
                <div className="space-y-2">
                  {bookedSlots.map((slot, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs"
                    >
                      <div className="flex items-center space-x-2.5">
                        <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                        <span className="font-bold text-slate-900">
                          {slot.startTime.substring(0, 5)} - {slot.endTime.substring(0, 5)}
                        </span>
                        <span className="text-slate-500">&bull; {slot.eventName}</span>
                      </div>
                      <span className="bg-amber-200 text-amber-900 font-bold px-2.5 py-0.5 rounded-full text-[10px] uppercase">
                        Reserved
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Sticky Booking Concierge Card */}
        <div className="lg:col-span-5">
          <div className="bg-white p-7 sm:p-8 rounded-3xl border border-slate-200 shadow-xl sticky top-24 space-y-6">
            <div>
              <div className="inline-flex items-center space-x-1.5 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-semibold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Instant Confirmation</span>
              </div>
              <h2 className="font-serif text-2xl font-bold text-slate-900">Reserve This Venue</h2>
              <p className="text-xs text-slate-500 mt-1">
                Mathematical overlap check verifies conflict-free availability.
              </p>
            </div>

            <form onSubmit={handleBookingSubmit} className="space-y-4">
              {/* Event Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Event Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Wilson Wedding Gala"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className="w-full text-sm bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                />
              </div>

              {/* Event Type */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Occasion Type
                </label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full text-sm bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                >
                  <option value="Wedding">Wedding Ceremony / Reception</option>
                  <option value="Corporate Summit">Corporate Summit / Conference</option>
                  <option value="Gala Dinner">Gala Dinner / Banquet</option>
                  <option value="Birthday Party">Birthday / Anniversary</option>
                  <option value="Exhibition">Exhibition / Trade Fair</option>
                  <option value="Other">Other Private Event</option>
                </select>
              </div>

              {/* Event Date */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Event Date
                </label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().split('T')[0]}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full text-sm bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                />
              </div>

              {/* Time Slots */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full text-sm bg-slate-50 border border-slate-200 rounded-2xl px-3 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full text-sm bg-slate-50 border border-slate-200 rounded-2xl px-3 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />
                </div>
              </div>

              {/* Expected Guests */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Expected Guests
                  </label>
                  <span className="text-[11px] text-slate-400 font-medium">
                    Max: {hall.capacity}
                  </span>
                </div>
                <input
                  type="number"
                  min="1"
                  max={hall.capacity}
                  required
                  value={guestCount}
                  onChange={(e) => setGuestCount(e.target.value)}
                  className="w-full text-sm bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                />
                {Number(guestCount) > hall.capacity && (
                  <p className="text-[11px] text-rose-600 mt-1">
                    Exceeds max venue capacity ({hall.capacity}). Please adjust count.
                  </p>
                )}
              </div>

              {/* Dynamic Price Breakdown Summary */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 mt-4 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Calculated Hours:</span>
                  <span className="font-semibold text-slate-800">
                    {hours > 0 ? `${hours} Hours` : 'Invalid Range'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Venue Hourly Rate:</span>
                  <span className="font-semibold text-slate-800">${hall.pricePerHour}/hr</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Setup & Maintenance:</span>
                  <span className="font-semibold text-emerald-600">Included ($0)</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm">
                  <span className="font-bold text-slate-900">Total Estimate:</span>
                  <span className="font-serif text-2xl font-bold text-emerald-800">${total}</span>
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={submitting || Number(hours) <= 0 || Number(guestCount) > hall.capacity}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:from-slate-300 disabled:to-slate-300 text-white font-bold py-4 rounded-2xl shadow-lg shadow-emerald-700/25 transition-all text-xs sm:text-sm flex items-center justify-center space-x-2 transform hover:-translate-y-0.5"
              >
                {submitting ? (
                  <span>Checking Microservices & Reserving...</span>
                ) : (
                  <>
                    <span>Confirm & Book Venue</span>
                    <Sparkles className="w-4 h-4" />
                  </>
                )}
              </button>

              {!isAuthenticated && (
                <p className="text-[11px] text-center text-slate-400">
                  You will be guided to sign in before booking is finalized.
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HallDetailsPage;
