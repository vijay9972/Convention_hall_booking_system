import React from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, Heart, Cpu, ArrowUpRight,
  CheckCircle2, Mail, Phone, MapPin
} from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-[#090d16] text-slate-400 mt-auto border-t border-slate-800/80 relative overflow-hidden">
      {/* Decorative ambient background glow */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-950/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-teal-950/20 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-800">
          {/* Brand Col */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center space-x-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-700/20">
                <Building2 className="w-5 h-5" />
              </div>
              <span className="font-serif font-bold text-2xl tracking-tight text-white group-hover:text-emerald-400 transition-colors">
                GrandVenue
              </span>
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm font-light">
              The premier enterprise platform for high-capacity convention halls, luxury banquets, and corporate event spaces with automated conflict-free slot booking.
            </p>
            <div className="pt-2 flex items-center space-x-3 text-xs text-slate-400">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-800/50">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse mr-2" />
                All Microservices Operational
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-white font-semibold text-sm tracking-wider uppercase text-xs">
              Discovery
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/" className="hover:text-white transition">
                  Browse Venues
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-white transition">
                  Wedding Ballrooms
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-white transition">
                  Conference Auditoriums
                </Link>
              </li>
              <li>
                <Link to="/" className="hover:text-white transition">
                  Rooftop Pavilions
                </Link>
              </li>
              <li>
                <Link to="/my-bookings" className="hover:text-white transition">
                  My Reservations
                </Link>
              </li>
            </ul>
          </div>

          {/* Microservices Architecture Info */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-white font-semibold text-xs tracking-wider uppercase flex items-center space-x-1.5">
              <Cpu className="w-3.5 h-3.5 text-teal-400" />
              <span>Microservices Mesh</span>
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-400">
              <li className="flex items-center justify-between py-0.5">
                <span>API Gateway (Reactive)</span>
                <span className="font-mono text-[11px] text-teal-400">:8080</span>
              </li>
              <li className="flex items-center justify-between py-0.5">
                <span>Eureka Discovery Server</span>
                <span className="font-mono text-[11px] text-teal-400">:8761</span>
              </li>
              <li className="flex items-center justify-between py-0.5">
                <span>User Service & Auth</span>
                <span className="font-mono text-[11px] text-teal-400">:8081</span>
              </li>
              <li className="flex items-center justify-between py-0.5">
                <span>Hall Catalog Service</span>
                <span className="font-mono text-[11px] text-teal-400">:8082</span>
              </li>
              <li className="flex items-center justify-between py-0.5">
                <span>Booking & Overlap Engine</span>
                <span className="font-mono text-[11px] text-teal-400">:8083</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Subfooter */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>&copy; {new Date().getFullYear()} GrandVenue Platform. Built on Spring Cloud & React.</p>
          <div className="flex items-center space-x-6">
            <span>Database-per-Service Architecture</span>
            <span>&bull;</span>
            <span>OpenFeign + Resilience4j</span>
            <span>&bull;</span>
            <span className="text-emerald-500 font-medium">Enterprise Grade</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
