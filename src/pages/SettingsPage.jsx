import React from 'react';
import { useSettings } from '../context/SettingsContext';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import {
    DollarSign,
    Globe,
    Settings as SettingsIcon,
    Printer,
    MapPin,
    Phone,
    FileText,
    Upload,
    Mail,
    X,
    ShieldCheck,
    Zap,
    Cpu,
    Palette,
    Monitor,
    Hash,
    Image as ImageIcon
} from 'lucide-react';
import { useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { motion, AnimatePresence } from "framer-motion";

const SettingsPage = () => {
    const {
        currency, setCurrency,
        shopName, setShopName,
        shopAddress, setShopAddress,
        shopPhone, setShopPhone,
        shopEmail, setShopEmail,
        shopLogo, uploadLogo, updateSetting,
        billFooter, setBillFooter,
        defaultBillSize, setDefaultBillSize,
        theme, setTheme
    } = useSettings();

    const handleLogoUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            await uploadLogo(file);
            toast.success("Logo updated successfully");
        } catch (error) {
            toast.error("Failed to upload logo");
        }
    };

    const handleUpdate = async (key, val, setter) => {
        setter(val);
        try { await updateSetting(key, val); } catch (error) { toast.error(`Sync error: ${key}`); }
    };

    const currencies = [
        { code: 'Rs', label: 'Rupee' }, { code: '$', label: 'Dollar' },
        { code: '€', label: 'Euro' }, { code: '£', label: 'Pound' },
        { code: '¥', label: 'Yen' }, { code: 'AED', label: 'Dirham' },
    ];

    const billSizes = [
        { code: '80mm', label: 'Thermal Receipt', desc: 'Standard 80mm' },
        { code: 'A4', label: 'Standard A4', desc: 'Full Page' },
        { code: 'A5', label: 'Compact A5', desc: 'Half Page' },
    ];

    const themes = [
        { id: 'dark', label: 'Dark Mode', desc: 'Dark Theme', color: '#111827' },
        { id: 'light', label: 'Light Mode', desc: 'Light Theme', color: '#F9FAFB' },
        { id: 'classic', label: 'Classic Mode', desc: 'Blue Theme', color: '#1E1B4B' },
    ];

    return (

        <div className="space-y-4 pb-4 animate-fade-in h-[calc(100vh-6rem)] overflow-y-auto px-1 custom-scrollbar">
            <ToastContainer theme="dark" position="top-right" />

            {/* Header Section */}
            <div className="flex flex-col xl:flex-row justify-between items-center gap-4 bg-theme-surface/40 backdrop-blur-md p-4 rounded-[2rem] border border-theme-border shadow-xl">
                <div>
                    <p className="text-[9px] font-black text-theme-light uppercase tracking-[0.2em] opacity-60">App Configuration & Store Details</p>
                </div>

                <div className="flex gap-1.5 bg-theme-hover p-1.5 rounded-xl border border-theme-border shadow-inner">
                    <div className="px-4 py-2 rounded-lg bg-theme-surface/60 border border-theme-border flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                        <span className="text-[9px] font-black text-theme-light uppercase tracking-widest">Version 4.2.0</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                {/* Left Column: Identity & Logic */}
                <div className="xl:col-span-8 space-y-4">
                    <Card className="p-0 border-theme-border shadow-2xl overflow-hidden group">
                        <div className="p-4 border-b border-theme-border bg-theme-surface/40 flex items-center justify-between relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-orange-600/5 rounded-full blur-[80px] -mr-32 -mt-32"></div>
                            <div className="flex items-center gap-3 relative z-10">
                                <div className="w-10 h-10 rounded-[1rem] bg-orange-600/10 text-orange-600 flex items-center justify-center shadow-inner"><ShieldCheck size={20} /></div>
                                <div>
                                    <h3 className="text-[10px] font-black text-theme-main uppercase tracking-[0.3em]">Store Details</h3>
                                    <p className="text-[8px] font-black text-theme-light uppercase tracking-widest mt-0.5 opacity-60">Manage your business information</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 flex flex-col md:flex-row gap-8 relative">
                            {/* Logo Sector */}
                            <div className="flex-shrink-0 flex flex-col items-center gap-4">
                                <div className="relative group">
                                    <div className="w-32 h-32 rounded-[2rem] border-2 border-dashed border-theme-border bg-theme-hover/40 flex flex-col items-center justify-center overflow-hidden transition-all group-hover:border-orange-500 group-hover:bg-theme-surface shadow-inner">
                                        {shopLogo ? (
                                            <div className="relative w-full h-full p-3 flex items-center justify-center">
                                                <img
                                                    src={shopLogo.startsWith('http') ? shopLogo : `${import.meta.env.VITE_API_BASE_URL}${shopLogo}`}
                                                    alt="Logo"
                                                    className="max-w-[80%] max-h-[80%] object-contain"
                                                />
                                                <div className="absolute inset-0 bg-orange-600/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center">
                                                    <Upload size={24} className="text-white animate-bounce" />
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center text-theme-light opacity-30 group-hover:opacity-100 group-hover:text-orange-500 transition-all">
                                                <ImageIcon size={32} className="mb-2" />
                                                <span className="text-[8px] font-black uppercase tracking-widest">Upload Logo</span>
                                            </div>
                                        )}
                                        <input type="file" accept="image/*" onChange={handleLogoUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                                    </div>
                                    <AnimatePresence>
                                        {shopLogo && (
                                            <motion.button initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} onClick={() => updateSetting('shopLogo', '')} className="absolute -top-2 -right-2 w-8 h-8 rounded-xl bg-rose-500 text-white shadow-lg shadow-rose-500/30 flex items-center justify-center hover:scale-110 active:scale-95 transition-all"><X size={16} /></motion.button>
                                        )}
                                    </AnimatePresence>
                                </div>
                                <div className="text-center space-y-0.5">
                                    <p className="text-[9px] font-black text-theme-main uppercase tracking-widest">Store Logo</p>
                                    <p className="text-[7px] font-black text-theme-light uppercase tracking-tighter opacity-40">Max size: 5MB</p>
                                </div>
                            </div>

                            {/* Info Sector */}
                            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="md:col-span-2 space-y-1">
                                    <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Shop Name</label>
                                    <div className="relative group">
                                        <Hash className="absolute right-3 top-1/2 -translate-y-1/2 text-theme-light group-focus-within:text-orange-500 transition-colors" size={14} />
                                        <input
                                            value={shopName}
                                            onChange={(e) => setShopName(e.target.value)}
                                            onBlur={(e) => { handleUpdate('shopName', e.target.value, setShopName); toast.success("Shop name updated"); }}
                                            className="w-full h-10 px-4 pr-10 bg-theme-hover border border-theme-border rounded-xl text-theme-main font-bold text-[10px] outline-none focus:border-orange-500 transition-all shadow-inner uppercase"
                                            placeholder="Enter Shop Name"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Email Address</label>
                                    <div className="relative group">
                                        <Mail className="absolute right-3 top-1/2 -translate-y-1/2 text-theme-light group-focus-within:text-orange-500 transition-colors" size={14} />
                                        <input
                                            type="email"
                                            value={shopEmail}
                                            onChange={(e) => setShopEmail(e.target.value)}
                                            onBlur={(e) => { handleUpdate('shopEmail', e.target.value, setShopEmail); toast.success("Email updated"); }}
                                            className="w-full h-10 px-4 pr-10 bg-theme-hover border border-theme-border rounded-xl text-theme-main font-bold text-[10px] outline-none focus:border-orange-500 transition-all shadow-inner uppercase"
                                            placeholder="email@example.com"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Phone Number</label>
                                    <div className="relative group">
                                        <Phone className="absolute right-3 top-1/2 -translate-y-1/2 text-theme-light group-focus-within:text-orange-500 transition-colors" size={14} />
                                        <input
                                            value={shopPhone}
                                            onChange={(e) => setShopPhone(e.target.value)}
                                            onBlur={(e) => { handleUpdate('shopPhone', e.target.value, setShopPhone); toast.success("Phone updated"); }}
                                            className="w-full h-10 px-4 pr-10 bg-theme-hover border border-theme-border rounded-xl text-theme-main font-bold text-[10px] outline-none focus:border-orange-500 transition-all shadow-inner uppercase"
                                            placeholder="+00 000 000 0000"
                                        />
                                    </div>
                                </div>
                                <div className="md:col-span-2 space-y-1">
                                    <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Address</label>
                                    <div className="relative group">
                                        <MapPin className="absolute right-4 top-4 text-theme-light group-focus-within:text-orange-500 opacity-20 transition-all" size={16} />
                                        <textarea
                                            value={shopAddress}
                                            onChange={(e) => setShopAddress(e.target.value)}
                                            onBlur={(e) => { handleUpdate('shopAddress', e.target.value, setShopAddress); toast.success("Address updated"); }}
                                            className="w-full bg-theme-hover border border-theme-border rounded-2xl p-4 text-theme-main font-bold text-xs outline-none focus:border-orange-500 transition-all shadow-inner h-20 no-scrollbar resize-none"
                                            placeholder="Enter shop address..."
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Card>

                    <Card className="p-0 border-theme-border shadow-2xl overflow-hidden group">
                        <div className="p-4 border-b border-theme-border bg-theme-surface/40 flex items-center justify-between relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-[0.03] text-orange-600 pointer-events-none group-hover:rotate-12 transition-transform duration-1000"><Printer size={80} /></div>
                            <div className="flex items-center gap-3 relative z-10">
                                <div className="w-10 h-10 rounded-[1rem] bg-orange-600/10 text-orange-600 flex items-center justify-center shadow-inner"><Printer size={20} /></div>
                                <div>
                                    <h3 className="text-[10px] font-black text-theme-main uppercase tracking-[0.3em]">Printer Settings</h3>
                                    <p className="text-[8px] font-black text-theme-light uppercase tracking-widest mt-0.5 opacity-60">Configure receipt printing</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 space-y-6 relative z-10">
                            <div className="space-y-4">
                                <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Default Receipt Size</label>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    {billSizes.map(size => (
                                        <button
                                            key={size.code}
                                            onClick={() => setDefaultBillSize(size.code)}
                                            className={`p-4 rounded-2xl border-2 transition-all text-left flex flex-col justify-between h-24 ${defaultBillSize === size.code ? 'border-orange-600 bg-orange-600 text-white shadow-xl shadow-orange-600/20' : 'border-theme-border bg-theme-hover hover:border-orange-500/30'}`}
                                        >
                                            <span className="text-[10px] font-black uppercase tracking-widest">{size.label}</span>
                                            <span className={`text-[8px] font-black uppercase tracking-tighter opacity-60 ${defaultBillSize === size.code ? 'text-white' : 'text-theme-light'}`}>{size.desc}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Receipt Footer Message</label>
                                <div className="relative group">
                                    <FileText className="absolute right-3 top-1/2 -translate-y-1/2 text-theme-light group-focus-within:text-orange-500 transition-colors" size={14} />
                                    <input
                                        value={billFooter}
                                        onChange={(e) => setBillFooter(e.target.value)}
                                        onBlur={(e) => { handleUpdate('billFooter', e.target.value, setBillFooter); toast.success("Footer message updated"); }}
                                        className="w-full h-10 px-4 pr-10 bg-theme-hover border border-theme-border rounded-xl text-theme-main font-bold text-[10px] outline-none focus:border-orange-500 transition-all shadow-inner uppercase"
                                        placeholder="e.g. Thank you for your business!"
                                    />
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Right Column: Environment & Support */}
                <div className="xl:col-span-4 space-y-4">
                    <Card className="p-5 border-theme-border shadow-2xl relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-[0.03] text-orange-600 pointer-events-none transition-transform duration-1000 group-hover:scale-110"><DollarSign size={80} /></div>
                        <div className="flex items-center gap-3 mb-6 relative z-10">
                            <div className="w-10 h-10 rounded-[1rem] bg-orange-600/10 text-orange-600 flex items-center justify-center shadow-inner"><DollarSign size={20} /></div>
                            <div>
                                <h3 className="text-[10px] font-black text-theme-main uppercase tracking-[0.3em]">Currency Settings</h3>
                                <p className="text-[8px] font-black text-theme-light uppercase tracking-widest mt-0.5 opacity-60">Select default currency</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 relative z-10">
                            {currencies.map(curr => (
                                <button
                                    key={curr.code}
                                    onClick={() => setCurrency(curr.code)}
                                    className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-1 ${currency === curr.code ? 'border-orange-600 bg-orange-600 text-white shadow-xl shadow-orange-600/20' : 'border-theme-border bg-theme-hover hover:border-orange-500/30 text-theme-main'}`}
                                >
                                    <span className="text-xl font-black">{curr.code}</span>
                                    <span className={`text-[7px] font-black uppercase tracking-widest opacity-60 ${currency === curr.code ? 'text-white' : 'text-theme-light'}`}>{curr.label}</span>
                                </button>
                            ))}
                        </div>
                    </Card>

                    <Card className="p-5 border-theme-border shadow-2xl relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-[0.03] text-orange-600 pointer-events-none transition-transform duration-[2s] group-hover:rotate-180"><Palette size={80} /></div>
                        <div className="flex items-center gap-3 mb-6 relative z-10">
                            <div className="w-10 h-10 rounded-[1rem] bg-orange-600/10 text-orange-600 flex items-center justify-center shadow-inner"><Palette size={20} /></div>
                            <div>
                                <h3 className="text-[10px] font-black text-theme-main uppercase tracking-[0.3em]">Theme Settings</h3>
                                <p className="text-[8px] font-black text-theme-light uppercase tracking-widest mt-0.5 opacity-60">Customize app appearance</p>
                            </div>
                        </div>

                        <div className="space-y-3 relative z-10">
                            {themes.map(t => (
                                <button
                                    key={t.id}
                                    onClick={() => setTheme(t.id)}
                                    className={`w-full p-3 rounded-xl border-2 transition-all flex items-center gap-4 text-left group/theme ${theme === t.id ? 'border-orange-600 bg-orange-600/5 shadow-inner shadow-orange-600/5' : 'border-theme-border bg-theme-hover hover:border-orange-500/30'}`}
                                >
                                    <div className="w-10 h-10 rounded-xl shadow-xl transition-transform duration-500 group-hover/theme:scale-110 border-2 border-theme-surface" style={{ backgroundColor: t.color }}></div>
                                    <div className="flex-1">
                                        <div className={`text-[10px] font-black uppercase tracking-widest ${theme === t.id ? 'text-orange-600' : 'text-theme-main'}`}>{t.label}</div>
                                        <div className="text-[7px] font-black text-theme-light uppercase tracking-widest opacity-40 mt-0.5">{t.desc}</div>
                                    </div>
                                    {theme === t.id && <div className="w-2.5 h-2.5 rounded-full bg-orange-600 animate-pulse shadow-lg shadow-orange-600/40"></div>}
                                </button>
                            ))}
                        </div>
                    </Card>


                </div>
            </div>
        </div>
    );
};

export default SettingsPage;
