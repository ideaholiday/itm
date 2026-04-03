
import { Destination, Hotel, PricingRule, Transfer, Activity, Visa, FixedPackage, User, ItineraryTemplate, SystemNotification, Vehicle, UserRole } from '../types';
import { dbHelper } from './firestoreHelper';
import { idGeneratorService } from './idGenerator';

const COLLECTIONS = {
    DESTINATIONS: 'destinations',
    HOTELS: 'hotels',
    ACTIVITIES: 'activities',
    TRANSFERS: 'transfers',
    VISAS: 'visas',
    PACKAGES: 'fixed_packages',
    TEMPLATES: 'system_templates',
    USERS: 'users',
    SETTINGS: 'system_settings',
    NOTIFICATIONS: 'system_notifications',
    VEHICLES: 'vehicles'
};

class AdminService {
    private cache: {
        destinations: Destination[];
        hotels: Hotel[];
        activities: Activity[];
        transfers: Transfer[];
        visas: Visa[];
        packages: FixedPackage[];
        templates: ItineraryTemplate[];
        users: User[];
        pricingRule: PricingRule | null;
        notifications: SystemNotification[];
        vehicles: Vehicle[];
    } = { destinations: [], hotels: [], activities: [], transfers: [], visas: [], packages: [], templates: [], users: [], pricingRule: null, notifications: [], vehicles: [] };

    private normalizeUserRole(role?: string): UserRole {
        const normalizedRole = (role || '').trim().toUpperCase().replace(/[\s-]+/g, '_');

        if (Object.values(UserRole).includes(normalizedRole as UserRole)) {
            return normalizedRole as UserRole;
        }

        return UserRole.AGENT;
    }

    private getDashboardRoute(role: UserRole): string {
        switch (role) {
            case UserRole.ADMIN:
            case UserRole.STAFF:
                return '/admin/dashboard';
            case UserRole.OPERATOR:
                return '/operator/dashboard';
            case UserRole.HOTEL_PARTNER:
                return '/partner/dashboard';
            case UserRole.AGENT:
            default:
                return '/agent/dashboard';
        }
    }

    private normalizeUser(user: Partial<User>): User {
        const role = this.normalizeUserRole(typeof user.role === 'string' ? user.role : undefined);
        const joinedAt = user.joinedAt || new Date().toISOString();

        return {
            ...user,
            id: user.id || `u_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
            name: user.name || user.email?.split('@')[0] || 'Unnamed User',
            email: user.email || '',
            role,
            isVerified: user.isVerified ?? true,
            status: user.status || 'ACTIVE',
            companyName: user.companyName || '',
            phone: user.phone || '',
            city: user.city || '',
            state: user.state || '',
            joinedAt,
            updatedAt: user.updatedAt || joinedAt,
            dashboardRoute: user.dashboardRoute || this.getDashboardRoute(role),
            creditLimit: typeof user.creditLimit === 'number' ? user.creditLimit : 0,
            walletBalance: typeof user.walletBalance === 'number' ? user.walletBalance : 0,
            assignedDestinations: Array.isArray(user.assignedDestinations) ? user.assignedDestinations : [],
            permissions: Array.isArray(user.permissions) ? user.permissions : [],
            partnerType: user.partnerType === 'TRANSPORT' ? 'TRANSPORT' : 'HOTEL',
            linkedInventoryIds: Array.isArray(user.linkedInventoryIds) ? user.linkedInventoryIds : [],
        };
    }

    private normalizeTransferType(rawType?: string): 'PVT' | 'SIC' {
        const normalizedType = (rawType || '').trim().toUpperCase();

        if (normalizedType === 'SIC' || normalizedType === 'SHARED' || normalizedType === 'SHARED (SIC)') {
            return 'SIC';
        }

        return 'PVT';
    }

    private normalizeTransfer(transfer: Partial<Transfer> & { createdBy?: string; city?: string }): Transfer {
        const transferName = transfer.transferName || transfer.name || 'Unnamed Transfer';
        const costPrice = typeof transfer.costPrice === 'number'
            ? transfer.costPrice
            : typeof (transfer as any).cost === 'number'
                ? Number((transfer as any).cost)
                : 0;

        return {
            ...transfer,
            id: transfer.id || `t_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            transferName,
            name: transfer.name || transferName,
            destinationId: transfer.destinationId || '',
            transferType: this.normalizeTransferType(transfer.transferType),
            vehicleType: transfer.vehicleType || 'Other',
            maxPassengers: typeof transfer.maxPassengers === 'number' ? transfer.maxPassengers : 0,
            luggageCapacity: typeof transfer.luggageCapacity === 'number' ? transfer.luggageCapacity : 0,
            costPrice,
            currency: transfer.currency || 'INR',
            costBasis: transfer.costBasis === 'Per Person' ? 'Per Person' : 'Per Vehicle',
            nightSurcharge: typeof transfer.nightSurcharge === 'number' ? transfer.nightSurcharge : 0,
            isActive: transfer.isActive !== false,
            description: transfer.description || '',
            notes: transfer.notes || '',
            meetingPoint: transfer.meetingPoint || '',
            imageUrl: transfer.imageUrl || '',
            season: transfer.season || 'All Year',
            validFrom: transfer.validFrom || new Date().toISOString().split('T')[0],
            validTo: transfer.validTo || new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
            type: 'TRANSFER',
            operatorId: transfer.operatorId || transfer.createdBy || 'admin',
            operatorName: transfer.operatorName || 'System Admin',
            status: transfer.status || 'APPROVED',
            version: transfer.version || 1,
            isCurrent: transfer.isCurrent !== false,
            productId: transfer.productId || '',
            createdAt: transfer.createdAt || new Date().toISOString(),
        };
    }

