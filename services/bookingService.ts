
import { Booking, BookingStatus, Quote, User, Message, UserRole, PaymentEntry, PaymentMode, Traveler } from '../types';
import { dbHelper } from './firestoreHelper';
import { companyService } from './companyService';
import { notificationService } from './notificationService';

const COLLECTION = 'bookings';

class BookingService {
  private bookingsCache: Booking[] = [];

  async syncAllBookings() {
      this.bookingsCache = await dbHelper.getAll<Booking>(COLLECTION);
  }

  getAllBookingsSync() { return this.bookingsCache; }
  getBookingSync(id: string) { return this.bookingsCache.find(b => b.id === id) || null; }

  async getAllBookings(): Promise<Booking[]> { 
      const bookings = await dbHelper.getAll<Booking>(COLLECTION); 
      this.bookingsCache = bookings;
      return bookings;
  }
  
  async getBooking(id: string): Promise<any | null> {
    // Try Packages first
    let booking = await dbHelper.getById<any>(COLLECTION, id);
    if (booking) {
        booking.type = 'PACKAGE';
    } else {
        // Try Flights
        booking = await dbHelper.getById<any>('flight_bookings', id);
        if (booking) {
            booking.type = 'FLIGHT';
            booking.id = booking.bookingId;
            booking.uniqueRefNo = booking.bookingRef;
        } else {
            // Try Hotels
            booking = await dbHelper.getById<any>('hotel_bookings', id);
            if (booking) {
                booking.type = 'HOTEL';
                booking.id = booking.bookingId;
                booking.uniqueRefNo = booking.bookingRef;
            }
        }
    }

    if(booking) {
        const idx = this.bookingsCache.findIndex(b => b.id === id);
        if(idx !== -1) this.bookingsCache[idx] = booking;
        else this.bookingsCache.push(booking);
    }
    return booking;
  }

  async getBookingsForAgent(agentId: string): Promise<Booking[]> {
    const bookings = await dbHelper.getWhere<Booking>(COLLECTION, 'agentId', '==', agentId);
    return bookings || [];
  }

