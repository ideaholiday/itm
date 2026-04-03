import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
    Building2, 
    Users, 
    CreditCard, 
    ArrowLeft, 
    CheckCircle, 
    ShieldCheck, 
    Mail, 
    Phone, 
    Info, 
    ChevronRight, 
    Wifi, 
    Coffee, 
    Star, 
    IndianRupee, 
    Clock, 
    Briefcase,
    Shield,
    Lock,
    MapPin,
    Calendar,
    ArrowRight,
    RefreshCw,
    UserCircle,
    Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { tboApi } from '@/services/tboApi';
import { useAuth } from '@/hooks/useAuth';
import { TravelNotice, TravelPage, TravelPanel, TravelPanelSoft, cn, TravelButton, TravelEmptyState } from '@/components/travel/TravelPrimitives';

interface HotelGuest {
    title: string;
    firstName: string;
    lastName: string;
    age: number;
    isChild: boolean;
    roomIndex: number;
}

export const HotelBooking: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user } = useAuth();

    // Support both direct results-to-booking and details-to-booking state structures
    const state = location.state || {};
    const resultIndex = state.resultIndex;
    const searchId = state.searchId;
    const queryParams = state.queryParams;
    
    // Normalize hotel data from either search results or details
    const hotelCode = state.hotelCode || state.hotelId;
    const hotelName = state.hotelData?.HotelName || state.hotelName;
    const hotelAddress = state.hotelData?.Address || state.address;
    const hotelImage = state.hotelData?.HotelPicture || state.hotelImage || (state.details?.imageUrls?.[0]);
    const starRating = state.hotelData?.StarRating || state.details?.starRating || 5;

    // Room context
    const initialSelectedRoom = state.selectedRoom;
    const roomsFromDetails = state.details?.roomTypes || state.detailsData?.rooms || state.detailsData?.hotelDetails?.Rooms || [];

    const [loading, setLoading] = useState(false);
    const [bookingStep, setBookingStep] = useState<'ROOMS' | 'GUESTS' | 'PAYMENT' | 'SUCCESS'>('ROOMS');
    const [selectedRoom, setSelectedRoom] = useState<any>(initialSelectedRoom || null);
    const [bookingDoc, setBookingDoc] = useState<any>(null);
    const [bookingSuccess, setBookingSuccess] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);
    const [paymentMethod, setPaymentMethod] = useState<'WALLET' | 'RAZORPAY'>('WALLET');

    // Dynamic Multi-Guest State
    const [guests, setGuests] = useState<HotelGuest[]>([]);
    const [contactPhone, setContactPhone] = useState('9876543210');
    const [contactEmail, setContactEmail] = useState('agent@ideaholiday.com');
    const [specialRequests, setSpecialRequests] = useState('');

    const checkInDate = queryParams?.checkIn || queryParams?.checkInDate;
    const checkOutDate = queryParams?.checkOut || queryParams?.checkOutDate;
    
    const nights = useMemo(() => {
        if (!checkInDate || !checkOutDate) return 1;
        const start = new Date(checkInDate);
        const end = new Date(checkOutDate);
        return Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
    }, [checkInDate, checkOutDate]);

    useEffect(() => {
        if (!resultIndex || !queryParams) {
            navigate('/agent/hotels');
            return;
        }

        // If room is pre-selected (from HotelDetails), skip ROOMS step
        if (initialSelectedRoom) {
            setBookingStep('GUESTS');
        }

        // Initialize guests based on queryParams
        const initialGuests: HotelGuest[] = [];
        const adultsPerRoom = queryParams?.adultsPerRoom || [1];
        const childrenPerRoom = queryParams?.childrenPerRoom || [0];
        
        adultsPerRoom.forEach((count: number, rIdx: number) => {
            for (let i = 0; i < count; i++) {
                initialGuests.push({ title: 'Mr', firstName: '', lastName: '', age: 30, isChild: false, roomIndex: rIdx });
            }
        });
        childrenPerRoom.forEach((count: number, rIdx: number) => {
            for (let i = 0; i < count; i++) {
                initialGuests.push({ title: 'Mr', firstName: '', lastName: '', age: 8, isChild: true, roomIndex: rIdx });
            }
        });
        setGuests(initialGuests);
    }, [resultIndex, initialSelectedRoom, navigate, queryParams]);

    const handleGuestChange = (idx: number, field: keyof HotelGuest, value: any) => {
        const updated = [...guests];
        updated[idx] = { ...updated[idx], [field]: value };
        setGuests(updated);
    };

    const getRoomTotalPrice = (room: any) => {
        if (!room) return 0;
        return room.totalPrice ??
               room.pricing?.totalPrice ??
               room.TotalFare ??
               room.Price?.PublishedPriceRoundedOff ??
               room.Price?.PublishedPrice ?? 
               (room.pricing?.pricePerNight * nights) ?? 0;
    };

    const handleRoomSelect = (room: any) => {
        setSelectedRoom(room);
        setBookingStep('GUESTS');
    };

    const handleProceedToPayment = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const data = await tboApi.blockRoom({
                hotelId: hotelCode,
                selectedRoom,
                searchId,
                resultIndex,
                price: getRoomTotalPrice(selectedRoom),
                agentId: user?.uid || 'AGENT_PROD_1',
                specialRequests,
            });

            if (data.success) {
                setBookingDoc(data);
                setBookingStep('PAYMENT');
            } else {
                setError(data.error || "Failed to block room with supplier.");
            }
        } catch (err: any) {
            setError(err.response?.data?.error || "Error blocking room.");
        } finally {
            setLoading(false);
        }
    };

    const handlePaymentAndConfirm = async () => {
        setLoading(true);
        setError(null);

        // Map guests for backend validation
        const passengers = guests.map(g => ({
            title: g.title,
            firstName: g.firstName,
            lastName: g.lastName,
            isChild: g.isChild,
            age: g.age,
            roomIndex: g.roomIndex,
            phone: contactPhone,
            email: contactEmail
        }));

        try {
            if (paymentMethod === 'WALLET') {
                const res = await tboApi.payHotelViaWallet(bookingDoc.bookingId, bookingDoc.grandTotal, user?.uid || 'AGENT_PROD_1', passengers);
                if (res.success) {
                    await finalizeTBOBooking(passengers);
                } else {
                    setError(res.error || "Wallet payment failed. Please check your balance.");
                }
            } else {
                const orderRes = await tboApi.createHotelRazorpayOrder(bookingDoc.bookingId, bookingDoc.grandTotal, user?.uid || 'AGENT_PROD_1');
                if (orderRes?.success && orderRes?.order) {
                    const options = {
                        key: orderRes.keyId || (window as any).RAZORPAY_KEY || import.meta.env.VITE_RAZORPAY_KEY_ID || "",
                        amount: orderRes.order.amount,
                        currency: orderRes.order.currency,
                        name: "Idea Tour Maker",
                        description: `Hotel Booking: ${bookingDoc.bookingRef}`,
                        order_id: orderRes.order.id,
                        handler: async (response: any) => {
                            const verifyRes = await tboApi.verifyHotelPayment({
                                ...response,
                                bookingId: bookingDoc.bookingId,
                                passengers
                            });
                            if (verifyRes.success) {
                                await finalizeTBOBooking(passengers);
                            } else {
                                setError("Payment verification failed.");
                            }
                        },
                        prefill: {
                            name: guests[0].firstName + ' ' + guests[0].lastName,
                            email: contactEmail
                        },
                        theme: { color: "#0f172a" }
                    };
                    const rzp = new (window as any).Razorpay(options);
                    rzp.open();
                } else {
                    setError(orderRes?.error || 'Failed to create online payment order.');
                }
            }
        } catch (err: any) {
            setError(err.message || "An error occurred during payment.");
        } finally {
            setLoading(false);
        }
    };

    const finalizeTBOBooking = async (passengers: any[]) => {
        try {
            setLoading(true);
            const data = await tboApi.confirmBooking({
                bookingId: bookingDoc.bookingId,
                agentId: user?.uid || "AGENT_PROD_1",
                guests: passengers
            });

            if (data?.status === 'SUCCESS') {
                setBookingSuccess(data);
                setBookingStep('SUCCESS');
            } else {
                setError(data?.message || "Payment verified, but supplier sync failed. Reference: " + (bookingDoc.bookingRef || 'SYNC_ERR'));
            }
        } catch (err: any) {
            setError("Critical failure during final booking sync. Please contact support.");
        } finally {
            setLoading(false);
        }
    };

    if (bookingStep === 'SUCCESS') {
        return (
            <TravelPage className="flex items-center justify-center py-20">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-xl w-full">
                    <TravelPanel className="p-12 text-center border-none shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 inset-x-0 h-2 bg-emerald-500" />
                        <div className="bg-emerald-50 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-10 shadow-inner">
                            <CheckCircle className="w-12 h-12 text-emerald-500" />
                        </div>
                        <h1 className="text-4xl font-black text-slate-900 mb-2 tracking-tighter uppercase">Stay Confirmed</h1>
                        <p className="text-slate-500 mb-10 font-bold uppercase tracking-widest text-[10px]">Reference: {bookingDoc?.bookingRef}</p>
                        
                        <div className="bg-slate-50/50 p-8 rounded-[32px] border border-slate-100 text-left space-y-6 mb-10">
                            <div className="flex justify-between items-center border-b border-slate-200/50 pb-4">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Property</span>
                                <span className="font-black text-slate-900 line-clamp-1 text-right">{hotelName}</span>
                            </div>
                            <div className="flex justify-between items-center border-b border-slate-200/50 pb-4">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Confirmation</span>
                                <span className="font-black text-emerald-600 uppercase tracking-widest">{bookingSuccess?.confirmationNo || bookingSuccess?.ConfirmationNo || 'PENDING'}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Guests</span>
                                <span className="font-black text-slate-900">{guests.length} Adults/Children</span>
                            </div>
                        </div>

                        <TravelButton onClick={() => navigate('/agent/hotels')} className="w-full h-16 shadow-xl">Return to Market</TravelButton>
                    </TravelPanel>
                </motion.div>
            </TravelPage>
        );
    }

    return (
        <TravelPage className="pb-32">
            {/* Header Area */}
            <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-8">
                <div className="space-y-4">
                    <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-slate-900 transition-colors">
                        <ArrowLeft size={14} /> Back
                    </button>
                    <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-slate-900">
                        {bookingStep === 'ROOMS' ? 'Select Rate' : bookingStep === 'GUESTS' ? 'Guest Info' : 'Checkout'}
                    </h1>
                </div>

                <div className="flex gap-2">
                    {['ROOMS', 'GUESTS', 'PAYMENT'].map((step, idx) => (
                        <div key={idx} className={cn(
                            "flex items-center gap-2 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all",
                            bookingStep === step ? "bg-slate-900 text-white shadow-xl scale-105" : 
                            (idx < ['ROOMS', 'GUESTS', 'PAYMENT'].indexOf(bookingStep)) ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-white border border-slate-200 text-slate-400"
                        )}>
                            {idx + 1}. {step}
                        </div>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                <div className="lg:col-span-8 space-y-8">
                    <AnimatePresence mode="wait">
                        {bookingStep === 'ROOMS' && (
                            <motion.div key="rooms" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-6">
                                {roomsFromDetails.length > 0 ? roomsFromDetails.map((room: any, idx: number) => (
                                    <TravelPanel key={idx} className="p-0 overflow-hidden border-none shadow-lg group hover:shadow-2xl transition-all duration-500">
                                        <div className="flex flex-col md:flex-row">
                                            <div className="p-10 flex-1 space-y-6">
                                                <div className="space-y-2">
                                                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">{room.RatePlanName || 'Best Available Rate'}</div>
                                                    <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-tight">{room.RoomTypeName}</h3>
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    {(room.Inclusion || 'Standard Inclusion').split(',').map((inc: string, i: number) => (
                                                        <div key={i} className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-100 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-slate-500">
                                                            {inc.toLowerCase().includes('breakfast') ? <Coffee size={12} className="text-emerald-500" /> : <div className="h-1 w-1 rounded-full bg-slate-300" />}
                                                            {inc.trim()}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="bg-slate-900 p-10 md:w-[280px] flex flex-col justify-center items-end text-white">
                                                <div className="text-right mb-6">
                                                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Stay</div>
                                                    <div className="text-3xl font-black tracking-tight">₹{getRoomTotalPrice(room).toLocaleString()}</div>
                                                </div>
                                                <TravelButton onClick={() => handleRoomSelect(room)} className="w-full bg-white text-slate-900 hover:bg-slate-100">Select Room</TravelButton>
                                            </div>
                                        </div>
                                    </TravelPanel>
                                )) : (
                                    <TravelEmptyState title="No Rates Found" body="Failed to sync room rates. Please go back and try again." />
                                )}
                            </motion.div>
                        )}

                        {bookingStep === 'GUESTS' && (
                            <motion.div key="guests" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-8">
                                <form id="booking-form" onSubmit={handleProceedToPayment} className="space-y-8">
                                    {guests.map((guest, idx) => (
                                        <TravelPanel key={idx} className="p-10 border-none shadow-xl">
                                            <div className="flex items-center gap-4 mb-8">
                                                <div className="h-10 w-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-black">
                                                    {idx + 1}
                                                </div>
                                                <div>
                                                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Room {guest.roomIndex + 1}</div>
                                                    <div className="text-sm font-black uppercase tracking-tight">{guest.isChild ? 'Child Guest' : (idx === 0 ? 'Primary Guest' : 'Adult Guest')}</div>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
                                                <div className="md:col-span-1">
                                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">Title</label>
                                                    <select className="w-full h-14 bg-slate-50 rounded-2xl px-4 text-xs font-black uppercase tracking-widest border-none focus:ring-2 focus:ring-slate-900" value={guest.title} onChange={(e) => handleGuestChange(idx, 'title', e.target.value)}>
                                                        <option>Mr</option><option>Ms</option><option>Mrs</option>
                                                    </select>
                                                </div>
                                                <div className="md:col-span-2">
                                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">First Name</label>
                                                    <input required type="text" className="w-full h-14 bg-slate-50 rounded-2xl px-6 text-sm font-bold border-none focus:ring-2 focus:ring-slate-900" placeholder="Required" value={guest.firstName} onChange={(e) => handleGuestChange(idx, 'firstName', e.target.value)} />
                                                </div>
                                                <div className="md:col-span-2">
                                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">Last Name</label>
                                                    <input required type="text" className="w-full h-14 bg-slate-50 rounded-2xl px-6 text-sm font-bold border-none focus:ring-2 focus:ring-slate-900" placeholder="Required" value={guest.lastName} onChange={(e) => handleGuestChange(idx, 'lastName', e.target.value)} />
                                                </div>
                                                <div className="md:col-span-1">
                                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">Age</label>
                                                    <input required type="number" min={guest.isChild ? 1 : 12} max={110} className="w-full h-14 bg-slate-50 rounded-2xl px-4 text-sm font-bold border-none focus:ring-2 focus:ring-slate-900" value={guest.age} onChange={(e) => handleGuestChange(idx, 'age', parseInt(e.target.value))} />
                                                </div>
                                            </div>
                                        </TravelPanel>
                                    ))}

                                    <TravelPanel className="p-10 border-none shadow-xl space-y-8">
                                        <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                                            <Mail size={14} className="text-slate-900" /> Vouching & Communication
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                            <div className="space-y-4">
                                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Agent Contact (Mobile)</label>
                                                <input required type="tel" className="w-full h-14 bg-slate-50 rounded-2xl px-6 text-sm font-bold border-none focus:ring-2 focus:ring-slate-900" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
                                            </div>
                                            <div className="space-y-4">
                                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Communication Email</label>
                                                <input required type="email" className="w-full h-14 bg-slate-50 rounded-2xl px-6 text-sm font-bold border-none focus:ring-2 focus:ring-slate-900" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Special Requests</label>
                                            <textarea rows={3} className="w-full bg-slate-50 rounded-[32px] p-6 text-sm font-medium border-none focus:ring-2 focus:ring-slate-900 min-h-[120px]" placeholder="Add specific floor, bed or meal requests..." value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} />
                                        </div>
                                    </TravelPanel>
                                </form>
                            </motion.div>
                        )}

                        {bookingStep === 'PAYMENT' && (
                            <motion.div key="payment" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="space-y-8">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div 
                                        onClick={() => setPaymentMethod('WALLET')}
                                        className={cn(
                                            "p-10 rounded-[48px] border-2 cursor-pointer transition-all duration-300 relative group",
                                            paymentMethod === 'WALLET' ? "bg-slate-900 border-slate-900 text-white shadow-2xl scale-105" : "bg-white border-slate-100 hover:border-slate-300"
                                        )}
                                    >
                                        <div className={cn("h-14 w-14 rounded-2xl flex items-center justify-center mb-10 transition-colors", paymentMethod === 'WALLET' ? "bg-white/10" : "bg-slate-50 text-slate-900")}>
                                            <CreditCard size={28} />
                                        </div>
                                        <h4 className="text-xl font-black uppercase tracking-tight mb-2">Agency Wallet</h4>
                                        <p className={cn("text-xs font-bold leading-relaxed mb-10", paymentMethod === 'WALLET' ? "text-slate-400" : "text-slate-500")}>Instant settlement and automated invoicing. Secure balance deduction.</p>
                                        <div className={cn("pt-6 border-t flex justify-between items-center", paymentMethod === 'WALLET' ? "border-white/10" : "border-slate-100")}>
                                            <span className="text-[10px] font-black uppercase tracking-widest opacity-60">Balance</span>
                                            <span className="text-lg font-black">₹{(user?.walletBalance || 0).toLocaleString()}</span>
                                        </div>
                                    </div>

                                    <div 
                                        onClick={() => setPaymentMethod('RAZORPAY')}
                                        className={cn(
                                            "p-10 rounded-[48px] border-2 cursor-pointer transition-all duration-300 relative group",
                                            paymentMethod === 'RAZORPAY' ? "bg-blue-600 border-blue-600 text-white shadow-2xl scale-105" : "bg-white border-slate-100 hover:border-slate-300"
                                        )}
                                    >
                                        <div className={cn("h-14 w-14 rounded-2xl flex items-center justify-center mb-10 transition-colors", paymentMethod === 'RAZORPAY' ? "bg-white/10" : "bg-blue-50 text-blue-600")}>
                                            <CreditCard size={28} />
                                        </div>
                                        <h4 className="text-xl font-black uppercase tracking-tight mb-2">Online Gateway</h4>
                                        <p className={cn("text-xs font-bold leading-relaxed mb-10", paymentMethod === 'RAZORPAY' ? "text-blue-100" : "text-slate-500")}>Pay via Credit Card, UPI or Netbanking. Secure 256-bit encryption.</p>
                                        <div className={cn("pt-6 border-t flex justify-between items-center", paymentMethod === 'RAZORPAY' ? "border-white/10" : "border-slate-100")}>
                                            <span className="text-[10px] font-black uppercase tracking-widest opacity-60">Status</span>
                                            <span className="text-sm font-black uppercase tracking-widest">Active</span>
                                        </div>
                                    </div>
                                </div>

                                <TravelPanelSoft className="p-8 flex items-center gap-6">
                                    <div className="h-12 w-12 rounded-full bg-white flex items-center justify-center text-slate-400 shrink-0 shadow-sm"><Lock size={20} /></div>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 leading-relaxed">
                                        Your payment is protected by enterprise-grade encryption. Once confirmed, your voucher will be generated instantly.
                                    </p>
                                </TravelPanelSoft>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <div className="lg:col-span-4 space-y-8">
                    <TravelPanel className="p-0 border-none shadow-2xl sticky top-12 overflow-hidden">
                        <div className="relative h-56">
                            <img src={hotelImage || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'} className="h-full w-full object-cover" />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent p-10 flex flex-col justify-end">
                                <div className="flex gap-0.5 mb-2">
                                    {Array.from({length: starRating}).map((_, i) => <Star key={i} size={10} className="fill-amber-400 text-amber-400" />)}
                                </div>
                                <h3 className="text-2xl font-black text-white tracking-tight uppercase line-clamp-2 leading-tight">{hotelName}</h3>
                                <div className="flex items-center gap-2 text-slate-300 text-[10px] font-black uppercase tracking-widest mt-2">
                                    <MapPin size={12} className="text-blue-400" /> {queryParams?.destinationLabel || 'Property Location'}
                                </div>
                            </div>
                        </div>

                        <div className="p-10 space-y-10">
                            <div className="grid grid-cols-2 gap-8 border-b border-slate-100 pb-10">
                                <div className="space-y-2">
                                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Check In</div>
                                    <div className="text-sm font-black text-slate-900">{new Date(checkInDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</div>
                                </div>
                                <div className="space-y-2 text-right">
                                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Check Out</div>
                                    <div className="text-sm font-black text-slate-900">{new Date(checkOutDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</div>
                                </div>
                            </div>

                            <div className="space-y-6">
                                <div className="flex justify-between items-center text-[11px] font-bold">
                                    <span className="text-slate-400 uppercase tracking-widest">Base Rate ({nights}N)</span>
                                    <span className="text-slate-900 font-black">₹{getRoomTotalPrice(selectedRoom).toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between items-center text-[11px] font-bold">
                                    <span className="text-slate-400 uppercase tracking-widest">Occupancy Fees</span>
                                    <span className="text-slate-900 font-black">₹299</span>
                                </div>
                            </div>

                            <div className="pt-8 border-t border-slate-950">
                                <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Final Settlement</div>
                                <div className="text-5xl font-black text-slate-900 tracking-tighter">₹{(getRoomTotalPrice(selectedRoom) + 299).toLocaleString()}</div>
                            </div>

                            {bookingStep !== 'SUCCESS' && (
                                <TravelButton
                                    onClick={bookingStep === 'PAYMENT' ? handlePaymentAndConfirm : undefined}
                                    type={bookingStep === 'GUESTS' ? 'submit' : 'button'}
                                    form={bookingStep === 'GUESTS' ? 'booking-form' : undefined}
                                    disabled={loading || (bookingStep === 'ROOMS' && !selectedRoom)}
                                    className="w-full h-20 shadow-2xl"
                                >
                                    {loading ? (
                                        <RefreshCw size={24} className="animate-spin" />
                                    ) : (
                                        <span className="flex items-center gap-3">
                                            {bookingStep === 'PAYMENT' ? 'Execute Booking' : 'Continue'} <ArrowRight size={20} />
                                        </span>
                                    )}
                                </TravelButton>
                            )}

                            {error && (
                                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-red-50 p-6 rounded-[24px] border border-red-100 flex gap-4">
                                    <Info size={18} className="text-red-600 shrink-0 mt-1" />
                                    <p className="text-[11px] font-bold text-red-600 leading-relaxed uppercase tracking-tight">{error}</p>
                                </motion.div>
                            )}
                        </div>
                    </TravelPanel>
                </div>
            </div>
        </TravelPage>
    );
};