    async syncAllFromCloud() {
        const [d, h, a, t, v, p, tp, u, pr, n, vh] = await Promise.all([
            dbHelper.getAll<Destination>(COLLECTIONS.DESTINATIONS),
            dbHelper.getAll<Hotel>(COLLECTIONS.HOTELS),
            dbHelper.getAll<Activity>(COLLECTIONS.ACTIVITIES),
            dbHelper.getAll<Transfer>(COLLECTIONS.TRANSFERS),
            dbHelper.getAll<Visa>(COLLECTIONS.VISAS),
            dbHelper.getAll<FixedPackage>(COLLECTIONS.PACKAGES),
            dbHelper.getAll<ItineraryTemplate>(COLLECTIONS.TEMPLATES),
            dbHelper.getAll<User>(COLLECTIONS.USERS),
            dbHelper.getById<PricingRule>(COLLECTIONS.SETTINGS, 'pricing_rule'),
            dbHelper.getAll<SystemNotification>(COLLECTIONS.NOTIFICATIONS),
            dbHelper.getAll<Vehicle>(COLLECTIONS.VEHICLES)
        ]);
        this.cache.destinations = d;
        this.cache.hotels = h;
        this.cache.activities = a;
        this.cache.transfers = t.map((transfer) => this.normalizeTransfer(transfer));
        this.cache.visas = v;
        this.cache.packages = p;
        this.cache.templates = tp;
        this.cache.users = u.map((user) => this.normalizeUser(user));
        this.cache.pricingRule = pr || {
            id: 'pricing_rule',
            name: 'Default',
            markupType: 'Percentage',
            companyMarkup: 10,
            agentMarkup: 10,
            gstPercentage: 5,
            roundOff: 'Nearest 10',
            isActive: true,
            wizardSettings: {
                hotelRates: { 'Budget': 2500, '3 Star': 4000, '4 Star': 6500, '5 Star': 12000, 'Luxury': 25000 },
                vehicleRates: {
                    sedan: { perKm: 12, driverAllowance: 300 },
                    suv: { perKm: 16, driverAllowance: 350 },
                    tempo: { perKm: 22, driverAllowance: 400 },
                    minibus: { perKm: 30, driverAllowance: 500 }
                },
                tollParkingPerDay: 500,
                defaultGuideFee: 0
            }
        };
        this.cache.notifications = n;
        this.cache.vehicles = vh;
    }

    // --- SYNC ACCESSORS (From Cache) ---
    getDestinationsSync(): Destination[] { return this.cache.destinations; }
    getHotelsSync(): Hotel[] { return this.cache.hotels; }
    getActivitiesSync(): Activity[] { return this.cache.activities; }
    getTransfersSync(): Transfer[] { return this.cache.transfers; }
    getVisasSync(): Visa[] { return this.cache.visas; }
    getFixedPackagesSync(): FixedPackage[] { return this.cache.packages; }
    getSystemTemplatesSync(): ItineraryTemplate[] { return this.cache.templates; }
    getUsersSync(): User[] { return this.cache.users; }
    getPricingRuleSync(): PricingRule { return this.cache.pricingRule!; }
    getNotificationsSync(): SystemNotification[] { return this.cache.notifications; }
    getVehiclesSync(): Vehicle[] { return this.cache.vehicles; }

