import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Clock,
    DollarSign,
    Lock,
    Unlock,
    X,
    AlertCircle,
    CreditCard,
    Layout,
    CheckCircle2,
    Activity,
    ShieldCheck,
    Zap,
    Scale,
    FileText,
    ArrowUpRight,
    ArrowDownRight,
    History
} from "lucide-react";
import api from "../api/axios";
import Button from "./ui/Button";
import Card from "./ui/Card";
import Input from "./ui/Input";
import { toast } from "react-toastify";

const CashSessionModal = ({ isOpen, onClose, onSessionChange }) => {
    const [status, setStatus] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [formData, setFormData] = useState({
        amount: "",
        notes: ""
    });

    useEffect(() => {
        if (isOpen) fetchStatus();
    }, [isOpen]);

    const fetchStatus = async () => {
        setLoading(true);
        try {
            const res = await api.get("/cash-session/status");
            setStatus(res.data.data);
            if (res.data.data.isOpen) setFormData({ amount: "", notes: "" });
        } catch (error) { console.error(error); } finally { setLoading(false); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setActionLoading(true);
        const endpoint = status?.isOpen ? "/cash-session/close" : "/cash-session/open";
        const payload = status?.isOpen
            ? { actual_closing_balance: parseFloat(formData.amount) || 0, notes: formData.notes }
            : { opening_balance: parseFloat(formData.amount) || 0, notes: formData.notes };

        try {
            await api.post(endpoint, payload);
            toast.success(status?.isOpen ? "Session closed" : "Session opened");
            onSessionChange();
            onClose();
        } catch (error) {
            toast.error(error.response?.data?.message || "Operation failed");
        } finally { setActionLoading(false); }
    };



    const expectedCash = status?.isOpen ? (
        parseFloat(status.session.opening_balance) +
        status.session.current_cash_sales -
        (status.session.current_cash_expenses + status.session.current_cash_purchases + status.session.current_cash_payroll)
    ) : 0;

    const variance = (parseFloat(formData.amount) || 0) - expectedCash;

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-10 pointer-events-auto">
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/90 backdrop-blur-2xl" onClick={onClose} />

                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 30 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 30 }}
                        className="relative w-full max-w-lg glass-panel-premium border border-white/5 rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col max-h-[90vh]"
                    >
                        {/* Modal Header */}
                        <div className="p-10 border-b border-white/10 bg-white/5 flex items-center justify-between relative overflow-hidden shrink-0">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-brand/5 rounded-full blur-[80px] -mr-32 -mt-32"></div>
                            <div className="flex items-center gap-5 relative z-10">
                                <div className={`w-16 h-16 rounded-[2rem] flex items-center justify-center shadow-inner border border-white/5 ${status?.isOpen ? 'bg-rose-600/10 text-rose-500' : 'bg-emerald-600/10 text-emerald-500'}`}>
                                    {status?.isOpen ? <Lock size={32} /> : <Unlock size={32} />}
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter leading-none">{status?.isOpen ? "Close Register" : "Open Register"}</h3>
                                    <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] mt-2">REGISTER SESSION</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onClose();
                                }}
                                className="relative z-20 w-12 h-12 rounded-2xl bg-white/5 border border-white/5 text-white/40 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all active:scale-95 shadow-lg"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto no-scrollbar">
                            {loading ? (
                                <div className="p-20 flex flex-col items-center gap-4 opacity-20"><Activity size={48} className="animate-spin-slow" /><span className="text-[10px] font-black uppercase tracking-widest">Loading details...</span></div>
                            ) : (
                                <form onSubmit={handleSubmit} className="p-10 space-y-10">
                                    {status?.isOpen && (
                                        <div className="space-y-6">
                                            <div className="flex items-center gap-3">
                                                <div className="h-5 w-1.5 bg-brand rounded-full"></div>
                                                <h4 className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">Current Session Summary</h4>
                                            </div>

                                            <div className="p-8 rounded-[2.5rem] bg-white/[0.03] border border-white/5 shadow-inner space-y-6">
                                                <div className="grid grid-cols-2 gap-6">
                                                    <div className="space-y-1">
                                                        <p className="text-[9px] font-black text-white/20 uppercase tracking-widest flex items-center gap-2"><ArrowUpRight size={10} className="text-emerald-500" /> CASH SALES</p>
                                                        <p className="text-xl font-black text-white tracking-tighter tabular-nums">{status.session.current_cash_sales.toLocaleString()}</p>
                                                    </div>
                                                    <div className="space-y-1 text-right">
                                                        <p className="text-[9px] font-black text-white/20 uppercase tracking-widest flex items-center gap-2 justify-end"><History size={10} className="text-brand" /> OPENING BALANCE</p>
                                                        <p className="text-xl font-black text-white tracking-tighter tabular-nums">{parseFloat(status.session.opening_balance).toLocaleString()}</p>
                                                    </div>
                                                </div>

                                                <div className="h-[1px] w-full bg-white/5"></div>

                                                <div className="grid grid-cols-3 gap-3">
                                                    {[
                                                        { label: 'PURCHASES', value: status.session.current_cash_purchases, color: 'text-rose-500' },
                                                        { label: 'EXPENSES', value: status.session.current_cash_expenses, color: 'text-rose-400' },
                                                        { label: 'PAYROLL', value: status.session.current_cash_payroll, color: 'text-rose-300' }
                                                    ].map(stat => (
                                                        <div key={stat.label} className="p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                                                            <span className="block text-[8px] font-black text-white/20 uppercase tracking-widest mb-1">{stat.label}</span>
                                                            <span className={`text-[10px] font-black tabular-nums ${stat.color}`}>-{stat.value.toLocaleString()}</span>
                                                        </div>
                                                    ))}
                                                </div>

                                                <div className="p-6 rounded-3xl bg-brand/10 border border-brand/20 flex justify-between items-center">
                                                    <div className="flex items-center gap-3">
                                                        <Scale size={20} className="text-brand animate-pulse" />
                                                        <span className="text-[10px] font-black text-brand uppercase tracking-widest">EXPECTED CASH</span>
                                                    </div>
                                                    <span className="text-3xl font-black text-white tracking-tighter tabular-nums drop-shadow-lg">{expectedCash.toLocaleString()}</span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-8">
                                        <Input
                                            label={status?.isOpen ? "CLOSING CASH AMOUNT" : "OPENING CASH AMOUNT"}
                                            type="number"
                                            value={formData.amount}
                                            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                            icon={DollarSign}
                                            placeholder="0.00"
                                            required
                                        />

                                        <div className="space-y-3">
                                            <label className="text-[10px] font-black text-white/40 uppercase tracking-widest ml-1 opacity-60">SESSION NOTES</label>
                                            <div className="relative group">
                                                <textarea
                                                    value={formData.notes}
                                                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                                    className="w-full bg-white/5 border border-white/10 rounded-[1.8rem] p-6 text-white font-bold text-sm outline-none focus:border-brand transition-all shadow-inner h-28 no-scrollbar"
                                                    placeholder="Enter any notes..."
                                                />
                                                <FileText className="absolute right-6 top-6 text-white/20 group-focus-within:text-brand transition-all" size={20} />
                                            </div>
                                        </div>

                                        {status?.isOpen && formData.amount && (
                                            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className={`p-8 rounded-[2.5rem] border-2 flex flex-col gap-3 transition-all ${Math.abs(variance) < 1 ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 'bg-rose-500/10 border-rose-500/20 text-rose-500'}`}>
                                                <div className="flex justify-between items-center">
                                                    <div className="flex items-center gap-3">
                                                        <ShieldCheck size={20} />
                                                        <span className="text-[10px] font-black uppercase tracking-widest">CASH VARIANCE</span>
                                                    </div>
                                                    <span className="text-2xl font-black tracking-tighter tabular-nums">{variance.toFixed(2)}</span>
                                                </div>
                                                <div className="h-[1px] w-full bg-current opacity-10"></div>
                                                <p className="text-[9px] font-black uppercase tracking-[0.3em] opacity-80 flex items-center gap-2">
                                                    <Zap size={14} className={Math.abs(variance) < 1 ? "animate-pulse" : "animate-bounce"} />
                                                    {Math.abs(variance) < 1 ? "CASH MATCHES EXPECTED" : "DISCREPANCY DETECTED"}
                                                </p>
                                            </motion.div>
                                        )}

                                        {status?.isOpen && (
                                            <div className="p-6 rounded-3xl bg-orange-600/5 border border-orange-600/10 flex items-start gap-4">
                                                <AlertCircle className="text-orange-600 shrink-0 mt-1" size={20} />
                                                <p className="text-[9px] text-orange-600/80 font-black uppercase tracking-widest leading-relaxed">
                                                    Warning: Closing the session will finalize all records. Ensure current cash matches the expected total.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </form>
                            )}
                        </div>

                        <div className="p-10 border-t border-white/10 bg-white/5 shrink-0">
                            <Button
                                onClick={handleSubmit}
                                variant={status?.isOpen ? "danger" : "brand"}
                                className="w-full h-18 rounded-[2rem] text-sm font-black uppercase tracking-[0.4em] shadow-2xl relative overflow-hidden group/btn"
                                disabled={actionLoading || loading}
                            >
                                {actionLoading ? <div className="flex items-center gap-3"><Activity size={20} className="animate-spin" /> PROCESSING...</div> : (
                                    <div className="flex items-center gap-3">
                                        {status?.isOpen ? <Lock size={20} /> : <Unlock size={20} />}
                                        {status?.isOpen ? "CLOSE SESSION" : "OPEN SESSION"}
                                    </div>
                                )}
                                <div className="absolute inset-0 opacity-0 group-hover/btn:opacity-100 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-all duration-1000"></div>
                            </Button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default CashSessionModal;
