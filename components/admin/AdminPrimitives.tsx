import React from 'react';
import { cn } from '@/components/travel/TravelPrimitives';

export const AdminShell: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <div className={cn('admin-shell-bg min-h-screen', className)}>{children}</div>
);

export const AdminPanel: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <section className={cn('admin-panel', className)}>{children}</section>
);

export const AdminPanelDark: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <section className={cn('admin-panel-dark', className)}>{children}</section>
);

export const AdminStatCard: React.FC<{
    title: string;
    value: React.ReactNode;
    detail?: React.ReactNode;
    icon: React.ReactNode;
    className?: string;
}> = ({ title, value, detail, icon, className }) => (
    <AdminPanel className={cn('p-5 transition-transform duration-300 hover:-translate-y-1', className)}>
        <div className="flex items-start justify-between gap-4">
            <div>
                <div className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">{title}</div>
                <div className="admin-title mt-3 text-3xl font-extrabold text-slate-900">{value}</div>
                {detail ? <div className="mt-2 text-sm font-medium text-slate-500">{detail}</div> : null}
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white">{icon}</div>
        </div>
    </AdminPanel>
);
