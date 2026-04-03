import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    AlertTriangle,
    ArrowLeft,
    CheckCircle,
    Clock,
    CreditCard,
    Fingerprint,
    Mail,
    Phone,
    Plane,
    RefreshCw,
    Users,
} from 'lucide-react';
import { tboApi } from '@/services/tboApi';
import { getErrorSummary, normalizeDate, sanitizePassenger, validateAllPassengers } from '@/utils/passengerValidation';
import { UserRole } from '@/types';
import { authService } from '@/services/authService';
import { TravelNotice, TravelPage, TravelPanel, TravelPanelSoft, TravelStepBar, cn } from '@/components/travel/TravelPrimitives';

export const FlightBooking: React.FC = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const selectionId = searchParams.get('selection');

    const [loading, setLoading] = useState(true);
    const [selection, setSelection] = useState<any>(null);
    const [bookingStep, setBookingStep] = useState<'PASSENGERS' | 'REVIEW' | 'PAYMENT' | 'SUCCESS'>('PASSENGERS');
    const [markup, setMarkup] = useState(0);
    const [markupType, setMarkupType] = useState<'FIXED' | 'PERCENT'>('FIXED');
    const [bookingDoc, setBookingDoc] = useState<any>(null);
    const [bookingSuccess, setBookingSuccess] = useState<any>(null);
    const [ticketingStatus, setTicketingStatus] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);
    const [paymentMethod, setPaymentMethod] = useState<'WALLET' | 'RAZORPAY'>('WALLET');
    const [agentProfile, setAgentProfile] = useState<any>(null);
    const [validatedQuoteId, setValidatedQuoteId] = useState<string | null>(null);
    const [passengers, setPassengers] = useState<any[]>([]);
    const [sessionTimer, setSessionTimer] = useState<number>(0);
    const [isRefreshing, setIsRefreshing] = useState(false);

    useEffect(() => {
        if (!selectionId) {
            navigate('/agent/flights');
            return;
        }
        loadSelection();
        fetchAgentProfile();
    }, [selectionId]);

    useEffect(() => {
        if (sessionTimer <= 0) return;
        const interval = setInterval(() => setSessionTimer((prev) => prev - 1), 1000);
        return () => clearInterval(interval);
    }, [sessionTimer]);

    const fetchAgentProfile = async () => {
        try {
            const user = await authService.getCurrentUser();
            setAgentProfile(user);
        } catch (err) {
            console.error('Failed to fetch agent profile:', err);
        }
    };

    const loadSelection = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await tboApi.getFlightSelection(selectionId!);
            if (res.success) {
                setSelection(res.selection);
                setSessionTimer(res.selection.expiresIn);

                const { adults, children, infants } = res.selection.passengers;
                const defaultAddr = agentProfile?.address || 'Sector 15 Noida';
                const defaultCity = agentProfile?.city || 'Noida';
                const paxList = [];

                for (let i = 0; i < adults; i++) paxList.push({ type: 'Adult', title: 'Mr', firstName: '', lastName: '', gender: '1', dob: '1990-01-01', passportNo: '', email: '', phone: '', addressLine1: defaultAddr, city: defaultCity });
                for (let i = 0; i < children; i++) paxList.push({ type: 'Child', title: 'Mstr', firstName: '', lastName: '', gender: '1', dob: '2015-01-01', passportNo: '', email: '', phone: '', addressLine1: defaultAddr, city: defaultCity });
                for (let i = 0; i < infants; i++) paxList.push({ type: 'Infant', title: 'Mstr', firstName: '', lastName: '', gender: '1', dob: '2023-01-01', passportNo: '', email: '', phone: '', addressLine1: defaultAddr, city: defaultCity });
                setPassengers(paxList);
            } else {
                setError(res.error || 'Selection session expired or not found. Please search again.');
            }
        } catch (err: any) {
            setError(err.response?.data?.error || err.message || 'Could not load flight selection details.');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdatePassenger = (index: number, field: string, value: string) => {
        const updated = [...passengers];
        updated[index][field] = value;

        if (field === 'title') {
            if (value === 'Mr' || value === 'Mstr') updated[index].gender = '1';
            else if (value === 'Ms' || value === 'Mrs') updated[index].gender = '2';
        }
        setPassengers(updated);
    };

    const handleProceedToReview = (e: React.FormEvent) => {
        e.preventDefault();
        const validationErrors = validateAllPassengers(
            passengers.map((p) => ({
                ...p,
                dateOfBirth: normalizeDate(p.dob),
            }))
        );

        if (validationErrors.filter((err) => err.severity === 'error').length > 0) {
            setError(getErrorSummary(validationErrors));
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        setError(null);
        setBookingStep('REVIEW');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleRefreshSession = async () => {
        setIsRefreshing(true);
        setError('Your session expired. Refreshing fares, please wait...');
        try {
            const res = await tboApi.refreshSearchSession(selection.queryParams, selection.selectedFlight.outbound);
            if (res.success && res.newSelectedFlightId) {
                const refreshedSelection = {
                    ...selection,
                    searchId: res.searchId,
                    selectedFlight: {
                        ...selection.selectedFlight,
                        outbound: {
                            ...selection.selectedFlight.outbound,
                            ResultIndex: res.newSelectedFlightId,
                        },
                    },
                };
                setSelection(refreshedSelection);
                setError(null);
                return refreshedSelection;
            }
            setError('The selected flight is no longer available. Please start a new search.');
            return null;
        } catch {
            setError('Failed to refresh session. Please try again.');
            return null;
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleProceedToPayment = async () => {
        setLoading(true);
        setError(null);
        try {
            const bookingData = {
                agentId: selection.agentId,
                searchId: selection.searchId,
                selectedFlightId: selection.selectedFlight.outbound.ResultIndex,
                passengers,
                queryParams: selection.queryParams,
                pricing: {
                    ...selection.pricing,
                    grandTotal: selection.pricing.publishedFare + 150,
                },
            };
            const data = await tboApi.createBookingDoc(bookingData);
            if (data.success) {
                setBookingDoc(data.booking);
                setBookingStep('PAYMENT');
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
                setError(data.error || 'Failed to create booking document.');
            }
        } catch (err: any) {
            setError(err.response?.data?.error || err.message || 'Error creating booking.');
        } finally {
            setLoading(false);
        }
    };

    const finalizeTBOBooking = async (activeQuoteId?: string) => {
        setLoading(true);
        try {
            const finalQuoteId = activeQuoteId || validatedQuoteId;
            if (!finalQuoteId) {
                setError('Booking session lost. Please try again.');
                return;
            }

            const payload = {
                quoteId: finalQuoteId,
                searchId: selection.searchId,
                passengers: passengers.map((p) => {
                    const sanitized = sanitizePassenger({
                        ...p,
                        dateOfBirth: p.dob,
                        nationality: p.nationality || 'Indian',
                        addressLine1: p.addressLine1 || agentProfile?.address || 'Sector 15 Noida',
                        city: p.city || agentProfile?.city || 'Noida',
                        idType: p.type === 'Adult' ? 'PP' : 'NI',
                        idNumber: p.passportNo || 'N/A',
                    });

                    return {
                        title: sanitized.title,
                        firstName: sanitized.firstName,
                        lastName: sanitized.lastName,
                        gender: sanitized.gender,
                        passengerType: p.type.toUpperCase(),
                        dateOfBirth: sanitized.dateOfBirth,
                        passportNo: sanitized.idNumber || 'N/A',
                        passportExpiry: sanitized.passportExpiry || '01-01-2030',
                        nationality: sanitized.nationality || 'IN',
                        addressLine1: sanitized.addressLine1,
                        city: sanitized.city,
                        phone: p.phone,
                        email: p.email,
                    };
                }),
                contactPhone: passengers[0].phone,
                contactEmail: passengers[0].email,
                agentId: selection.agentId,
                guestName: `${passengers[0].firstName} ${passengers[0].lastName}`,
            };

            const data = await tboApi.bookFlight(payload);
            if (data?.status === 'SUCCESS') {
                setBookingSuccess(data);
                setBookingStep('SUCCESS');
            } else {
                setError(data?.message || 'Payment confirmed, but TBO booking failed. Please contact support.');
            }
        } catch (err: any) {
            const apiError = err.response?.data?.message || err.response?.data?.error || err.message || 'Unknown synchronization error.';
            setError(`Critical error: payment verified but booking synchronization failed. (${apiError})`);
        } finally {
            setLoading(false);
        }
    };

    const handlePayment = async () => {
        setLoading(true);
        setError(null);

        try {
            let currentSelection = selection;
            let quoteRes = await tboApi.fareQuote({
                searchId: currentSelection.searchId,
                selectedFlightId: currentSelection.selectedFlight.outbound.ResultIndex,
                agentId: currentSelection.agentId,
                adults: selection.passengers.adults,
                children: selection.passengers.children,
                infants: selection.passengers.infants,
            });

            if (quoteRes.status !== 'SUCCESS') {
                const refreshed = await handleRefreshSession();
                if (!refreshed) {
                    setLoading(false);
                    return;
                }
                currentSelection = refreshed;
                quoteRes = await tboApi.fareQuote({
                    searchId: currentSelection.searchId,
                    selectedFlightId: currentSelection.selectedFlight.outbound.ResultIndex,
                    agentId: currentSelection.agentId,
                    adults: selection.passengers.adults,
                    children: selection.passengers.children,
                    infants: selection.passengers.infants,
                });
                if (quoteRes.status !== 'SUCCESS') {
                    setError('Even after refreshing, the flight could not be confirmed. It may be sold out.');
                    setLoading(false);
                    return;
                }
            }

            const confirmedQuoteId = quoteRes.quoteId;
            setValidatedQuoteId(confirmedQuoteId);

            if (paymentMethod === 'WALLET') {
                const res = await tboApi.payViaWallet(selection.agentId, bookingDoc.id, bookingDoc.pricing.grandTotal);
                if (res.success) await finalizeTBOBooking(confirmedQuoteId);
                else setError(res.error || 'Wallet payment failed.');
                return;
            }

            const orderRes = await tboApi.createRazorpayOrder(selection.agentId, bookingDoc.id, bookingDoc.pricing.grandTotal);
            if (orderRes.success) {
                const options = {
                    key: orderRes.keyId,
                    amount: orderRes.order.amount,
                    currency: orderRes.order.currency,
                    name: 'Idea Tour Maker',
                    description: `Flight Booking: ${bookingDoc.bookingRefNo}`,
                    order_id: orderRes.order.id,
                    handler: async (response: any) => {
                        const verifyRes = await tboApi.verifyPayment({ ...response, bookingId: bookingDoc.id });
                        if (verifyRes.success) await finalizeTBOBooking(confirmedQuoteId);
                        else setError('Payment verification failed.');
                    },
                    prefill: {
                        name: `${passengers[0].firstName} ${passengers[0].lastName}`,
                        email: passengers[0].email || 'agent@ideaholiday.com',
                    },
                    theme: { color: '#2563eb' },
                };
                const rzp = new (window as any).Razorpay(options);
                rzp.open();
            }
        } catch (err: any) {
            const errorMessage = err.response?.data?.error || err.response?.data?.message || err.message || 'Payment error.';
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleIssueTicket = async () => {
        setLoading(true);
        try {
            const data = await tboApi.ticketFlight(
                bookingSuccess.pnr || bookingSuccess.Response?.PNR,
                bookingSuccess.bookingId || bookingSuccess.Response?.BookingId || bookingDoc.id
            );
            if (data?.status === 'SUCCESS') setTicketingStatus(data.ticket);
            else setError(data?.message || 'Ticketing failed.');
        } catch {
            setError('Error issuing ticket.');
        } finally {
            setLoading(false);
        }
    };

    const handleDownloadVoucher = () => {
        if (!bookingSuccess) return;
        import('@/utils/pdfGenerator').then(({ generateFlightVoucherPDF }) => {
            generateFlightVoucherPDF(
                {
                    ...bookingSuccess,
                    bookingRefNo: bookingDoc?.bookingRefNo,
                    passengers: passengers.map((p) => ({
                        FirstName: p.firstName,
                        LastName: p.lastName,
                        PaxType: p.type === 'Adult' ? 1 : p.type === 'Child' ? 2 : 3,
                        Ticket: { TicketNumber: ticketingStatus?.TicketNumber || 'Pending' },
                    })),
                    selectedFlight: selection.selectedFlight,
                    pricing: selection.pricing,
                    status: 'CONFIRMED',
                },
                UserRole.AGENT,
                null,
                markup,
                markupType === 'FIXED' ? 'Fixed' : 'Percentage'
            );
        });
    };

    const currencyTotal = bookingDoc?.pricing?.grandTotal || (selection?.pricing?.publishedFare || 0) + 150;

    const itineraryBlocks = useMemo(() => {
        if (!selection?.selectedFlight) return [];
        return [
            { label: 'Outbound', data: selection.selectedFlight.outbound },
            ...(selection.selectedFlight.inbound ? [{ label: 'Return', data: selection.selectedFlight.inbound }] : []),
        ];
    }, [selection]);

    const formatDuration = (segments: any[]) => {
        const start = new Date(segments[0].Origin.DepTime).getTime();
        const end = new Date(segments[segments.length - 1].Destination.ArrTime).getTime();
        const minutes = Math.max(0, Math.round((end - start) / 60000));
        return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
    };

    if (loading && !selection) {
        return (
            <TravelPage>
                <TravelPanel className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-10">
                    <div className="h-16 w-16 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
                    <p className="travel-label">Reserving your flight</p>
                </TravelPanel>
            </TravelPage>
        );
    }

    if (error && !selection) {
        return (
            <TravelPage>
                <TravelPanel className="mx-auto max-w-xl p-10 text-center">
                    <AlertTriangle className="mx-auto mb-4 h-14 w-14 text-red-500" />
                    <div className="travel-section-title text-2xl">Something went wrong</div>
                    <p className="mt-3 text-sm font-medium text-slate-500">{error}</p>
                    <button onClick={() => navigate('/agent/flights')} className="travel-cta mt-6 rounded-full px-6 py-3 text-sm font-black uppercase tracking-[0.2em]">
                        Back to search
                    </button>
                </TravelPanel>
            </TravelPage>
        );
    }

    if (bookingStep === 'SUCCESS') {
        const sellingPrice =
            selection.pricing.publishedFare + (markupType === 'FIXED' ? markup : (selection.pricing.publishedFare * markup) / 100);

        return (
            <TravelPage>
                <div className="mx-auto max-w-5xl">
                    <TravelPanel className="overflow-hidden p-0">
                        <div className="grid gap-0 lg:grid-cols-[1fr,380px]">
                            <div className="p-8 md:p-12">
                                <div className="mb-8 flex h-24 w-24 items-center justify-center rounded-[32px] bg-emerald-50 text-emerald-600 shadow-inner">
                                    <CheckCircle size={48} />
                                </div>
                                
                                <div className="mb-10">
                                    <div className="travel-section-title text-4xl font-extrabold tracking-tight md:text-6xl">
                                        {ticketingStatus ? 'Booking Ticketed' : 'PNR Generated'}
                                    </div>
                                    <p className="mt-4 text-lg font-medium text-slate-500">
                                        Reservation reference: <span className="font-black text-slate-900">{bookingDoc?.bookingRefNo}</span>
                                    </p>
                                </div>

                                <div className="grid gap-6 md:grid-cols-2">
                                    <div className="rounded-3xl border border-slate-100 bg-slate-50/50 p-6">
                                        <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Airline PNR</div>
                                        <div className="travel-section-title text-3xl font-black">{bookingSuccess?.pnr || bookingSuccess?.Response?.PNR || 'N/A'}</div>
                                    </div>
                                    <div className="rounded-3xl border border-slate-100 bg-slate-50/50 p-6">
                                        <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Booking ID</div>
                                        <div className="travel-section-title text-3xl font-black">{bookingSuccess?.bookingId || bookingSuccess?.Response?.BookingId || 'N/A'}</div>
                                    </div>
                                </div>

                                {ticketingStatus && (
                                    <div className="mt-6 rounded-3xl border border-blue-100 bg-blue-50/50 p-6">
                                        <div className="text-[10px] font-black uppercase tracking-widest text-blue-400 mb-2">Electronic Ticket</div>
                                        <div className="travel-section-title text-2xl font-black">{ticketingStatus.TicketNumber || ticketingStatus.TicketId}</div>
                                    </div>
                                )}

                                <div className="mt-12 flex flex-wrap gap-4">
                                    <div className="flex items-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white">
                                        <CreditCard size={14} /> Payment Verified
                                    </div>
                                    <div className="flex items-center gap-2 rounded-2xl bg-blue-600 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white">
                                        <Plane size={14} /> Confirmed
                                    </div>
                                </div>
                            </div>

                            <div className="border-t border-slate-100 bg-slate-50/30 p-8 md:p-10 lg:border-l lg:border-t-0">
                                <div className="mb-8">
                                    <div className="travel-section-title text-2xl tracking-tight">Post-Booking Tools</div>
                                    <div className="mt-1 text-[11px] font-black uppercase tracking-widest text-slate-400">Manage vouchers and markups</div>
                                </div>

                                <div className="space-y-6">
                                    <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
                                        <div className="mb-6 grid gap-4">
                                            <div>
                                                <label className="travel-label opacity-60 mb-2 block">Agent Markup</label>
                                                <div className="flex gap-2">
                                                    <input type="number" value={markup} onChange={(e) => setMarkup(Number(e.target.value))} className="travel-input flex-1 px-4 py-2.5" />
                                                    <select value={markupType} onChange={(e) => setMarkupType(e.target.value as any)} className="travel-input w-24 px-2 py-2.5">
                                                        <option value="FIXED">₹</option>
                                                        <option value="PERCENT">%</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Final Selling Price</div>
                                        <div className="travel-section-title text-3xl font-black">₹{sellingPrice.toLocaleString()}</div>
                                    </div>

                                    <div className="space-y-3">
                                        {!ticketingStatus && (
                                            <button 
                                                onClick={handleIssueTicket} 
                                                disabled={loading} 
                                                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-slate-900 px-6 py-4 text-[11px] font-black uppercase tracking-widest text-white transition-all hover:bg-slate-800 disabled:opacity-50"
                                            >
                                                <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                                                Issue Electronic Ticket
                                            </button>
                                        )}
                                        <button onClick={handleDownloadVoucher} className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-4 text-[11px] font-black uppercase tracking-widest text-slate-600 transition-all hover:border-blue-200 hover:text-blue-600">
                                            Generate Branded Voucher
                                        </button>
                                        <button onClick={() => navigate('/agent/flights')} className="flex w-full items-center justify-center gap-3 rounded-2xl px-6 py-4 text-[11px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-600">
                                            New Flight Search
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </TravelPanel>
                </div>
            </TravelPage>
        );
    }

    return (
        <TravelPage className="pb-12">
            <div className="space-y-6">
                <TravelPanel className="overflow-hidden p-0">
                    <div className="flex flex-col lg:flex-row">
                        <div className="flex-1 p-6 md:p-8">
                            <button onClick={() => navigate(-1)} className="group mb-6 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 transition-colors hover:text-blue-600">
                                <ArrowLeft size={14} className="transition-transform group-hover:-translate-x-1" />
                                Back to results
                            </button>
                            <div className="travel-section-title text-3xl font-extrabold tracking-tight md:text-5xl">
                                {bookingStep === 'PASSENGERS' ? 'Traveller info' : bookingStep === 'REVIEW' ? 'Review trip' : 'Payment'}
                            </div>
                            <div className="mt-2 text-sm font-semibold text-slate-500">
                                Secure your booking session. Please complete the steps accurately.
                            </div>
                        </div>

                        <div className="border-t border-slate-100 bg-slate-50/50 p-6 md:p-8 lg:w-[400px] lg:border-l lg:border-t-0">
                            <div className="mb-6">
                                <TravelStepBar
                                    activeKey={bookingStep}
                                    steps={[
                                        { key: 'PASSENGERS', label: 'Travellers' },
                                        { key: 'REVIEW', label: 'Review' },
                                        { key: 'PAYMENT', label: 'Payment' },
                                        { key: 'SUCCESS', label: 'Done' },
                                    ]}
                                />
                            </div>
                            
                            <div className={cn(
                                'rounded-2xl p-4 transition-all',
                                sessionTimer < 120 ? 'bg-red-50 border border-red-100' : 'bg-white border border-slate-100 shadow-sm'
                            )}>
                                {sessionTimer > 0 ? (
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className={cn(
                                                'flex h-10 w-10 items-center justify-center rounded-xl',
                                                sessionTimer < 120 ? 'bg-red-500 text-white animate-pulse' : 'bg-blue-50 text-blue-600'
                                            )}>
                                                <Clock size={20} />
                                            </div>
                                            <div>
                                                <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Expiring in</div>
                                                <div className={cn(
                                                    'travel-section-title text-xl tabular-nums',
                                                    sessionTimer < 120 ? 'text-red-600' : ''
                                                )}>
                                                    {Math.floor(sessionTimer / 60)}:{(sessionTimer % 60).toString().padStart(2, '0')}
                                                </div>
                                            </div>
                                        </div>
                                        {sessionTimer < 300 && (
                                            <button onClick={handleRefreshSession} disabled={isRefreshing} className="text-[10px] font-black uppercase tracking-widest text-blue-600 hover:underline">
                                                Refresh
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <button onClick={handleRefreshSession} disabled={isRefreshing} className="flex w-full items-center justify-center gap-3 text-[10px] font-black uppercase tracking-widest text-red-600">
                                        <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
                                        Session expired. Refresh fares?
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </TravelPanel>

                {error ? <TravelNotice tone="error">{error}</TravelNotice> : null}

                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr),360px]">
                    <div className="space-y-6">
                        {bookingStep === 'PASSENGERS' ? (
                            <TravelPanel className="p-6 md:p-8">
                                <div className="mb-8 px-2">
                                    <div className="travel-section-title text-2xl tracking-tight">Traveller Information</div>
                                    <div className="mt-1 text-[11px] font-black uppercase tracking-widest text-slate-400">Please provide details as per passport/ID</div>
                                </div>
                                <form id="booking-form" onSubmit={handleProceedToReview} className="space-y-8">
                                    {passengers.map((pax, index) => (
                                        <div key={index} className="relative rounded-3xl border border-slate-100 bg-white p-6 shadow-sm transition-all hover:border-blue-100 hover:shadow-md md:p-8">
                                            <div className="absolute -left-3 -top-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-sm font-black text-white shadow-lg">
                                                {index + 1}
                                            </div>
                                            <div className="mb-8 flex items-center justify-between">
                                                <div className="travel-section-title text-xl">{pax.type} Traveller</div>
                                                <div className="flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-blue-600">
                                                    <Fingerprint size={12} /> Verification required
                                                </div>
                                            </div>

                                            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
                                                <div className="space-y-2">
                                                    <label className="travel-label opacity-60">Title</label>
                                                    <select 
                                                        value={pax.title} 
                                                        onChange={(e) => handleUpdatePassenger(index, 'title', e.target.value)} 
                                                        className="travel-input block w-full appearance-none bg-slate-50/50 px-4 py-3.5 focus:bg-white"
                                                    >
                                                        <option>Mr</option>
                                                        <option>Ms</option>
                                                        <option>Mrs</option>
                                                        <option>Mstr</option>
                                                    </select>
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="travel-label opacity-60">First Name</label>
                                                    <input 
                                                        required 
                                                        placeholder="As per ID"
                                                        value={pax.firstName} 
                                                        onChange={(e) => handleUpdatePassenger(index, 'firstName', e.target.value)} 
                                                        className="travel-input block w-full bg-slate-50/50 px-4 py-3.5 focus:bg-white" 
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="travel-label opacity-60">Last Name</label>
                                                    <input 
                                                        required 
                                                        placeholder="As per ID"
                                                        value={pax.lastName} 
                                                        onChange={(e) => handleUpdatePassenger(index, 'lastName', e.target.value)} 
                                                        className="travel-input block w-full bg-slate-50/50 px-4 py-3.5 focus:bg-white" 
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="travel-label opacity-60">Date of Birth</label>
                                                    <input 
                                                        type="date" 
                                                        required 
                                                        value={pax.dob} 
                                                        onChange={(e) => handleUpdatePassenger(index, 'dob', e.target.value)} 
                                                        className="travel-input block w-full bg-slate-50/50 px-4 py-3.5 focus:bg-white" 
                                                    />
                                                </div>
                                            </div>

                                            <div className="mt-6 grid gap-6 md:grid-cols-2">
                                                <div className="space-y-2">
                                                    <label className="travel-label flex items-center gap-2 opacity-60">
                                                        <Mail size={12} /> Contact Email
                                                    </label>
                                                    <input 
                                                        required 
                                                        type="email" 
                                                        placeholder="vouchers will be sent here"
                                                        value={pax.email} 
                                                        onChange={(e) => handleUpdatePassenger(index, 'email', e.target.value)} 
                                                        className="travel-input block w-full bg-slate-50/50 px-4 py-3.5 focus:bg-white" 
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="travel-label flex items-center gap-2 opacity-60">
                                                        <Phone size={12} /> Mobile Number
                                                    </label>
                                                    <input 
                                                        required 
                                                        type="tel" 
                                                        placeholder="for airport updates"
                                                        value={pax.phone} 
                                                        onChange={(e) => handleUpdatePassenger(index, 'phone', e.target.value)} 
                                                        className="travel-input block w-full bg-slate-50/50 px-4 py-3.5 focus:bg-white" 
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </form>
                            </TravelPanel>
                        ) : null}

                        {bookingStep === 'REVIEW' ? (
                            <>
                                <TravelPanel className="p-6 md:p-8">
                                    <div className="mb-6 px-2">
                                        <div className="travel-section-title text-2xl tracking-tight">Passenger Review</div>
                                        <div className="mt-1 text-[11px] font-black uppercase tracking-widest text-slate-400">Please verify details before payment</div>
                                    </div>
                                    <div className="space-y-4">
                                        {passengers.map((pax, index) => (
                                            <div key={index} className="flex flex-col gap-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm transition-all hover:border-blue-100 md:flex-row md:items-center md:justify-between">
                                                <div className="flex items-center gap-4">
                                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
                                                        <Users size={20} />
                                                    </div>
                                                    <div>
                                                        <div className="travel-section-title text-base">{pax.title} {pax.firstName} {pax.lastName}</div>
                                                        <div className="mt-0.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                                                            {pax.type} • {normalizeDate(pax.dob)}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex flex-col gap-2 border-t border-slate-50 pt-4 md:border-t-0 md:pt-0">
                                                    <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
                                                        <Mail size={12} className="text-blue-500" /> {pax.email}
                                                    </div>
                                                    <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
                                                        <Phone size={12} className="text-blue-500" /> {pax.phone}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </TravelPanel>

                                <TravelPanel className="p-5 md:p-6">
                                    <div className="mb-5 travel-section-title text-2xl">Itinerary review</div>
                                    <div className="space-y-4">
                                        {itineraryBlocks.map((block) => (
                                            <TravelPanelSoft key={block.label} className="p-4">
                                                <div className="mb-4 flex items-center justify-between">
                                                    <span className="travel-pill">{block.label}</span>
                                                    <span className="text-sm font-medium text-slate-500">{new Date(block.data.Segments[0][0].Origin.DepTime).toDateString()}</span>
                                                </div>
                                                <div className="space-y-3">
                                                    {block.data.Segments[0].map((segment: any, index: number) => (
                                                        <div key={index} className="grid gap-3 md:grid-cols-[180px,minmax(0,1fr)] md:items-center">
                                                            <div>
                                                                <div className="travel-section-title text-lg">{segment.Airline.AirlineName}</div>
                                                                <div className="mt-1 text-sm font-medium text-slate-500">{segment.Airline.AirlineCode}-{segment.Airline.FlightNumber}</div>
                                                            </div>
                                                            <div className="grid grid-cols-[1fr,auto,1fr] items-center gap-3">
                                                                <div className="text-right">
                                                                    <div className="travel-section-title text-xl">{new Date(segment.Origin.DepTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                                                    <div className="mt-1 text-xs font-black uppercase tracking-[0.18em] text-slate-500">{segment.Origin.Airport.CityCode}</div>
                                                                </div>
                                                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                                                                    <Plane size={16} className="rotate-90" />
                                                                </div>
                                                                <div>
                                                                    <div className="travel-section-title text-xl">{new Date(segment.Destination.ArrTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                                                    <div className="mt-1 text-xs font-black uppercase tracking-[0.18em] text-slate-500">{segment.Destination.Airport.CityCode}</div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </TravelPanelSoft>
                                        ))}
                                    </div>
                                </TravelPanel>
                            </>
                        ) : null}

                        {bookingStep === 'PAYMENT' ? (
                            <TravelPanel className="p-6 md:p-8">
                                <div className="mb-8 px-2">
                                    <div className="travel-section-title text-2xl tracking-tight">Payment Method</div>
                                    <div className="mt-1 text-[11px] font-black uppercase tracking-widest text-slate-400">Choose your preferred settlement method</div>
                                </div>
                                <div className="grid gap-6 md:grid-cols-2">
                                    {[
                                        {
                                            key: 'WALLET',
                                            title: 'Agent Wallet',
                                            body: `Instant settlement using your current balance.`,
                                            sub: `Balance: ₹${(agentProfile?.walletBalance || 0).toLocaleString()}`,
                                            icon: CreditCard,
                                            color: 'text-blue-600',
                                            bg: 'bg-blue-50'
                                        },
                                        {
                                            key: 'RAZORPAY',
                                            title: 'Razorpay Checkout',
                                            body: 'Settlement via UPI, NetBanking or Credit/Debit cards.',
                                            sub: 'Secure external gateway',
                                            icon: Plane,
                                            color: 'text-indigo-600',
                                            bg: 'bg-indigo-50'
                                        },
                                    ].map((item) => (
                                        <button
                                            key={item.key}
                                            onClick={() => setPaymentMethod(item.key as any)}
                                            className={cn(
                                                'group/pay relative overflow-hidden rounded-[32px] border-2 p-6 text-left transition-all',
                                                paymentMethod === item.key 
                                                    ? 'border-blue-600 bg-slate-900 text-white shadow-xl translate-y-[-4px]' 
                                                    : 'border-slate-100 bg-white hover:border-blue-200 hover:shadow-lg'
                                            )}
                                        >
                                            <div className={cn(
                                                'mb-6 flex h-12 w-12 items-center justify-center rounded-2xl transition-colors',
                                                paymentMethod === item.key ? 'bg-white/10 text-white' : `${item.bg} ${item.color}`
                                            )}>
                                                <item.icon size={24} />
                                            </div>
                                            <div className="travel-section-title text-xl">{item.title}</div>
                                            <div className={cn(
                                                'mt-2 text-xs font-medium leading-relaxed',
                                                paymentMethod === item.key ? 'text-slate-400' : 'text-slate-500'
                                            )}>
                                                {item.body}
                                            </div>
                                            <div className={cn(
                                                'mt-4 text-[10px] font-black uppercase tracking-widest',
                                                paymentMethod === item.key ? 'text-blue-400' : 'text-blue-600'
                                            )}>
                                                {item.sub}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </TravelPanel>
                        ) : null}
                    </div>

                    <div className="space-y-4">
                        <TravelPanel className="sticky top-6 overflow-hidden p-0">
                            <div className="bg-slate-900 p-6 text-white shadow-lg">
                                <div className="mb-6">
                                    <div className="text-[10px] font-black uppercase tracking-widest text-blue-400 mb-1">Current selection</div>
                                    <div className="travel-section-title text-2xl font-black tabular-nums">
                                        <span className="text-sm opacity-50 mr-1">₹</span>
                                        {currencyTotal.toLocaleString('en-IN')}
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-slate-400">
                                        <span>Base Fare</span>
                                        <span className="text-white">₹{selection.pricing.publishedFare.toLocaleString()}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-slate-400">
                                        <span>Convenience</span>
                                        <span className="text-white">₹150</span>
                                    </div>
                                    <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-slate-400">
                                        <span>Service Tax</span>
                                        <span className="text-white">Included</span>
                                    </div>
                                </div>
                            </div>

                            <div className="p-6">
                                <div className="mb-6 space-y-4">
                                    <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Trip Summary</div>
                                    {itineraryBlocks.map((block) => {
                                        const segments = block.data.Segments[0];
                                        return (
                                            <div key={block.label} className="relative rounded-2xl border border-slate-100 bg-slate-50/30 p-4 transition-all hover:bg-white hover:shadow-sm">
                                                <div className="mb-1 travel-section-title text-base">
                                                    {segments[0].Origin.Airport.CityCode} → {segments[segments.length - 1].Destination.Airport.CityCode}
                                                </div>
                                                <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-slate-500">
                                                    <span className="flex items-center gap-1.5"><Plane size={10} className="text-blue-500" /> {segments[0].Airline.AirlineCode}</span>
                                                    <span className="h-1 w-1 rounded-full bg-slate-300" />
                                                    <span>{formatDuration(segments)}</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                <button
                                    onClick={bookingStep === 'PASSENGERS' ? undefined : bookingStep === 'REVIEW' ? handleProceedToPayment : handlePayment}
                                    type={bookingStep === 'PASSENGERS' ? 'submit' : 'button'}
                                    form={bookingStep === 'PASSENGERS' ? 'booking-form' : undefined}
                                    disabled={loading || (sessionTimer <= 0 && !isRefreshing)}
                                    className="travel-cta flex w-full items-center justify-center gap-3 rounded-[24px] px-5 py-4 text-sm font-black uppercase tracking-[0.2em] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {loading ? (
                                        <>
                                            <RefreshCw size={18} className="animate-spin" />
                                            Processing
                                        </>
                                    ) : bookingStep === 'PASSENGERS' ? (
                                        'Proceed to review'
                                    ) : bookingStep === 'REVIEW' ? (
                                        'Proceed to payment'
                                    ) : (
                                        'Pay and confirm booking'
                                    )}
                                </button>

                                <TravelNotice>
                                    Quote validation, wallet deduction, Razorpay verification, booking sync and ticket issuance all use the same existing backend endpoints.
                                </TravelNotice>
                            </div>
                        </TravelPanel>
                    </div>
                </div>
            </div>
        </TravelPage>
    );
};
