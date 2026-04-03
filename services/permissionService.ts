
import { User, Permission, UserRole } from '../types';
import { profileService } from './profileService';
import { auditLogService } from './auditLogService';

export const ALL_PERMISSIONS: { key: Permission; label: string; description: string }[] = [
  // --- INVENTORY MANAGEMENT ---
  { key: 'MANAGE_DESTINATIONS', label: 'Manage Destinations', description: 'Add/Edit Countries and Cities.' },
  { key: 'MANAGE_HOTELS', label: 'Manage Hotel Rates', description: 'Edit Hotel contracts and rates.' },
  { key: 'MANAGE_SIGHTSEEING', label: 'Manage Sightseeing', description: 'Edit Activities and Tours.' },
  { key: 'MANAGE_TRANSFERS', label: 'Manage Transfers', description: 'Edit Vehicle fleet and pricing.' },
  { key: 'MANAGE_PACKAGES', label: 'Manage Fixed Packages', description: 'Create and edit group tour packages.' },
  { key: 'MANAGE_VISA', label: 'Manage Visa Info', description: 'Update Visa requirements and pricing.' },
  { key: 'APPROVE_INVENTORY', label: 'Approve Inventory', description: 'Review and approve operator submissions.' },
  
  // --- OPERATIONS & FINANCE ---
  { key: 'MANAGE_BOOKINGS', label: 'Manage Bookings', description: 'View, Edit, and Assign Operators to bookings.' },
  { key: 'MANAGE_CONTRACTS', label: 'Manage Contracts', description: 'Access Supplier/DMC Contracts.' },
  { key: 'VIEW_GST_REPORTS', label: 'View GST Reports', description: 'Access Tax Reports and Compliance.' },
  { key: 'VIEW_FINANCE_REPORTS', label: 'View P&L', description: 'Access to Profit & Loss reports.' },
  { key: 'VIEW_PAYMENTS', label: 'View Payments', description: 'Read-only access to transaction history.' },
  
  // --- ADMIN CORE ---
  { key: 'ASSIGN_OPERATOR', label: 'Assign Operators', description: 'Can assign ground operators to bookings.' },
  { key: 'APPROVE_CANCELLATION', label: 'Approve Cancellations', description: 'Can process refunds and penalties.' },
  { key: 'MANAGE_COMPANIES', label: 'Manage Companies', description: 'Add/Edit legal entities and GST settings.' },
  { key: 'VIEW_AUDIT_LOGS', label: 'View Audit Logs', description: 'Access to system security logs.' },
  
  // --- TOOLS ---
  { key: 'MANAGE_VISITING_CARDS', label: 'Scan Cards', description: 'Access Visiting Card Scanner and Contact Manager.' },
  { key: 'DOWNLOAD_VISITING_CARDS', label: 'Download Contacts', description: 'Permission to export/download contact datasets.' },
];

class PermissionService {
  
  hasPermission(user: User, permission: Permission): boolean {
    if (user.role === UserRole.ADMIN) return true; // Admin has all
    if (user.role === UserRole.STAFF) {
      return user.permissions?.includes(permission) || false;
    }
    return false; // Agents/Operators generally don't use this system, strict roles apply
  }

  updatePermissions(userId: string, permissions: Permission[]) {
    const user = profileService.getUser(userId);
    const oldPerms = user?.permissions;
    
    profileService.updateProfileDetails(userId, { permissions });

    if (user) {
        // AUDIT LOG
        const adminUser: User = { id: 'admin_sys', name: 'Admin', role: UserRole.ADMIN, email: '', isVerified: true };
        auditLogService.logAction({
            entityType: 'PERMISSION',
            entityId: userId,
            action: 'PERMISSIONS_UPDATED',
            description: `Permissions updated for ${user.name}.`,
            user: adminUser,
            previousValue: oldPerms,
            newValue: permissions
        });
    }
  }
}

export const permissionService = new PermissionService();
