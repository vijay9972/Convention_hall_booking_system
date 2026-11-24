import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import {
  Calendar, Clock, Users, Building2,
  DollarSign, XCircle, AlertCircle, ArrowRight,
  Printer, CheckCircle2, AlertTriangle, ShieldCheck,
  Sparkles, RefreshCw, X
} from 'lucide-react';

const MyBookingsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Cancel Confirmation Modal State
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedBookingForCancel, setSelectedBookingForCancel] = useState(null);

  const { addToast } = useToast();

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const response = await api.get('/bookings/my');
      setBookings(response.data || []);
    } catch (err) {
      console.error(err);
      setError('Unable to load your reservations. Please check if services are running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const openCancelModal = (booking) => {
    setSelectedBookingForCancel(booking);
    setShowCancelModal(true);
  };

  const confirmCancel = async () => {
    if (!selectedBookingForCancel) return;
    setCancellingId(selectedBookingForCancel.id);
    try {
      await api.put(`/bookings/${selectedBookingForCancel.id}/cancel`);
      addToast('Reservation cancelled successfully.', 'info');
      setShowCancelModal(false);
      setSelectedBookingForCancel(null);
      fetchBookings();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to cancel reservation.';
      addToast(msg, 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const filteredBookings = useMemo(() => {
    if (filterStatus === 'ALL') return bookings;
    return bookings.filter((b) => b.status === filterStatus);
  }, [bookings, filterStatus]);

  const stats = useMemo(() => {
    const totalCount = bookings.length;
    const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;
    const pendingCount = bookings.filter((b) => b.status === 'PENDING').length;
    const totalSpent = bookings
      .filter((b) => b.status === 'CONFIRMED')
      .reduce((acc, b) => acc + (b.totalAmount || 0), 0);
    return { totalCount, confirmedCount, pendingCount, totalSpent };
  }, [bookings]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'CONFIRMED':
        return (
          <span className="inline-flex items-center space-x-1.5 bg-emerald-100 text-emerald-800 border border-emerald-300 px-3 py-1 rounded-full text-xs font-bold shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
            <span>Confirmed</span>
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center space-x-1.5 bg-amber-100 text-amber-800 border border-amber-300 px-3 py-1 rounded-full text-xs font-bold shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-ping" />
            <span>Pending Review</span>
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center space-x-1.5 bg-slate-100 text-slate-600 border border-slate-300 px-3 py-1 rounded-full text-xs font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            <span>Cancelled</span>
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center space-x-1.5 bg-rose-100 text-rose-800 border border-rose-300 px-3 py-1 rounded-full text-xs font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
            <span>Rejected</span>
          </span>
        );
      default:
        return (
          <span className="bg-slate-100 text-slate-800 px-3 py-1 rounded-full text-xs font-bold">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex-1">
      {/* Page Title & Top CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-slate-200 gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 bg-emerald-50 text-emerald-700 px-3 py-0.5 rounded-full text-xs font-semibold mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Client Portfolio</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            My Reservations
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Track confirmation status, view event schedules, or download boarding vouchers.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center space-x-2 text-xs sm:text-sm font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white px-5 py-3 rounded-2xl shadow-md shadow-emerald-700/20 transition transform hover:-translate-y-0.5"
        >
          <span>Browse More Venues</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Metric Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Bookings
          </span>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 mt-1 block">
            {stats.totalCount}
          </span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
          <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">
            Confirmed Slots
          </span>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-emerald-700 mt-1 block">
            {stats.confirmedCount}
          </span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
          <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider block">
            Pending Review
          </span>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-amber-700 mt-1 block">
            {stats.pendingCount}
          </span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Confirmed Value
          </span>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 mt-1 block">
            ${stats.totalSpent.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center space-x-2 mt-8 overflow-x-auto pb-2 border-b border-slate-200 scrollbar-none">
        {['ALL', 'CONFIRMED', 'PENDING', 'CANCELLED'].map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              filterStatus === status
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {status === 'ALL' ? 'All Reservations' : status}
          </button>
        ))}
      </div>

      {/* Main Bookings List */}
      <div className="mt-8">
        {loading ? (
          <div className="py-24 flex justify-center items-center">
            <div className="flex flex-col items-center space-y-3">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600"></div>
              <span className="text-xs text-slate-400 font-medium">Fetching reservation dossier...</span>
            </div>
          </div>
        ) : error ? (
          <div className="p-5 my-8 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs sm:text-sm flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Error Loading Reservations</p>
              <p className="mt-0.5 text-rose-700">{error}</p>
            </div>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-3xl border border-slate-200 p-8 shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-8 h-8" />
            </div>
            <h3 className="font-serif text-2xl font-bold text-slate-900">No Reservations Found</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mt-2 font-light">
              You do not have any scheduled reservations under this filter. Explore our verified convention halls to book your next gala or conference.
            </p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-6 py-3 rounded-2xl shadow-md transition"
            >
              <span>Explore Venues Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredBookings.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden printable-voucher"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
                  {/* Left Column: Event Specs */}
                  <div className="lg:col-span-8 p-6 sm:p-8 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg border border-slate-200">
                          Ref: #GV-{b.id}
                        </span>
                        {getStatusBadge(b.status)}
                      </div>
                      <span className="text-[11px] text-slate-400">
                        Type: <strong className="text-slate-700 font-semibold">{b.eventType || 'Special Event'}</strong>
                      </span>
                    </div>

                    <div>
                      <h3 className="font-serif text-2xl font-bold text-slate-900">
                        {b.eventName}
                      </h3>
                      <Link
                        to={`/halls/${b.hallId}`}
                        className="inline-flex items-center space-x-1.5 text-xs text-emerald-700 hover:text-emerald-800 font-bold mt-1 group"
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        <span>{b.hallName || `Convention Venue #${b.hallId}`}</span>
                        <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                      </Link>
                    </div>

                    {/* Schedule Badges */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                      <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Reserved Date</span>
                        <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-800 mt-0.5">
                          <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{b.eventDate}</span>
                        </div>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Time Slot</span>
                        <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-800 mt-0.5">
                          <Clock className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{b.startTime?.substring(0, 5)} - {b.endTime?.substring(0, 5)}</span>
                        </div>
                      </div>

                      <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Guest Count</span>
                        <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-800 mt-0.5">
                          <Users className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{b.guestCount} Guests</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Pricing & Actions */}
                  <div className="lg:col-span-4 p-6 sm:p-8 bg-slate-50/70 flex flex-col justify-between space-y-6">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Total Reservation Amount
                      </span>
                      <div className="font-serif text-3xl font-bold text-slate-900 mt-1">
                        ${b.totalAmount}
                      </div>
                      <span className="text-[11px] text-slate-500 mt-0.5 block">
                        All inclusive &bull; Cleaned & Prepped
                      </span>
                    </div>

                    <div className="space-y-2 no-print">
                      <button
                        onClick={() => window.print()}
                        className="w-full inline-flex items-center justify-center space-x-1.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold py-2.5 px-4 rounded-xl border border-slate-200 shadow-xs transition"
                      >
                        <Printer className="w-3.5 h-3.5 text-slate-500" />
                        <span>Print Pass / Voucher</span>
                      </button>

                      {(b.status === 'PENDING' || b.status === 'CONFIRMED') && (
                        <button
                          onClick={() => openCancelModal(b)}
                          disabled={cancellingId === b.id}
                          className="w-full inline-flex items-center justify-center space-x-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold py-2.5 px-4 rounded-xl border border-rose-200 transition"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Cancel Reservation</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CANCEL CONFIRMATION MODAL */}
      {showCancelModal && selectedBookingForCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeUp">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div>
              <h3 className="font-serif text-xl font-bold text-slate-900">
                Cancel Reservation?
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Are you sure you want to cancel the reservation for{' '}
                <strong className="text-slate-900">{selectedBookingForCancel.eventName}</strong> on{' '}
                <strong className="text-slate-900">{selectedBookingForCancel.eventDate}</strong>? This action will free up the time slot and cannot be reversed.
              </p>
            </div>

            <div className="flex items-center space-x-3 pt-3">
              <button
                onClick={() => setShowCancelModal(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs py-3 rounded-xl transition"
              >
                Keep Booking
              </button>
              <button
                onClick={confirmCancel}
                disabled={cancellingId !== null}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs py-3 rounded-xl transition shadow-md shadow-rose-600/30"
              >
                {cancellingId ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyBookingsPage;
