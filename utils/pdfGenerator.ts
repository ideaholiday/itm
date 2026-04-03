
import { jsPDF } from "jspdf";
import autoTable from 'jspdf-autotable';
import { Quote, PricingBreakdown, UserRole, User, Booking, PaymentEntry, GSTRecord, GSTCreditNote, FixedPackage } from '../types';
import { BRANDING } from '../constants';

// --- STYLING CONSTANTS ---
const PRIMARY_COLOR: [number, number, number] = [10, 26, 47]; // Navy Blue (#0A1A2F)
const ACCENT_COLOR: [number, number, number] = [197, 160, 23]; // Gold (#C5A017)
const TEXT_COLOR: [number, number, number] = [50, 50, 50];
const LIGHT_BG: [number, number, number] = [248, 250, 252]; // Slate 50

const DESTINATION_IMAGES: Record<string, string> = {
    'Thailand': 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&q=80&w=800',
    'Dubai': 'https://images.unsplash.com/photo-1518684079-3c830dcef090?auto=format&fit=crop&q=80&w=800',
    'Bali': 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&q=80&w=800',
    'Maldives': 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&q=80&w=800',
    'Europe': 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&q=80&w=800',
    'Singapore': 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&q=80&w=800',
    'Mauritius': 'https://images.unsplash.com/photo-1542359649-31e03cd4d909?auto=format&fit=crop&q=80&w=800',
    'Vietnam': 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&q=80&w=800',
    'Sri Lanka': 'https://images.unsplash.com/photo-1566296314736-6eaac1ca0cb9?auto=format&fit=crop&q=80&w=800',
    'Malaysia': 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&q=80&w=800',
    'Switzerland': 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&q=80&w=800',
    'France': 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&q=80&w=800',
    'Italy': 'https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?auto=format&fit=crop&q=80&w=800',
    'UK': 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&q=80&w=800',
    'Turkey': 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&q=80&w=800',
    'Egypt': 'https://images.unsplash.com/photo-1572252009286-268acec5ca0a?auto=format&fit=crop&q=80&w=800',
};

interface BrandingOptions {
    companyName: string;
    address: string;
    email: string;
    phone: string;
    website: string;
    logoUrl?: string;
    primaryColorHex: string;
    secondaryColorHex: string;
}

// --- TEXT SANITIZATION HELPER ---
const cleanText = (html: string | undefined | null): string => {
    if (!html) return '';
    let text = html;
    // Replace <br> with newline
    text = text.replace(/<br\s*\/?>/gi, "\n");
    // Replace </p> and </div> with double newline for paragraph breaks
    text = text.replace(/<\/p>/gi, "\n\n");
    text = text.replace(/<\/div>/gi, "\n");
    // Handle list items
    text = text.replace(/<\/li>/gi, "\n");
    text = text.replace(/<li>/gi, "• ");
    // Preserve bold and italic by converting to markdown-like syntax
    text = text.replace(/<b>(.*?)<\/b>/gi, "*$1*");
    text = text.replace(/<strong>(.*?)<\/strong>/gi, "*$1*");
    text = text.replace(/<i>(.*?)<\/i>/gi, "_$1_");
    text = text.replace(/<em>(.*?)<\/em>/gi, "_$1_");
    // Remove any remaining HTML tags
    text = text.replace(/<[^>]+>/g, '');
    // Decode HTML entities (e.g., &amp; -> &)
    if (typeof document !== 'undefined') {
        const textarea = document.createElement('textarea');
        textarea.innerHTML = text;
        text = textarea.value;
    }
    return text.trim();
};

const resolveBranding = (role: UserRole, agentProfile?: User | null): BrandingOptions => {
    if (agentProfile && (role === UserRole.AGENT || role === UserRole.ADMIN || role === UserRole.STAFF)) {
        const ab = agentProfile.agentBranding;
        return {
            companyName: ab?.agencyName || agentProfile.companyName || agentProfile.name,
            address: ab?.officeAddress || agentProfile.city || '',
            email: ab?.contactEmail || agentProfile.email,
            phone: ab?.contactPhone || agentProfile.phone || "",
            website: ab?.website || "",
            logoUrl: ab?.logoUrl || agentProfile.logoUrl,
            primaryColorHex: ab?.primaryColor || '#0ea5e9',
            secondaryColorHex: ab?.secondaryColor || '#C5A017'
        };
    }
    return {
        companyName: BRANDING.legalName,
        address: BRANDING.address,
        email: BRANDING.email,
        phone: BRANDING.supportPhone,
        website: BRANDING.website,
        primaryColorHex: '#0ea5e9',
        secondaryColorHex: '#C5A017'
    };
};

const hexToRgb = (hex: string): [number, number, number] => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)] : PRIMARY_COLOR;
};

