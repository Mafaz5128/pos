import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Menu, Zap, Globe, Activity, Bell, Search, User, ChevronRight, Hash } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function TopBar({ onMenuClick, showMenuButton }) {
    const location = useLocation();
    const path = location.pathname.substring(1) || "Home";
    const title = path.toUpperCase();

    const [dateTime, setDateTime] = useState(new Date());
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const timer = setInterval(() => setDateTime(new Date()), 1000);
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => {
            clearInterval(timer);
            window.removeEventListener('scroll', handleScroll);
        };
    }, []);

    const day = dateTime.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
    const date = dateTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
    const time = dateTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    const seconds = dateTime.getSeconds().toString().padStart(2, '0');

    return (
        <div className={`w-full h-14 flex items-center px-10 sticky top-0 z-40 transition-all duration-500 ${scrolled ? 'backdrop-blur-2xl bg-[#0a0a0c]/80 border-b border-white/5 py-2' : 'bg-transparent py-4'}`}>
            <div className="flex justify-between items-center w-full">
                {/* Left section: Identity Mapping */}
                <div className="flex items-center gap-8">
                    {showMenuButton && (
                        <button
                            onClick={onMenuClick}
                            className="lg:hidden w-12 h-12 rounded-[1.2rem] bg-brand text-white flex items-center justify-center shadow-lg shadow-brand/20 active:scale-95 transition-all"
                        >
                            <Menu size={20} />
                        </button>
                    )}

                    <div className="flex items-center gap-5">
                        <div className="flex items-center gap-3">
                            <div className="w-1.5 h-6 bg-brand rounded-full shadow-[0_0_15px_rgba(var(--brand-rgb),0.5)]"></div>
                            <h1 className="text-sm font-black text-theme-main tracking-[0.4em] leading-none select-none">
                                {title}
                            </h1>
                        </div>
                    </div>
                </div>

                {/* Right section: System Telemetry */}
                <div className="flex items-center gap-8">


                    <div className="flex items-center gap-10">
                        {/* Network Status */}
                        <div className="hidden md:flex items-center gap-6">
                            <div className="flex flex-col items-end">
                                <span className="text-[8px] font-black text-theme-light/40 uppercase tracking-[0.4em]">Connection</span>
                                <div className="flex items-center gap-1 mt-1">
                                    {[1, 2, 3, 4].map((i) => (
                                        <div key={i} className={`h-3 w-1 rounded-full transition-all ${i <= 3 ? 'bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.5)]' : 'bg-white/10'}`}></div>
                                    ))}
                                </div>
                            </div>
                            <div className="h-8 w-[1px] bg-white/5"></div>
                        </div>

                        {/* Temporal Hub */}
                        <div className="flex items-center gap-4 py-2 px-6 rounded-[1.5rem] bg-white/5 border border-white/5 shadow-inner group">
                            <div className="flex flex-col text-right">
                                <span className="text-[9px] font-black text-white/40 uppercase tracking-widest leading-none">{day}</span>
                                <span className="text-[10px] font-black text-theme-main uppercase tracking-widest mt-1">{date}</span>
                            </div>
                            <div className="w-[1px] h-6 bg-white/10 group-hover:bg-brand transition-colors"></div>
                            <div className="flex items-baseline gap-1">
                                <span className="text-lg font-black text-theme-main tracking-tighter tabular-nums font-mono">{time}</span>
                                <span className="text-[10px] font-black text-brand tabular-nums animate-pulse font-mono">.{seconds}</span>
                            </div>
                        </div>


                    </div>
                </div>
            </div>
        </div>
    );
}