    // --- DESTINATIONS ---
    async getDestinations(): Promise<Destination[]> {
        const data = await dbHelper.getAll<Destination>(COLLECTIONS.DESTINATIONS);
        this.cache.destinations = data;
        return data;
    }

    async saveDestination(dest: Destination) {
        if (!dest.id) dest.id = await idGeneratorService.generateUniqueId('ADMIN');
        await dbHelper.save(COLLECTIONS.DESTINATIONS, dest);
        this.syncAllFromCloud(); // Background update
    }

    async deleteDestination(id: string) {
        await dbHelper.delete(COLLECTIONS.DESTINATIONS, id);
        this.syncAllFromCloud();
    }

    // --- HOTELS ---
    async getHotels(): Promise<Hotel[]> {
        const data = await dbHelper.getAll<Hotel>(COLLECTIONS.HOTELS);
        this.cache.hotels = data;
        return data;
    }

    async saveHotel(hotel: Hotel) {
        if (!hotel.id) hotel.id = `h_${Date.now()}`;
        await dbHelper.save(COLLECTIONS.HOTELS, hotel);
        this.syncAllFromCloud();
    }
    async deleteHotel(id: string) { await dbHelper.delete(COLLECTIONS.HOTELS, id); this.syncAllFromCloud(); }

    // --- ACTIVITIES ---
    async getActivities(): Promise<Activity[]> {
        const data = await dbHelper.getAll<Activity>(COLLECTIONS.ACTIVITIES);
        this.cache.activities = data;
        return data;
    }

    async saveActivity(activity: Activity) {
        if (!activity.id) activity.id = `a_${Date.now()}`;
        await dbHelper.save(COLLECTIONS.ACTIVITIES, activity);
        this.syncAllFromCloud();
    }
    async deleteActivity(id: string) { await dbHelper.delete(COLLECTIONS.ACTIVITIES, id); this.syncAllFromCloud(); }

    // --- TRANSFERS ---
    async getTransfers(): Promise<Transfer[]> {
        const data = await dbHelper.getAll<Transfer>(COLLECTIONS.TRANSFERS);
        const normalizedTransfers = data.map((transfer) => this.normalizeTransfer(transfer));
        this.cache.transfers = normalizedTransfers;
        return normalizedTransfers;
    }

    async saveTransfer(transfer: Transfer) {
        const normalizedTransfer = this.normalizeTransfer(transfer);
        await dbHelper.save(COLLECTIONS.TRANSFERS, normalizedTransfer);
        this.syncAllFromCloud();
    }
    async deleteTransfer(id: string) { await dbHelper.delete(COLLECTIONS.TRANSFERS, id); this.syncAllFromCloud(); }

    // --- VISAS ---
    async getVisas(): Promise<Visa[]> {
        const data = await dbHelper.getAll<Visa>(COLLECTIONS.VISAS);
        this.cache.visas = data;
        return data;
    }
    async saveVisa(visa: Visa) {
        if (!visa.id) visa.id = `v_${Date.now()}`;
        await dbHelper.save(COLLECTIONS.VISAS, visa);
        this.syncAllFromCloud();
    }
    async deleteVisa(id: string) { await dbHelper.delete(COLLECTIONS.VISAS, id); this.syncAllFromCloud(); }

    // --- PACKAGES ---
    async getFixedPackages(): Promise<FixedPackage[]> {
        const data = await dbHelper.getAll<FixedPackage>(COLLECTIONS.PACKAGES);
        this.cache.packages = data;
        return data;
    }
    async saveFixedPackage(pkg: FixedPackage) {
        if (!pkg.id) pkg.id = `pkg_${Date.now()}`;
        await dbHelper.save(COLLECTIONS.PACKAGES, pkg);
        this.syncAllFromCloud();
    }
    async deleteFixedPackage(id: string) { await dbHelper.delete(COLLECTIONS.PACKAGES, id); this.syncAllFromCloud(); }

