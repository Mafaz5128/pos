import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import api from "../api/axios";
import { useSettings } from "../context/SettingsContext";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  Users,
  DollarSign,
  Activity,
  TrendingUp,
  TrendingDown,
  Search,
  Plus,
  Edit2,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  CreditCard,
  FileText,
  Settings
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

const StaffPayrollManagement = () => {
  const { currency, theme } = useSettings();
  const [activeView, setActiveView] = useState('dashboard');
  const [staffList, setStaffList] = useState([]);
  const [payrollList, setPayrollList] = useState([]);
  const [payslipDetails, setPayslipDetails] = useState(null);

  // Modals
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [showEditStaffModal, setShowEditStaffModal] = useState(false);
  const [showRunPayrollModal, setShowRunPayrollModal] = useState(false);
  const [showPayrollDetails, setShowPayrollDetails] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(15);
  const [loading, setLoading] = useState(false);

  // KPIs
  const [totalActiveStaff, setTotalActiveStaff] = useState(0);
  const [totalPayrollThisMonth, setTotalPayrollThisMonth] = useState(0);
  const [totalPayrollLastMonth, setTotalPayrollLastMonth] = useState(0);
  const [payrollGrowthRate, setPayrollGrowthRate] = useState(0);
  const [projectedMonthlyRoll, setProjectedMonthlyRoll] = useState(0);
  const [totalPayoutToday, setTotalPayoutToday] = useState(0);
  const [countPayoutToday, setCountPayoutToday] = useState(0);

  const [payrollFilters, setPayrollFilters] = useState({
    staff_id: '',
    period_start: '',
    period_end: '',
    showFilters: false
  });

  const initialStaffState = {
    staff_code: '', first_name: '', last_name: '', gender: '', dob: '',
    email: '', phone: '', address: '', position: '', department: '',
    salary: '', hire_date: '', pay_frequency: 'Monthly', is_active: 1
  };

  const [newStaff, setNewStaff] = useState(initialStaffState);
  const [editStaff, setEditStaff] = useState(initialStaffState);

  const [newPayroll, setNewPayroll] = useState({
    staff_id: '', pay_period_start: '', pay_period_end: '',
    payment_date: new Date().toISOString().split('T')[0], payment_method: 'Cash', allowances: 0, deductions: 0
  });

  const fetchStaffList = async () => {
    try {
      setLoading(true);
      const response = await api.get("/staff");
      const data = response.data.data;
      setStaffList(data);
      const activeStaff = data.filter(s => s.is_active);
      setTotalActiveStaff(activeStaff.length);
      const projected = activeStaff.reduce((sum, s) => sum + parseFloat(s.salary || 0), 0);
      setProjectedMonthlyRoll(projected);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPayrollList = async () => {
    try {
      setLoading(true);
      const response = await api.get("/payroll");
      const data = response.data.data;
      setPayrollList(data);

      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();

      const thisMonthData = data.filter(p => {
        const d = new Date(p.pay_period_start);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      });
      const thisMonthTotal = thisMonthData.reduce((sum, p) => sum + parseFloat(p.net_salary || 0), 0);
      setTotalPayrollThisMonth(thisMonthTotal);

      const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const lastYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      const lastMonthData = data.filter(p => {
        const d = new Date(p.pay_period_start);
        return d.getMonth() === lastMonth && d.getFullYear() === lastYear;
      });
      const lastMonthTotal = lastMonthData.reduce((sum, p) => sum + parseFloat(p.net_salary || 0), 0);
      setTotalPayrollLastMonth(lastMonthTotal);

      // Today's Payout calculation
      const today = new Date();
      const todayData = data.filter(p => {
        if (!p.payment_date) return false;
        const pDate = new Date(p.payment_date);
        return pDate.getDate() === today.getDate() &&
          pDate.getMonth() === today.getMonth() &&
          pDate.getFullYear() === today.getFullYear();
      });
      setTotalPayoutToday(todayData.reduce((sum, p) => sum + parseFloat(p.net_salary || 0), 0));
      setCountPayoutToday(todayData.length);

      const growth = lastMonthTotal > 0 ? ((thisMonthTotal - lastMonthTotal) / lastMonthTotal * 100).toFixed(1) : 0;
      setPayrollGrowthRate(growth);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPayslipDetails = async (payrollId) => {
    try {
      setLoading(true);
      const response = await api.get(`/payroll/payslip/${payrollId}`);
      setPayslipDetails(response.data.data);
      setShowPayrollDetails(true);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddStaff = async () => {
    if (!newStaff.first_name || !newStaff.staff_code || !newStaff.salary) {
      toast.error('Required metrics missing');
      return;
    }
    try {
      setLoading(true);
      await api.post("/staff", newStaff);
      await fetchStaffList();
      setShowAddStaffModal(false);
      setNewStaff(initialStaffState);
      toast.success('Staff sucessfully registered');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStaff = async () => {
    try {
      setLoading(true);
      await api.put(`/staff/${editStaff.staff_id}`, editStaff);
      await fetchStaffList();
      setShowEditStaffModal(false);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleStaffStatus = async (staff) => {
    try {
      setLoading(true);
      const newStatus = staff.is_active ? 0 : 1;
      await api.put(`/staff/${staff.staff_id}`, { ...staff, is_active: newStatus });
      await fetchStaffList();
      toast.success(`Status toggled to ${newStatus ? 'ACTIVE' : 'INACTIVE'}`);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRunPayroll = async () => {
    if (!newPayroll.staff_id || !newPayroll.pay_period_start || !newPayroll.pay_period_end) {
      toast.error('Period details incomplete');
      return;
    }
    try {
      setLoading(true);
      await api.post("/payroll/run", newPayroll);
      await fetchPayrollList();
      setShowRunPayrollModal(false);
      setNewPayroll({ ...newPayroll, staff_id: '', allowances: 0, deductions: 0 });
      toast.success('Payroll processed successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaffList();
    fetchPayrollList();
  }, []);

  const filteredStaff = staffList.filter(s =>
    `${s.first_name} ${s.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.staff_code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredPayroll = payrollList.filter(p => {
    if (payrollFilters.staff_id && p.staff_id !== parseInt(payrollFilters.staff_id)) return false;
    if (payrollFilters.period_start && p.pay_period_start < payrollFilters.period_start) return false;
    if (payrollFilters.period_end && p.pay_period_end > payrollFilters.period_end) return false;
    return `${p.first_name} ${p.last_name}`.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const paginatedStaff = filteredStaff.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const paginatedPayroll = filteredPayroll.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="space-y-4 pb-10 animate-fade-in min-h-screen flex flex-col px-1">
      <ToastContainer theme="dark" position="top-right" />

      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-theme-surface/40 backdrop-blur-md p-3 rounded-xl border border-theme-border shadow-sm">
        <div>
          <p className="text-[9px] font-black text-theme-light uppercase tracking-[0.2em] opacity-60 px-2">Manage Staff & Payroll</p>
        </div>

        <div className="flex items-center gap-1.5 bg-theme-hover p-1.5 rounded-xl border border-theme-border shadow-inner">
          {[
            { id: 'dashboard', label: 'Monitor', icon: Activity },
            { id: 'staff', label: 'Employees', icon: Users },
            { id: 'payroll', label: 'History', icon: DollarSign },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveView(tab.id); setCurrentPage(1); }}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg transition-all font-black text-[9px] uppercase tracking-widest ${activeView === tab.id
                ? 'bg-brand text-white shadow-lg shadow-brand/20 scale-105 z-10'
                : 'text-theme-light hover:text-theme-main hover:bg-theme-surface'
                }`}
            >
              <tab.icon size={12} /> {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Monitor / Dashboard View */}
      {activeView === 'dashboard' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
          <Card hover className="relative overflow-hidden group">
            <div className="p-4">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 rounded-xl bg-brand/5 text-brand border border-brand/10 shadow-inner">
                  <Users size={18} />
                </div>
              </div>
              <p className="text-[9px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-60">Staff Count</p>
              <h3 className="text-3xl font-black text-theme-main tracking-tighter drop-shadow-sm">{totalActiveStaff}</h3>
            </div>
            <Users size={80} className="absolute -bottom-4 -right-4 opacity-5 group-hover:opacity-10 transition-opacity" />
          </Card>

          <Card hover className="relative overflow-hidden group">
            <div className="p-4">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 rounded-xl bg-emerald-500/5 text-emerald-500 border border-emerald-500/10 shadow-inner">
                  <TrendingUp size={18} />
                </div>
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[9px] font-black uppercase tracking-widest">
                  <ArrowUpRight size={12} /> {payrollGrowthRate}%
                </div>
              </div>
              <p className="text-[9px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-60">Month Payout</p>
              <h3 className="text-2xl font-black text-theme-main tracking-tighter drop-shadow-sm">{currency} {totalPayrollThisMonth.toLocaleString()}</h3>
            </div>
          </Card>

          <Card hover className="relative overflow-hidden group border-b-4 border-b-violet-500/30">
            <div className="p-4">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 rounded-xl bg-violet-500/5 text-violet-500 border border-violet-500/10 shadow-inner">
                  <DollarSign size={18} />
                </div>
              </div>
              <p className="text-[9px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-60">Today's Payout</p>
              <h3 className="text-2xl font-black text-theme-main tracking-tighter drop-shadow-sm">{currency} {totalPayoutToday.toLocaleString()}</h3>
            </div>
            <DollarSign size={80} className="absolute -bottom-4 -right-4 opacity-5 group-hover:opacity-10 transition-opacity" />
          </Card>

          <Card hover className="relative overflow-hidden group bg-gradient-brand text-white shadow-2xl">
            <div className="p-4 relative z-10">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 rounded-xl bg-white/20 backdrop-blur-md shadow-inner text-white">
                  <Activity size={18} />
                </div>
              </div>
              <p className="text-[9px] font-black uppercase tracking-widest mb-0.5 opacity-80">No of Pays (Today)</p>
              <h3 className="text-2xl font-black text-white tracking-tighter drop-shadow-lg">{countPayoutToday}</h3>
              <p className="text-[7px] font-black uppercase mt-1 opacity-60">Processed Transactions</p>
            </div>
            <Activity size={80} className="absolute -bottom-4 -right-4 opacity-10" />
          </Card>
        </div>
      )}

      {/* Personnel Management Table */}
      {activeView === 'staff' && (
        <div className="animate-fade-in space-y-4">
          <Card className="p-0 overflow-hidden">
            <div className="p-4 flex flex-col lg:flex-row justify-between items-center gap-4 border-b border-theme-border bg-theme-surface/40">
              <div className="relative group w-full lg:w-[400px]">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-theme-light group-focus-within:text-brand transition-colors" size={16} />
                <input
                  type="text"
                  placeholder="Search employees..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full h-8 pl-10 pr-4 bg-theme-hover border border-theme-border rounded-xl text-theme-main placeholder:text-theme-light focus:bg-theme-surface outline-none transition-all text-xs font-black uppercase tracking-tight"
                />
              </div>
              <Button size="lg" onClick={() => setShowAddStaffModal(true)} className="w-full lg:w-auto px-6 h-8 text-[10px] bg-brand border-none shadow-lg shadow-brand/20">
                <Plus size={16} /> New employee
              </Button>
            </div>

            <div className="relative">
              <table className="w-full text-left border-collapse table-fixed">
                <thead className="bg-theme-surface text-theme-main sticky top-0 z-10 shadow-md border-b border-theme-border">
                  <tr className="text-[10px] font-black uppercase tracking-widest text-theme-light">
                    <th className="p-3 pl-4 w-[250px]">Employee Detail</th>
                    <th className="p-3 w-[150px]">Role / Unit</th>
                    <th className="p-3 text-right w-[120px]">Salary</th>
                    <th className="p-3 text-center w-[120px]">Status</th>
                    <th className="p-3 text-right pr-4 w-[100px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-theme-border/30">
                  {paginatedStaff.map(s => (
                    <tr key={s.staff_id} className="hover:bg-theme-hover/50 transition-all group border-b border-theme-border/10">
                      <td className="p-1.5 pl-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-theme-hover border border-theme-border flex items-center justify-center flex-shrink-0">
                            <Users size={14} className="text-theme-light opacity-30" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-black text-theme-main tracking-tight uppercase leading-none truncate text-[11px] mb-0.5">{s.first_name} {s.last_name}</p>
                            <p className="text-[8px] font-bold text-theme-light uppercase tracking-widest opacity-40">{s.staff_code}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-1.5">
                        <div className="flex flex-col leading-none">
                          <p className="text-[9px] font-black text-theme-sub uppercase tracking-tight mb-0.5">{s.position}</p>
                          <p className="text-[7px] font-bold text-theme-light uppercase opacity-40">{s.department}</p>
                        </div>
                      </td>
                      <td className="p-1.5 text-right">
                        <span className="font-black text-theme-main text-[12px] tracking-tight">
                          {currency}{parseFloat(s.salary).toLocaleString()}
                        </span>
                      </td>
                      <td className="p-1.5 text-center">
                        <button
                          onClick={() => toggleStaffStatus(s)}
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest border transition-all hover:scale-105 active:scale-95 ${s.is_active ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-500' : 'bg-red-500/5 border-red-500/20 text-red-500'}`}
                        >
                          <span className={`w-1 h-1 rounded-full ${s.is_active ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]' : 'bg-red-500'}`}></span>
                          {s.is_active ? 'ACTIVE' : 'INACTIVE'}
                        </button>
                      </td>
                      <td className="p-1 text-right pr-4">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => { setEditStaff(s); setShowEditStaffModal(true); }}
                            className="p-1.5 rounded-lg bg-theme-hover text-theme-light hover:bg-brand hover:text-white transition-all border border-theme-border"
                          >
                            <Edit2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-theme-border bg-theme-surface/60 flex items-center justify-between sticky bottom-0 z-10">
              <span className="text-[9px] font-black text-theme-light uppercase tracking-[0.2em] opacity-40">Showing {paginatedStaff.length} of {filteredStaff.length} Employees</span>
              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => prev - 1)}
                  className="p-1.5 rounded-lg bg-theme-hover text-theme-light hover:bg-theme-surface transition-all border border-theme-border disabled:opacity-30"
                >
                  <ChevronLeft size={10} />
                </button>
                <button
                  disabled={currentPage * itemsPerPage >= filteredStaff.length}
                  onClick={() => setCurrentPage(prev => prev + 1)}
                  className="p-1.5 rounded-lg bg-theme-hover text-theme-light hover:bg-theme-surface transition-all border border-theme-border disabled:opacity-30"
                >
                  <ChevronRight size={10} />
                </button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Payroll Records (Table) */}
      {activeView === 'payroll' && (
        <div className="animate-fade-in space-y-4">
          <Card className="p-0 overflow-hidden">
            <div className="p-4 flex flex-col lg:flex-row justify-between items-center gap-4 border-b border-theme-border bg-theme-surface/40">
              <div className="flex items-center gap-2 flex-1 w-full">
                <Button variant="secondary" onClick={() => setPayrollFilters(prev => ({ ...prev, showFilters: !prev.showFilters }))} className="px-4 h-8 border text-[10px]">
                  <Filter size={14} /> Filter
                </Button>
                <div className="relative group flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-theme-light opacity-60" size={14} />
                  <input
                    type="text"
                    placeholder="Search history..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full h-8 pl-10 pr-4 bg-theme-hover border border-theme-border rounded-xl text-theme-main placeholder:text-theme-light focus:bg-theme-surface outline-none transition-all text-xs font-black uppercase tracking-tight"
                  />
                </div>
              </div>
              <Button size="lg" onClick={() => setShowRunPayrollModal(true)} className="w-full lg:w-auto px-6 h-8 text-[10px] bg-emerald-500 border-none shadow-lg shadow-emerald-500/20">
                <CreditCard size={16} /> Process Payroll
              </Button>
            </div>

            {payrollFilters.showFilters && (
              <div className="p-4 bg-theme-hover border-b border-theme-border grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-in">
                <div>
                  <label className="text-[9px] font-black text-theme-light uppercase tracking-widest mb-1 block opacity-60">Target Emp</label>
                  <select
                    className="w-full bg-theme-surface border border-theme-border rounded-xl p-2 text-theme-main font-black uppercase text-[10px]"
                    value={payrollFilters.staff_id}
                    onChange={(e) => setPayrollFilters(p => ({ ...p, staff_id: e.target.value }))}
                  >
                    <option value="">All Records</option>
                    {staffList.map(s => <option key={s.staff_id} value={s.staff_id}>{s.first_name} {s.last_name}</option>)}
                  </select>
                </div>
                <Input label="From" type="date" value={payrollFilters.period_start} onChange={(e) => setPayrollFilters(p => ({ ...p, period_start: e.target.value }))} className="h-8 text-[10px]" />
                <Input label="To" type="date" value={payrollFilters.period_end} onChange={(e) => setPayrollFilters(p => ({ ...p, period_end: e.target.value }))} className="h-8 text-[10px]" />
              </div>
            )}

            <div className="relative">
              <table className="w-full text-left border-collapse table-fixed">
                <thead className="bg-theme-surface text-theme-main sticky top-0 z-10 shadow-md border-b border-theme-border">
                  <tr className="text-[10px] font-black uppercase tracking-widest text-theme-light">
                    <th className="p-3 pl-4 w-[250px]">Staff Detail</th>
                    <th className="p-3 w-[180px]">Payment Period</th>
                    <th className="p-3 text-right w-[110px]">Base Pay</th>
                    <th className="p-3 text-right w-[110px]">Adjustments</th>
                    <th className="p-3 text-right w-[110px]">Net Payout</th>
                    <th className="p-3 text-right pr-4 w-[90px]">Doc</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-theme-border/30">
                  {paginatedPayroll.map(p => (
                    <tr key={p.payroll_id} className="hover:bg-theme-hover/50 transition-all group border-b border-theme-border/10">
                      <td className="p-1.5 pl-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-theme-hover border border-theme-border flex items-center justify-center flex-shrink-0">
                            <DollarSign size={14} className="text-theme-light opacity-30" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-black text-theme-main tracking-tight uppercase leading-none truncate text-[11px] mb-0.5">{p.first_name} {p.last_name}</p>
                            <p className="text-[8px] font-bold text-theme-light uppercase tracking-widest opacity-40">{p.staff_code}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-1.5 text-[9px] font-black text-theme-sub uppercase tracking-tight">
                        {new Date(p.pay_period_start).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} - {new Date(p.pay_period_end).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="p-1.5 text-right">
                        <span className="font-black text-theme-main text-[12px] tracking-tight">
                          {currency}{parseFloat(p.basic_salary).toLocaleString()}
                        </span>
                      </td>
                      <td className="p-1.5 text-right">
                        <div className="flex flex-col items-end leading-none gap-0.5">
                          <span className="text-[8px] font-black text-emerald-500">+{currency}{parseFloat(p.allowances).toLocaleString()}</span>
                          <span className="text-[8px] font-black text-red-500">-{currency}{parseFloat(p.deductions).toLocaleString()}</span>
                        </div>
                      </td>
                      <td className="p-1.5 text-right font-black text-theme-main text-[13px] tracking-tighter">
                        {currency}{parseFloat(p.net_salary).toLocaleString()}
                      </td>
                      <td className="p-1 text-right pr-4">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => fetchPayslipDetails(p.payroll_id)}
                            className="p-1.5 rounded-lg bg-theme-hover text-theme-light hover:bg-emerald-500 hover:text-white transition-all border border-theme-border"
                          >
                            <FileText size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-theme-border bg-theme-surface/60 flex items-center justify-between sticky bottom-0 z-10">
              <span className="text-[9px] font-black text-theme-light uppercase tracking-[0.2em] opacity-40">Showing {paginatedPayroll.length} of {filteredPayroll.length} Records</span>
              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => prev - 1)}
                  className="p-1.5 rounded-lg bg-theme-hover text-theme-light hover:bg-theme-surface transition-all border border-theme-border disabled:opacity-30"
                >
                  <ChevronLeft size={10} />
                </button>
                <button
                  disabled={currentPage * itemsPerPage >= filteredPayroll.length}
                  onClick={() => setCurrentPage(prev => prev + 1)}
                  className="p-1.5 rounded-lg bg-theme-hover text-theme-light hover:bg-theme-surface transition-all border border-theme-border disabled:opacity-30"
                >
                  <ChevronRight size={10} />
                </button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* MODALS SECTION */}
      {createPortal(
        <div className={theme}>
          <AnimatePresence>
            {/* ADD STAFF MODAL */}
            {showAddStaffModal && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/60 backdrop-blur-xl"
                  onClick={() => setShowAddStaffModal(false)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="relative w-full max-w-lg bg-theme-surface border border-theme-border rounded-2xl shadow-2xl overflow-hidden flex flex-col"
                >
                  <div className="p-4 border-b border-theme-border bg-theme-surface/80 flex justify-between items-center sticky top-0 z-10">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center shadow-inner"><Plus size={20} /></div>
                      <div>
                        <h2 className="text-base font-black text-theme-main uppercase tracking-tighter leading-none">New Employee</h2>
                        <p className="text-[8px] font-black text-theme-light uppercase tracking-widest mt-1 opacity-60">Profile Configuration</p>
                      </div>
                    </div>
                    <button onClick={() => setShowAddStaffModal(false)} className="w-8 h-8 rounded-lg bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light hover:text-red-500 transition-all"><X size={16} /></button>
                  </div>
                  <div className="p-5 space-y-4 overflow-y-auto no-scrollbar max-h-[70vh]">
                    <div className="grid grid-cols-2 gap-4">
                      <Input label="First Name" value={newStaff.first_name} onChange={e => setNewStaff({ ...newStaff, first_name: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="Last Name" value={newStaff.last_name} onChange={e => setNewStaff({ ...newStaff, last_name: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="Staff ID" value={newStaff.staff_code} onChange={e => setNewStaff({ ...newStaff, staff_code: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="Email" type="email" value={newStaff.email} onChange={e => setNewStaff({ ...newStaff, email: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="Phone" value={newStaff.phone} onChange={e => setNewStaff({ ...newStaff, phone: e.target.value })} className="h-9 text-[10px]" />
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Gender</label>
                        <select className="w-full bg-theme-surface border border-theme-border rounded-xl px-3 h-9 text-theme-main font-black uppercase text-[10px] outline-none focus:border-brand transition-all" value={newStaff.gender} onChange={e => setNewStaff({ ...newStaff, gender: e.target.value })}>
                          <option value="">Gender</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <Input label="DOB" type="date" value={newStaff.dob} onChange={e => setNewStaff({ ...newStaff, dob: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="Hire Date" type="date" value={newStaff.hire_date} onChange={e => setNewStaff({ ...newStaff, hire_date: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="Position" value={newStaff.position} onChange={e => setNewStaff({ ...newStaff, position: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="Department" value={newStaff.department} onChange={e => setNewStaff({ ...newStaff, department: e.target.value })} className="h-9 text-[10px]" />
                      <Input label={`Salary (${currency})`} type="number" value={newStaff.salary} onChange={e => setNewStaff({ ...newStaff, salary: e.target.value })} className="h-9 text-[10px]" />
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Pay Frequency</label>
                        <select className="w-full bg-theme-surface border border-theme-border rounded-xl px-3 h-9 text-theme-main font-black uppercase text-[10px] outline-none focus:border-brand transition-all" value={newStaff.pay_frequency} onChange={e => setNewStaff({ ...newStaff, pay_frequency: e.target.value })}>
                          <option value="Monthly">Monthly</option>
                          <option value="Weekly">Weekly</option>
                          <option value="Bi-Weekly">Bi-Weekly</option>
                          <option value="Daily">Daily</option>
                        </select>
                      </div>
                      <Input label="Address" value={newStaff.address} onChange={e => setNewStaff({ ...newStaff, address: e.target.value })} className="col-span-2 h-9 text-[10px]" />
                    </div>
                  </div>
                  <div className="p-4 border-t border-theme-border bg-theme-surface/80 flex justify-end gap-3 sticky bottom-0">
                    <Button variant="ghost" className="px-4 h-9 text-[10px] font-bold" onClick={() => setShowAddStaffModal(false)}>Cancel</Button>
                    <Button className="px-8 h-9 bg-brand border-none text-[10px] font-bold shadow-lg shadow-brand/20" onClick={handleAddStaff}>Save Profile</Button>
                  </div>
                </motion.div>
              </div>
            )}

            {/* EDIT STAFF MODAL */}
            {showEditStaffModal && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/60 backdrop-blur-xl"
                  onClick={() => setShowEditStaffModal(false)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="relative w-full max-w-lg bg-theme-surface border border-theme-border rounded-2xl shadow-2xl overflow-hidden flex flex-col"
                >
                  <div className="p-4 border-b border-theme-border bg-theme-surface/80 flex justify-between items-center sticky top-0 z-10">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shadow-inner"><Edit2 size={20} /></div>
                      <div>
                        <h2 className="text-base font-black text-theme-main uppercase tracking-tighter leading-none">Edit Employee</h2>
                        <p className="text-[8px] font-black text-theme-light uppercase tracking-widest mt-1 opacity-60">Profile ID: {editStaff.staff_code}</p>
                      </div>
                    </div>
                    <button onClick={() => setShowEditStaffModal(false)} className="w-8 h-8 rounded-lg bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light hover:text-red-500 transition-all"><X size={16} /></button>
                  </div>
                  <div className="p-5 space-y-4 overflow-y-auto no-scrollbar max-h-[70vh]">
                    <div className="grid grid-cols-2 gap-4">
                      <Input label="First Name" value={editStaff.first_name} onChange={e => setEditStaff({ ...editStaff, first_name: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="Last Name" value={editStaff.last_name} onChange={e => setEditStaff({ ...editStaff, last_name: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="Staff ID" value={editStaff.staff_code} onChange={e => setEditStaff({ ...editStaff, staff_code: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="Email" type="email" value={editStaff.email} onChange={e => setEditStaff({ ...editStaff, email: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="Phone" value={editStaff.phone} onChange={e => setEditStaff({ ...editStaff, phone: e.target.value })} className="h-9 text-[10px]" />
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Gender</label>
                        <select className="w-full bg-theme-surface border border-theme-border rounded-xl px-3 h-9 text-theme-main font-black uppercase text-[10px] outline-none focus:border-brand transition-all" value={editStaff.gender} onChange={e => setEditStaff({ ...editStaff, gender: e.target.value })}>
                          <option value="">Gender</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <Input label="DOB" type="date" value={editStaff.dob ? editStaff.dob.split('T')[0] : ''} onChange={e => setEditStaff({ ...editStaff, dob: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="Hire Date" type="date" value={editStaff.hire_date ? editStaff.hire_date.split('T')[0] : ''} onChange={e => setEditStaff({ ...editStaff, hire_date: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="Position" value={editStaff.position} onChange={e => setEditStaff({ ...editStaff, position: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="Department" value={editStaff.department} onChange={e => setEditStaff({ ...editStaff, department: e.target.value })} className="h-9 text-[10px]" />
                      <Input label={`Salary (${currency})`} type="number" value={editStaff.salary} onChange={e => setEditStaff({ ...editStaff, salary: e.target.value })} className="h-9 text-[10px]" />
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Pay Frequency</label>
                        <select className="w-full bg-theme-surface border border-theme-border rounded-xl px-3 h-9 text-theme-main font-black uppercase text-[10px] outline-none focus:border-brand transition-all" value={editStaff.pay_frequency} onChange={e => setEditStaff({ ...editStaff, pay_frequency: e.target.value })}>
                          <option value="Monthly">Monthly</option>
                          <option value="Weekly">Weekly</option>
                          <option value="Bi-Weekly">Bi-Weekly</option>
                          <option value="Daily">Daily</option>
                        </select>
                      </div>
                      <Input label="Address" value={editStaff.address} onChange={e => setEditStaff({ ...editStaff, address: e.target.value })} className="col-span-2 h-9 text-[10px]" />
                    </div>
                  </div>
                  <div className="p-4 border-t border-theme-border bg-theme-surface/80 flex justify-end gap-3 sticky bottom-0">
                    <button onClick={() => setShowEditStaffModal(false)} className="px-4 h-9 text-[10px] font-bold text-theme-light hover:text-theme-main transition-all">Cancel</button>
                    <Button className="px-8 h-9 bg-orange-500 border-none text-[10px] font-bold shadow-lg shadow-orange-500/20" onClick={handleUpdateStaff}>Update Profile</Button>
                  </div>
                </motion.div>
              </div>
            )}

            {/* PROCESS PAYROLL MODAL */}
            {showRunPayrollModal && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/60 backdrop-blur-xl"
                  onClick={() => setShowRunPayrollModal(false)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="relative w-full max-w-md bg-theme-surface border border-theme-border rounded-2xl shadow-2xl overflow-hidden flex flex-col"
                >
                  <div className="p-4 border-b border-theme-border bg-theme-surface/80 flex justify-between items-center sticky top-0 z-10">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shadow-inner"><CreditCard size={20} /></div>
                      <div>
                        <h2 className="text-base font-black text-theme-main uppercase tracking-tighter leading-none">Process Payroll</h2>
                        <p className="text-[8px] font-black text-theme-light uppercase tracking-widest mt-1 opacity-60">Execute Fiscal Disbursement</p>
                      </div>
                    </div>
                    <button onClick={() => setShowRunPayrollModal(false)} className="w-8 h-8 rounded-lg bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light hover:text-red-500 transition-all"><X size={16} /></button>
                  </div>
                  <div className="p-5 space-y-4">
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Employee</label>
                      <select
                        className="w-full bg-theme-surface border border-theme-border rounded-xl px-3 h-9 text-theme-main font-black uppercase text-[10px] outline-none focus:border-brand transition-all"
                        value={newPayroll.staff_id}
                        onChange={e => setNewPayroll({ ...newPayroll, staff_id: e.target.value })}
                      >
                        <option value="">Select Employee</option>
                        {staffList.filter(s => s.is_active).map(s => <option key={s.staff_id} value={s.staff_id}>{s.first_name} {s.last_name} ({s.staff_code})</option>)}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Start Date" type="date" value={newPayroll.pay_period_start} onChange={e => setNewPayroll({ ...newPayroll, pay_period_start: e.target.value })} className="h-9 text-[10px]" />
                      <Input label="End Date" type="date" value={newPayroll.pay_period_end} onChange={e => setNewPayroll({ ...newPayroll, pay_period_end: e.target.value })} className="h-9 text-[10px]" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Payment Date" type="date" value={newPayroll.payment_date} onChange={e => setNewPayroll({ ...newPayroll, payment_date: e.target.value })} className="h-9 text-[10px]" />
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Method</label>
                        <select className="w-full bg-theme-surface border border-theme-border rounded-xl px-3 h-9 text-theme-main font-black uppercase text-[10px] outline-none focus:border-brand transition-all" value={newPayroll.payment_method} onChange={e => setNewPayroll({ ...newPayroll, payment_method: e.target.value })}>
                          <option value="Cash">Cash</option>
                          <option value="Bank Transfer">Bank</option>
                          <option value="Cheque">Cheque</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Allowances" type="number" step="0.01" value={newPayroll.allowances} onChange={e => setNewPayroll({ ...newPayroll, allowances: parseFloat(e.target.value) || 0 })} className="h-9 text-[10px]" />
                      <Input label="Deductions" type="number" step="0.01" value={newPayroll.deductions} onChange={e => setNewPayroll({ ...newPayroll, deductions: parseFloat(e.target.value) || 0 })} className="h-9 text-[10px]" />
                    </div>

                    {newPayroll.staff_id && (
                      <div className="p-4 rounded-2xl bg-gradient-brand text-white shadow-xl relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
                        <div className="relative z-10 flex justify-between items-center">
                          <div>
                            <p className="text-[8px] font-black uppercase tracking-widest opacity-80 mb-0.5">Final Payout</p>
                            <h2 className="text-xl font-black tracking-tight drop-shadow-md">
                              {currency} {(parseFloat(staffList.find(s => s.staff_id === Number(newPayroll.staff_id))?.salary || 0) + newPayroll.allowances - newPayroll.deductions).toLocaleString()}
                            </h2>
                          </div>
                          <DollarSign size={24} className="opacity-20" />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="p-4 border-t border-theme-border bg-theme-surface/80 flex justify-end gap-3 sticky bottom-0">
                    <button onClick={() => setShowRunPayrollModal(false)} className="px-4 h-9 text-[10px] font-bold text-theme-light hover:text-theme-main transition-all">Cancel</button>
                    <Button className="px-8 h-9 bg-emerald-500 border-none text-[10px] font-bold shadow-lg shadow-emerald-500/20" onClick={handleRunPayroll}>Finalize Payment</Button>
                  </div>
                </motion.div>
              </div>
            )}

            {/* PAYSLIP VIEW MODAL */}
            {showPayrollDetails && payslipDetails && (
              <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="glass-panel-premium w-full max-w-sm rounded-2xl shadow-2xl border border-theme-border p-0 overflow-hidden">
                  <div className="p-4 border-b border-theme-border bg-theme-surface/80 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center shadow-inner"><FileText size={16} /></div>
                      <h2 className="text-sm font-black text-theme-main uppercase tracking-tighter">Payslip</h2>
                    </div>
                    <button onClick={() => setShowPayrollDetails(false)} className="w-8 h-8 rounded-lg bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light hover:text-red-500 transition-all"><X size={14} /></button>
                  </div>

                  <div className="p-4 space-y-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-[7px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-50">Staff Info</p>
                        <p className="text-sm font-black text-theme-main uppercase tracking-tight">{payslipDetails.first_name} {payslipDetails.last_name}</p>
                        <p className="text-[8px] font-black text-brand uppercase tracking-widest">{payslipDetails.staff_code}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[7px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-50">Period</p>
                        <p className="text-[9px] font-black text-theme-main uppercase">
                          {new Date(payslipDetails.pay_period_start).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} - {new Date(payslipDetails.pay_period_end).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3 pt-4 border-t border-theme-border">
                      <div className="flex justify-between items-center">
                        <span className="text-[8px] font-black text-theme-light uppercase tracking-widest opacity-60">Base Pay</span>
                        <span className="text-[10px] font-black text-theme-main">{currency} {parseFloat(payslipDetails.basic_salary).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center text-emerald-500">
                        <span className="text-[8px] font-black uppercase tracking-widest">Allowances</span>
                        <span className="text-[10px] font-black">+ {currency} {parseFloat(payslipDetails.allowances).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center text-red-500">
                        <span className="text-[8px] font-black uppercase tracking-widest">Deductions</span>
                        <span className="text-[10px] font-black">- {currency} {parseFloat(payslipDetails.deductions).toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="mt-6 p-4 rounded-xl bg-gradient-brand text-white shadow-xl relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-2xl -mr-12 -mt-12"></div>
                      <p className="text-[7px] font-black uppercase tracking-widest opacity-80 mb-1 text-center">Net Salary</p>
                      <h2 className="text-3xl font-black tracking-tighter text-center">
                        {currency} {parseFloat(payslipDetails.net_salary).toLocaleString()}
                      </h2>
                      <div className="mt-3 flex justify-center items-center gap-2 opacity-40">
                        <div className="h-[1px] w-4 bg-white"></div>
                        <span className="text-[7px] font-black uppercase tracking-widest">Authorized</span>
                        <div className="h-[1px] w-4 bg-white"></div>
                      </div>
                    </div>

                    <button
                      onClick={() => setShowPayrollDetails(false)}
                      className="w-full py-2.5 bg-theme-hover border border-theme-border rounded-xl text-[9px] font-black uppercase tracking-widest text-theme-main transition-all hover:bg-theme-surface"
                    >
                      Close Document
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>,
        document.body
      )}
    </div>
  );
};

export default StaffPayrollManagement;