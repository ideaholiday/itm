
import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { LogOut, LayoutDashboard, FileText, PlusCircle, Store, UserPlus, Globe, Package, Layout, FileCheck, Wallet, Scan, Bell, Plane, Bed, History } from 'lucide-react';
import { NotificationDropdown } from './NotificationDropdown';
import { permissionService } from '../services/permissionService';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();

  const canAccessCMS = user?.role === UserRole.ADMIN || user?.role === UserRole.STAFF || user?.role === UserRole.OPERATOR;
  const isAgentOrDMC = user?.role === UserRole.AGENT || user?.role === UserRole.OPERATOR;
  const isPartner = user?.role === UserRole.HOTEL_PARTNER;

  const hasCardScannerAccess = user && (user.role === UserRole.ADMIN || permissionService.hasPermission(user, 'MANAGE_VISITING_CARDS'));

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 backdrop-blur-md bg-white/90 support-[backdrop-filter]:bg-white/60">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo Section */}
        <Link to="/" className="flex items-center gap-2">
          <div className="bg-brand-600 text-white p-1.5 rounded-lg rotate-3 hover:rotate-0 transition-transform">
            <Globe size={24} />
          </div>
          <span className="font-bold text-xl text-slate-900 tracking-tight">Idea Holiday</span>
        </Link>

        {/* Navigation Actions */}
        <div className="flex items-center gap-4">
          {user ? (
            <>
              <NotificationDropdown />

              {canAccessCMS && (
                <Link
                  to={user.role === UserRole.OPERATOR ? "/operator/dashboard" : "/admin/dashboard"}
                  className="hidden md:flex items-center gap-2 text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-lg border border-slate-200 transition-all"
                >
                  <LayoutDashboard size={16} />
                  {user.role === UserRole.OPERATOR ? 'Ops Dashboard' : 'Admin CMS'}
                </Link>
              )}

              {hasCardScannerAccess && (
                <Link
                  to="/admin/visiting-cards"
                  className="hidden md:flex items-center gap-2 text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-lg border border-slate-200 transition-all"
                >
                  <Scan size={16} /> Card Scanner
                </Link>
              )}

              {isAgentOrDMC && (
                <div className="flex items-center gap-3">
                  {/* Hidden as requested
                      <Link to="/agent/create" className="text-sm font-medium text-slate-600 hover:text-brand-600 flex items-center gap-1">
                          <PlusCircle size={16}/> New Quote
                      </Link>
                      */}
                  <Link to={user.role === UserRole.OPERATOR ? "/operator/dashboard" : "/agent/dashboard"} className="text-sm font-medium text-slate-600 hover:text-brand-600 flex items-center gap-1">
                    <LayoutDashboard size={16} /> Dashboard
                  </Link>
                  <Link to="/agent/flights" className="text-sm font-medium text-slate-600 hover:text-brand-600 flex items-center gap-1">
                    <Plane size={16} /> Flights
                  </Link>
                  <Link to="/agent/hotels" className="text-sm font-medium text-slate-600 hover:text-brand-600 flex items-center gap-1">
                    <Bed size={16} /> Hotels
                  </Link>
                  <Link to="/agent/history" className="text-sm font-medium text-slate-600 hover:text-brand-600 flex items-center gap-1">
                    <History size={16} /> History
                  </Link>
                  <Link to="/agent/logs" className="text-sm font-medium text-slate-600 hover:text-brand-600 flex items-center gap-1">
                    <FileText size={16} /> Log Book
                  </Link>
                </div>
              )}

              {isPartner && (
                <Link to="/partner/dashboard" className="text-sm font-medium text-slate-600 hover:text-brand-600 flex items-center gap-1">
                  <Store size={16} /> Partner Portal
                </Link>
              )}

              <div className="h-6 w-px bg-slate-200 mx-2"></div>

              <div className="flex items-center gap-3">
                <div className="text-right hidden md:block">
                  <p className="text-sm font-bold text-slate-900 leading-none">{user.name}</p>
                  <p className="text-[10px] text-slate-500 uppercase">{user.role.replace('_', ' ')}</p>
                </div>
                <button
                  onClick={() => logout()}
                  className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                  title="Sign Out"
                >
                  <LogOut size={18} />
                </button>
              </div>
            </>
          ) : (
            <div className="flex gap-3">
              <Link to="/login" className="text-sm font-bold text-slate-600 hover:text-brand-600 px-4 py-2">Login</Link>
              <Link to="/signup" className="text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 px-5 py-2 rounded-full shadow-lg shadow-brand-200 transition-all transform hover:-translate-y-0.5">Register</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};