// --- HOTEL VOUCHER GENERATOR (PREMIUM) ---
export const generateHotelVoucherPDF = (
    booking: Booking | any,
    role: UserRole,
    agentProfile?: User | null,
    markup: number = 0,
    markupType: 'Fixed' | 'Percentage' = 'Fixed'
) => {
    const doc = new jsPDF();
    const branding = resolveBranding(role, agentProfile);

    // Calculate Customer Price
    const netCost = booking.netCost || booking.totalAmount || 0;
    let finalSellingPrice = netCost;
    if (markupType === 'Fixed') {
        finalSellingPrice += markup;
    } else {
        finalSellingPrice += (netCost * markup) / 100;
    }

    // Calculate Nights
    const checkInDate = booking.travelDate || booking.checkInDate || booking.queryParams?.checkInDate;
    const checkIn = new Date(checkInDate);
    
    const serviceDetails = booking.itinerary?.[0]?.services?.find((s: any) => s.type === 'HOTEL') || booking.selectedRoom || {};
    const nights = booking.nights || serviceDetails?.duration_nights || booking.queryParams?.nights || 1;
    const checkOut = new Date(checkIn);
    checkOut.setDate(checkIn.getDate() + nights);

    const hotelName = booking.hotelName || serviceDetails?.name || booking.serviceDetails?.split('-')[0] || "Hotel Assignment";
    const roomType = booking.roomTypeName || serviceDetails?.meta?.roomType || serviceDetails?.roomTypeName || "Standard Room";
    const mealPlan = booking.mealPlan || serviceDetails?.meta?.mealPlan || "RO";
    const city = booking.destination || booking.destinationName || "";

    // --- WATERMARK ---
    doc.saveGraphicsState();
    doc.setTextColor(240, 240, 240);
    doc.setFontSize(60);
    doc.setFont("times", "bold");
    doc.text(branding.companyName.toUpperCase(), 105, 150, { align: "center", angle: 45 });
    doc.restoreGraphicsState();

    // --- HEADER SECTION ---
    // Top Bar (Dark Blue)
    const primaryRGB = hexToRgb(branding.primaryColorHex);
    doc.setFillColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.rect(0, 0, 210, 40, 'F');

    // Accent Line (Gold)
    doc.setDrawColor(ACCENT_COLOR[0], ACCENT_COLOR[1], ACCENT_COLOR[2]);
    doc.setLineWidth(1.5);
    doc.line(0, 40, 210, 40);

    // Agency Logo & Info (Left)
    doc.setTextColor(255, 255, 255);
    if (branding.logoUrl) {
        try {
            doc.addImage(branding.logoUrl, 'PNG', 15, 8, 25, 25, undefined, 'FAST');
        } catch (e) { /* Ignore */ }
    }

    doc.setFont("times", "bold");
    doc.setFontSize(16);
    doc.text(branding.companyName, 45, 18);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(200, 200, 200);
    doc.text(`Phone: ${branding.phone}`, 45, 24);
    doc.text(`Email: ${branding.email}`, 45, 29);

    // Voucher Title (Right)
    doc.setFont("times", "bold");
    doc.setFontSize(22);
    doc.setTextColor(ACCENT_COLOR[0], ACCENT_COLOR[1], ACCENT_COLOR[2]); // Gold Text
    doc.text("HOTEL VOUCHER", 195, 22, { align: 'right' });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text(`Voucher No: ${booking.uniqueRefNo}`, 195, 30, { align: 'right' });

    let yPos = 55;

    // --- HOTEL HIGHLIGHT SECTION ---
    // Hotel Name Box
    doc.setFillColor(LIGHT_BG[0], LIGHT_BG[1], LIGHT_BG[2]);
    doc.roundedRect(15, yPos, 180, 25, 2, 2, 'F');
    doc.setDrawColor(220, 220, 220);
    doc.roundedRect(15, yPos, 180, 25, 2, 2, 'S');

    doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.setFont("times", "bold");
    doc.setFontSize(16);
    doc.text(hotelName, 20, yPos + 10);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Destination: ${city}`, 20, yPos + 18);

    yPos += 35;

    // --- CHECK-IN / CHECK-OUT STRIP ---
    // Gold Background Strip
    doc.setFillColor(ACCENT_COLOR[0], ACCENT_COLOR[1], ACCENT_COLOR[2]);
    doc.rect(15, yPos, 180, 18, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);

    // Check In
    doc.text("CHECK-IN", 30, yPos + 7);
    doc.setFontSize(12);
    doc.text(checkIn.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }), 30, yPos + 13);
    doc.setFontSize(8);
    doc.text("(14:00 hrs)", 65, yPos + 13);

    // Duration
    doc.setFontSize(14);
    doc.text(`${nights} Nights`, 105, yPos + 11, { align: 'center' });

    // Check Out
    doc.setFontSize(10);
    doc.text("CHECK-OUT", 150, yPos + 7);
    doc.setFontSize(12);
    doc.text(checkOut.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }), 150, yPos + 13);
    doc.setFontSize(8);
    doc.text("(11:00 hrs)", 185, yPos + 13);

    yPos += 28;

    // --- BOOKING DETAILS GRID ---
    // Custom Payment Status Logic
    let paymentDisplay = 'ON_HOLD';
    if (booking.status === 'ON_HOLD') {
        paymentDisplay = 'HOLD';
    } else if (booking.paymentStatus === 'PAID_IN_FULL') {
        paymentDisplay = 'PAID';
    } else if (booking.paymentStatus === 'ADVANCE_PAID') {
        paymentDisplay = 'PARTIALLY PAID';
    }

    // Custom Booking Status Logic
    let bookingStatusDisplay = 'ON REQUEST';
    if (booking.status === 'CONFIRMED' || booking.status === 'COMPLETED') {
        bookingStatusDisplay = 'CONFIRMED';
    } else if (booking.status === 'ON_HOLD') {
        bookingStatusDisplay = 'ON HOLD';
    } else if (booking.status === 'CANCELLED_NO_REFUND' || booking.status === 'CANCELLED_WITH_REFUND') {
        bookingStatusDisplay = 'CANCELLED';
    }

    const detailsData = [
        ['Booking Status', bookingStatusDisplay],
        ['Payment Status', paymentDisplay],
        ['Guests', `${booking.paxCount || 1} Person(s)`],
        ['Room Category', roomType],
        ['Meal Plan', mealPlan],
        ['Booking Date', new Date(booking.createdAt || Date.now()).toLocaleDateString()],
        ['Amount Paid', `${booking.currency || 'INR'} ${finalSellingPrice.toLocaleString()}`],
    ];

    autoTable(doc, {
        startY: yPos,
        head: [['Booking Attribute', 'Details']],
        body: detailsData,
        theme: 'grid',
        headStyles: {
            fillColor: primaryRGB,
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 10,
        },
        bodyStyles: {
            textColor: TEXT_COLOR,
            fontSize: 10,
            cellPadding: 4,
        },
        alternateRowStyles: {
            fillColor: LIGHT_BG,
        },
        columnStyles: {
            0: { cellWidth: 60, fontStyle: 'bold' },
        },
        margin: { left: 15, right: 15 },
    });

    yPos = (doc as any).lastAutoTable.finalY + 15;

    // --- GUEST DETAILS ---
    if (booking.travelers && booking.travelers.length > 0) {
        doc.setFont("times", "bold");
        doc.setFontSize(14);
        doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
        doc.text("Guest Details", 15, yPos);
        yPos += 5;

        const guestRows = booking.travelers.map((t, i) => [
            i + 1,
            `${t.title} ${t.firstName} ${t.lastName}`,
            t.type,
            'Government ID Required'
        ]);

        autoTable(doc, {
            startY: yPos,
            head: [['#', 'Guest Name', 'Type', 'Note']],
            body: guestRows,
            theme: 'plain',
            headStyles: {
                fillColor: [255, 255, 255],
                textColor: primaryRGB,
                fontStyle: 'bold',
                lineWidth: { bottom: 0.5 },
                lineColor: ACCENT_COLOR,
            },
            styles: { fontSize: 10, cellPadding: 3 },
            margin: { left: 15, right: 15 },
        });

        yPos = (doc as any).lastAutoTable.finalY + 15;
    }

    // --- INCLUSIONS & EXCLUSIONS ---
    doc.setFillColor(250, 250, 250);
    doc.rect(15, yPos, 180, 50, 'F');

    // Inclusions
    doc.setFont("times", "bold");
    doc.setFontSize(12);
    doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.text("Inclusions", 20, yPos + 10);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(50, 50, 50);
    const incList = [
        `Accommodation in ${roomType}`,
        `Meal Plan: ${mealPlan}`,
        `All Applicable Taxes`,
        `Hotel Amenities Access`
    ];
    let incY = yPos + 18;
    incList.forEach(item => {
        doc.text(`• ${item}`, 20, incY);
        incY += 5;
    });

    // Exclusions
    doc.setFont("times", "bold");
    doc.setFontSize(12);
    doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.text("Exclusions & Notes", 110, yPos + 10);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(50, 50, 50);
    const excList = [
        `Early check-in / Late check-out`,
        `Personal expenses (Mini bar, laundry)`,
        `Security Deposit (if applicable)`,
        `Government ID is mandatory for all guests`
    ];
    let excY = yPos + 18;
    excList.forEach(item => {
        doc.text(`• ${item}`, 110, excY);
        excY += 5;
    });

    yPos += 60;

    // --- IMPORTANT FOOTER ---
    if (yPos > 250) {
        doc.addPage();
        yPos = 30;
    }

    doc.setDrawColor(ACCENT_COLOR[0], ACCENT_COLOR[1], ACCENT_COLOR[2]);
    doc.setLineWidth(0.5);
    doc.line(15, yPos, 195, yPos);
    yPos += 8;

    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text("IMPORTANT: This is a system-generated voucher. Please present this at the hotel reception upon arrival.", 15, yPos);
    yPos += 5;
    doc.text("Cancellation Policy: As per the booking terms agreed at the time of confirmation. Non-refundable bookings cannot be amended.", 15, yPos);

    // Bottom Branding
    const pageHeight = doc.internal.pageSize.height;

    doc.setFillColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.rect(0, pageHeight - 15, 210, 15, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.text(`Issued by: ${branding.companyName}`, 15, pageHeight - 6);
    doc.text(branding.website || '', 195, pageHeight - 6, { align: 'right' });

    doc.save(`Hotel_Voucher_${booking.uniqueRefNo}.pdf`);
};

// --- EXISTING QUOTE GENERATOR (UPGRADED) ---
export const generateQuotePDF = (
    quote: Quote,
    breakdown: PricingBreakdown | null,
    role: UserRole,
    agentProfile?: User | null
) => {
    const doc = new jsPDF();
    const branding = resolveBranding(role, agentProfile);
    const primaryRGB = hexToRgb(branding.primaryColorHex);
    const secondaryRGB = hexToRgb(branding.secondaryColorHex);
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 15;

    // Helper: Add Footer
    const addFooter = (pageNumber: number, totalPages: number) => {
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.setDrawColor(200, 200, 200);
        doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);

        doc.setFont("helvetica", "normal");
        doc.text(`Prepared by ${branding.companyName}`, margin, pageHeight - 10);
        doc.text(`Page ${pageNumber} of ${totalPages}`, pageWidth - margin, pageHeight - 10, { align: 'right' });

        const contactLine = [branding.website, branding.phone].filter(Boolean).join(' | ');
        doc.text(branding.address, margin, pageHeight - 6);
        doc.text(contactLine, pageWidth - margin, pageHeight - 6, { align: 'right' });
    };

    // Helper: Add Header
    const addHeader = () => {
        doc.setFillColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
        doc.rect(0, 0, pageWidth, 35, 'F');

        doc.setDrawColor(secondaryRGB[0], secondaryRGB[1], secondaryRGB[2]);
        doc.setLineWidth(1);
        doc.line(0, 35, pageWidth, 35);

        if (branding.logoUrl) {
            try {
                doc.addImage(branding.logoUrl, 'PNG', margin, 5, 25, 25, undefined, 'FAST');
            } catch (e) { console.warn("Logo error", e); }
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(255, 255, 255);
        doc.text(branding.companyName, pageWidth - margin, 15, { align: 'right' });

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(200, 200, 200);
        doc.text(`${branding.email} | ${branding.phone}`, pageWidth - margin, 22, { align: 'right' });
        doc.text(`Ref: ${quote.uniqueRefNo.replace('QT-', 'IH-')}`, pageWidth - margin, 28, { align: 'right' });
    }

    // --- PAGE 1: HEADER & OVERVIEW ---
    addHeader();
    let yPos = 50;

    // Main Title
    doc.setFont("times", "bold");
    doc.setFontSize(24);
    doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.text("TRAVEL ITINERARY", margin, yPos);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(14);
    doc.setTextColor(secondaryRGB[0], secondaryRGB[1], secondaryRGB[2]);
    doc.text(`Discover ${quote.destination.toUpperCase()}`, margin, yPos + 8);

    yPos += 20;

    // Summary Box
    doc.setFont("times", "bold");
    doc.setFontSize(18);
    doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.text("Trip Overview", margin, yPos);
    yPos += 10;

    const summaryData = [
        ['Reference No', quote.uniqueRefNo.replace('QT-', 'IH-')],
        ['Travel Date', new Date(quote.travelDate).toLocaleDateString()],
        ['Duration', `${quote.itinerary.length} Days / ${quote.itinerary.length - 1} Nights`],
        ['Guests', `${quote.paxCount} Adults${quote.childCount ? `, ${quote.childCount} Children` : ''}`],
        ['Generated On', new Date().toLocaleString('en-GB', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        }).replace(',', '')]
    ];

    autoTable(doc, {
        startY: yPos,
        body: summaryData,
        theme: 'plain',
        styles: {
            fontSize: 10,
            cellPadding: 4,
        },
        columnStyles: {
            0: { fontStyle: 'bold', textColor: primaryRGB, cellWidth: 40 },
            1: { textColor: [80, 80, 80] }
        },
        margin: { left: margin, right: margin },
    });

    yPos = (doc as any).lastAutoTable.finalY + 15;

    // Small Destination Banner (Optional, keeping it clean)
    const bannerUrl = DESTINATION_IMAGES[quote.destination];
    if (bannerUrl) {
        try {
            doc.addImage(bannerUrl, 'JPEG', margin, yPos, pageWidth - (margin * 2), 40, undefined, 'FAST');
            yPos += 50;
        } catch (e) {
            console.warn("Banner image failed to load", e);
        }
    }

    // --- ITINERARY SECTION ---
    doc.setFont("times", "bold");
    doc.setFontSize(20);
    doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.text("Day-wise Itinerary", margin, yPos);
    yPos += 15;

    const startDate = new Date(quote.travelDate);

    quote.itinerary.forEach((day, index) => {
        // Check page break
        if (yPos > pageHeight - 60) {
            doc.addPage();
            addHeader();
            yPos = 50;
        }

        const currentDate = new Date(startDate);
        currentDate.setDate(startDate.getDate() + day.day - 1);
        const dateString = currentDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

        const timelineX = margin + 10;
        const contentX = timelineX + 15;

        // Draw Timeline Line
        doc.setDrawColor(220, 220, 220);
        doc.setLineWidth(0.5);
        // We will draw the line from the circle down to the next item

        // Draw Day Circle (Smaller dot)
        doc.setFillColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
        doc.circle(timelineX, yPos + 5, 3, 'F');

        // Date (Instead of Day Title)
        doc.setTextColor(secondaryRGB[0], secondaryRGB[1], secondaryRGB[2]);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text(dateString, contentX, yPos + 6);

        let currentY = yPos + 14;

        const activitiesAndTransfers = day.services?.filter(s => s.type === 'ACTIVITY' || s.type === 'TRANSFER') || [];
        const hotels = day.services?.filter(s => s.type === 'HOTEL') || [];

        const textWidth = pageWidth - margin - contentX;

        // Description & Services Logic
        const checkPageBreak = (neededHeight: number) => {
            if (currentY + neededHeight > pageHeight - 40) {
                doc.line(timelineX, yPos + 12, timelineX, pageHeight - margin);
                doc.addPage();
                addHeader();
                currentY = 50;
                yPos = 50;
                doc.line(timelineX, 35, timelineX, currentY);
            }
        };

        if (activitiesAndTransfers.length === 0) {
            // Leisure Day
            checkPageBreak(15);
            doc.setFont("times", "bold");
            doc.setFontSize(16);
            doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
            doc.text("Leisure Day", contentX, currentY);
            currentY += 8;

            doc.setTextColor(80, 80, 80);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(10);

            const descText = cleanText(day.description) || "Enjoy the day at leisure. You may explore the city or relax at your hotel.";
            const splitDesc = doc.splitTextToSize(descText, textWidth);

            checkPageBreak(splitDesc.length * 5);
            doc.text(splitDesc, contentX, currentY);
            currentY += (splitDesc.length * 5) + 6;

            if (day.imageUrl) {
                const imgHeight = 60;
                checkPageBreak(imgHeight + 10);
                try {
                    doc.addImage(day.imageUrl, 'JPEG', contentX, currentY, textWidth, imgHeight, undefined, 'FAST');
                    doc.setDrawColor(230, 230, 230);
                    doc.setLineWidth(0.5);
                    doc.rect(contentX, currentY, textWidth, imgHeight, 'S');
                    currentY += imgHeight + 10;
                } catch (e) {
                    console.warn("Failed to load day image", e);
                }
            }
        } else {
            // Print Activities and Transfers
            activitiesAndTransfers.forEach((s, sIndex) => {
                let heading = s.name;
                if (s.type === 'TRANSFER') {
                    const tType = s.meta?.transferType || 'PVT';
                    heading = `${s.name} (${tType})`;
                } else if (s.type === 'ACTIVITY') {
                    const tType = s.meta?.transferType || 'SIC';
                    heading = `${s.name} (${tType})`;
                }

                doc.setFont("times", "bold");
                doc.setFontSize(16);
                doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);

                const splitHeading = doc.splitTextToSize(heading, textWidth);
                checkPageBreak((splitHeading.length * 6) + 4);
                doc.text(splitHeading, contentX, currentY);
                currentY += (splitHeading.length * 6) + 4;

                const descToUse = (s.description || s.meta?.description)
                    ? cleanText(s.description || s.meta?.description)
                    : (sIndex === 0 && day.description ? cleanText(day.description) : 'Detailed information for this service will be provided soon.');

                const sImageUrl = s.meta?.imageUrl || s.meta?.image || (sIndex === 0 ? day.imageUrl : null);

                const imageSize = 45; // Slightly smaller square thumbnail
                const descWidth = sImageUrl ? textWidth - imageSize - 10 : textWidth;

                let splitSDesc: string[] = [];
                let descHeight = 0;

                if (descToUse) {
                    doc.setTextColor(80, 80, 80);
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(10);
                    splitSDesc = doc.splitTextToSize(descToUse, descWidth);
                    descHeight = splitSDesc.length * 5;
                }

                const blockHeight = Math.max(descHeight, sImageUrl ? imageSize : 0);
                checkPageBreak(blockHeight + 10);

                const startY = currentY;

                if (descToUse && splitSDesc.length > 0) {
                    doc.text(splitSDesc, contentX, currentY);
                }

                if (sImageUrl) {
                    try {
                        doc.addImage(sImageUrl, 'JPEG', contentX + descWidth + 10, startY, imageSize, imageSize, undefined, 'FAST');
                        doc.setDrawColor(230, 230, 230);
                        doc.setLineWidth(0.5);
                        doc.rect(contentX + descWidth + 10, startY, imageSize, imageSize, 'S');
                    } catch (e) {
                        console.warn("Failed to load service image", e);
                    }
                }

                currentY += blockHeight + 10;
            });
        }

        // Print Hotel Check-ins
        if (hotels.length > 0) {
            hotels.forEach(h => {
                doc.setFont("helvetica", "bold");
                doc.setFontSize(10);
                doc.setTextColor(secondaryRGB[0], secondaryRGB[1], secondaryRGB[2]);
                const hText = `• Hotel Check-In: ${h.name}`;
                const splitH = doc.splitTextToSize(hText, textWidth);
                checkPageBreak(splitH.length * 5);
                doc.text(splitH, contentX, currentY);
                currentY += (splitH.length * 5) + 4;
            });
        }

        const nextYPos = Math.max(currentY + 10, currentY + 15);

        // Draw the connecting line for the timeline
        if (index < quote.itinerary.length - 1) {
            doc.setDrawColor(220, 220, 220);
            doc.setLineWidth(0.5);
            doc.line(timelineX, yPos + 12, timelineX, nextYPos - 2);
        }

        yPos = nextYPos;
    });

    // --- HOTEL DETAILS SECTION ---
    const hotels = new Map<string, any>();
    quote.itinerary.forEach(day => {
        day.services?.filter(s => s.type === 'HOTEL').forEach(h => {
            if (!hotels.has(h.name)) {
                const checkInDate = new Date(startDate);
                checkInDate.setDate(startDate.getDate() + day.day - 1);
                const nights = h.duration_nights || 1;
                const checkOutDate = new Date(checkInDate);
                checkOutDate.setDate(checkInDate.getDate() + nights);

                hotels.set(h.name, {
                    ...h,
                    checkIn: checkInDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
                    checkOut: checkOutDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
                });
            }
        });
    });

    if (hotels.size > 0) {
        if (yPos + 60 > pageHeight) {
            doc.addPage();
            addHeader();
            yPos = 50;
        } else {
            yPos += 10;
        }

        doc.setFont("times", "bold");
        doc.setFontSize(20);
        doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
        doc.text("Accommodation", margin, yPos);
        yPos += 12;

        const hotelData = Array.from(hotels.values()).map(h => {
            const starRating = h.meta?.starRating ? `${h.meta.starRating} Star` : '';
            return [
                `${h.name}${starRating ? '\n' + starRating : ''}`,
                h.meta?.roomType || 'Standard',
                h.meta?.mealPlan || 'Breakfast',
                `${h.checkIn} to ${h.checkOut}\n(${h.duration_nights || 1} Nights)`
            ];
        });

        autoTable(doc, {
            startY: yPos,
            head: [['Hotel Name', 'Room Type', 'Meal Plan', 'Check-In / Out']],
            body: hotelData,
            theme: 'grid',
            headStyles: { fillColor: primaryRGB, textColor: 255, fontStyle: 'bold' },
            styles: { fontSize: 10, cellPadding: 5, textColor: [80, 80, 80] },
            alternateRowStyles: { fillColor: [250, 250, 250] },
            margin: { left: margin, right: margin }
        });

        yPos = (doc as any).lastAutoTable.finalY + 20;
    }

    // --- PRICING SECTION ---
    if (breakdown) {
        if (yPos + 80 > pageHeight) {
            doc.addPage();
            addHeader();
            yPos = 50;
        } else {
            yPos += 10;
        }

        doc.setFont("times", "bold");
        doc.setFontSize(20);
        doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
        doc.text("Investment Summary", margin, yPos);
        yPos += 15;

        // Pricing Card
        doc.setFillColor(250, 252, 255);
        doc.setDrawColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
        doc.setLineWidth(0.5);
        doc.roundedRect(margin, yPos, pageWidth - (margin * 2), 45, 4, 4, 'FD');

        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
        doc.text("Total Package Cost", margin + 15, yPos + 15);

        doc.setFontSize(24);
        doc.setTextColor(secondaryRGB[0], secondaryRGB[1], secondaryRGB[2]);
        doc.text(`${quote.currency} ${breakdown.finalPrice.toLocaleString()}`, margin + 15, yPos + 28);

        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text(`(Inclusive of all taxes for ${quote.paxCount} Adults${quote.childCount ? `, ${quote.childCount} Children` : ''})`, margin + 15, yPos + 36);

        // Per Person
        if (breakdown.perPersonPrice > 0) {
            doc.setFontSize(12);
            doc.setTextColor(80, 80, 80);
            doc.text("Per Person", pageWidth - margin - 60, yPos + 15);
            doc.setFontSize(18);
            doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
            doc.text(`${quote.currency} ${breakdown.perPersonPrice.toLocaleString()}`, pageWidth - margin - 60, yPos + 28);
        }

        yPos += 60;

        // Call to Action
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
        doc.text("Next Steps to Confirm Your Booking", margin, yPos);
        yPos += 8;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(80, 80, 80);
        doc.text(`To proceed with this itinerary, please contact us at ${branding.email} or call ${branding.phone}.`, margin, yPos);
        doc.text("A 50% advance payment is required to hold the reservations.", margin, yPos + 6);

        yPos += 20;
    }

    // Update total pages in footer
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        addFooter(i, totalPages);
    }

    doc.save(`Itinerary_${quote.uniqueRefNo.replace('QT-', 'IH-')}.pdf`);
};

// --- FIXED PACKAGE GENERATOR (PREMIUM UPGRADE) ---
export const createFixedPackagePDF = (pkg: FixedPackage, role: UserRole, agent?: User | null) => new jsPDF();

export const generateFixedPackagePDF = (pkg: FixedPackage, role: UserRole, agentProfile?: User | null) => {
    const doc = new jsPDF();
    const branding = resolveBranding(role, agentProfile);
    const primaryRGB = hexToRgb(branding.primaryColorHex);
    const secondaryRGB = hexToRgb(branding.secondaryColorHex);
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 15;

    // Helper: Add Footer
    const addFooter = (pageNumber: number, totalPages: number) => {
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.setDrawColor(200, 200, 200);
        doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);

        doc.setFont("helvetica", "normal");
        doc.text(`Prepared by ${branding.companyName}`, margin, pageHeight - 10);
        doc.text(`Page ${pageNumber} of ${totalPages}`, pageWidth - margin, pageHeight - 10, { align: 'right' });

        const contactLine = [branding.website, branding.phone].filter(Boolean).join(' | ');
        doc.text(branding.address, margin, pageHeight - 6);
        doc.text(contactLine, pageWidth - margin, pageHeight - 6, { align: 'right' });
    };

    // Helper: Add Header
    const addHeader = () => {
        doc.setFillColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
        doc.rect(0, 0, pageWidth, 35, 'F');

        doc.setDrawColor(secondaryRGB[0], secondaryRGB[1], secondaryRGB[2]);
        doc.setLineWidth(1);
        doc.line(0, 35, pageWidth, 35);

        if (branding.logoUrl) {
            try {
                doc.addImage(branding.logoUrl, 'PNG', margin, 5, 25, 25, undefined, 'FAST');
            } catch (e) { console.warn("Logo error", e); }
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(255, 255, 255);
        doc.text(branding.companyName, pageWidth - margin, 15, { align: 'right' });

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(200, 200, 200);
        doc.text(`${branding.email} | ${branding.phone}`, pageWidth - margin, 22, { align: 'right' });
    };

    // --- PAGE 1: HERO & PACKAGE DETAILS ---
    addHeader();
    let yPos = 50;

    // Package Titles
    doc.setFont("times", "bold");
    doc.setFontSize(26);
    doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    const splitTitle = doc.splitTextToSize(pkg.packageName.toUpperCase(), pageWidth - (margin * 2));
    doc.text(splitTitle, margin, yPos);
    yPos += (splitTitle.length * 10) + 5;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(secondaryRGB[0], secondaryRGB[1], secondaryRGB[2]);
    doc.text(`${pkg.nights} Nights Signature Tour`, margin, yPos);

    // Dates or Valid Until
    let datesText = "Daily Departures Available";
    if (pkg.dateType === 'SPECIFIC' && pkg.validDates.length > 0) {
        datesText = `Select Departures: ${pkg.validDates.map(d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })).join(', ')}`;
    }

    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.setFont("helvetica", "normal");
    const splitDates = doc.splitTextToSize(datesText, pageWidth - (margin * 2) - 100);
    doc.text(splitDates, pageWidth - margin, yPos, { align: 'right' });
    yPos += 15;

    // Main Cover Image
    if (pkg.imageUrl) {
        try {
            doc.setFillColor(245, 245, 245);
            doc.roundedRect(margin, yPos, pageWidth - (margin * 2), 90, 4, 4, 'F');
            doc.addImage(pkg.imageUrl, 'JPEG', margin, yPos, pageWidth - (margin * 2), 90, undefined, 'FAST');
            yPos += 105;
        } catch (e) {
            console.warn("Image load failed", e);
        }
    }

    // Two Column Layout: Left (Overview & Inclusions), Right (Pricing)

    // Left Block: Highlights
    doc.setFont("times", "bold");
    doc.setFontSize(18);
    doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.text("Experience Highlights", margin, yPos);

    let leftY = yPos + 8;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(60, 60, 60);

    const descText = cleanText((pkg as any).overview || "Discover an unforgettable journey with curated experiences, premium stays, and seamless travel logistics, brought to you by our expert trip planners.");
    const splitDesc = doc.splitTextToSize(descText, 110);
    doc.text(splitDesc, margin, leftY);
    leftY += (splitDesc.length * 5) + 10;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.text("What's Included", margin, leftY);
    leftY += 6;

    if (pkg.inclusions && pkg.inclusions.length > 0) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(80, 80, 80);
        pkg.inclusions.slice(0, 7).forEach(inc => {
            const splitInc = doc.splitTextToSize(`• ${inc}`, 110);
            doc.text(splitInc, margin, leftY);
            leftY += 5 * splitInc.length;
        });
    } else {
        doc.text("• Standard Group Package Inclusions", margin, leftY);
        leftY += 5;
    }

    // Right Block: Pricing Card
    const rightMargin = margin + 120;
    const cardWidth = pageWidth - rightMargin - margin;

    doc.setFillColor(primaryRGB[0], primaryRGB[1], primaryRGB[2], 0.05); // Light tint
    doc.setDrawColor(primaryRGB[0], primaryRGB[1], primaryRGB[2], 0.2);
    doc.roundedRect(rightMargin, yPos, cardWidth, 80, 4, 4, 'FD');

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.text("Starting From", rightMargin + 5, yPos + 10);

    // Calculate display price (Agent base + default markup)
    const baseCost = pkg.pricingTiers?.twin || pkg.fixedPrice;
    const rules = (agentProfile as any)?.pricingRules || { companyMarkup: 10 };
    const agentMarkup = agentProfile?.agentBranding?.defaultMarkup ?? 10;

    const dmcToAdmin = baseCost;
    const adminToAgent = dmcToAdmin * (1 + (rules.companyMarkup / 100)); // B2B Net
    const agentToClient = Math.ceil(adminToAgent * (1 + (agentMarkup / 100))); // Selling

    doc.setFont("times", "bold");
    doc.setFontSize(28);
    doc.setTextColor(secondaryRGB[0], secondaryRGB[1], secondaryRGB[2]);
    doc.text(`₹${agentToClient.toLocaleString()}`, rightMargin + 5, yPos + 22);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text("per person on twin sharing", rightMargin + 5, yPos + 27);

    doc.setDrawColor(primaryRGB[0], primaryRGB[1], primaryRGB[2], 0.2);
    doc.line(rightMargin + 5, yPos + 32, rightMargin + cardWidth - 5, yPos + 32);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.text("How to Book:", rightMargin + 5, yPos + 42);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(80, 80, 80);
    doc.text("1. Contact us to check dates", rightMargin + 5, yPos + 48);
    doc.text("2. Pay advance to confirm", rightMargin + 5, yPos + 53);
    doc.text("3. Receive your vouchers", rightMargin + 5, yPos + 58);

    doc.setFillColor(secondaryRGB[0], secondaryRGB[1], secondaryRGB[2]);
    doc.roundedRect(rightMargin + 5, yPos + 65, cardWidth - 10, 10, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.text("Call Now", rightMargin + (cardWidth / 2), yPos + 71.5, { align: 'center' });

    yPos = Math.max(leftY, yPos + 90);

    // --- DAY WISE ITINERARY ---
    if (pkg.itinerary && pkg.itinerary.length > 0) {
        if (yPos + 40 > pageHeight - 20) {
            doc.addPage();
            addHeader();
            yPos = 50;
        } else {
            yPos += 10;
        }

        doc.setFont("times", "bold");
        doc.setFontSize(20);
        doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
        doc.text("Day-wise Itinerary", margin, yPos);
        yPos += 12;

        pkg.itinerary.forEach((day, index) => {
            const checkBreak = (needed: number) => {
                if (yPos + needed > pageHeight - 30) {
                    doc.addPage();
                    addHeader();
                    yPos = 50;
                }
            };
            checkBreak(30);

            // Day Pill
            doc.setFillColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
            doc.roundedRect(margin, yPos, 20, 8, 2, 2, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(10);
            doc.text(`DAY ${day.day}`, margin + 10, yPos + 6, { align: 'center' });

            // Title
            doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
            doc.setFont("times", "bold");
            doc.setFontSize(14);
            const titleSplit = doc.splitTextToSize(day.title, pageWidth - margin - 40);
            doc.text(titleSplit, margin + 25, yPos + 6);
            yPos += (titleSplit.length * 6) + 2;

            // Description
            const dayDesc = cleanText(day.description);
            if (dayDesc) {
                doc.setTextColor(80, 80, 80);
                doc.setFont("helvetica", "normal");
                doc.setFontSize(10);
                const descSplit = doc.splitTextToSize(dayDesc, pageWidth - (margin * 2) - 10);
                checkBreak(descSplit.length * 5);
                doc.text(descSplit, margin + 10, yPos);
                yPos += (descSplit.length * 5) + 6;
            } else {
                yPos += 6;
            }

            // Separator
            if (index < pkg.itinerary!.length - 1) {
                doc.setDrawColor(240, 240, 240);
                doc.line(margin + 10, yPos - 2, pageWidth - margin, yPos - 2);
            }
        });
    }

    // --- HOTEL ACCOMMODATION ---
    if (pkg.hotelDetails) {
        if (yPos + 40 > pageHeight - 20) {
            doc.addPage();
            addHeader();
            yPos = 50;
        } else {
            yPos += 10;
        }

        doc.setFont("times", "bold");
        doc.setFontSize(20);
        doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
        doc.text("Accommodation Details", margin, yPos);
        yPos += 10;

        doc.setFillColor(250, 250, 250);
        doc.setDrawColor(220, 220, 220);
        doc.roundedRect(margin, yPos, pageWidth - (margin * 2), 25, 2, 2, 'FD');

        doc.setTextColor(80, 80, 80);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        const hotelSplit = doc.splitTextToSize(pkg.hotelDetails, pageWidth - (margin * 2) - 10);
        doc.text(hotelSplit, margin + 5, yPos + 8);
        yPos += 35;
    }

    // --- IMPORTANT NOTES ---
    if (pkg.exclusions && pkg.exclusions.length > 0) {
        if (yPos + 40 > pageHeight - 20) {
            doc.addPage();
            addHeader();
            yPos = 50;
        } else {
            yPos += 10;
        }

        doc.setFont("times", "bold");
        doc.setFontSize(16);
        doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
        doc.text("Exclusions & Important Notes", margin, yPos);
        yPos += 8;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(100, 100, 100);

        pkg.exclusions.slice(0, 5).forEach(exc => {
            const splitExc = doc.splitTextToSize(`• ${exc}`, pageWidth - (margin * 2));
            doc.text(splitExc, margin, yPos);
            yPos += 5 * splitExc.length;
        });

        const standardNotes = [
            "• Rates are subject to availability and may change without prior notice.",
            "• Standard check-in time is 14:00 hrs and check-out time is 11:00 hrs.",
            "• Any additional expenses not mentioned in the inclusions will be borne by the client."
        ];

        yPos += 4;
        standardNotes.forEach(note => {
            doc.text(note, margin, yPos);
            yPos += 5;
        });
    }

    // Call to add footer to all pages
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        addFooter(i, totalPages);
    }

    doc.save(`Package_${pkg.packageName.replace(/\s+/g, '_')}.pdf`);
};

export const generateFlightVoucherPDF = (
    booking: any,
    role: UserRole,
    agentProfile?: User | null,
    markup: number = 0,
    markupType: 'Fixed' | 'Percentage' = 'Fixed'
) => {
    const doc = new jsPDF();
    const branding = resolveBranding(role, agentProfile);
    const primaryRGB = hexToRgb(branding.primaryColorHex);
    const secondaryRGB = hexToRgb(branding.secondaryColorHex);

    // Calculate Customer Price
    const netCost = booking.pricing?.publishedFare || booking.totalAmount || 0;
    let finalSellingPrice = netCost;
    if (markupType === 'Fixed') {
        finalSellingPrice += markup;
    } else {
        finalSellingPrice += (netCost * markup) / 100;
    }

    // --- WATERMARK ---
    doc.saveGraphicsState();
    doc.setGState(new (doc as any).GState({ opacity: 0.1 }));
    doc.setTextColor(200, 200, 200);
    doc.setFontSize(60);
    doc.setFont("times", "bold");
    doc.text(branding.companyName.toUpperCase(), 105, 150, { align: "center", angle: 45 });
    doc.restoreGraphicsState();

    // --- HEADER SECTION ---
    doc.setFillColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setDrawColor(secondaryRGB[0], secondaryRGB[1], secondaryRGB[2]);
    doc.setLineWidth(1.5);
    doc.line(0, 40, 210, 40);

    if (branding.logoUrl) {
        try { doc.addImage(branding.logoUrl, 'PNG', 15, 8, 25, 25, undefined, 'FAST'); } catch (e) {}
    }

    doc.setTextColor(255, 255, 255);
    doc.setFont("times", "bold");
    doc.setFontSize(16);
    doc.text(branding.companyName, 45, 18);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(200, 200, 200);
    doc.text(`Phone: ${branding.phone}`, 45, 24);
    doc.text(`Email: ${branding.email}`, 45, 29);

    doc.setFont("times", "bold");
    doc.setFontSize(22);
    doc.setTextColor(secondaryRGB[0], secondaryRGB[1], secondaryRGB[2]);
    doc.text("FLIGHT VOUCHER", 195, 22, { align: 'right' });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text(`Booking Ref: ${booking.uniqueRefNo || booking.bookingRefNo || booking.bookingRef}`, 195, 30, { align: 'right' });

    let yPos = 55;

    // --- PNR & STATUS BOX ---
    doc.setFillColor(primaryRGB[0], primaryRGB[1], primaryRGB[2], 0.05);
    doc.roundedRect(15, yPos, 180, 20, 2, 2, 'F');
    doc.setDrawColor(primaryRGB[0], primaryRGB[1], primaryRGB[2], 0.1);
    doc.roundedRect(15, yPos, 180, 20, 2, 2, 'S');

    doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("AIRLINE PNR:", 25, yPos + 12);
    doc.setFontSize(16);
    doc.text(booking.tboResponse?.PNR || booking.pnr || "PENDING", 60, yPos + 13);
    
    doc.setFontSize(12);
    doc.text("STATUS:", 130, yPos + 12);
    doc.setTextColor(0, 150, 0);
    doc.text(booking.status || "CONFIRMED", 155, yPos + 12);

    yPos += 30;

    // --- FLIGHT DETAILS ---
    const tboDetails = booking.tboResponse || {};
    // Handle different structures of segments
    let segments: any[] = [];
    if (tboDetails.FlightItinerary?.Segments) {
        segments = tboDetails.FlightItinerary.Segments;
    } else if (booking.selectedFlight?.outbound?.Segments) {
        segments = booking.selectedFlight.outbound.Segments;
    }
    
    segments.forEach((segment: any, sIdx: number) => {
        const segList = Array.isArray(segment) ? segment : [segment];
        
        segList.forEach((seg: any, subIdx: number) => {
            if (yPos > 240) {
                doc.addPage();
                yPos = 20;
            }

            doc.setFillColor(LIGHT_BG[0], LIGHT_BG[1], LIGHT_BG[2]);
            doc.rect(15, yPos, 180, 8, 'F');
            doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
            doc.setFontSize(9);
            doc.setFont("helvetica", "bold");
            doc.text(`FLIGHT SEGMENT: ${seg.Origin?.Airport?.AirportCode} → ${seg.Destination?.Airport?.AirportCode}`, 20, yPos + 6);
            yPos += 12;

            const airline = seg.Airline?.AirlineName || "Airline";
            const flightNo = `${seg.Airline?.AirlineCode}-${seg.Airline?.FlightNumber}`;
            const depTime = new Date(seg.Origin?.DepTime).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
            const arrTime = new Date(seg.Destination?.ArrTime).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

            const flightData = [
                ['Airline', airline],
                ['Flight No', flightNo],
                ['Departure', depTime],
                ['Arrival', arrTime],
                ['From', `${seg.Origin?.Airport?.CityName} (${seg.Origin?.Airport?.AirportCode})`],
                ['To', `${seg.Destination?.Airport?.CityName} (${seg.Destination?.Airport?.AirportCode})`]
            ];

            autoTable(doc, {
                startY: yPos,
                body: flightData,
                theme: 'grid',
                styles: { fontSize: 9, cellPadding: 2.5 },
                columnStyles: { 0: { fontStyle: 'bold', cellWidth: 40, textColor: primaryRGB } },
                margin: { left: 15, right: 15 }
            });

            yPos = (doc as any).lastAutoTable.finalY + 8;
        });
    });

    // --- PASSENGERS & PAYMENT ---
    if (yPos > 200) {
        doc.addPage();
        yPos = 20;
    }

    doc.setFont("times", "bold");
    doc.setFontSize(14);
    doc.setTextColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.text("Passenger & Payment Details", 15, yPos);
    yPos += 6;

    const pax = booking.passengers || [];
    const paxRows = pax.map((p: any, i: number) => [
        i + 1,
        `${p.title} ${p.firstName} ${p.lastName}`,
        p.passengerType || 'Adult',
        p.ticketNumber || 'E-TICKET PENDING'
    ]);

    autoTable(doc, {
        startY: yPos,
        head: [['#', 'Passenger Name', 'Type', 'Ticket / Document No']],
        body: paxRows,
        theme: 'grid',
        headStyles: { fillColor: primaryRGB, textColor: [255, 255, 255], fontStyle: 'bold' },
        styles: { fontSize: 9 },
        margin: { left: 15, right: 15 }
    });

    yPos = (doc as any).lastAutoTable.finalY + 10;

    // Summary Box
    const summaryData = [
        ['Booking Date', new Date(booking.createdAt || Date.now()).toLocaleDateString()],
        ['Total Paid', `${booking.currency || 'INR'} ${finalSellingPrice.toLocaleString()}`],
        ['Payment Method', booking.paymentMethod || 'Wallet/Gateway']
    ];

    autoTable(doc, {
        startY: yPos,
        body: summaryData,
        theme: 'plain',
        styles: { fontSize: 10, cellPadding: 3 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 40, textColor: primaryRGB } },
        margin: { left: 15, right: 15 }
    });

    // --- FOOTER ---
    const pageHeight = doc.internal.pageSize.height;
    doc.setFillColor(primaryRGB[0], primaryRGB[1], primaryRGB[2]);
    doc.rect(0, pageHeight - 20, 210, 20, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.text(`Authorized Signatory: ${branding.companyName}`, 15, pageHeight - 10);
    doc.text(`Page 1 of 1`, 195, pageHeight - 10, { align: 'right' });
    
    doc.setFontSize(7);
    doc.text(branding.address, 105, pageHeight - 5, { align: 'center' });

    doc.save(`Flight_Voucher_${booking.uniqueRefNo || booking.bookingId}.pdf`);
};


export const generateReceiptPDF = (booking: Booking, payment: PaymentEntry, user: User) => { };
export const generateInvoicePDF = (invoice: GSTRecord, booking: Booking) => { };
export const generateCreditNotePDF = (cn: GSTCreditNote, booking: Booking) => { };
