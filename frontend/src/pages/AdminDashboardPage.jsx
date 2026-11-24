import React, { useState, useEffect, useMemo } from 'react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import {
  Building2, Calendar, Users, Plus, Edit2, Trash2,
  CheckCircle, XCircle, Search, Clock, DollarSign,
  AlertTriangle, Filter, ShieldCheck, Sparkles, X,
  ExternalLink, Check, AlertCircle, RefreshCw
} from 'lucide-react';

const SAMPLE_VENUE_IMAGES = [
  { label: 'Ballroom & Foyer', url: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80' },
  { label: 'Rooftop & Terrace', url: 'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=800&q=80' },
  { label: 'Banquet & Gardens', url: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=800&q=80' },
  { label: 'Conference Auditorium', url: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=800&q=80' },
  { label: 'Glasshouse Atrium', url: 'https://images.unsplash.com/photo-1527529482837-4698179dc6ce?auto=format&fit=crop&w=800&q=80' }
];

const AdminDashboardPage = () => {
  const [activeTab, setActiveTab] = useState('halls'); // 'halls' | 'bookings' | 'users'
  const { addToast } = useToast();

  // Data states
  const [halls, setHalls] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search/Filter states within admin
  const [adminSearch, setAdminSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('ALL');

  // Hall modal state (Add / Edit)
  const [isHallModalOpen, setIsHallModalOpen] = useState(false);
  const [editingHallId, setEditingHallId] = useState(null);
  const [hallForm, setHallForm] = useState({
    name: '',
    location: '',
    capacity: 300,
    pricePerHour: 150,
    description: '',
    amenities: 'Central AC, WiFi, Audio System, Projector',
    imageUrl: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80',
    status: 'ACTIVE'
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'halls') {
        const res = await api.get('/halls');
        setHalls(res.data || []);
      } else if (activeTab === 'bookings') {
        const res = await api.get('/bookings');
        setBookings(res.data || []);
      } else if (activeTab === 'users') {
        const res = await api.get('/users');
        setUsers(res.data || []);
      }
    } catch (err) {
      console.error(err);
      addToast('Failed to load dashboard data. Verify admin credentials.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  // Overall metric stats calculation
  const metrics = useMemo(() => {
    const totalHallsCount = halls.length;
    const totalBookingsCount = bookings.length;
    const pendingBookingsCount = bookings.filter((b) => b.status === 'PENDING').length;
    const totalVolume = bookings
      .filter((b) => b.status === 'CONFIRMED')
      .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

    return {
      totalHalls: totalHallsCount,
      totalBookings: totalBookingsCount,
      pendingRequests: pendingBookingsCount,
      revenueVolume: totalVolume
    };
  }, [halls, bookings]);

  // Modal actions
  const handleOpenCreateHall = () => {
    setEditingHallId(null);
    setHallForm({
      name: '',
      location: '',
      capacity: 300,
      pricePerHour: 150,
      description: '',
      amenities: 'Central AC, WiFi, Audio System, Projector, Bridal Suite',
      imageUrl: SAMPLE_VENUE_IMAGES[0].url,
      status: 'ACTIVE'
    });
    setIsHallModalOpen(true);
  };

  const handleOpenEditHall = (hall) => {
    setEditingHallId(hall.id);
    setHallForm({
      name: hall.name,
      location: hall.location,
      capacity: hall.capacity,
      pricePerHour: hall.pricePerHour,
      description: hall.description || '',
      amenities: hall.amenities || '',
      imageUrl: hall.imageUrl || SAMPLE_VENUE_IMAGES[0].url,
      status: hall.status || 'ACTIVE'
    });
    setIsHallModalOpen(true);
  };

  const handleHallFormSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingHallId) {
        await api.put(`/halls/${editingHallId}`, hallForm);
        addToast('Convention venue updated successfully!', 'success');
      } else {
        await api.post('/halls', hallForm);
        addToast('New convention venue published!', 'success');
      }
      setIsHallModalOpen(false);
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save venue specifications';
      addToast(msg, 'error');
    }
  };

  const handleDeleteHall = async (id, name) => {
    if (!window.confirm(`Are you sure you want to permanently delete venue "${name}"?`)) {
      return;
    }
    try {
      await api.delete(`/halls/${id}`);
      addToast('Venue removed from catalog', 'info');
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to delete venue';
      addToast(msg, 'error');
    }
  };

  // Status updates on bookings
  const handleUpdateBookingStatus = async (bookingId, newStatus) => {
    try {
      await api.put(`/bookings/${bookingId}/status`, { status: newStatus });
      addToast(`Booking status updated to ${newStatus}`, 'success');
      fetchData();
    } catch (err) {
      const msg = err.response?.data?.message || `Failed to update booking to ${newStatus}`;
      addToast(msg, 'error');
    }
  };

  // Filtered Halls
  const filteredHalls = useMemo(() => {
    if (!adminSearch.trim()) return halls;
    const q = adminSearch.toLowerCase();
    return halls.filter(
      (h) => h.name.toLowerCase().includes(q) || h.location.toLowerCase().includes(q)
    );
  }, [halls, adminSearch]);

  // Filtered Bookings
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const matchesStatus = bookingStatusFilter === 'ALL' || b.status === bookingStatusFilter;
      const q = adminSearch.toLowerCase();
      const matchesSearch =
        !adminSearch.trim() ||
        b.eventName?.toLowerCase().includes(q) ||
        b.userName?.toLowerCase().includes(q) ||
        b.hallName?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [bookings, bookingStatusFilter, adminSearch]);

  // Filtered Users
  const filteredUsers = useMemo(() => {
    if (!adminSearch.trim()) return users;
    const q = adminSearch.toLowerCase();
    return users.filter(
      (u) => u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q)
    );
  }, [users, adminSearch]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex-1">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-slate-200 gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="bg-purple-100 text-purple-800 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest border border-purple-200">
              Admin Command Center
            </span>
            <span className="text-xs text-slate-400 font-mono">Microservices Orchestrator</span>
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight mt-1.5">
            Platform Management Portal
          </h1>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={fetchData}
            className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition shadow-xs"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {activeTab === 'halls' && (
            <button
              onClick={handleOpenCreateHall}
              className="inline-flex items-center space-x-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-2xl shadow-md shadow-emerald-700/20 transition transform hover:-translate-y-0.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Convention Hall</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Halls</span>
            <Building2 className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 mt-2 block">
            {metrics.totalHalls}
          </span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Bookings</span>
            <Calendar className="w-4 h-4 text-teal-600" />
          </div>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 mt-2 block">
            {metrics.totalBookings}
          </span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Pending Review</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-amber-600 mt-2 block">
            {metrics.pendingRequests}
          </span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Confirmed Volume</span>
            <DollarSign className="w-4 h-4 text-indigo-600" />
          </div>
          <span className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 mt-2 block">
            ${metrics.revenueVolume.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Tabs Bar & Quick Search */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-8 pb-3 border-b border-slate-200">
        <div className="flex space-x-2">
          <button
            onClick={() => {
              setActiveTab('halls');
              setAdminSearch('');
            }}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition ${
              activeTab === 'halls'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Convention Halls ({halls.length})</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('bookings');
              setAdminSearch('');
            }}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition ${
              activeTab === 'bookings'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Bookings ({bookings.length})</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('users');
              setAdminSearch('');
            }}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition ${
              activeTab === 'users'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Users Registry ({users.length})</span>
          </button>
        </div>

        {/* Global Admin Search Bar */}
        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={adminSearch}
            onChange={(e) => setAdminSearch(e.target.value)}
            placeholder={`Search ${activeTab}...`}
            className="w-full text-xs bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
          />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="mt-8">
        {loading ? (
          <div className="py-24 flex justify-center items-center">
            <div className="flex flex-col items-center space-y-3">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600"></div>
              <span className="text-xs text-slate-400 font-medium">Syncing with microservices...</span>
            </div>
          </div>
        ) : (
          <>
            {/* TAB 1: HALLS */}
            {activeTab === 'halls' && (
              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-600">
                    <thead className="bg-slate-50 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-4">Venue & ID</th>
                        <th className="px-6 py-4">Location</th>
                        <th className="px-6 py-4">Capacity</th>
                        <th className="px-6 py-4">Rate / Hr</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredHalls.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="text-center py-12 text-slate-400 text-xs">
                            No convention venues match your search.
                          </td>
                        </tr>
                      ) : (
                        filteredHalls.map((hall) => (
                          <tr key={hall.id} className="hover:bg-slate-50/80 transition">
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-3">
                                <img
                                  src={hall.imageUrl || SAMPLE_VENUE_IMAGES[0].url}
                                  alt=""
                                  className="w-12 h-12 rounded-2xl object-cover shrink-0 border border-slate-200 shadow-xs"
                                  onError={(e) => {
                                    e.target.src = SAMPLE_VENUE_IMAGES[0].url;
                                  }}
                                />
                                <div>
                                  <span className="font-bold text-slate-900 block leading-tight">{hall.name}</span>
                                  <span className="text-xs text-slate-400 font-mono">ID: #{hall.id}</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-xs font-medium text-slate-600">
                              {hall.location}
                            </td>
                            <td className="px-6 py-4 text-xs font-bold text-slate-900">
                              {hall.capacity} Guests
                            </td>
                            <td className="px-6 py-4 text-xs font-bold text-emerald-700">
                              ${hall.pricePerHour} / hr
                            </td>
                            <td className="px-6 py-4">
                              <span
                                className={`text-[11px] font-bold px-3 py-0.5 rounded-full uppercase tracking-wider ${
                                  hall.status === 'ACTIVE'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {hall.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right space-x-1.5">
                              <button
                                onClick={() => handleOpenEditHall(hall)}
                                className="text-slate-600 hover:text-emerald-700 p-2 rounded-xl hover:bg-slate-100 transition"
                                title="Edit Specifications"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteHall(hall.id, hall.name)}
                                className="text-slate-400 hover:text-rose-600 p-2 rounded-xl hover:bg-rose-50 transition"
                                title="Delete Venue"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: BOOKINGS */}
            {activeTab === 'bookings' && (
              <div className="space-y-4">
                {/* Bookings Status Quick Filter Pills */}
                <div className="flex items-center space-x-2 overflow-x-auto pb-2">
                  {['ALL', 'PENDING', 'CONFIRMED', 'CANCELLED', 'REJECTED'].map((st) => (
                    <button
                      key={st}
                      onClick={() => setBookingStatusFilter(st)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                        bookingStatusFilter === st
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                      }`}
                    >
                      {st === 'ALL' ? 'All Bookings' : st}
                    </button>
                  ))}
                </div>

                <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-600">
                      <thead className="bg-slate-50 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-200">
                        <tr>
                          <th className="px-6 py-4">Ref & Client</th>
                          <th className="px-6 py-4">Occasion & Venue</th>
                          <th className="px-6 py-4">Date & Time</th>
                          <th className="px-6 py-4">Amount</th>
                          <th className="px-6 py-4">Status</th>
                          <th className="px-6 py-4 text-right">Review Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredBookings.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="text-center py-12 text-slate-400 text-xs">
                              No bookings found matching current filters.
                            </td>
                          </tr>
                        ) : (
                          filteredBookings.map((b) => (
                            <tr key={b.id} className="hover:bg-slate-50/80 transition">
                              <td className="px-6 py-4">
                                <span className="font-mono font-bold text-slate-900 block leading-tight">
                                  #GV-{b.id}
                                </span>
                                <span className="text-xs text-slate-400">
                                  {b.userName || `User #${b.userId}`}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <span className="font-bold text-slate-900 block leading-tight">{b.eventName}</span>
                                <span className="text-xs text-emerald-700 font-medium">
                                  {b.hallName || `Hall #${b.hallId}`} &bull; {b.guestCount} guests
                                </span>
                              </td>
                              <td className="px-6 py-4 text-xs space-y-0.5">
                                <div className="font-bold text-slate-800">{b.eventDate}</div>
                                <div className="text-slate-500 font-mono text-[11px]">
                                  {b.startTime?.substring(0, 5)} - {b.endTime?.substring(0, 5)}
                                </div>
                              </td>
                              <td className="px-6 py-4 text-xs font-bold text-slate-900">
                                ${b.totalAmount}
                              </td>
                              <td className="px-6 py-4">
                                <span
                                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                                    b.status === 'CONFIRMED'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : b.status === 'PENDING'
                                      ? 'bg-amber-100 text-amber-800'
                                      : b.status === 'CANCELLED'
                                      ? 'bg-slate-100 text-slate-600'
                                      : 'bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  {b.status}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right space-x-2">
                                {b.status === 'PENDING' ? (
                                  <div className="inline-flex space-x-2">
                                    <button
                                      onClick={() => handleUpdateBookingStatus(b.id, 'CONFIRMED')}
                                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xs transition"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      onClick={() => handleUpdateBookingStatus(b.id, 'REJECTED')}
                                      className="bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-semibold px-3 py-1.5 rounded-xl transition"
                                    >
                                      Reject
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-xs text-slate-400 italic">Settled</span>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: USERS */}
            {activeTab === 'users' && (
              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-600">
                    <thead className="bg-slate-50 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-4">Member Name</th>
                        <th className="px-6 py-4">Email Address</th>
                        <th className="px-6 py-4">Contact Phone</th>
                        <th className="px-6 py-4">Account Role</th>
                        <th className="px-6 py-4">System ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="text-center py-12 text-slate-400 text-xs">
                            No registered users found.
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50/80 transition">
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-3">
                                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                                  {u.name?.charAt(0) || 'U'}
                                </div>
                                <span className="font-bold text-slate-900">{u.name}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-xs font-medium text-slate-700">{u.email}</td>
                            <td className="px-6 py-4 text-xs text-slate-500">{u.phone || 'N/A'}</td>
                            <td className="px-6 py-4">
                              <span
                                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                                  u.role === 'ADMIN'
                                    ? 'bg-purple-100 text-purple-800'
                                    : 'bg-emerald-50 text-emerald-800'
                                }`}
                              >
                                {u.role}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-xs font-mono text-slate-400">
                              UID #{u.id}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* HALL ADD / EDIT MODAL */}
      {isHallModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeUp overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 my-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-xl font-bold text-slate-900">
                    {editingHallId ? 'Edit Convention Venue' : 'Publish New Convention Venue'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Fill in specifications to publish to the Hall Catalog Service (:8082).
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsHallModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleHallFormSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Venue Name
                  </label>
                  <input
                    type="text"
                    required
                    value={hallForm.name}
                    onChange={(e) => setHallForm({ ...hallForm, name: e.target.value })}
                    placeholder="Grand Ballroom & Majestic Foyer"
                    className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Location / City
                  </label>
                  <input
                    type="text"
                    required
                    value={hallForm.location}
                    onChange={(e) => setHallForm({ ...hallForm, location: e.target.value })}
                    placeholder="New York, NY"
                    className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Max Capacity (Guests)
                  </label>
                  <input
                    type="number"
                    required
                    min="10"
                    value={hallForm.capacity}
                    onChange={(e) => setHallForm({ ...hallForm, capacity: Number(e.target.value) })}
                    className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Rate per Hour ($)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={hallForm.pricePerHour}
                    onChange={(e) => setHallForm({ ...hallForm, pricePerHour: Number(e.target.value) })}
                    className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    value={hallForm.status}
                    onChange={(e) => setHallForm({ ...hallForm, status: e.target.value })}
                    className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    <option value="ACTIVE">ACTIVE (Open)</option>
                    <option value="INACTIVE">INACTIVE (Maintenance)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Amenities (Comma-separated)
                </label>
                <input
                  type="text"
                  value={hallForm.amenities}
                  onChange={(e) => setHallForm({ ...hallForm, amenities: e.target.value })}
                  placeholder="Central AC, WiFi, Audio System, Projector, Bridal Suite"
                  className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Photo URL
                </label>
                <input
                  type="url"
                  value={hallForm.imageUrl}
                  onChange={(e) => setHallForm({ ...hallForm, imageUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                />

                {/* Sample Photo Presets */}
                <div className="pt-2 flex flex-wrap gap-2 text-[11px]">
                  <span className="text-slate-400 font-medium">Quick Photo Presets:</span>
                  {SAMPLE_VENUE_IMAGES.map((sample, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setHallForm({ ...hallForm, imageUrl: sample.url })}
                      className="text-emerald-700 hover:underline bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Photo Live Preview */}
              {hallForm.imageUrl && (
                <div className="relative h-28 w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-900">
                  <img
                    src={hallForm.imageUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = SAMPLE_VENUE_IMAGES[0].url;
                    }}
                  />
                  <div className="absolute bottom-2 left-2 bg-slate-900/80 backdrop-blur-sm text-white px-2 py-0.5 rounded text-[10px] font-bold">
                    Image Preview
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  rows="3"
                  value={hallForm.description}
                  onChange={(e) => setHallForm({ ...hallForm, description: e.target.value })}
                  placeholder="Detailed architectural and venue overview..."
                  className="w-full text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                />
              </div>

              <div className="pt-4 flex items-center justify-end space-x-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsHallModalOpen(false)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs px-5 py-2.5 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md shadow-emerald-700/20 transition"
                >
                  {editingHallId ? 'Update Venue' : 'Save & Publish Venue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
