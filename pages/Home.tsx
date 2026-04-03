import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Zap, Globe, Palette, BarChart3, Cpu, MessageCircle, TrendingUp,
    ArrowRight, CheckCircle2, PlayCircle, Star, ShieldCheck,
    MapPin, Phone, Quote, XCircle, Mail, Building2, Sparkles, Users, Clock
} from 'lucide-react';
import { useAnimatedCounter } from '../hooks/useAnimatedCounter';

// --- Animated Counter Component ---
const AnimatedStat = ({ target, suffix = '', prefix = '' }: { target: number; suffix?: string; prefix?: string }) => {
    const value = useAnimatedCounter(target, 1800);
    return <>{prefix}{value.toLocaleString()}{suffix}</>;
};

// --- Typing Animation Component ---
const TypingText = ({ texts, speed = 80, pause = 2000 }: { texts: string[]; speed?: number; pause?: number }) => {
    const [displayText, setDisplayText] = useState('');
    const [textIndex, setTextIndex] = useState(0);
    const [charIndex, setCharIndex] = useState(0);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        const currentText = texts[textIndex];
        const timeout = setTimeout(() => {
            if (!isDeleting) {
                setDisplayText(currentText.substring(0, charIndex + 1));
                setCharIndex(prev => prev + 1);
                if (charIndex + 1 === currentText.length) {
                    setTimeout(() => setIsDeleting(true), pause);
                }
            } else {
                setDisplayText(currentText.substring(0, charIndex - 1));
                setCharIndex(prev => prev - 1);
                if (charIndex === 0) {
                    setIsDeleting(false);
                    setTextIndex((prev) => (prev + 1) % texts.length);
                }
            }
        }, isDeleting ? speed / 2 : speed);
        return () => clearTimeout(timeout);
    }, [charIndex, isDeleting, textIndex, texts, speed, pause]);

    return (
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-blue-500">
            {displayText}
            <span className="animate-pulse text-teal-400">|</span>
        </span>
    );
};

