
export interface EmailBranding {
    name: string;
    logoUrl?: string;
    primaryColor: string;
    footerText: string;
    website: string;
    contactEmail: string;
}

const DEFAULT_BRANDING: EmailBranding = {
    name: "Idea Holiday",
    logoUrl: "https://file-service-alpha.vercel.app/file/a8d8e3c0-362c-473d-82d2-282e366184e9/607e4d82-c86e-4171-aa3b-8575027588b3.png",
    primaryColor: "#0284c7",
    footerText: "Idea Holiday Pvt Ltd - Your B2B Travel Partner",
    website: "b2b.ideaholiday.com",
    contactEmail: "info@ideaholiday.com"
};

export const generateTemplate = (
    type: string,
    data: any,
    agentBranding?: Partial<EmailBranding>
): { subject: string; email_body_html: string } => {

    const brand = { ...DEFAULT_BRANDING, ...agentBranding };
    const accent = brand.primaryColor;

    let subject = "";
    let content = "";
    let heroTitle = "";

    // Base Styles
    const styles = `
        body { margin: 0; padding: 0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; }
        .wrapper { width: 100%; table-layout: fixed; background-color: #f8fafc; padding-bottom: 40px; }
        .main { background-color: #ffffff; margin: 0 auto; width: 100%; max-width: 600px; border-spacing: 0; color: #1e293b; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
        .header { background-color: #ffffff; padding: 24px; text-align: center; border-bottom: 1px solid #f1f5f9; }
        .hero { background-color: ${accent}; padding: 40px 24px; text-align: center; color: #ffffff; }
        .content { padding: 32px 24px; }
        .footer { padding: 24px; text-align: center; color: #64748b; font-size: 12px; }
        .button { display: inline-block; padding: 14px 28px; background-color: ${accent}; color: #ffffff !important; text-decoration: none; border-radius: 6px; font-weight: 700; font-size: 16px; margin-top: 24px; }
        .card { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 20px 0; }
        .data-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9; }
        .data-label { font-weight: 600; color: #64748b; font-size: 14px; }
        .data-value { font-weight: 700; color: #1e293b; font-size: 14px; }
    `;

    switch (type) {
        case 'BOOKING_CONFIRMATION':
            subject = `🎉 Booking Confirmed – ${data.destination} | ${data.uniqueRefNo}`;
            heroTitle = "Booking Confirmed!";
            content = `
                <p>Dear ${data.agentName || 'Partner'},</p>
                <p>Great news! Your booking for <strong>${data.destination}</strong> has been successfully confirmed. We've secured all services as per the itinerary.</p>
                
                <div class="card">
                    <div style="font-weight: 700; font-size: 16px; margin-bottom: 12px; color: ${accent};">Booking Summary</div>
                    <div style="border-bottom: 1px solid #e2e8f0; padding: 8px 0;">
                        <span style="color: #64748b; font-size: 13px;">Reference No:</span><br/>
                        <span style="font-weight: 700; font-size: 15px;">${data.uniqueRefNo}</span>
                    </div>
                    <div style="border-bottom: 1px solid #e2e8f0; padding: 8px 0;">
                        <span style="color: #64748b; font-size: 13px;">Lead Guest:</span><br/>
                        <span style="font-weight: 700; font-size: 15px;">${data.leadGuestName}</span>
                    </div>
                    <div style="border-bottom: 1px solid #e2e8f0; padding: 8px 0;">
                        <span style="color: #64748b; font-size: 13px;">Travel Date:</span><br/>
                        <span style="font-weight: 700; font-size: 15px;">${data.travelDate}</span>
                    </div>
                    <div style="padding: 8px 0;">
                        <span style="color: #64748b; font-size: 13px;">Destination:</span><br/>
                        <span style="font-weight: 700; font-size: 15px;">${data.destination}</span>
                    </div>
                </div>

                <p>Your travel vouchers and final itinerary are now available for download in your agent portal.</p>
                
                <div style="text-align: center;">
                    <a href="https://${brand.website}/booking/${data.id}" class="button">Download Vouchers</a>
                </div>
            `;
            break;

        case 'PAYMENT_REMINDER':
            subject = `⏳ Payment Reminder – Due ${data.dueDate} | ${data.uniqueRefNo}`;
            heroTitle = "Payment Reminder";
            content = `
                <p>Dear ${data.agentName || 'Partner'},</p>
                <p>This is a friendly reminder regarding the upcoming payment for your booking to <strong>${data.destination}</strong>.</p>
                
                <div class="card">
                    <div style="font-weight: 700; font-size: 16px; margin-bottom: 12px; color: #e11d48;">Payment Details</div>
                    <div style="border-bottom: 1px solid #e2e8f0; padding: 8px 0;">
                        <span style="color: #64748b; font-size: 13px;">Amount Due:</span><br/>
                        <span style="font-weight: 700; font-size: 18px; color: #e11d48;">${data.currency} ${data.balanceAmount}</span>
                    </div>
                    <div style="padding: 8px 0;">
                        <span style="color: #64748b; font-size: 13px;">Due Date:</span><br/>
                        <span style="font-weight: 700; font-size: 15px;">${data.dueDate}</span>
                    </div>
                </div>

                <p>Please ensure the payment is completed by the due date to avoid any automatic cancellation of services.</p>
                
                <div style="text-align: center;">
                    <a href="https://${brand.website}/payment/${data.id}" class="button">Make Payment Now</a>
                </div>
            `;
            break;

        case 'ITINERARY_READY':
            subject = `✨ Your Travel Documents Are Ready – ${data.destination}`;
            heroTitle = "Itinerary Ready";
            content = `
                <p>Dear ${data.agentName || 'Partner'},</p>
                <p>We have finalized the travel documents for your upcoming trip to <strong>${data.destination}</strong>. You can now share these with your client.</p>
                
                <div class="card">
                    <div style="font-weight: 700; font-size: 16px; margin-bottom: 12px; color: ${accent};">Trip Overview</div>
                    <p style="margin: 0; font-size: 14px; line-height: 1.6;">${data.itinerarySummary || 'Your detailed day-by-day plan is ready for review.'}</p>
                </div>

                <div style="text-align: center;">
                    <a href="https://${brand.website}/view/${data.id}" class="button">View Online Itinerary</a>
                </div>
            `;
            break;

        case 'WELCOME_AGENT':
            subject = `🚀 Welcome to ${brand.name} – Your B2B Account is Active`;
            heroTitle = "Welcome Aboard!";
            content = `
                <p>Dear ${data.name},</p>
                <p>Welcome to the <strong>${brand.name}</strong> B2B family! Your account has been approved and you now have full access to our inventory and AI-powered itinerary builder.</p>
                
                <div class="card">
                    <div style="font-weight: 700; font-size: 16px; margin-bottom: 12px; color: ${accent};">Getting Started</div>
                    <ul style="padding-left: 20px; margin: 0; font-size: 14px; line-height: 1.8;">
                        <li>Build custom itineraries in minutes</li>
                        <li>Access exclusive B2B net rates</li>
                        <li>Manage all your bookings in one place</li>
                        <li>White-label documents with your own branding</li>
                    </ul>
                </div>

                <div style="text-align: center;">
                    <a href="https://${brand.website}/login" class="button">Login to Portal</a>
                </div>
            `;
            break;

        default:
            subject = `Notification from ${brand.name}`;
            heroTitle = "Update for You";
            content = `<p>${data.message || 'You have a new update regarding your account or booking.'}</p>`;
    }

    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>${styles}</style>
        </head>
        <body>
            <div class="wrapper">
                <table class="main">
                    <tr>
                        <td class="header">
                            ${brand.logoUrl ? `<img src="${brand.logoUrl}" alt="${brand.name}" style="max-height: 50px; width: auto;">` : `<h1 style="margin: 0; color: ${accent};">${brand.name}</h1>`}
                        </td>
                    </tr>
                    <tr>
                        <td class="hero">
                            <h1 style="margin: 0; font-size: 28px; font-weight: 800;">${heroTitle}</h1>
                        </td>
                    </tr>
                    <tr>
                        <td class="content">
                            ${content}
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 0 24px;">
                            <div style="border-top: 1px solid #f1f5f9;"></div>
                        </td>
                    </tr>
                    <tr>
                        <td class="footer">
                            <p style="margin: 0 0 8px 0; font-weight: 700; color: #1e293b;">${brand.footerText}</p>
                            <p style="margin: 0 0 16px 0;">
                                <a href="https://${brand.website}" style="color: ${accent}; text-decoration: none;">${brand.website}</a> | 
                                <a href="mailto:${brand.contactEmail}" style="color: ${accent}; text-decoration: none;">${brand.contactEmail}</a>
                            </p>
                            <p style="margin: 0; opacity: 0.6;">&copy; ${new Date().getFullYear()} ${brand.name}. All rights reserved.</p>
                        </td>
                    </tr>
                </table>
            </div>
        </body>
        </html>
    `;

    return { subject, email_body_html: html };
};

