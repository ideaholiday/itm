import React from 'react';
import { Outlet } from 'react-router-dom';
import { AdminSidebar } from '../../components/AdminSidebar';
import { AdminShell } from '../../components/admin/AdminPrimitives';

export const AdminLayout: React.FC = () => {
  return (
    <AdminShell>
      <div className="flex min-h-screen">
        <AdminSidebar />
        <main className="ml-72 min-h-screen flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1600px] p-6 md:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </AdminShell>
  );
};