// --- Destination Card with Parallax ---
const DestinationCard: React.FC<{ name: string; image: string; index: number }> = ({ name, image, index }) => (
    <div
        className="relative aspect-[4/3] rounded-2xl overflow-hidden group cursor-pointer"
        style={{ animationDelay: `${index * 100}ms` }}
    >
        <img src={image} alt={name} loading="lazy" className="w-full h-full object-cover group-hover:scale-110 transition-all duration-700 ease-out" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-80 group-hover:opacity-90 transition-opacity" />
        <div className="absolute bottom-0 left-0 right-0 p-5">
            <span className="text-white font-bold text-lg drop-shadow-lg">{name}</span>
            <div className="flex items-center gap-1 mt-1 text-white/70 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity translate-y-2 group-hover:translate-y-0 duration-300">
                <MapPin size={12} /> Explore packages <ArrowRight size={12} />
            </div>
        </div>
        {/* Glassmorphism shimmer on hover */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
    </div>
);

export const Home: React.FC = () => {
    const navigate = useNavigate();
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        setIsVisible(true);
    }, []);

    const destinations = [
        { name: 'Thailand', image: 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&q=80&w=600' },
        { name: 'Dubai', image: 'https://images.unsplash.com/photo-1518684079-3c830dcef090?auto=format&fit=crop&q=80&w=600' },
        { name: 'Bali', image: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&q=80&w=600' },
        { name: 'Maldives', image: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&q=80&w=600' },
        { name: 'Europe', image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&q=80&w=600' },
        { name: 'Singapore', image: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&q=80&w=600' },
        { name: 'Mauritius', image: 'https://images.unsplash.com/photo-1542359649-31e03cd4d909?auto=format&fit=crop&q=80&w=600' },
        { name: 'Vietnam', image: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&q=80&w=600' },
    ];

    const testimonials = [
        {
            text: "I used to wait 2-3 days for quotes. Now I close deals while my client is still on call. Game changer!",
            name: "Rajesh Sharma",
            role: "Travel Agent, Delhi",
            rating: 5
        },
        {
            text: "The white-label feature is brilliant. My clients think I'm a DMC. My business has grown 3x in 6 months.",
            name: "Priya Patel",
            role: "Travel Agent, Mumbai",
            rating: 5
        },
        {
            text: "Direct access to Indian agents without middlemen has transformed our business. Bookings increased by 200% in just 3 months.",
            name: "Thailand DMC Partner",
            role: "DMC Partner",
            rating: 5
        }
    ];

    const features = [
        { icon: <Clock size={24} />, title: '10-Second Quotes', desc: 'Get instant DMC rates. No more waiting days for a reply.' },
        { icon: <Palette size={24} />, title: 'White-Label Branding', desc: 'Your logo, your brand on every proposal and voucher.' },
        { icon: <Globe size={24} />, title: '100+ Destinations', desc: 'Thailand, Dubai, Bali, Europe and growing every month.' },
        { icon: <Sparkles size={24} />, title: 'AI Itineraries', desc: 'Auto-generate beautiful day-by-day plans with one click.' },
        { icon: <BarChart3 size={24} />, title: 'P&L Reports', desc: 'Real-time profit tracking on every booking and query.' },
        { icon: <ShieldCheck size={24} />, title: 'Secure Payments', desc: 'Razorpay-powered payments with instant confirmation.' },
    ];

    return (
        <div className="flex-1 flex flex-col font-sans bg-white text-slate-900 overflow-x-hidden">

            {/* Floating WhatsApp Widget */}
            <div className="fixed bottom-6 right-6 z-50 flex items-center gap-4 group">
                <div className="bg-white/90 backdrop-blur-md px-4 py-2 rounded-full shadow-lg border border-slate-100 text-sm font-medium text-slate-700 opacity-0 group-hover:opacity-100 transition-all -translate-x-4 group-hover:translate-x-0 pointer-events-none">
                    Chat with us on WhatsApp
                </div>
                <a
                    href="https://wa.me/919696777391"
                    target="_blank"
                    rel="noreferrer"
                    className="bg-[#25D366] p-4 rounded-full shadow-2xl hover:scale-110 transition-transform cursor-pointer flex items-center justify-center text-white relative"
                >
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
                    <MessageCircle size={32} fill="white" />
                </a>
            </div>

            {/* --- 1. HERO SECTION --- */}
            <section className="relative min-h-[85vh] flex items-center bg-[#020617] overflow-hidden">
                {/* Animated Background Orbs */}
                <div className="absolute inset-0">
                    <div className="absolute -top-[30%] -right-[10%] w-[1000px] h-[1000px] bg-indigo-600/20 rounded-full blur-[130px] animate-pulse"></div>
                    <div className="absolute -bottom-[30%] -left-[10%] w-[1000px] h-[1000px] bg-blue-600/20 rounded-full blur-[130px]"></div>
                    <div className="absolute top-[20%] left-[40%] w-[600px] h-[600px] bg-teal-500/10 rounded-full blur-[100px] animate-[pulse_4s_ease-in-out_infinite]"></div>
                    <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-soft-light"></div>
                </div>

                <div className={`container mx-auto px-4 relative z-10 flex flex-col items-center text-center pt-20 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-teal-400/30 text-teal-400 text-xs font-bold mb-8 backdrop-blur-md">
                        <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse"></span>
                        Now Live: Instant Rates 50+ Destinations
                    </div>

                    <h1 className="text-5xl md:text-7xl font-heading font-bold text-white mb-6 leading-tight max-w-5xl">
                        Access Global DMC Prices & <br className="hidden md:block" />
                        <TypingText texts={[
                            'Create itineraries in 10 seconds.',
                            'Generate PDF proposals instantly.',
                            'Book hotels at live rates.',
                            'Grow your travel business 3x.'
                        ]} />
                    </h1>

                    <p className="text-lg md:text-xl text-slate-300 mb-10 max-w-3xl font-light">
                        Real-time rates, automated proposals, and white-label tools — all in one dashboard built for Indian travel agents.
                    </p>

                    <div className="flex gap-4">
                        <Link to="/signup" className="group px-8 py-4 bg-gradient-to-r from-teal-500 to-blue-600 hover:from-teal-400 hover:to-blue-500 text-white rounded-xl font-bold text-lg shadow-lg shadow-teal-500/20 transition-all hover:shadow-xl hover:shadow-teal-500/30 flex items-center gap-2">
                            Get Started Free <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                        </Link>
                        <a href="#about" className="px-8 py-4 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold text-lg backdrop-blur-sm transition-all border border-white/10">
                            Learn More
                        </a>
                    </div>

                    {/* Trust Badges */}
                    <div className="mt-14 flex flex-wrap items-center justify-center gap-8 text-slate-400 text-sm">
                        <div className="flex items-center gap-2"><Users size={16} className="text-teal-400" /> <span>4,200+ Agents</span></div>
                        <div className="w-px h-4 bg-slate-700"></div>
                        <div className="flex items-center gap-2"><Globe size={16} className="text-blue-400" /> <span>100+ Destinations</span></div>
                        <div className="w-px h-4 bg-slate-700"></div>
                        <div className="flex items-center gap-2"><ShieldCheck size={16} className="text-green-400" /> <span>Secure & Verified</span></div>
                    </div>
                </div>
            </section>

            {/* --- 2. ABOUT US --- */}
            <section id="about" className="py-20 bg-white">
                <div className="container mx-auto px-4 max-w-6xl">
                    <div className="text-center mb-16">
                        <span className="inline-block px-4 py-1 bg-teal-50 text-teal-700 rounded-full text-xs font-bold uppercase tracking-wider mb-4">About Us</span>
                        <h2 className="text-3xl md:text-4xl font-heading font-bold text-navy-900 mb-6">Who We Are</h2>
                        <p className="text-lg text-slate-600 max-w-4xl mx-auto leading-relaxed">
                            Idea Holiday Private Limited is India's fastest-growing B2B travel technology platform, bridging the gap between travel agents and DMCs/hotels across the globe.
                            Founded with a vision to revolutionize the way travel businesses operate, we have empowered 4,200+ travel agents and 300+ DMCs/hotels with cutting-edge technology.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-12 mt-16">
                        <div className="bg-gradient-to-br from-teal-50 to-white p-8 rounded-2xl border border-teal-100 hover:shadow-lg hover:shadow-teal-100/50 transition-all duration-300">
                            <div className="w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center mb-6">
                                <TrendingUp className="text-teal-600" size={24} />
                            </div>
                            <h3 className="text-2xl font-bold text-navy-900 mb-4">Our Mission</h3>
                            <p className="text-slate-600 mb-4">To eliminate waiting times and middlemen from the travel industry:</p>
                            <ul className="space-y-3">
                                <li className="flex gap-3 text-slate-700"><CheckCircle2 size={18} className="text-teal-500 shrink-0" /> Travel Agents get live DMC rates in 10 seconds</li>
                                <li className="flex gap-3 text-slate-700"><CheckCircle2 size={18} className="text-teal-500 shrink-0" /> DMCs & Hotels sell directly to thousands of agents</li>
                                <li className="flex gap-3 text-slate-700"><CheckCircle2 size={18} className="text-teal-500 shrink-0" /> Every stakeholder maximizes their profits</li>
                            </ul>
                        </div>
                        <div className="bg-gradient-to-br from-blue-50 to-white p-8 rounded-2xl border border-blue-100 hover:shadow-lg hover:shadow-blue-100/50 transition-all duration-300">
                            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-6">
                                <Globe className="text-blue-600" size={24} />
                            </div>
                            <h3 className="text-2xl font-bold text-navy-900 mb-4">Our Vision</h3>
                            <p className="text-slate-600">
                                To become India's most trusted and comprehensive B2B travel marketplace, connecting every travel agent in the country with the best DMCs and hotels worldwide – ensuring small and medium travel businesses have the same technological advantages as large corporations.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* --- 3. FEATURES GRID --- */}
            <section className="py-20 bg-slate-50">
                <div className="container mx-auto px-4 max-w-6xl">
                    <div className="text-center mb-16">
                        <span className="inline-block px-4 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold uppercase tracking-wider mb-4">Platform Features</span>
                        <h2 className="text-3xl md:text-4xl font-heading font-bold text-navy-900">Everything You Need to Grow</h2>
                        <p className="text-slate-500 mt-4">Powerful tools built for Indian travel agents and DMC partners.</p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {features.map((f, i) => (
                            <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-teal-300 hover:shadow-lg hover:shadow-teal-50 transition-all duration-300 group cursor-default">
                                <div className="w-12 h-12 bg-gradient-to-br from-teal-50 to-blue-50 rounded-xl flex items-center justify-center mb-4 text-teal-600 group-hover:scale-110 transition-transform">
                                    {f.icon}
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 mb-2">{f.title}</h3>
                                <p className="text-slate-500 text-sm leading-relaxed">{f.desc}</p>
                            </div>
                        ))}
                    </div>

                    {/* What We Do - Agent vs DMC */}
                    <div className="grid lg:grid-cols-2 gap-12 mt-16">
                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 hover:border-teal-200 transition-colors">
                            <h3 className="text-2xl font-bold text-navy-900 mb-6 flex items-center gap-3">
                                <span className="bg-teal-100 text-teal-700 px-3 py-1 rounded text-sm">For Travel Agents</span>
                            </h3>
                            <ul className="space-y-4">
                                {[
                                    "Live DMC rates in 10 seconds – No more waiting",
                                    "100+ destinations – Thailand, Dubai, Bali & more",
                                    "Your branding on everything – Proposals & vouchers",
                                    "Drag-and-drop itinerary planner",
                                    "Real-time availability & instant booking",
                                    "Higher commission margins – Direct contracts",
                                    "Dedicated WhatsApp support",
                                    "No setup fees, no commitments"
                                ].map((item, i) => (
                                    <li key={i} className="flex gap-3 text-slate-700">
                                        <CheckCircle2 size={20} className="text-teal-500 shrink-0" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 hover:border-blue-200 transition-colors">
                            <h3 className="text-2xl font-bold text-navy-900 mb-6 flex items-center gap-3">
                                <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded text-sm">For DMCs & Hotels</span>
                            </h3>
                            <ul className="space-y-4">
                                {[
                                    "Direct access to 4,200+ verified travel agents",
                                    "Sell directly – No middlemen, better margins",
                                    "List your packages once – Reach thousands instantly",
                                    "Real-time inventory control",
                                    "You control pricing & commissions",
                                    "Instant booking notifications",
                                    "Dedicated account manager",
                                    "Zero listing fees* – Limited period offer"
                                ].map((item, i) => (
                                    <li key={i} className="flex gap-3 text-slate-700">
                                        <CheckCircle2 size={20} className="text-blue-500 shrink-0" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* --- 4. OUR NUMBERS (Animated) --- */}
            <section className="py-20 bg-navy-900 text-white relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-teal-900/20 to-blue-900/20"></div>
                <div className="container mx-auto px-4 relative z-10">
                    <div className="text-center mb-12">
                        <span className="inline-block px-4 py-1 bg-white/10 text-teal-400 rounded-full text-xs font-bold uppercase tracking-wider mb-4">Our Impact</span>
                        <h2 className="text-3xl font-heading font-bold">Numbers That Speak</h2>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-8 text-center">
                        <div className="group">
                            <div className="text-4xl font-bold text-teal-400 mb-2 group-hover:scale-110 transition-transform">
                                <AnimatedStat target={4200} suffix="+" />
                            </div>
                            <div className="text-sm text-slate-400 uppercase tracking-wider">Active Travel Agents</div>
                        </div>
                        <div className="group">
                            <div className="text-4xl font-bold text-blue-400 mb-2 group-hover:scale-110 transition-transform">
                                <AnimatedStat target={100} suffix="+" />
                            </div>
                            <div className="text-sm text-slate-400 uppercase tracking-wider">Destinations Covered</div>
                        </div>
                        <div className="group">
                            <div className="text-4xl font-bold text-purple-400 mb-2 group-hover:scale-110 transition-transform">
                                <AnimatedStat target={300} suffix="+" />
                            </div>
                            <div className="text-sm text-slate-400 uppercase tracking-wider">DMC/Hotel Partners</div>
                        </div>
                        <div className="group">
                            <div className="text-4xl font-bold text-orange-400 mb-2 group-hover:scale-110 transition-transform">
                                <AnimatedStat target={50000} suffix="+" />
                            </div>
                            <div className="text-sm text-slate-400 uppercase tracking-wider">Monthly Queries</div>
                        </div>
                        <div className="group">
                            <div className="text-4xl font-bold text-green-400 mb-2 group-hover:scale-110 transition-transform">
                                10 Sec
                            </div>
                            <div className="text-sm text-slate-400 uppercase tracking-wider">Quote Generation</div>
                        </div>
                    </div>
                </div>
            </section>

            {/* --- 5. DESTINATIONS --- */}
            <section className="py-20 bg-white">
                <div className="container mx-auto px-4">
                    <div className="text-center mb-12">
                        <span className="inline-block px-4 py-1 bg-orange-50 text-orange-700 rounded-full text-xs font-bold uppercase tracking-wider mb-4">Global Coverage</span>
                        <h2 className="text-3xl font-heading font-bold text-navy-900">Destinations We Cover</h2>
                    </div>
                    <div className="flex flex-wrap justify-center gap-3 max-w-5xl mx-auto mb-12">
                        {[
                            "Thailand", "Dubai", "Bali", "Maldives", "Europe", "Singapore", "Mauritius",
                            "Sri Lanka", "Malaysia", "Vietnam", "Andaman", "Goa", "Kerala", "Switzerland",
                            "France", "Italy", "UK", "Turkey", "Egypt"
                        ].map((d, i) => (
                            <span key={i} className="px-4 py-2 bg-slate-50 rounded-full text-slate-700 text-sm font-medium hover:bg-teal-50 hover:text-teal-700 hover:shadow-sm transition-all cursor-default border border-slate-100 hover:border-teal-200">
                                {d}
                            </span>
                        ))}
                        <span className="px-4 py-2 bg-slate-50 rounded-full text-slate-500 text-sm font-medium border border-slate-100">& many more</span>
                    </div>

                    {/* Visual Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {destinations.map((dest, i) => (
                            <DestinationCard key={i} name={dest.name} image={dest.image} index={i} />
                        ))}
                    </div>
                </div>
            </section>

            {/* --- 6. TESTIMONIALS --- */}
            <section className="py-20 bg-slate-50">
                <div className="container mx-auto px-4 max-w-6xl">
                    <div className="text-center mb-12">
                        <span className="inline-block px-4 py-1 bg-purple-50 text-purple-700 rounded-full text-xs font-bold uppercase tracking-wider mb-4">Testimonials</span>
                        <h2 className="text-3xl font-heading font-bold text-navy-900">What Our Partners Say</h2>
                    </div>
                    <div className="grid md:grid-cols-3 gap-8">
                        {testimonials.map((t, i) => (
                            <div key={i} className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 hover:shadow-lg hover:border-slate-200 transition-all duration-300 group">
                                <div className="flex items-center gap-1 mb-4">
                                    {Array.from({ length: t.rating }).map((_, s) => (
                                        <Star key={s} size={16} className="text-amber-400 fill-amber-400" />
                                    ))}
                                </div>
                                <Quote className="text-teal-200 mb-3 h-7 w-7" />
                                <p className="text-slate-600 mb-6 italic leading-relaxed min-h-[80px]">"{t.text}"</p>
                                <div className="pt-4 border-t border-slate-100">
                                    <p className="font-bold text-navy-900">{t.name}</p>
                                    <p className="text-sm text-slate-500">{t.role}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* --- 7. WHY PARTNER & COMMITMENT --- */}
            <section className="py-20 bg-white">
                <div className="container mx-auto px-4 max-w-6xl">
                    <div className="grid md:grid-cols-2 gap-16">
                        <div>
                            <span className="inline-block px-4 py-1 bg-teal-50 text-teal-700 rounded-full text-xs font-bold uppercase tracking-wider mb-4">Why Us</span>
                            <h2 className="text-3xl font-heading font-bold text-navy-900 mb-8">Why Partner With Us?</h2>

                            <div className="mb-8">
                                <h4 className="font-bold text-teal-600 mb-4 uppercase tracking-wide text-sm">For Travel Agents</h4>
                                <ul className="space-y-3">
                                    {["Live rates in 10 seconds", "Your branding", "Higher commissions", "100+ destinations", "No setup fees", "24x7 WhatsApp support"].map((item, i) => (
                                        <li key={i} className="flex gap-2 text-slate-700"><CheckCircle2 size={18} className="text-teal-500" /> {item}</li>
                                    ))}
                                </ul>
                            </div>

                            <div>
                                <h4 className="font-bold text-blue-600 mb-4 uppercase tracking-wide text-sm">For DMCs & Hotels</h4>
                                <ul className="space-y-3">
                                    {["Direct access to 4,200+ agents", "No middlemen", "You control pricing", "Real-time inventory", "Instant bookings", "Dedicated support"].map((item, i) => (
                                        <li key={i} className="flex gap-2 text-slate-700"><CheckCircle2 size={18} className="text-blue-500" /> {item}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-10 rounded-3xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl"></div>
                            <h3 className="text-2xl font-bold mb-6 relative z-10">Our Commitment</h3>
                            <ul className="space-y-6 relative z-10">
                                {[
                                    { title: "Zero hidden costs", desc: "What you see is what you get" },
                                    { title: "Transparent partnerships", desc: "No surprises, ever" },
                                    { title: "Continuous innovation", desc: "We keep getting better" },
                                    { title: "Dedicated support", desc: "Real humans, not bots" },
                                    { title: "Technology that simplifies", desc: "Not complicates" }
                                ].map((item, i) => (
                                    <li key={i} className="flex gap-4">
                                        <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                                            <CheckCircle2 size={16} className="text-teal-400" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-lg">{item.title}</p>
                                            <p className="text-slate-400 text-sm">{item.desc}</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* --- 8. CTA & CONTACT --- */}
            <section className="py-20 bg-slate-50 border-t border-slate-200">
                <div className="container mx-auto px-4 max-w-4xl text-center">
                    <h2 className="text-4xl font-heading font-bold text-navy-900 mb-6">Join the Idea Holiday Family Today</h2>
                    <p className="text-lg text-slate-600 mb-12">
                        Whether you're a travel agent looking for faster quotes and higher margins, or a DMC/hotel wanting to reach thousands of agents directly – Idea Holiday is your growth partner.
                    </p>

                    <div className="grid md:grid-cols-2 gap-6 mb-16">
                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 hover:border-teal-400 hover:shadow-lg transition-all group">
                            <h3 className="text-xl font-bold text-navy-900 mb-2">For Travel Agents</h3>
                            <p className="text-slate-500 mb-6 text-sm">60-second registration. Instant platform access.</p>
                            <Link to="/signup" className="block w-full py-3 bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 text-white rounded-lg font-bold transition-all shadow-sm group-hover:shadow-lg group-hover:shadow-teal-100">
                                Register for Free
                            </Link>
                        </div>
                        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 hover:border-blue-400 hover:shadow-lg transition-all group">
                            <h3 className="text-xl font-bold text-navy-900 mb-2">For DMCs & Hotels</h3>
                            <p className="text-slate-500 mb-6 text-sm">List your packages. Start selling. Grow your business.</p>
                            <Link to="/signup?type=supplier" className="block w-full py-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white rounded-lg font-bold transition-all shadow-sm group-hover:shadow-lg group-hover:shadow-blue-100">
                                Partner With Us
                            </Link>
                        </div>
                    </div>

                    {/* Contact Info */}
                    <div className="bg-white p-8 rounded-2xl border border-slate-200 text-left">
                        <h3 className="text-2xl font-bold text-navy-900 mb-8 text-center">Contact Us</h3>
                        <div className="grid md:grid-cols-3 gap-8">
                            <div>
                                <div className="flex items-center gap-3 mb-4">
                                    <Phone className="text-teal-500" />
                                    <span className="font-bold text-navy-900">Call / WhatsApp</span>
                                </div>
                                <p className="text-slate-600">+91 96967 77391</p>
                            </div>
                            <div>
                                <div className="flex items-center gap-3 mb-4">
                                    <Mail className="text-teal-500" />
                                    <span className="font-bold text-navy-900">Email</span>
                                </div>
                                <div className="space-y-1 text-slate-600 text-sm">
                                    <p>General: info@ideaholiday.com</p>
                                    <p>Agent Support: support@ideaholiday.com</p>
                                    <p>Partnerships: partner@ideaholiday.com</p>
                                </div>
                            </div>
                            <div>
                                <div className="flex items-center gap-3 mb-4">
                                    <MapPin className="text-teal-500" />
                                    <span className="font-bold text-navy-900">Address</span>
                                </div>
                                <p className="text-slate-600 text-sm">
                                    Idea Holiday Private Limited<br />
                                    Office No 129, Deva Palace<br />
                                    Viram Khand -1 Gomti Nagar<br />
                                    Lucknow, UP, INDIA.
                                </p>
                                <div className="mt-4 text-xs text-slate-400">
                                    <p>GST: 09AAGCI8928Q1ZK</p>
                                    <p>CIN: U63030UP2022PTC172520</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};