    // --- TEMPLATES ---
    async getSystemTemplates(): Promise<ItineraryTemplate[]> {
        const data = await dbHelper.getAll<ItineraryTemplate>(COLLECTIONS.TEMPLATES);
        this.cache.templates = data;
        return data;
    }
    async saveSystemTemplate(template: ItineraryTemplate) {
        if (!template.id) template.id = `tpl_${Date.now()}`;
        await dbHelper.save(COLLECTIONS.TEMPLATES, template);
        this.syncAllFromCloud();
    }
    async deleteSystemTemplate(id: string) { await dbHelper.delete(COLLECTIONS.TEMPLATES, id); this.syncAllFromCloud(); }

    // --- SETTINGS (Pricing) ---
    async getPricingRule(): Promise<PricingRule> {
        const rule = await dbHelper.getById<PricingRule>(COLLECTIONS.SETTINGS, 'pricing_rule');
        const finalRule = rule || {
            id: 'pricing_rule',
            name: 'Default',
            markupType: 'Percentage',
            companyMarkup: 10,
            agentMarkup: 10,
            gstPercentage: 5,
            roundOff: 'Nearest 10',
            isActive: true,
            wizardSettings: {
                hotelRates: { 'Budget': 2500, '3 Star': 4000, '4 Star': 6500, '5 Star': 12000, 'Luxury': 25000 },
                vehicleRates: {
                    sedan: { perKm: 12, driverAllowance: 300 },
                    suv: { perKm: 16, driverAllowance: 350 },
                    tempo: { perKm: 22, driverAllowance: 400 },
                    minibus: { perKm: 30, driverAllowance: 500 }
                },
                tollParkingPerDay: 500,
                defaultGuideFee: 0
            }
        };
        this.cache.pricingRule = finalRule;
        return finalRule;
    }
    async savePricingRule(rule: PricingRule) {
        await dbHelper.save(COLLECTIONS.SETTINGS, rule);
        this.syncAllFromCloud();
    }

    // --- USERS ---
    async getUsers(): Promise<User[]> {
        const data = await dbHelper.getAll<User>(COLLECTIONS.USERS);
        const normalizedUsers = data.map((user) => this.normalizeUser(user));
        this.cache.users = normalizedUsers;
        return normalizedUsers;
    }

    async saveUser(user: Partial<User>) {
        const normalizedUser = this.normalizeUser(user);
        await dbHelper.save(COLLECTIONS.USERS, normalizedUser);
        this.syncAllFromCloud();
    }
    async deleteUser(id: string) { await dbHelper.delete(COLLECTIONS.USERS, id); this.syncAllFromCloud(); }

    // --- SYSTEM NOTIFICATIONS ---
    async getActiveNotifications(): Promise<SystemNotification[]> {
        const all = await dbHelper.getAll<SystemNotification>(COLLECTIONS.NOTIFICATIONS);
        this.cache.notifications = all;
        return all.filter(n => n.isActive);
    }

    async saveNotification(notif: Partial<SystemNotification>) {
        if (!notif.id) {
            notif.id = `msg_${Date.now()}`;
            notif.createdAt = new Date().toISOString();
        }
        // Fixed Typo: COLCTIONS -> COLLECTIONS
        await dbHelper.save(COLLECTIONS.NOTIFICATIONS, notif as SystemNotification);
        // Refresh cache in background
        const all = await dbHelper.getAll<SystemNotification>(COLLECTIONS.NOTIFICATIONS);
        this.cache.notifications = all;
    }

    async deleteNotification(id: string) {
        await dbHelper.delete(COLLECTIONS.NOTIFICATIONS, id);
        const all = await dbHelper.getAll<SystemNotification>(COLLECTIONS.NOTIFICATIONS);
        this.cache.notifications = all;
    }

    // --- VEHICLES ---
    async getVehicles(): Promise<Vehicle[]> {
        const data = await dbHelper.getAll<Vehicle>(COLLECTIONS.VEHICLES);
        this.cache.vehicles = data;
        return data;
    }

    async saveVehicle(vehicle: Vehicle) {
        if (!vehicle.id) vehicle.id = `v_${Date.now()}`;
        await dbHelper.save(COLLECTIONS.VEHICLES, vehicle);
        this.syncAllFromCloud();
    }

    async deleteVehicle(id: string) {
        await dbHelper.delete(COLLECTIONS.VEHICLES, id);
        this.syncAllFromCloud();
    }
}

export const adminService = new AdminService();
