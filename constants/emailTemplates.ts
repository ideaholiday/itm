
export interface EmailTemplate {
    id: string;
    name: string;
    description: string;
    subject: string;
    body: string;
    category: 'promotion' | 'utility' | 'greeting';
}

export const EMAIL_TEMPLATES: EmailTemplate[] = [
    {
        id: 'travel-offer-1',
        name: 'Exclusive Travel Deal',
        description: 'Clean, high-impact layout for specific destinations.',
        subject: 'Exclusive: Your Dream Vacation to {{city}} Awaits! ✈️',
        category: 'promotion',
        body: `
            <div style="font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                <div style="background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%); padding: 40px 20px; text-align: center; color: #ffffff;">
                    <h1 style="margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px;">Idea Holiday</h1>
                    <p style="margin-top: 10px; opacity: 0.9; font-weight: 500;">Your Gateway to Extraordinary Journeys</p>
                </div>
                <div style="width: 100%; max-height: 300px; overflow: hidden;">
                    <img src="{{image}}" alt="Destination" style="width: 100%; height: auto; display: block;" />
                </div>
                <div style="padding: 40px 30px; color: #1e293b; line-height: 1.6;">
                    <h2 style="font-size: 22px; font-weight: 700; margin-bottom: 20px;">Hi {{name}},</h2>
                    <p style="font-size: 16px; margin-bottom: 25px;">We've hand-picked an exclusive travel experience just for you. Get ready to explore the stunning beauty of <strong>{{city}}</strong> with our limited-time premium package.</p>
                    
                    <div style="background-color: #f8fafc; border-radius: 12px; padding: 25px; border-left: 4px solid #6366f1; margin: 30px 0;">
                        <h3 style="margin-top: 0; font-size: 18px; color: #4338ca;">Package Highlights:</h3>
                        <ul style="margin: 0; padding-left: 20px;">
                            <li>Luxury Accommodation</li>
                            <li>Guided Local Experiences</li>
                            <li>Private Airport Transfers</li>
                            <li>24/7 Concierge Support</li>
                        </ul>
                    </div>

                    <div style="text-align: center; margin-top: 40px;">
                        <a href="#" style="background-color: #6366f1; color: #ffffff; padding: 16px 32px; border-radius: 12px; font-weight: 700; text-decoration: none; display: inline-block; box-shadow: 0 4px 14px rgba(99, 102, 241, 0.4);">Unlock This Deal</a>
                    </div>
                </div>
                <div style="background-color: #f1f5f9; padding: 30px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
                    <p style="margin-bottom: 10px;">&copy; 2024 Idea Holiday Pvt Ltd. All rights reserved.</p>
                    <p>You received this because you're a valued traveler with us.</p>
                </div>
            </div>
        `
    },
    {
        id: 'festival-promo',
        name: 'Festival Celebration',
        description: 'Vibrant layout for holiday seasons and special occasions.',
        subject: 'Celebrate with Idea Holiday: Special Festival Offers! 🏮',
        category: 'promotion',
        body: `
            <div style="font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 20px; border: 1px solid #fee2e2; overflow: hidden;">
                <div style="background-color: #ef4444; padding: 30px; text-align: center; color: #ffffff;">
                    <h1 style="margin: 0; font-size: 24px; font-weight: 900; letter-spacing: 2px;">FESTIVAL SPECIAL</h1>
                </div>
                <div style="padding: 40px; text-align: center;">
                    <h2 style="color: #991b1b; margin-bottom: 15px;">Greetings {{name}}!</h2>
                    <p style="color: #4b5563; font-size: 16px; margin-bottom: 30px;">This festive season, we're bringing you deals that are as bright as the celebrations. Book your next getaway to <strong>{{city}}</strong> and enjoy up to 30% off!</p>
                    
                    <div style="padding: 20px; border: 2px dashed #fca5a5; border-radius: 15px; margin-bottom: 30px;">
                        <p style="margin: 0; font-weight: 800; color: #b91c1c; font-size: 20px;">Use Code: TRAVELFEST</p>
                    </div>

                    <a href="#" style="background-color: #dc2626; color: #ffffff; padding: 18px 40px; border-radius: 50px; font-weight: 800; text-decoration: none; text-transform: uppercase; letter-spacing: 1px;">Book Your Trip</a>
                </div>
                <div style="background-color: #fef2f2; padding: 20px; text-align: center; color: #991b1b; font-size: 11px;">
                    <p>Valid on all domestic and international bookings until the end of the month.</p>
                </div>
            </div>
        `
    },
    {
        id: 'welcome-greeting',
        name: 'Welcome Greeting',
        description: 'Friendly introduction for new leads or contacts.',
        subject: 'Welcome to Idea Holiday! Let\'s plan your next adventure 🌍',
        category: 'greeting',
        body: `
            <div style="font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
                <div style="text-align: center; margin-bottom: 40px;">
                    <img src="https://ideaholiday.com/logo.png" alt="Idea Holiday" style="height: 50px; border: 0;" onerror="this.style.display='none'">
                </div>
                <h1 style="font-size: 32px; font-weight: 800; color: #0f172a; margin-bottom: 20px; text-align: center;">Hello {{name}},</h1>
                <p style="font-size: 18px; color: #475569; text-align: center; line-height: 1.8; margin-bottom: 40px;">Thank you for connecting with <strong>Idea Holiday</strong>. We are thrilled to help you turn your travel dreams into reality.</p>
                
                <div style="display: flex; flex-direction: column; gap: 20px; margin-bottom: 40px;">
                    <div style="background-color: #f1f5f9; padding: 20px; border-radius: 16px; display: flex; align-items: start; gap: 15px;">
                        <div>
                            <h4 style="margin: 0 0 5px 0; color: #334155;">Expert Curation</h4>
                            <p style="margin: 0; font-size: 14px; color: #64748b;">Itineraries tailored exactly to your preferences.</p>
                        </div>
                    </div>
                    <div style="background-color: #f1f5f9; padding: 20px; border-radius: 16px; display: flex; align-items: start; gap: 15px;">
                        <div>
                            <h4 style="margin: 0 0 5px 0; color: #334155;">Global Reach</h4>
                            <p style="margin: 0; font-size: 14px; color: #64748b;">Partnerships with top hotels and airlines worldwide.</p>
                        </div>
                    </div>
                </div>

                <div style="text-align: center;">
                    <p style="font-size: 16px; color: #64748b; margin-bottom: 20px;">Ready to start? Our experts are here for you.</p>
                    <a href="https://wa.me/919999999999" style="color: #6366f1; font-weight: 700; text-decoration: underline;">Chat with us on WhatsApp</a>
                </div>
            </div>
        `
    }
];
