import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  BookCheck,
  Box,
  Briefcase,
  Building,
  Camera,
  Car,
  Coins,
  FileBarChart,
  FileSpreadsheet,
  FileText,
  Globe,
  Hotel,
  Layers,
  Layout,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Map as MapIcon,
  Package,
  PenTool,
  PieChart,
  Scan,
  ScrollText,
  Shield,
  ShieldCheck,
  Sparkles,
  Store,
  User,
  UserCog,
  Users,
  MessageCircle,
  Zap,
  Megaphone,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Permission, UserRole } from '../types';
import { permissionService } from '../services/permissionService';

type NavItem = {
  icon: React.ReactNode;
  label: string;
  path: string;
  roles: UserRole[];
  section: string;
  permission?: Permission;
};

export const AdminSidebar: React.FC = () => {
  const { logout, user } = useAuth();

  const isFullAdmin = user?.role === UserRole.ADMIN || user?.role === UserRole.STAFF;
  const isOperator = user?.role === UserRole.OPERATOR;
  const isPartner = user?.role === UserRole.HOTEL_PARTNER;

  const navItems: NavItem[] = [
    { icon: <LayoutDashboard size={18} />, label: 'Dashboard', path: '/admin/dashboard', roles: [UserRole.ADMIN, UserRole.STAFF, UserRole.AGENT, UserRole.OPERATOR, UserRole.HOTEL_PARTNER], section: 'Overview' },
    { icon: <Activity size={18} />, label: 'Ops Center', path: '/admin/ops-dashboard', roles: [UserRole.ADMIN, UserRole.STAFF, UserRole.OPERATOR], section: 'Overview' },

    { icon: <Shield size={18} />, label: 'Users & Roles', path: '/admin/users', roles: [UserRole.ADMIN], section: 'People' },
    { icon: <Users size={18} />, label: 'Agents', path: '/admin/agents', roles: [UserRole.ADMIN], section: 'People' },
    { icon: <Briefcase size={18} />, label: 'DMCs', path: '/admin/operators', roles: [UserRole.ADMIN], section: 'People' },
    { icon: <Store size={18} />, label: 'Hotel Partners', path: '/admin/partners', roles: [UserRole.ADMIN, UserRole.STAFF], section: 'People' },
    { icon: <UserCog size={18} />, label: 'Staff Permissions', path: '/admin/staff', roles: [UserRole.ADMIN], section: 'People' },
    { icon: <Building size={18} />, label: 'Companies', path: '/admin/companies', roles: [UserRole.ADMIN], permission: 'MANAGE_COMPANIES', section: 'People' },
    { icon: <ShieldCheck size={18} />, label: 'Audit Logs', path: '/admin/audit', roles: [UserRole.ADMIN], permission: 'VIEW_AUDIT_LOGS', section: 'People' },

    { icon: <ScrollText size={18} />, label: 'Contracts', path: '/admin/contracts', roles: [UserRole.ADMIN, UserRole.STAFF, UserRole.HOTEL_PARTNER], permission: 'MANAGE_CONTRACTS', section: 'Revenue' },
    { icon: <PenTool size={18} />, label: 'Contract Approvals', path: '/admin/contract-approvals', roles: [UserRole.ADMIN, UserRole.STAFF], permission: 'MANAGE_CONTRACTS', section: 'Revenue' },
    { icon: <PieChart size={18} />, label: 'P&L Reports', path: '/admin/pl-reports', roles: [UserRole.ADMIN], permission: 'VIEW_FINANCE_REPORTS', section: 'Revenue' },
    { icon: <FileBarChart size={18} />, label: 'GST Reports', path: '/admin/gst-reports', roles: [UserRole.ADMIN, UserRole.STAFF], permission: 'VIEW_GST_REPORTS', section: 'Revenue' },
    { icon: <FileSpreadsheet size={18} />, label: 'Financial Ledger', path: '/admin/financial-ledger-export', roles: [UserRole.ADMIN], permission: 'EXPORT_ACCOUNTING', section: 'Revenue' },
    { icon: <Bell size={18} />, label: 'Payment Reminders', path: '/admin/reminders', roles: [UserRole.ADMIN], section: 'Revenue' },

    { icon: <BookCheck size={18} />, label: 'Bookings', path: '/admin/bookings', roles: [UserRole.ADMIN, UserRole.STAFF], permission: 'MANAGE_BOOKINGS', section: 'Operations' },
    { icon: <ListChecks size={18} />, label: 'Approvals', path: '/admin/approvals', roles: [UserRole.ADMIN, UserRole.STAFF], permission: 'APPROVE_INVENTORY', section: 'Operations' },
    { icon: <ListChecks size={18} />, label: 'Work Queue', path: '/operator/work-queue', roles: [UserRole.OPERATOR], section: 'Operations' },
    { icon: <Box size={18} />, label: 'My Inventory', path: '/operator/inventory', roles: [UserRole.OPERATOR], section: 'Operations' },
    { icon: <User size={18} />, label: 'My Profile', path: '/operator/profile', roles: [UserRole.OPERATOR], section: 'Operations' },

    { icon: <FileText size={18} />, label: 'Tour Wizard', path: '/agent/tour-wizard', roles: [UserRole.ADMIN, UserRole.STAFF, UserRole.AGENT], section: 'Builder' },
    { icon: <Layout size={18} />, label: 'Itinerary Builder', path: '/agent/builder', roles: [UserRole.ADMIN, UserRole.STAFF, UserRole.AGENT], section: 'Builder' },

    { icon: <MapIcon size={18} />, label: 'Destinations', path: '/admin/destinations', roles: [UserRole.ADMIN, UserRole.STAFF, UserRole.AGENT, UserRole.OPERATOR], permission: 'MANAGE_DESTINATIONS', section: 'Inventory' },
    { icon: <Hotel size={18} />, label: 'Hotels & Rates', path: '/admin/hotels', roles: [UserRole.ADMIN, UserRole.STAFF, UserRole.AGENT, UserRole.OPERATOR, UserRole.HOTEL_PARTNER], permission: 'MANAGE_HOTELS', section: 'Inventory' },
    { icon: <Car size={18} />, label: 'Transfers', path: '/admin/transfers', roles: [UserRole.ADMIN, UserRole.STAFF, UserRole.AGENT, UserRole.OPERATOR, UserRole.HOTEL_PARTNER], permission: 'MANAGE_TRANSFERS', section: 'Inventory' },
    { icon: <Car size={18} />, label: 'Vehicles', path: '/admin/vehicles', roles: [UserRole.ADMIN, UserRole.STAFF], section: 'Inventory' },
    { icon: <Camera size={18} />, label: 'Sightseeing', path: '/admin/sightseeing', roles: [UserRole.ADMIN, UserRole.STAFF, UserRole.AGENT, UserRole.OPERATOR, UserRole.HOTEL_PARTNER], permission: 'MANAGE_SIGHTSEEING', section: 'Inventory' },
    { icon: <Package size={18} />, label: 'Fixed Packages', path: '/admin/packages', roles: [UserRole.ADMIN, UserRole.STAFF, UserRole.AGENT, UserRole.OPERATOR], permission: 'MANAGE_PACKAGES', section: 'Inventory' },
    { icon: <Layers size={18} />, label: 'Itinerary Templates', path: '/admin/templates', roles: [UserRole.ADMIN, UserRole.STAFF], section: 'Inventory' },
    { icon: <Sparkles size={18} />, label: 'Quick Quote Templates', path: '/admin/quick-templates', roles: [UserRole.ADMIN, UserRole.STAFF], section: 'Inventory' },
    { icon: <FileText size={18} />, label: 'Visa Info', path: '/admin/visa', roles: [UserRole.ADMIN, UserRole.STAFF, UserRole.AGENT, UserRole.OPERATOR], permission: 'MANAGE_VISA', section: 'Inventory' },
    { icon: <Coins size={18} />, label: 'Currency Rates', path: '/admin/currency', roles: [UserRole.ADMIN, UserRole.STAFF], section: 'Inventory' },

    { icon: <Scan size={18} />, label: 'Visiting Cards', path: '/admin/visiting-cards', roles: [UserRole.ADMIN, UserRole.STAFF], permission: 'MANAGE_VISITING_CARDS', section: 'Tools' },

  ];

  const visibleItems = navItems.filter((item) => {
    if (!user) return false;
    if (!item.roles.includes(user.role)) return false;
    if (user.role === UserRole.STAFF && item.permission) {
      return permissionService.hasPermission(user, item.permission);
    }
    return true;
  });

  const sections = Array.from(new Set(visibleItems.map((item) => item.section)));

  return (
    <aside className="fixed left-0 top-0 flex h-screen w-72 flex-col border-r border-slate-800/80 bg-slate-950 text-slate-300">
      <div className="border-b border-slate-800/80 p-6">
        <div className="admin-chip mb-4 bg-white/10 text-sky-200">Idea Holiday CMS</div>
        <h1 className="admin-title text-2xl font-extrabold text-white">Control Workspace</h1>
        <p className="mt-2 text-sm text-slate-400">
          {isFullAdmin ? 'Admin control center' : isOperator ? 'Operations console' : isPartner ? 'Partner extranet' : 'Portal'}
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-4 py-5">
        <div className="space-y-6">
          {sections.map((section) => (
            <div key={section}>
              <div className="px-3 text-[10px] font-black uppercase tracking-[0.22em] text-slate-500">{section}</div>
              <ul className="mt-3 space-y-1">
                {visibleItems
                  .filter((item) => item.section === section)
                  .map((item) => (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        className={({ isActive }) =>
                          `group flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition-all ${
                            isActive
                              ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow-lg shadow-sky-900/20'
                              : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                          }`
                        }
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-current group-hover:bg-white/10">
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </NavLink>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <div className="border-t border-slate-800/80 p-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-300">
              <Globe size={18} />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-white">{user?.name || 'User'}</div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">{user?.role?.replace('_', ' ')}</div>
            </div>
          </div>

          {user?.uniqueId ? (
            <div className="mt-3 rounded-xl bg-slate-950 px-3 py-2 font-mono text-[11px] text-sky-300">
              {user.uniqueId}
            </div>
          ) : null}

          <button
            onClick={() => logout()}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm font-bold text-slate-300 transition hover:border-red-500/40 hover:text-red-400"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
};
