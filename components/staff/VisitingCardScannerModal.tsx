
import React, { useState, useRef, useEffect } from 'react';
import { CardCategory, VisitingCardContact } from '../../types';
import { visitingCardService } from '../../services/visitingCardService';
import { useAuth } from '../../context/AuthContext';
import { X, Upload, Scan, Loader2, Save, RotateCcw, Plus, Trash2, ArrowRight, Check, Briefcase, Globe, Building2, User } from 'lucide-react';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

type Stage = 'SETUP' | 'CAPTURE_FRONT' | 'PREVIEW_FRONT' | 'CAPTURE_BACK' | 'PREVIEW_BOTH' | 'EDIT';

export const VisitingCardScannerModal: React.FC<Props> = ({ isOpen, onClose, onSuccess }) => {
    const { user } = useAuth();

    // Workflow State
    const [stage, setStage] = useState<Stage>('SETUP');

    // Images & Visuals
    const [frontImage, setFrontImage] = useState<string | null>(null);
    const [backImage, setBackImage] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isCameraLoading, setIsCameraLoading] = useState(false);
    const [showFlash, setShowFlash] = useState(false);

    // Camera State
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Form Data
    const [category, setCategory] = useState<CardCategory>('AGENTS');
    const [formData, setFormData] = useState<Partial<VisitingCardContact>>({ priority: 'MEDIUM' });
    const [emailList, setEmailList] = useState<string[]>([]);
    const [mobileList, setMobileList] = useState<string[]>([]);
    const [isSaving, setIsSaving] = useState(false);

    // --- CAMERA CONTROL ---
    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
    };

    const startCamera = async () => {
        stopCamera();
        setIsCameraLoading(true);
        try {
            const constraints = {
                video: {
                    facingMode: 'environment',
                    width: { ideal: 1920 },
                    height: { ideal: 1080 }
                }
            };
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.onloadedmetadata = () => {
                    videoRef.current?.play().catch(e => console.error("Play error:", e));
                    setIsCameraLoading(false);
                };
            }
        } catch (err: any) {
            console.error("Camera Error:", err);
            setIsCameraLoading(false);
            alert("Unable to access camera. Please allow permissions or use upload.");
        }
    };

    useEffect(() => {
        return () => stopCamera();
    }, []);

    useEffect(() => {
        if (isOpen && (stage === 'CAPTURE_FRONT' || stage === 'CAPTURE_BACK')) {
            startCamera();
        } else {
            stopCamera();
        }
    }, [isOpen, stage]);

    if (!isOpen || !user) return null;

    // --- ACTIONS ---

    const selectCategory = (cat: CardCategory) => {
        setCategory(cat);
        setStage('CAPTURE_FRONT');
    };

    const triggerFlash = () => {
        setShowFlash(true);
        setTimeout(() => setShowFlash(false), 150);
    };

    const captureImage = () => {
        if (!videoRef.current) return;
        triggerFlash();

        const video = videoRef.current;
        const canvas = document.createElement('canvas');

        const MAX_WIDTH = 1200;
        let width = video.videoWidth;
        let height = video.videoHeight;

        if (width > MAX_WIDTH) {
            height = Math.round((height * MAX_WIDTH) / width);
            width = MAX_WIDTH;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(video, 0, 0, width, height);
            const imageData = canvas.toDataURL('image/jpeg', 0.8); // Compress to 80% JPEG

            if (stage === 'CAPTURE_FRONT') {
                setFrontImage(imageData);
                setStage('PREVIEW_FRONT');
            } else {
                setBackImage(imageData);
                setStage('PREVIEW_BOTH');
            }
        }
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const MAX_WIDTH = 1200;
                    let width = img.width;
                    let height = img.height;

                    if (width > MAX_WIDTH) {
                        height = Math.round((height * MAX_WIDTH) / width);
                        width = MAX_WIDTH;
                    }

                    canvas.width = width;
                    canvas.height = height;

                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                        ctx.drawImage(img, 0, 0, width, height);
                        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);

                        if (stage === 'CAPTURE_FRONT') { // Corrected from 'SETUP'
                            setFrontImage(compressedDataUrl);
                            setStage('PREVIEW_FRONT');
                        } else {
                            setBackImage(compressedDataUrl);
                            setStage('PREVIEW_BOTH');
                        }
                    }
                };
                img.src = event.target?.result as string;
            };
            reader.readAsDataURL(file);
        }
        e.target.value = '';
    };

    const handleProcess = async () => {
        if (!frontImage) return;
        setIsProcessing(true);
        try {
            const result: any = await visitingCardService.scanCard(frontImage, backImage);
            setFormData(prev => ({ ...prev, ...result }));

            const emails = result._rawEmails || [];
            if (result.email && !emails.includes(result.email)) emails.unshift(result.email);
            if (emails.length === 0) emails.push('');
            setEmailList(emails);

            // Handle mobiles dynamically
            const mobiles = result.mobile ? result.mobile.split(',').map((m: string) => m.trim()) : [];
            if (mobiles.length === 0) mobiles.push('');
            setMobileList(mobiles);

            setStage('EDIT');
        } catch (e: any) {
            console.error(e);
            alert(`Scan failed: ${e.message || "Please enter manually."}`);
            setStage('EDIT');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name || !formData.company) {
            alert("Name and Company are required.");
            return;
        }
        setIsSaving(true);

        const validEmails = emailList.filter(e => e.trim().length > 0);
        const combinedEmail = validEmails.join(', ');

        const validMobiles = mobileList.filter(m => m.trim().length > 0);
        const combinedMobile = validMobiles.join(', ');

        const newContact: VisitingCardContact = {
            id: `vc_${Date.now()}`,
            createdByStaffId: user.id,
            createdByName: user.name,
            cardType: backImage ? 'TWO_SIDED' : 'ONE_SIDED',
            category,
            frontImageUrl: frontImage || '', 
            backImageUrl: backImage || '',
            name: formData.name,
            company: formData.company,
            mobile: combinedMobile,
            email: combinedEmail,
            website: formData.website || '',
            address: formData.address || '',
            designation: formData.designation || '',
            notes: formData.notes || '',
            services: formData.services || '',
            followUpDate: formData.followUpDate,
            priority: formData.priority || 'MEDIUM',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        try {
            await visitingCardService.saveContact(newContact);
            onSuccess(); // Refresh parent list
            onClose(); // Close modal
        } catch (error: any) {
            alert(`Failed to save: ${error.message || "Please try again."}`);
            setIsSaving(false);
        }
    };

    const safeClose = () => {
        stopCamera();
        onClose();
    };

    // --- RENDERERS ---

    const renderCameraView = (label: string) => (
        <div className="absolute inset-0 bg-black flex flex-col z-20">
            {/* Flash Overlay */}
            {showFlash && <div className="absolute inset-0 bg-white z-50 animate-out fade-out duration-150"></div>}

            {/* Loading State */}
            {isCameraLoading && (
                <div className="absolute inset-0 flex items-center justify-center z-30 bg-slate-900/50 backdrop-blur-sm">
                    <div className="text-center">
                        <Loader2 className="animate-spin text-white mb-2 mx-auto" size={32} />
                        <p className="text-white text-sm font-medium">Starting Camera...</p>
                    </div>
                </div>
            )}

            {/* Video Feed (Full Coverage) */}
            <div className="flex-1 relative overflow-hidden">
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="absolute inset-0 w-full h-full object-cover"
                />

                {/* Guide Box Overlay */}
                <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-8 md:p-12">
                    <div className="w-full max-w-sm md:max-w-md aspect-[1.6] border-2 border-brand-400/60 rounded-xl relative shadow-[0_0_0_9999px_rgba(0,0,0,0.7)] overflow-hidden">
                        {/* Scanning Line Animation */}
                        <div className="absolute left-0 right-0 h-1 bg-brand-400 shadow-[0_0_20px_4px_rgba(59,130,246,0.8)] opacity-90"
                            style={{ animation: 'scan 2s ease-in-out infinite' }}
                        ></div>
                        <style>{`
                            @keyframes scan {
                                0% { top: 0%; opacity: 0; }
                                10% { top: 10%; opacity: 1; }
                                90% { top: 90%; opacity: 1; }
                                100% { top: 100%; opacity: 0; }
                            }
                        `}</style>
                        {/* Brackets */}
                        <div className="absolute top-0 left-0 w-10 h-10 border-l-4 border-t-4 border-brand-400 -mt-0.5 -ml-0.5 rounded-tl-xl drop-shadow-md"></div>
                        <div className="absolute top-0 right-0 w-10 h-10 border-r-4 border-t-4 border-brand-400 -mt-0.5 -mr-0.5 rounded-tr-xl drop-shadow-md"></div>
                        <div className="absolute bottom-0 left-0 w-10 h-10 border-l-4 border-b-4 border-brand-400 -mb-0.5 -ml-0.5 rounded-bl-xl drop-shadow-md"></div>
                        <div className="absolute bottom-0 right-0 w-10 h-10 border-r-4 border-b-4 border-brand-400 -mb-0.5 -mr-0.5 rounded-br-xl drop-shadow-md"></div>
                    </div>
                    {/* Guidance Text */}
                    <div className="mt-6 bg-brand-600/90 text-white px-4 py-2 rounded-full text-xs font-bold backdrop-blur-md shadow-lg animate-pulse">
                        ALIGN CARD WITHIN BOX & HOLD STEADY
                    </div>
                </div>
            </div>

            {/* Top Bar */}
            <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start z-30 bg-gradient-to-b from-black/60 to-transparent pt-6 pb-12">
                <span className="text-white font-bold text-lg drop-shadow-md flex items-center gap-2">
                    <Scan className="text-brand-400" size={20} /> {label}
                </span>
                <button onClick={safeClose} className="text-white/80 hover:text-white p-2 bg-black/20 rounded-full backdrop-blur-md">
                    <X size={24} />
                </button>
            </div>

            {/* Bottom Controls */}
            <div className="absolute bottom-0 left-0 right-0 z-30 pb-10 pt-12 px-8 flex justify-between items-center bg-gradient-to-t from-black/90 to-transparent">
                {/* Upload */}
                <div className="flex flex-col items-center gap-1.5 w-16">
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="w-14 h-14 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-white/20 active:scale-95 transition shadow-lg"
                    >
                        <Upload size={24} />
                    </button>
                    <span className="text-[10px] text-white/90 font-bold uppercase tracking-wider">Gallery</span>
                    <input type="file" ref={fileInputRef} accept="image/*" className="hidden" onChange={handleFileUpload} />
                </div>

                {/* Shutter */}
                <button
                    onClick={captureImage}
                    className="w-24 h-24 rounded-full border-[6px] border-white flex items-center justify-center shadow-[0_0_20px_rgba(255,255,255,0.4)] active:scale-95 transition-all bg-transparent"
                >
                    <div className="w-18 h-18 rounded-full bg-white transition-transform duration-100 active:scale-90 shadow-inner" />
                </button>

                {/* Spacer */}
                <div className="w-16"></div>
            </div>
        </div>
    );

    const isCameraMode = stage === 'CAPTURE_FRONT' || stage === 'CAPTURE_BACK';

    return (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center">
            {/* Container: Full Screen on Mobile, Centered on Desktop */}
            <div className="w-full h-[100dvh] bg-slate-50 md:h-[85vh] md:max-w-md md:rounded-2xl md:overflow-hidden flex flex-col relative shadow-2xl">

                {/* Header (Only for non-camera stages) */}
                {!isCameraMode && (
                    <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-white shrink-0 z-10">
                        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                            <Scan className="text-brand-600" /> Card Scanner
                        </h2>
                        <button onClick={safeClose} className="text-slate-400 hover:text-slate-600 p-1 bg-slate-50 rounded-full"><X size={20} /></button>
                    </div>
                )}

                {/* Content Container - Flex Col to fill space */}
                <div className="flex-1 relative flex flex-col overflow-hidden bg-slate-50">

                    {/* STAGE 0: SETUP */}
                    {stage === 'SETUP' && (
                        <div className="flex-1 p-6 flex flex-col justify-center animate-in fade-in slide-in-from-bottom-4 overflow-y-auto">
                            <h3 className="text-xl font-bold text-slate-900 mb-6 text-center">Select Card Type</h3>
                            <div className="grid grid-cols-2 gap-4">
                                {[
                                    { id: 'AGENTS', label: 'Travel Agent', icon: Briefcase, color: 'text-blue-600', bg: 'bg-blue-100' },
                                    { id: 'DMC', label: 'DMC Partner', icon: Globe, color: 'text-purple-600', bg: 'bg-purple-100' },
                                    { id: 'HOTEL', label: 'Hotel', icon: Building2, color: 'text-rose-600', bg: 'bg-rose-100' },
                                    { id: 'OTHER', label: 'Other', icon: User, color: 'text-slate-600', bg: 'bg-slate-200' },
                                ].map((item) => (
                                    <button
                                        key={item.id}
                                        onClick={() => selectCategory(item.id as CardCategory)}
                                        className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-brand-500 shadow-sm hover:shadow-md transition flex flex-col items-center gap-3 active:scale-95"
                                    >
                                        <div className={`${item.bg} p-4 rounded-full ${item.color}`}><item.icon size={28} /></div>
                                        <span className="font-bold text-slate-800 text-sm">{item.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* CAMERA STAGES - Rendered as overlay via function but integrated here */}
                    {stage === 'CAPTURE_FRONT' && renderCameraView(`Scan ${category} (Front)`)}
                    {stage === 'CAPTURE_BACK' && renderCameraView("Scan Back Side")}

                    {/* PREVIEW FRONT */}
                    {stage === 'PREVIEW_FRONT' && (
                        <div className="p-6 flex flex-col items-center justify-center flex-1 space-y-6 overflow-y-auto">
                            <div className="w-full max-w-sm rounded-xl overflow-hidden shadow-lg border border-slate-200 bg-black relative">
                                {frontImage && <img src={frontImage} className="w-full h-auto object-contain" alt="Front" />}
                            </div>
                            <div className="flex flex-col gap-3 w-full max-w-xs">
                                <button onClick={() => setStage('CAPTURE_BACK')} className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 active:scale-95 transition">
                                    <Plus size={18} /> Scan Back Side
                                </button>
                                <button onClick={handleProcess} className="w-full py-4 bg-brand-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-brand-700 active:scale-95 transition shadow-lg shadow-brand-200">
                                    Process Front Only <ArrowRight size={18} />
                                </button>
                                <button onClick={() => { setFrontImage(null); setStage('CAPTURE_FRONT'); }} className="text-slate-500 text-sm font-medium py-2">Retake Photo</button>
                            </div>
                        </div>
                    )}

                    {/* PREVIEW BOTH */}
                    {stage === 'PREVIEW_BOTH' && (
                        <div className="p-6 flex flex-col items-center flex-1 space-y-6 overflow-y-auto">
                            <div className="grid grid-cols-1 gap-4 w-full max-w-xs">
                                <div className="rounded-xl overflow-hidden shadow border border-slate-200 bg-black aspect-[1.7] relative group">
                                    {frontImage && <img src={frontImage} className="w-full h-full object-cover" alt="Front" />}
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition"><span className="text-white font-bold">Front</span></div>
                                </div>
                                <div className="rounded-xl overflow-hidden shadow border border-slate-200 bg-black aspect-[1.7] relative group">
                                    {backImage && <img src={backImage} className="w-full h-full object-cover" alt="Back" />}
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition"><span className="text-white font-bold">Back</span></div>
                                </div>
                            </div>
                            <button
                                onClick={handleProcess}
                                disabled={isProcessing}
                                className="w-full max-w-xs py-4 bg-brand-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-70 shadow-lg shadow-brand-200 active:scale-95 transition"
                            >
                                {isProcessing ? <><Loader2 className="animate-spin" /> Analyzing...</> : "Process Both Sides"}
                            </button>
                            <button onClick={() => { setFrontImage(null); setBackImage(null); setStage('CAPTURE_FRONT'); }} className="text-slate-500 text-sm font-medium">Restart Scan</button>
                        </div>
                    )}

                    {/* EDIT FORM */}
                    {stage === 'EDIT' && (
                        <form onSubmit={handleSave} className="flex-1 flex flex-col h-full">
                            <div className="flex-1 p-6 space-y-5 overflow-y-auto">
                                <div className="bg-blue-50 border border-blue-100 p-3 rounded-lg text-xs text-blue-800 flex gap-2">
                                    <Check size={16} className="shrink-0 text-blue-600" />
                                    <span>AI has extracted details. Please verify before saving.</span>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Name *</label>
                                    <input required type="text" value={formData.name || ''} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full border border-slate-300 p-3.5 rounded-xl text-sm font-semibold text-slate-900 bg-white" placeholder="Full Name" />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Company *</label>
                                    <input required type="text" value={formData.company || ''} onChange={e => setFormData({ ...formData, company: e.target.value })} className="w-full border border-slate-300 p-3.5 rounded-xl text-sm font-semibold text-slate-900 bg-white" placeholder="Company Name" />
                                </div>

                                {/* Emails */}
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Emails</label>
                                    {emailList.map((email, idx) => (
                                        <div key={idx} className="flex gap-2 mb-2">
                                            <input
                                                type="email"
                                                value={email}
                                                onChange={(e) => {
                                                    const newList = [...emailList];
                                                    newList[idx] = e.target.value;
                                                    setEmailList(newList);
                                                }}
                                                className="flex-1 border border-slate-300 p-3 rounded-xl text-sm bg-white"
                                                placeholder="email@domain.com"
                                            />
                                            {emailList.length > 1 && (
                                                <button type="button" onClick={() => setEmailList(prev => prev.filter((_, i) => i !== idx))} className="p-3 text-slate-400 hover:text-red-500 bg-slate-50 rounded-xl"><Trash2 size={18} /></button>
                                            )}
                                        </div>
                                    ))}
                                    <button type="button" onClick={() => setEmailList([...emailList, ''])} className="text-xs text-brand-600 font-bold flex items-center gap-1 py-1 px-2 hover:bg-brand-50 rounded-lg transition mt-1"><Plus size={12} /> Add Email</button>
                                </div>

                                {/* Mobiles */}
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mobile Numbers</label>
                                    {mobileList.map((mobile, idx) => (
                                        <div key={idx} className="flex gap-2 mb-2">
                                            <input
                                                type="text"
                                                value={mobile}
                                                onChange={(e) => {
                                                    const newList = [...mobileList];
                                                    newList[idx] = e.target.value;
                                                    setMobileList(newList);
                                                }}
                                                className="flex-1 border border-slate-300 p-3 rounded-xl text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none transition"
                                                placeholder="+91 98765 43210"
                                            />
                                            {mobileList.length > 1 && (
                                                <button type="button" onClick={() => setMobileList(prev => prev.filter((_, i) => i !== idx))} className="p-3 text-slate-400 hover:text-red-500 bg-slate-50 rounded-xl transition"><Trash2 size={18} /></button>
                                            )}
                                        </div>
                                    ))}
                                    <button type="button" onClick={() => setMobileList([...mobileList, ''])} className="text-xs text-brand-600 font-bold flex items-center gap-1 py-1 px-2 hover:bg-brand-50 rounded-lg transition mt-1"><Plus size={12} /> Add Mobile</button>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="col-span-2">
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Role / Designation</label>
                                        <input type="text" value={formData.designation || ''} onChange={e => setFormData({ ...formData, designation: e.target.value })} className="w-full border border-slate-300 p-3 rounded-xl text-sm bg-white" placeholder="Manager, Director, etc." />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Website</label>
                                        <input type="text" value={formData.website || ''} onChange={e => setFormData({ ...formData, website: e.target.value })} className="w-full border border-slate-300 p-3 rounded-xl text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none transition" placeholder="example.com" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Category</label>
                                        <select value={category} onChange={(e) => setCategory(e.target.value as CardCategory)} className="w-full border border-slate-300 p-3 rounded-xl text-sm bg-white font-medium focus:ring-2 focus:ring-brand-500 outline-none transition">
                                            <option value="AGENTS">Travel Agent</option>
                                            <option value="DMC">DMC Partner</option>
                                            <option value="HOTEL">Hotel Contact</option>
                                            <option value="OTHER">Other</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Services Offered</label>
                                    <input type="text" value={formData.services || ''} onChange={e => setFormData({ ...formData, services: e.target.value })} className="w-full border border-slate-300 p-3.5 rounded-xl text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none transition" placeholder="Tours, Destinations, Packages..." />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Address</label>
                                    <textarea value={formData.address || ''} onChange={e => setFormData({ ...formData, address: e.target.value })} className="w-full border border-slate-300 p-3 rounded-xl text-sm bg-white min-h-[80px] focus:ring-2 focus:ring-brand-500 outline-none transition resize-none" placeholder="Full company address"></textarea>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Notes</label>
                                    <textarea value={formData.notes || ''} onChange={e => setFormData({ ...formData, notes: e.target.value })} className="w-full border border-slate-300 p-3 rounded-xl text-sm bg-white min-h-[80px] focus:ring-2 focus:ring-brand-500 outline-none transition resize-none" placeholder="Meeting notes, context, etc."></textarea>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Priority</label>
                                        <select value={formData.priority || 'MEDIUM'} onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })} className="w-full border border-slate-300 p-3 rounded-xl text-sm bg-white font-medium focus:ring-2 focus:ring-brand-500 outline-none transition">
                                            <option value="LOW">Low</option>
                                            <option value="MEDIUM">Medium</option>
                                            <option value="HIGH">High</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Follow Up Date</label>
                                        <input type="date" value={formData.followUpDate || ''} onChange={e => setFormData({ ...formData, followUpDate: e.target.value })} className="w-full border border-slate-300 p-3 rounded-xl text-sm bg-white focus:ring-2 focus:ring-brand-500 outline-none transition cursor-pointer" />
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 border-t border-slate-200 bg-white flex gap-3 shrink-0">
                                <button type="button" onClick={() => setStage('CAPTURE_FRONT')} className="px-4 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-200">
                                    <RotateCcw size={18} />
                                </button>
                                <button type="submit" disabled={isSaving} className="flex-1 bg-brand-600 text-white py-3 rounded-xl font-bold hover:bg-brand-700 shadow-lg flex items-center justify-center gap-2 active:scale-95 transition disabled:opacity-70">
                                    {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                                    {isSaving ? 'Saving...' : 'Save Contact'}
                                </button>
                            </div>
                        </form>
                    )}

                </div>
            </div>
        </div>
    );
};