  /**
   * Fetches all bookings (Flights, Hotels, Packages) for an agent.
   */
  async getAllAgentBookings(agentId: string): Promise<any[]> {
      const [packages, flights, hotels] = await Promise.all([
          dbHelper.getWhere<any>(COLLECTION, 'agentId', '==', agentId),
          dbHelper.getWhere<any>('flight_bookings', 'agentId', '==', agentId),
          dbHelper.getWhere<any>('hotel_bookings', 'agentId', '==', agentId)
      ]);

      const unified: any[] = [
          ...(packages || []).map(b => ({ ...b, type: 'PACKAGE' })),
          ...(flights || []).map(b => ({ ...b, type: 'FLIGHT', id: b.bookingId, uniqueRefNo: b.bookingRef })),
          ...(hotels || []).map(b => ({ ...b, type: 'HOTEL', id: b.bookingId, uniqueRefNo: b.bookingRef }))
      ];

      return unified.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async updateMarkup(bookingId: string, type: 'FLIGHT' | 'HOTEL' | 'PACKAGE', markupAmount: number) {
      const collectionMap = {
          'FLIGHT': 'flight_bookings',
          'HOTEL': 'hotel_bookings',
          'PACKAGE': 'bookings'
      };

      const collection = collectionMap[type];
      const booking = await dbHelper.getById<any>(collection, bookingId);
      
      if (!booking) throw new Error("Booking not found");

      const updates: any = {
          markup: markupAmount,
          updatedAt: new Date().toISOString()
      };

      if (type === 'PACKAGE') {
          updates.sellingPrice = (booking.netCost || 0) + markupAmount;
      } else if (type === 'FLIGHT') {
          // For flights, PublishedPrice is likely the base.
          const basePrice = booking.tboResponse?.Price?.PublishedPrice || booking.totalAmount || 0;
          updates.sellingPrice = basePrice + markupAmount;
      } else if (type === 'HOTEL') {
          const baseAmount = booking.totalAmount || 0;
          updates.sellingPrice = baseAmount + markupAmount;
      }

      await dbHelper.save(collection, { id: bookingId, ...updates });
      this.syncAllBookings();
  }

  async getBookingsForOperator(operatorId: string): Promise<Booking[]> {
    const all = await this.getAllBookings();
    return all.filter(b => b.operatorId === operatorId && b.status !== 'REJECTED');
  }

  async getAllOperatorBookings(operatorId: string): Promise<any[]> {
      const [directPackages, flights, hotels, assignedPackages] = await Promise.all([
          dbHelper.getWhere<any>(COLLECTION, 'agentId', '==', operatorId),
          dbHelper.getWhere<any>('flight_bookings', 'agentId', '==', operatorId),
          dbHelper.getWhere<any>('hotel_bookings', 'agentId', '==', operatorId),
          dbHelper.getWhere<any>(COLLECTION, 'operatorId', '==', operatorId)
      ]);

      const unified: any[] = [
          ...(directPackages || []).map(b => ({ ...b, type: 'PACKAGE' })),
          ...(flights || []).map(b => ({ ...b, type: 'FLIGHT', id: b.bookingId, uniqueRefNo: b.bookingRef })),
          ...(hotels || []).map(b => ({ ...b, type: 'HOTEL', id: b.bookingId, uniqueRefNo: b.bookingRef })),
          ...(assignedPackages || []).filter(b => b.agentId !== operatorId).map(b => ({ ...b, type: 'Fulfillment' }))
      ];

      return unified.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createBookingFromQuote(
      quote: Quote, 
      user: User, 
      travelers?: Traveler[], 
      initialStatus: BookingStatus = 'REQUESTED'
  ): Promise<Booking> {
    // B2B LOGIC: Total Payable by Agent is the NET COST (quote.price).
    // Selling Price is stored for Agent's reference/Client View.
    const totalAmount = quote.price || 0; 
    const sellingPrice = quote.sellingPrice || totalAmount; 
    
    // Advance logic based on Net Cost
    const advanceAmount = Math.ceil(totalAmount * 0.30);
    
    const defaultCompany = await companyService.getDefaultCompany();

    const newBooking: Booking = {
      id: `bk_${Date.now()}_${Math.random().toString(36).substr(2,4)}`,
      quoteId: quote.id || '',
      uniqueRefNo: quote.uniqueRefNo || 'REF-ERR',
      status: initialStatus,
      
      destination: quote.destination || 'Unknown',
      travelDate: quote.travelDate || new Date().toISOString(),
      paxCount: quote.paxCount || 0,
      travelers: travelers || quote.travelers || [],
      itinerary: quote.itinerary || [], 
      serviceDetails: quote.serviceDetails,
      
      netCost: quote.price || 0,
      sellingPrice: sellingPrice,
      currency: quote.currency || 'INR',
      
      paymentStatus: 'PENDING',
      totalAmount: totalAmount, // Agent owes Net Cost
      advanceAmount: advanceAmount,
      paidAmount: 0,
      balanceAmount: totalAmount,
      payments: [],

      agentId: quote.agentId || '',
      agentName: quote.agentName || 'Unknown Agent',
      staffId: quote.staffId || null, 
      
      operatorId: quote.operatorId || null,
      operatorName: quote.operatorName || null,
      
      companyId: defaultCompany.id,
      publicNote: quote.publicNote, // Inherit any existing note

      comments: [{
          id: `msg_${Date.now()}`,
          senderId: user.id,
          senderName: user.name === 'Client' ? 'Client' : 'System',
          senderRole: user.role === UserRole.AGENT ? UserRole.AGENT : UserRole.ADMIN,
          content: `Booking Created. Status: ${initialStatus}.`,
          timestamp: new Date().toISOString(),
          isSystem: true
      }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    await dbHelper.save(COLLECTION, newBooking);
    
    // Direct DB update to break circular dependency with agentService
    await dbHelper.save('quotes', { id: quote.id, status: 'BOOKED', isLocked: true, updatedAt: new Date().toISOString() });
    
    this.syncAllBookings();

    // 1. NOTIFY ADMINS
    const actionLabel = initialStatus === 'ON_HOLD' ? 'Hold Request' : 'Booking Request';
    await notificationService.notifyAdmins(
        `New ${actionLabel}: ${newBooking.uniqueRefNo}`,
        `${newBooking.agentName} has ${initialStatus === 'ON_HOLD' ? 'placed a hold' : 'requested a booking'} for ${newBooking.destination}.`,
        `/booking/${newBooking.id}`,
        'BOOKING'
    );

    // 2. NOTIFY SUPPLIER / OPERATOR (If assigned)
    if (newBooking.operatorId && newBooking.operatorId !== 'admin') {
        const statusMsg = initialStatus === 'ON_HOLD' ? 'placed on HOLD' : 'REQUESTED';
        await notificationService.send(
            newBooking.operatorId,
            `New Booking Alert: ${newBooking.uniqueRefNo}`,
            `A new booking has been ${statusMsg} by ${newBooking.agentName}. Please review availability.`,
            'ALERT',
            `/operator/assigned-bookings`
        );
    }
    
    // 3. Notify Hotel Partners (if direct linked inventory)
    // Find unique supplier IDs from services in itinerary
    const supplierIds = new Set<string>();
    newBooking.itinerary.forEach(day => {
        day.services?.forEach(svc => {
             // Assuming inventory items track supplierId or operatorId in meta/root
             // The inventoryService.ts snapshot logic puts supplier_id in root of ItineraryService
             // But here we rely on the object structure.
             // We need to fetch the service detail or rely on what's in the quote itinerary.
             // For now, let's assume if it's a hotel booking, the primary operatorId covers it.
             // If multi-supplier, this logic needs deeper inspection of itinerary_services table which isn't fully client-side here.
             // Fallback: If operatorId is set, they get the notification.
        });
    });

    return newBooking;
  }

  async requestPublicBooking(quote: Quote, travelers: Traveler[]): Promise<Booking> {
      const clientUser: User = { id: 'public_client', name: 'Client', email: 'client@web.com', role: UserRole.AGENT, isVerified: true };
      return this.createBookingFromQuote(quote, clientUser, travelers);
  }

  async updateStatus(bookingId: string, status: BookingStatus, user: User, reason?: string) {
    const booking = await this.getBooking(bookingId);
    if (!booking) return;

    const updated = {
        ...booking,
        status,
        updatedAt: new Date().toISOString(),
        comments: [...booking.comments, {
            id: `sys_${Date.now()}`,
            senderId: user.id,
            senderName: 'System',
            senderRole: UserRole.ADMIN,
            content: `Status updated to ${status}. ${reason || ''}`,
            timestamp: new Date().toISOString(),
            isSystem: true
        }]
    };

    await dbHelper.save(COLLECTION, updated);
    this.syncAllBookings();

    // Notify Agent
    await notificationService.send(
        booking.agentId,
        `Booking Status Update: ${booking.uniqueRefNo}`,
        `Your booking is now ${status.replace('_', ' ')}. ${reason || ''}`,
        'ALERT',
        `/booking/${booking.id}`
    );

    // Notify Admins for Critical Status Changes
    if (['IN_PROGRESS', 'COMPLETED', 'CANCELLED_NO_REFUND', 'CANCELLED_WITH_REFUND'].includes(status)) {
         await notificationService.notifyAdmins(
            `Booking Status: ${booking.uniqueRefNo}`,
            `Status changed to ${status} by ${user.name}.`,
            `/booking/${booking.id}`,
            'INFO'
        );
    }
  }

  async updateBooking(booking: Booking) {
      // Check if status changed to ON_HOLD or REQUESTED during an update and notify supplier
      // This handles cases where status is updated after creation (e.g. from Hold to Book)
      const oldBooking = await this.getBooking(booking.id);
      
      await dbHelper.save(COLLECTION, { ...booking, updatedAt: new Date().toISOString() });
      this.syncAllBookings();

      if (oldBooking && oldBooking.status !== booking.status) {
          // If Status changed to Confirmed, Requested OR ON_HOLD notify Operator
          if (['CONFIRMED', 'REQUESTED', 'ON_HOLD'].includes(booking.status) && booking.operatorId && booking.operatorId !== 'admin') {
               const msg = booking.status === 'ON_HOLD' ? 'placed on HOLD' : `changed to ${booking.status}`;
               await notificationService.send(
                    booking.operatorId,
                    `Booking Update: ${booking.uniqueRefNo}`,
                    `Booking status ${msg}. Please proceed accordingly.`,
                    'SUCCESS',
                    `/operator/assigned-bookings`
                );
          }
      }
  }

  async recordPayment(
      bookingId: string, 
      amount: number, 
      mode: PaymentMode, 
      reference: string, 
      user: User,
      verificationStatus: 'VERIFIED' | 'FAILED_VERIFY' | 'PENDING' = 'VERIFIED',
      source: 'WEBHOOK' | 'MANUAL' | 'SYSTEM' = 'MANUAL'
  ) {
      const booking = await this.getBooking(bookingId);
      if (!booking) return;

      if (booking.payments.some(p => p.reference === reference)) {
          console.warn("Duplicate payment attempt detected", reference);
          return;
      }

      const type = (booking.paidAmount === 0 && amount < booking.totalAmount) ? 'ADVANCE' : 'FULL';
      const companyId = booking.companyId || (await companyService.getDefaultCompany()).id;
      const receiptNumber = await companyService.generateNextReceiptNumber(companyId);

      const entry: PaymentEntry = {
          id: `pay_${Date.now()}_${Math.random().toString(36).substr(2,4)}`,
          type,
          amount,
          date: new Date().toISOString(),
          mode,
          reference,
          receiptNumber,
          recordedBy: user.id,
          companyId,
          verificationStatus, 
          source
      };

      const newPaid = booking.paidAmount + amount;
      const total = booking.totalAmount;
      const paid = Math.round(newPaid * 100) / 100;
      
      let newStatus = booking.paymentStatus;
      
      if (paid >= (total - 0.5)) { 
          newStatus = 'PAID_IN_FULL';
      } else if (paid > 0) {
          newStatus = 'PARTIALLY_PAID';
      }

      const updated = {
          ...booking,
          payments: [...booking.payments, entry],
          paidAmount: paid,
          balanceAmount: Math.max(0, total - paid),
          paymentStatus: newStatus,
          updatedAt: new Date().toISOString()
      };

      await dbHelper.save(COLLECTION, updated);
      this.syncAllBookings();

      // NOTIFY ADMINS
      await notificationService.notifyAdmins(
          `Payment Received: ${booking.uniqueRefNo}`,
          `Amount: ${booking.currency} ${amount} via ${mode}.`,
          `/booking/${booking.id}`,
          'PAYMENT'
      );
      
      // NOTIFY AGENT (Confirmation)
      await notificationService.send(
          booking.agentId,
          `Payment Successful`,
          `We received payment of ${booking.currency} ${amount} for booking ${booking.uniqueRefNo}.`,
          'SUCCESS',
          `/booking/${booking.id}`
      );
  }

  async requestCancellation(bookingId: string, reason: string, user: User) {
    const booking = await this.getBooking(bookingId);
    if (!booking) return;

    const updated = {
        ...booking,
        status: 'CANCELLATION_REQUESTED' as BookingStatus,
        updatedAt: new Date().toISOString(),
        cancellation: {
            requestedBy: user.id,
            requestedAt: new Date().toISOString(),
            reason: reason,
            refundStatus: 'PENDING' as any
        }
    };

    await dbHelper.save(COLLECTION, updated);
    this.syncAllBookings();

    // NOTIFY ADMINS
    await notificationService.notifyAdmins(
        `Cancellation Request: ${booking.uniqueRefNo}`,
        `Reason: ${reason}`,
        `/booking/${booking.id}`,
        'WARNING'
    );
  }

  async addComment(bookingId: string, message: Message) {
    const booking = await this.getBooking(bookingId);
    if (!booking) return;
    
    const updated = { ...booking, comments: [...booking.comments, message] };
    await dbHelper.save(COLLECTION, updated);
    this.syncAllBookings();
  }
}

export const bookingService = new BookingService();
