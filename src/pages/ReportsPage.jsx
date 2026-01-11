import React, { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";
import {
    FileBarChart,
    TrendingUp,
    Calendar,
    Filter,
    Download,
    ChevronRight,
    Search,
    DollarSign,
    Package,
    ArrowUpRight,
    ArrowDownRight,
    PieChart,
    BarChart as BarChartIcon,
    Activity,
    Target,
    Zap,
    Briefcase,
    FileText,
    ListFilter
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useSettings } from "../context/SettingsContext";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import api from "../api/axios";
import { toast, ToastContainer } from "react-toastify";

const ReportsPage = () => {
    const { currency } = useSettings();
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState("daily");
    const [dateRange, setDateRange] = useState({
        start: new Date().toISOString().split('T')[0],
        end: new Date().toISOString().split('T')[0]
    });
    const [reportData, setReportData] = useState([]);
    const [summary, setSummary] = useState(null);

    useEffect(() => {
        fetchReport();
    }, [view, dateRange]);

    const fetchReport = async () => {
        setLoading(true);
        try {
            if (view === "daily") {
                const res = await api.get(`/reports/daily-sales?date=${dateRange.start}`);
                setReportData(res.data.data);
            } else if (view === "cashflow") {
                const res = await api.get(`/reports/cash-flow?startDate=${dateRange.start}&endDate=${dateRange.end}`);
                setSummary(res.data.data);
            } else if (view === "invoices") {
                const res = await api.get(`/reports/invoices?startDate=${dateRange.start}&endDate=${dateRange.end}`);
                setReportData(res.data.data);
            } else if (view === "sessions") {
                const res = await api.get(`/reports/sessions?startDate=${dateRange.start}&endDate=${dateRange.end}`);
                setReportData(res.data.data);
            } else if (view === "payroll") {
                const res = await api.get(`/reports/payroll?startDate=${dateRange.start}&endDate=${dateRange.end}`);
                setReportData(res.data.data);
            } else if (view === "expenses") {
                const res = await api.get(`/reports/expenses?startDate=${dateRange.start}&endDate=${dateRange.end}`);
                setReportData(res.data.data);
            } else if (view === "purchases") {
                const res = await api.get(`/reports/purchases?startDate=${dateRange.start}&endDate=${dateRange.end}`);
                setReportData(res.data.data);
            }
        } catch (error) {
            toast.error("Failed to load report");
        } finally {
            setLoading(false);
        }
    };

    const exportToExcel = () => {
        const dataToExport = view === 'cashflow' ? [summary] : reportData;
        if (!dataToExport || dataToExport.length === 0) {
            toast.warn("No data to export");
            return;
        }
        const ws = XLSX.utils.json_to_sheet(view === 'cashflow' ? [
            { "Report": "Cash Flow", "Date Start": dateRange.start, "Date End": dateRange.end },
            { "Cash In": summary.cash_in, "Cash Out": summary.cash_out, "Net Cash": summary.net_cash },
            ...Object.entries(summary.breakdown).map(([k, v]) => ({ "Source": k, "Amount": v }))
        ] : reportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Report");
        XLSX.writeFile(wb, `${view}_report_${dateRange.start}.xlsx`);
        toast.success("Excel exported successfully");
    };

    const exportToPDF = () => {
        const dataToExport = view === 'cashflow' ? [summary] : reportData;
        if (!dataToExport || (view !== 'cashflow' && dataToExport.length === 0)) {
            toast.warn("No data to export");
            return;
        }
        const doc = new jsPDF();
        doc.text(`${view.toUpperCase()} REPORT`, 14, 15);
        doc.setFontSize(10);
        doc.text(`Period: ${dateRange.start} to ${dateRange.end || dateRange.start}`, 14, 22);

        if (view === 'cashflow') {
            doc.autoTable({
                head: [['Category', 'Details', 'Amount']],
                body: [
                    ['Summary', 'Cash In', `${currency} ${summary.cash_in}`],
                    ['Summary', 'Cash Out', `${currency} ${summary.cash_out}`],
                    ['Summary', 'Net Cash', `${currency} ${summary.net_cash}`],
                    ...Object.entries(summary.breakdown).map(([k, v]) => ['Breakdown', k.toUpperCase(), `${currency} ${v}`])
                ],
                startY: 30,
                theme: 'grid',
                headStyles: { fillColor: [124, 58, 237] }
            });
        } else {
            const tableColumn = Object.keys(reportData[0]);
            const tableRows = reportData.map(item => Object.values(item));

            doc.autoTable({
                head: [tableColumn],
                body: tableRows,
                startY: 30,
                theme: 'grid',
                headStyles: { fillColor: [124, 58, 237] }
            });
        }

        doc.save(`${view}_report_${dateRange.start}.pdf`);
        toast.success("PDF exported successfully");
    };

    return (
        <div className="space-y-4 pb-4 animate-fade-in h-[calc(100vh-6rem)] overflow-y-auto px-1 custom-scrollbar">
            <ToastContainer theme="dark" position="top-right" />

            {/* Header Area */}
            <div className="flex flex-col xl:flex-row justify-between items-center gap-4 bg-theme-surface/40 backdrop-blur-md p-4 rounded-[2rem] border border-theme-border shadow-xl">
                <div>
                    <p className="text-[9px] font-black text-theme-light uppercase tracking-[0.2em] opacity-60">Analytics & Performance Overview</p>
                </div>

                <div className="flex gap-1.5 bg-theme-hover p-1.5 rounded-xl border border-theme-border shadow-inner overflow-x-auto no-scrollbar max-w-full">
                    {[
                        { id: 'daily', label: 'Daily Sales', icon: Activity },
                        { id: 'cashflow', label: 'Cash Flow', icon: DollarSign },
                        { id: 'sessions', label: 'Cash Sessions', icon: ListFilter },
                        { id: 'invoices', label: 'Invoice History', icon: FileText },
                        { id: 'expenses', label: 'Expenses', icon: BarChartIcon },
                        { id: 'purchases', label: 'Purchasing', icon: Package },
                        { id: 'payroll', label: 'Payroll', icon: Briefcase },
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setView(tab.id)}
                            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg transition-all font-black text-[9px] uppercase tracking-widest whitespace-nowrap ${view === tab.id
                                ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/20 scale-105 z-10'
                                : 'text-theme-light hover:text-theme-main hover:bg-theme-surface'
                                }`}
                        >
                            <tab.icon size={12} /> {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Filter Section */}
            <Card className="p-5 border border-theme-border/50 shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-violet-600/5 rounded-full blur-3xl group-hover:bg-violet-600/10 transition-all duration-1000"></div>
                <div className="flex flex-col lg:flex-row items-end gap-6 relative z-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 w-full lg:w-auto">
                        <div className="space-y-1">
                            {/* Replaced Input component to style directly for compactness */}
                            <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Start Date</label>
                            <div className="relative group">
                                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-light group-focus-within:text-violet-500 transition-colors" size={14} />
                                <input
                                    type="date"
                                    value={dateRange.start}
                                    onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                                    className="w-full h-10 pl-10 pr-4 bg-theme-hover border border-theme-border rounded-xl font-black uppercase text-[10px] focus:border-violet-500 outline-none transition-all shadow-inner text-theme-main"
                                />
                            </div>
                        </div>
                        {(view === "cashflow" || view === "expenses" || view === "purchases" || view === "payroll" || view === "invoices" || view === "sessions") && (
                            <div className="space-y-1">
                                <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">End Date</label>
                                <div className="relative group">
                                    <ChevronRight className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-light group-focus-within:text-violet-500 transition-colors" size={14} />
                                    <input
                                        type="date"
                                        value={dateRange.end}
                                        onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                                        className="w-full h-10 pl-10 pr-4 bg-theme-hover border border-theme-border rounded-xl font-black uppercase text-[10px] focus:border-violet-500 outline-none transition-all shadow-inner text-theme-main"
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex gap-2 w-full lg:w-auto">
                        <Button
                            variant="secondary"
                            onClick={exportToExcel}
                            className="h-10 px-4 border text-[9px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-emerald-500/10 hover:border-emerald-500/50 hover:text-emerald-500 transition-all shadow-inner"
                        >
                            <Download size={12} /> Excel
                        </Button>
                        <Button
                            variant="secondary"
                            onClick={exportToPDF}
                            className="h-10 px-4 border text-[9px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-rose-500/10 hover:border-rose-500/50 hover:text-rose-500 transition-all shadow-inner"
                        >
                            <FileText size={12} /> PDF
                        </Button>
                        <Button onClick={fetchReport} className="h-10 px-6 bg-violet-600 border-violet-600 shadow-violet-600/20 text-[9px] font-black uppercase tracking-widest flex items-center gap-2">
                            <Zap size={12} /> Generate
                        </Button>
                    </div>
                </div>
            </Card>

            <AnimatePresence mode="wait">
                <motion.div
                    key={view}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                >
                    {/* Dynamic Data Table */}
                    {view !== "cashflow" && (
                        <Card className="p-0 overflow-hidden border border-theme-border shadow-2xl">
                            <div className="p-4 border-b border-theme-border bg-theme-surface/40 flex justify-between items-center relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-64 h-64 bg-violet-600/5 rounded-full blur-[80px] -mr-32 -mt-32"></div>
                                <div className="flex items-center gap-3 relative z-10">
                                    <div className="w-10 h-10 rounded-[1rem] bg-violet-600/10 text-violet-600 flex items-center justify-center shadow-inner"><ListFilter size={20} /></div>
                                    <div>
                                        <h3 className="text-[10px] font-black text-theme-main uppercase tracking-[0.3em]">{view.toUpperCase()} Details</h3>
                                        <p className="text-[8px] font-black text-theme-light uppercase tracking-widest mt-0.5 opacity-60">Total {reportData.length} records found</p>
                                    </div>
                                </div>
                            </div>
                            <div className="responsive-table-container">
                                <table className="w-full text-left border-collapse">
                                    <thead className="bg-theme-hover text-[8px] font-black text-theme-light uppercase tracking-[0.2em] border-b border-theme-border sticky top-0 z-10">
                                        <tr>
                                            {reportData.length > 0 ? Object.keys(reportData[0]).map((key) => (
                                                <th key={key} className="p-3 first:pl-6 last:pr-6 whitespace-nowrap">{key.replace(/_/g, ' ')}</th>
                                            )) : (
                                                <th className="p-3 pl-6">Details</th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-theme-border/50 text-xs">
                                        {loading ? (
                                            <tr><td colSpan="10" className="p-10 text-center opacity-20"><div className="flex flex-col items-center gap-2"><Activity size={32} className="animate-spin-slow" /><span className="text-[9px] font-black uppercase tracking-[0.4em]">Loading Report...</span></div></td></tr>
                                        ) : reportData.length === 0 ? (
                                            <tr><td colSpan="10" className="p-10 text-center opacity-20"><div className="flex flex-col items-center gap-2"><Package size={32} /><span className="text-[9px] font-black uppercase tracking-[0.4em]">No data found for this period</span></div></td></tr>
                                        ) : (
                                            reportData.map((row, idx) => (
                                                <tr key={idx} className="hover:bg-theme-hover transition-all group border-b border-theme-border/10">
                                                    {Object.entries(row).map(([key, val], i) => (
                                                        <td key={i} className="p-3 first:pl-6 last:pr-6">
                                                            <span className={`text-[10px] font-black uppercase tracking-tight
                                                                ${key.includes('amount') || key.includes('revenue') || key.includes('net') || key.includes('salary') ? 'text-violet-600' : 'text-theme-main'}
                                                            `}>
                                                                {key.includes('amount') || key.includes('price') || key.includes('revenue') || key.includes('net') || key.includes('salary') || key.includes('basic') || key.includes('allowances') || key.includes('deductions')
                                                                    ? `${currency} ${parseFloat(val || 0).toLocaleString()}`
                                                                    : (typeof val === 'string' && val.includes('T') && val.length > 15 ? val.split('T')[0] : val)}
                                                            </span>
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    )}

                    {/* Cash Dynamics Section */}
                    {view === "cashflow" && (
                        <div className="space-y-4 animate-fade-in">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <Card hover className="p-5 relative overflow-hidden group bg-emerald-500/5 border-emerald-500/20 rounded-[2rem]">
                                    <div className="absolute -bottom-10 -right-10 text-emerald-500/10 scale-150 rotate-12 group-hover:rotate-0 transition-transform duration-[2s]">
                                        <TrendingUp size={100} />
                                    </div>
                                    <div className="relative z-10 space-y-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shadow-inner"><ArrowUpRight size={20} /></div>
                                            <div>
                                                <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Total Income</p>
                                                <p className="text-[7px] font-black text-emerald-500/40 uppercase tracking-widest">From Sales</p>
                                            </div>
                                        </div>
                                        <div>
                                            <h3 className="text-2xl font-black text-theme-main tracking-tighter shadow-sm">{currency} {summary?.cash_in.toLocaleString()}</h3>
                                            <div className="h-[1px] w-full bg-emerald-500/10 my-3"></div>
                                            <p className="text-[8px] font-black text-theme-light uppercase tracking-widest leading-relaxed">Total income from sales and other sources.</p>
                                        </div>
                                    </div>
                                </Card>

                                <Card hover className="p-5 relative overflow-hidden group bg-rose-500/5 border-rose-500/20 rounded-[2rem]">
                                    <div className="absolute -bottom-10 -right-10 text-rose-500/10 scale-150 -rotate-12 group-hover:rotate-0 transition-transform duration-[2s]">
                                        <ArrowDownRight size={100} />
                                    </div>
                                    <div className="relative z-10 space-y-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center shadow-inner"><ArrowDownRight size={20} /></div>
                                            <div>
                                                <p className="text-[9px] font-black text-rose-500 uppercase tracking-widest">Total Expenses</p>
                                                <p className="text-[7px] font-black text-rose-500/40 uppercase tracking-widest">From Operations</p>
                                            </div>
                                        </div>
                                        <div>
                                            <h3 className="text-2xl font-black text-theme-main tracking-tighter shadow-sm">{currency} {summary?.cash_out.toLocaleString()}</h3>
                                            <div className="h-[1px] w-full bg-rose-500/10 my-3"></div>
                                            <p className="text-[8px] font-black text-theme-light uppercase tracking-widest leading-relaxed">Total expenses from operations and purchases.</p>
                                        </div>
                                    </div>
                                </Card>

                                <Card hover className="p-5 relative overflow-hidden group border-violet-600/30 shadow-[0_15px_40px_rgba(124,58,237,0.1)] bg-gradient-to-br from-violet-600/10 to-transparent rounded-[2rem]">
                                    <div className="absolute -bottom-10 -right-10 text-violet-600 opacity-[0.03] scale-150 group-hover:scale-125 transition-transform duration-[2s]">
                                        <PieChart size={100} />
                                    </div>
                                    <div className="relative z-10 space-y-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-2xl bg-violet-600 text-white flex items-center justify-center shadow-xl shadow-violet-600/20"><DollarSign size={20} /></div>
                                            <div>
                                                <p className="text-[9px] font-black text-violet-600 uppercase tracking-widest">Net Cash Flow</p>
                                                <p className="text-[7px] font-black text-violet-600/40 uppercase tracking-widest whitespace-nowrap">Net Balance</p>
                                            </div>
                                        </div>
                                        <div>
                                            <h3 className={`text-2xl font-black tracking-tighter drop-shadow-md ${summary?.net_cash >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                                {currency} {summary?.net_cash.toLocaleString()}
                                            </h3>
                                            <div className="h-[1px] w-full bg-violet-600/10 my-3"></div>
                                            <div className="flex items-center gap-2">
                                                <span className={`px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest ${summary?.net_cash >= 0 ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'}`}>
                                                    {summary?.net_cash >= 0 ? 'SURPLUS' : 'DEFICIT'}
                                                </span>
                                                <span className="text-[8px] font-black text-theme-light uppercase tracking-widest opacity-60">Verified</span>
                                            </div>
                                        </div>
                                    </div>
                                </Card>
                            </div>

                            <Card className="p-6 border border-theme-border/50 bg-theme-surface/40 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden rounded-[2rem]">
                                <div className="absolute top-0 left-0 w-80 h-80 bg-violet-600/5 rounded-full blur-[80px] -ml-40 -mt-40"></div>
                                <div className="flex items-center gap-4 relative z-10">
                                    <div className="w-16 h-16 rounded-[1.5rem] bg-violet-600/10 text-violet-600 flex items-center justify-center shadow-inner"><ArrowUpRight size={32} className="animate-pulse" /></div>
                                    <div>
                                        <h4 className="text-lg font-black text-theme-main uppercase tracking-tighter">Cash Flow Efficiency</h4>
                                        <p className="text-[9px] font-black text-theme-light uppercase tracking-[0.3em] mt-0.5 opacity-60">Performance Score</p>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end relative z-10">
                                    <span className="text-[8px] font-black text-theme-light uppercase tracking-widest mb-1 opacity-60">Efficiency</span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-3xl font-black text-theme-main tracking-tighter">98.4%</span>
                                        <span className="text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-lg text-[9px] font-black">+2.4%</span>
                                    </div>
                                </div>
                            </Card>
                        </div>
                    )}
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

export default ReportsPage;
