import React, { useState, useEffect, useCallback } from 'react';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useSettings } from "../context/SettingsContext";
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import {
  Plus, Edit2, Trash2, Calendar, DollarSign, Filter, X,
  User, CreditCard, ShoppingCart, Home, Settings, TrendingUp,
  ChevronLeft, ChevronRight, Check, Package, Zap, Wrench, PenTool,
  MoreHorizontal, Save, AlertCircle, Search, Camera, FileText,
  Image as ImageIcon, Download, Eye, ExternalLink, ChevronDown,
  ChevronRight as ChevronRightIcon,
  PieChart,
  Target,
  Activity,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { motion, AnimatePresence } from "framer-motion";
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import api from "../api/axios";

ChartJS.register(ArcElement, Tooltip, Legend);

// API Abstractions
const fetchExpenses = (params) => api.get(`/expenses`, { params });
const fetchExpenseSummary = (params) => api.get(`/expenses/summary`, { params });
const addExpense = (data) => api.post('/expenses', data);
const updateExpense = (id, data) => api.put(`/expenses/${id}`, data);
const deleteExpense = (id) => api.delete(`/expenses/${id}`);
const fetchCategories = () => api.get('/expenses/categories');
const addCategory = (data) => api.post('/expenses/categories', data);
const deleteCategory = (id) => api.delete(`/expenses/categories/${id}`);
const fetchTodayExpenses = () => api.get('/expenses/dashboard/today');
const fetchMonthlyExpenses = () => api.get('/expenses/dashboard/monthly');
const fetchSuppliers = () => api.get('/suppliers');

const ExpensesPage = () => {
  const { currency } = useSettings();
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({ summary_by_category: [], grand_total: 0, pending_total: 0 });
  const [todayStats, setTodayStats] = useState({ count: 0, total: 0, average: 0 });
  const [monthlyStats, setMonthlyStats] = useState({ month_total: 0, month_count: 0, month_average: 0 });
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1 });
  const [filters, setFilters] = useState({
    startDate: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    endDate: format(endOfMonth(new Date()), 'yyyy-MM-dd'),
    category_id: '',
    payment_method: '',
    status: ''
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [newCategoryData, setNewCategoryData] = useState({ name: '', parent_id: '', icon: 'Package', color: 'blue' });
  const [formData, setFormData] = useState({
    category_id: '', amount: '', description: '',
    expense_date: format(new Date(), 'yyyy-MM-dd'),
    payment_method: 'CASH', status: 'PAID',
    reference_no: '', attachment: null
  });
  const [attachmentPreview, setAttachmentPreview] = useState(null);

  // Group categories for dropdowns/pickers
  const organizedCategories = React.useMemo(() => {
    const parents = categories.filter(c => !c.parent_id);
    return parents.map(p => ({
      ...p,
      subs: categories.filter(c => c.parent_id === p.id)
    }));
  }, [categories]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { ...filters, page: pagination.currentPage, limit: 10 };
      const [expRes, sumRes] = await Promise.all([fetchExpenses(params), fetchExpenseSummary(filters)]);
      setExpenses(expRes.data.data.expenses);
      setPagination(expRes.data.data.pagination);
      setSummary(sumRes.data.data);
    } catch (err) {
      toast.error("Failed to load expenses");
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.currentPage]);

  useEffect(() => {
    Promise.all([fetchCategories(), fetchSuppliers(), fetchTodayExpenses(), fetchMonthlyExpenses()])
      .then(([catRes, supRes, todayRes, monthlyRes]) => {
        setCategories(catRes.data.data.categories || []);
        setSuppliers(supRes.data.data.suppliers || []);
        setTodayStats(todayRes.data.data);
        setMonthlyStats(monthlyRes.data.data);
      });
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const validateStep = (step) => {
    const errors = { ...formErrors };
    let isValid = true;
    if (step === 1) {
      if (!formData.category_id) { errors.category_id = 'REQUIRED'; isValid = false; }
      if (!formData.amount || isNaN(formData.amount) || parseFloat(formData.amount) <= 0) { errors.amount = 'INVALID VAL'; isValid = false; }
    }
    if (step === 2) {
      if (!formData.expense_date) { errors.expense_date = 'REQUIRED'; isValid = false; }
    }
    setFormErrors(errors);
    return isValid;
  };

  const openModal = (expense = null) => {
    if (expense) {
      setEditingExpense(expense);
      setFormData({
        category_id: expense.category_id.toString(),
        amount: expense.amount,
        description: expense.description || '',
        expense_date: format(new Date(expense.expense_date), 'yyyy-MM-dd'),
        payment_method: expense.payment_method,
        status: expense.status,
        reference_no: expense.reference_no || '',
        attachment: null
      });
      setAttachmentPreview(expense.attachment_url ? `${API_BASE_URL}/${expense.attachment_url}` : null);
    } else {
      setEditingExpense(null);
      setFormData({
        category_id: '', amount: '', description: '',
        expense_date: format(new Date(), 'yyyy-MM-dd'),
        payment_method: 'CASH', status: 'PAID',
        reference_no: '', attachment: null
      });
      setAttachmentPreview(null);
    }
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Erase this record from history?')) return;
    try {
      await deleteExpense(id);
      toast.success('Record purged');
      loadData();
    } catch (err) {
      toast.error('Deletion failed');
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryData.name) return toast.error('Category name is required');
    try {
      await addCategory({
        name: newCategoryData.name,
        parent_id: newCategoryData.parent_id || null
      });
      toast.success('Category saved');
      setNewCategoryData({ name: '', parent_id: '', icon: 'Package', color: 'blue' });
      const res = await fetchCategories();
      setCategories(res.data.data.categories || []);
    } catch (err) {
      toast.error('Could not save category');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.category_id || !formData.amount) return toast.error('Category and Amount required');

    const data = new FormData();
    Object.keys(formData).forEach(key => {
      if (key === 'attachment' && formData[key]) data.append(key, formData[key]);
      else data.append(key, formData[key] || '');
    });

    try {
      setLoading(true);
      if (editingExpense) await updateExpense(editingExpense.expense_id, data);
      else await addExpense(data);
      toast.success('Expense saved successfully');
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Operation failed");
    } finally {
      setLoading(false);
    }
  };

  const chartData = {
    labels: summary.summary_by_category.map((i) => i.category),
    datasets: [{
      data: summary.summary_by_category.map((i) => parseFloat(i.total_amount)),
      backgroundColor: [
        'rgba(124, 58, 237, 0.8)', 'rgba(5, 150, 105, 0.8)',
        'rgba(245, 158, 11, 0.8)', 'rgba(239, 68, 68, 0.8)',
        'rgba(37, 99, 235, 0.8)', 'rgba(14, 165, 233, 0.8)',
      ],
      borderWidth: 0,
      hoverOffset: 15
    }],
  };

  const getCategoryIcon = (categoryName) => {
    const name = categoryName?.toLowerCase() || '';
    if (name.includes('rent')) return <Home size={20} />;
    if (name.includes('utility')) return <Zap size={20} />;
    if (name.includes('staff')) return <User size={20} />;
    return <Package size={20} />;
  };

  return (
    <div className="space-y-1 pb-1 animate-fade-in h-[calc(100vh-4rem)] flex flex-col overflow-hidden px-1">
      <ToastContainer theme="dark" position="top-right" />

      {/* Header Area */}
      <div className="flex flex-row justify-between items-center gap-2 bg-theme-surface/40 backdrop-blur-md p-1.5 rounded-xl border border-theme-border shadow-lg">
        <div>
          <p className="text-[8px] font-black text-theme-light uppercase tracking-widest opacity-60 px-1">Expense Terminal</p>
        </div>

        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setIsCategoryModalOpen(true)} className="px-3 h-8 shadow-sm border text-[9px] font-bold uppercase">
            <Settings size={12} className="mr-1" /> Categories
          </Button>
          <Button onClick={() => openModal()} className="px-4 h-8 bg-indigo-600 border-indigo-600 shadow-indigo-600/20 text-[9px] font-bold uppercase">
            <Plus size={12} className="mr-1" /> New Expense
          </Button>
        </div>
      </div>

      {/* KPI Dashboard */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <Card hover className="p-2 relative overflow-hidden group border border-theme-border/50">
          <p className="text-[7px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-50">Today</p>
          <h3 className="text-sm font-black text-theme-main tracking-tighter">{currency} {parseFloat(todayStats.total || 0).toLocaleString()}</h3>
        </Card>

        <Card hover className="p-2 relative overflow-hidden group border border-theme-border/50">
          <p className="text-[7px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-50">Monthly</p>
          <h3 className="text-sm font-black text-theme-main tracking-tighter">{currency} {parseFloat(monthlyStats.month_total || 0).toLocaleString()}</h3>
        </Card>

        <Card hover className="p-2 relative overflow-hidden group border-b-2 border-b-red-500/30">
          <p className="text-[7px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-50">Pending</p>
          <h3 className="text-sm font-black text-red-500 tracking-tighter">{currency} {parseFloat(summary.pending_total).toLocaleString()}</h3>
        </Card>

        <Card hover className="p-2 relative overflow-hidden group bg-gradient-brand text-white border-none">
          <p className="text-[7px] font-black uppercase tracking-widest mb-0.5 opacity-80">Range Total</p>
          <h3 className="text-sm font-black text-white tracking-tighter">{currency} {parseFloat(summary.grand_total).toLocaleString()}</h3>
        </Card>
      </div>

      {/* Strategic Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-4 p-4 flex flex-col items-center justify-center space-y-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl"></div>
          <div className="w-40 h-40 relative group">
            <Doughnut data={chartData} options={{ maintainAspectRatio: true, plugins: { legend: { display: false } }, cutout: '75%' }} />
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <PieChart size={24} className="text-indigo-500 mb-0.5 opacity-40" />
              <span className="text-[8px] font-black text-theme-light uppercase tracking-[0.2em]">Expenses</span>
            </div>
          </div>
          <div className="w-full space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar no-scrollbar">
            {summary.summary_by_category.map((cat, idx) => (
              <div key={idx} className="flex items-center justify-between p-2 rounded-xl bg-theme-hover/50 border border-theme-border group hover:border-indigo-500/30 transition-all">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: chartData.datasets[0].backgroundColor[idx % 6] }}></div>
                  <span className="text-[9px] font-black text-theme-main uppercase tracking-tight">{cat.category}</span>
                </div>
                <span className="text-[10px] font-black text-theme-main">{currency}{parseFloat(cat.total_amount).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-8 flex-1 flex flex-col min-h-0 p-0 overflow-hidden border border-theme-border shadow-2xl relative">
          <div className="p-1 px-2 border-b border-theme-border bg-theme-surface/40 flex flex-row justify-between items-center gap-2 sticky top-0 z-20 backdrop-blur-md">
            <div className="relative group flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-light group-focus-within:text-indigo-500 transition-colors" size={14} />
              <input
                type="text"
                placeholder="Search history..."
                className="w-full h-8 pl-9 pr-3 bg-theme-hover border border-theme-border rounded-lg text-[10px] font-bold uppercase tracking-tight outline-none focus:border-indigo-500 transition-all shadow-inner"
              />
            </div>
            <div className="flex gap-1">
              <Button variant="secondary" onClick={() => setFiltersVisible(!filtersVisible)} className={`h-8 px-3 border ${filtersVisible ? 'border-indigo-500 bg-indigo-500/5' : ''} text-[9px] font-bold uppercase`}>
                <Filter size={12} /> Filters
              </Button>
            </div>
          </div>

          <AnimatePresence>
            {filtersVisible && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="p-4 bg-theme-hover/20 border-b border-theme-border grid grid-cols-1 md:grid-cols-4 gap-4 overflow-hidden">
                <Input label="Start Date" type="date" name="startDate" value={filters.startDate} onChange={e => setFilters({ ...filters, startDate: e.target.value })} className="h-10 text-[10px]" />
                <Input label="End Date" type="date" name="endDate" value={filters.endDate} onChange={e => setFilters({ ...filters, endDate: e.target.value })} className="h-10 text-[10px]" />
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-theme-light uppercase tracking-widest px-1 opacity-60">Category</label>
                  <select className="w-full h-10 bg-theme-surface border border-theme-border rounded-xl px-2 text-[10px] font-black uppercase" value={filters.category_id} onChange={e => setFilters({ ...filters, category_id: e.target.value })}>
                    <option value="">All Categories</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-theme-light uppercase tracking-widest px-1 opacity-60">Status</label>
                  <select className="w-full h-10 bg-theme-surface border border-theme-border rounded-xl px-2 text-[10px] font-black uppercase" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}>
                    <option value="">All Status</option>
                    <option value="PAID">Paid</option>
                    <option value="PENDING">Pending</option>
                  </select>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex-1 overflow-auto custom-scrollbar relative">
            <table className="w-full text-left border-collapse table-fixed">
              <thead className="bg-theme-hover/80 sticky top-0 z-10 backdrop-blur-md">
                <tr className="text-[9px] font-black uppercase tracking-widest text-theme-light border-b border-theme-border">
                  <th className="p-1 pl-3 w-[120px]">Timestamp</th>
                  <th className="p-1 w-[150px]">Classification</th>
                  <th className="p-1">Reference</th>
                  <th className="p-1 text-right w-[120px]">Value</th>
                  <th className="p-1 text-center w-[100px]">Registry</th>
                  <th className="p-1 text-right pr-3 w-[100px]">Execution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-theme-border/30 text-[10px]">
                {expenses.map((e) => (
                  <tr key={e.expense_id} className="hover:bg-theme-hover/50 transition-all group border-b border-theme-border/10">
                    <td className="p-1 pl-3">
                      <div className="flex flex-col leading-tight">
                        <span className="text-theme-main font-bold uppercase tracking-tighter truncate">{format(new Date(e.expense_date), 'MMM dd, yyyy')}</span>
                      </div>
                    </td>
                    <td className="p-1">
                      <span className="text-[8px] font-bold text-theme-light uppercase tracking-widest bg-theme-hover/50 px-2 py-0.5 rounded border border-theme-border/50 truncate inline-block max-w-full">
                        {e.category_name}
                      </span>
                    </td>
                    <td className="p-1">
                      <p className="font-mono text-[9px] font-bold text-theme-light opacity-50 truncate">#{e.reference_no || 'NONE'}</p>
                    </td>
                    <td className="p-1 text-right font-black text-theme-main tracking-tighter">
                      {currency} {parseFloat(e.amount).toLocaleString()}
                    </td>
                    <td className="p-1 text-center">
                      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest border ${e.status === 'PAID' ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400' : 'bg-red-500/5 border-red-500/20 text-red-400'}`}>
                        {e.status}
                      </span>
                    </td>
                    <td className="p-1 text-right pr-3">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openModal(e)} className="p-1 rounded-md bg-theme-hover text-theme-light hover:bg-indigo-600 hover:text-white transition-all border border-theme-border"><Edit2 size={10} /></button>
                        <button onClick={() => handleDelete(e.expense_id)} className="p-1 rounded-md bg-theme-hover text-red-500/50 hover:bg-red-500 hover:text-white transition-all border border-theme-border"><Trash2 size={10} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex-none p-1.5 border-t border-theme-border bg-theme-surface/60 flex flex-row items-center justify-between gap-2">
            <span className="text-[9px] font-bold text-theme-main uppercase tracking-widest">{pagination.currentPage}/{pagination.totalPages}</span>
            <div className="flex gap-1">
              <button disabled={pagination.currentPage === 1} onClick={() => setPagination({ ...pagination, currentPage: pagination.currentPage - 1 })} className="p-1 rounded-lg bg-theme-hover text-theme-light hover:text-indigo-500 disabled:opacity-20 transition-all border border-theme-border"><ChevronLeft size={12} /></button>
              <button disabled={pagination.currentPage >= pagination.totalPages} onClick={() => setPagination({ ...pagination, currentPage: pagination.currentPage + 1 })} className="p-1 rounded-lg bg-theme-hover text-theme-light hover:text-indigo-500 disabled:opacity-20 transition-all border border-theme-border"><ChevronRight size={12} /></button>
            </div>
          </div>
        </Card>
      </div>

      {/* MODALS */}
      <AnimatePresence>
        {/* Disbursement Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="glass-panel-premium w-full max-w-xl rounded-2xl shadow-2xl border border-theme-border p-0 overflow-hidden relative max-h-[95vh] flex flex-col">
              <div className="p-4 border-b border-theme-border bg-theme-surface/80 flex justify-between items-center sticky top-0 z-10 backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center shadow-inner"><Plus size={20} /></div>
                  <div>
                    <h2 className="text-base font-black text-theme-main uppercase tracking-tighter">{editingExpense ? 'Edit Expense' : 'New Expense'}</h2>
                    <p className="text-[8px] font-bold text-theme-light uppercase tracking-widest opacity-60">Fill details below</p>
                  </div>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 rounded-lg bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light hover:text-red-500 transition-all"><X size={16} /></button>
              </div>

              <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto no-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Category Selection */}
                  <div className="space-y-1.5 overflow-hidden flex flex-col">
                    <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Pick Category</label>
                    <div className="flex-1 max-h-48 overflow-y-auto custom-scrollbar p-1 bg-theme-hover/20 rounded-xl border border-theme-border/50 divide-y divide-theme-border/20">
                      {organizedCategories.map(parent => (
                        <div key={parent.id} className="py-2 first:pt-1 last:pb-1">
                          <p className="text-[8px] font-black text-indigo-500 uppercase tracking-widest mb-1 px-2">{parent.name}</p>
                          <div className="grid grid-cols-2 gap-1 px-1">
                            {parent.subs.length > 0 ? parent.subs.map(sub => (
                              <button key={sub.id} type="button" onClick={() => setFormData({ ...formData, category_id: sub.id.toString() })} className={`p-1.5 rounded-md border transition-all font-bold text-[8px] uppercase tracking-tighter text-center ${formData.category_id === sub.id.toString() ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-theme-border bg-theme-hover/60 text-theme-light hover:border-indigo-500/30'}`}>
                                {sub.name}
                              </button>
                            )) : (
                              <button type="button" onClick={() => setFormData({ ...formData, category_id: parent.id.toString() })} className={`col-span-2 p-1.5 rounded-md border transition-all font-bold text-[8px] uppercase tracking-tighter text-center ${formData.category_id === parent.id.toString() ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-theme-border bg-theme-hover/60 text-theme-light'}`}>
                                Main: {parent.name}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Standard Fields */}
                  <div className="space-y-3">
                    <Input label={`Amount (${currency})`} type="number" step="0.01" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} className="h-9 text-[10px]" />
                    <Input label="Date" type="date" value={formData.expense_date} onChange={e => setFormData({ ...formData, expense_date: e.target.value })} className="h-9 text-[10px]" />
                    <Input label="Receipt/Ref No" value={formData.reference_no} onChange={e => setFormData({ ...formData, reference_no: e.target.value })} placeholder="Optional" className="h-9 text-[10px]" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Payment Mode</label>
                      <div className="flex gap-1.5">
                        {['CASH', 'BANK', 'CARD'].map(m => (
                          <button key={m} type="button" onClick={() => setFormData({ ...formData, payment_method: m })} className={`flex-1 h-8 rounded-lg border font-black text-[9px] uppercase transition-all ${formData.payment_method === m ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-theme-border bg-theme-hover text-theme-light'}`}>{m}</button>
                        ))}
                      </div>
                    </div>
                    <Input label="Notes" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="Log notes..." className="h-14 text-[10px]" />
                  </div>

                  {/* Attachment */}
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Bill Photo</label>
                    <div className="aspect-[2/1] rounded-xl bg-theme-hover border border-dashed border-theme-border flex items-center justify-center relative overflow-hidden group cursor-pointer">
                      {attachmentPreview ? (
                        <img src={attachmentPreview} className="w-full h-full object-cover" alt="" />
                      ) : (
                        <div className="flex flex-col items-center gap-1 opacity-30 group-hover:opacity-60 transition-opacity">
                          <Camera size={16} />
                          <span className="text-[7px] font-black uppercase">Upload</span>
                        </div>
                      )}
                      <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={e => {
                        const file = e.target.files[0];
                        if (file) { setFormData({ ...formData, attachment: file }); setAttachmentPreview(URL.createObjectURL(file)); }
                      }} />
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-2 border-t border-theme-border">
                  <Button variant="ghost" className="px-4 h-9 text-[10px] font-bold" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                  <Button type="submit" className="px-8 h-9 bg-indigo-600 border-none text-[10px] font-bold shadow-lg shadow-indigo-600/20">Save Record</Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isCategoryModalOpen && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="glass-panel-premium w-full max-w-sm rounded-2xl shadow-2xl border border-theme-border p-0 overflow-hidden relative max-h-[85vh] flex flex-col">
              <div className="p-4 border-b border-theme-border bg-theme-surface/80 flex justify-between items-center sticky top-0 z-10 backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600/10 text-indigo-600 flex items-center justify-center shadow-inner"><Settings size={16} /></div>
                  <div>
                    <h2 className="text-sm font-black text-theme-main uppercase tracking-tighter">Categories</h2>
                    <p className="text-[8px] font-bold text-theme-light uppercase tracking-widest opacity-60">Manage your list</p>
                  </div>
                </div>
                <button onClick={() => setIsCategoryModalOpen(false)} className="w-8 h-8 rounded-lg bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light hover:text-red-500 transition-all"><X size={16} /></button>
              </div>

              <div className="p-4 flex-1 overflow-y-auto no-scrollbar space-y-4">
                {organizedCategories.map(parent => (
                  <div key={parent.id} className="space-y-1">
                    <div className="flex justify-between items-center bg-indigo-500/5 p-1.5 rounded-lg border border-indigo-500/10">
                      <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">{parent.name}</span>
                      <button onClick={() => { if (window.confirm('Delete this main category?')) deleteCategory(parent.id).then(() => fetchCategories().then(r => setCategories(r.data.data.categories))); }} className="p-1 text-red-400 hover:text-red-600 transition-colors"><Trash2 size={10} /></button>
                    </div>
                    <div className="pl-4 space-y-1">
                      {parent.subs.map(sub => (
                        <div key={sub.id} className="flex justify-between items-center p-2 rounded-xl bg-theme-hover border border-theme-border group hover:border-indigo-500/30 transition-all">
                          <span className="text-[10px] font-bold text-theme-main uppercase tracking-tight">{sub.name}</span>
                          <button onClick={() => { if (window.confirm('Delete sub-category?')) deleteCategory(sub.id).then(() => fetchCategories().then(r => setCategories(r.data.data.categories))); }} className="p-1 rounded bg-red-500/10 text-red-500 opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500 hover:text-white"><Trash2 size={10} /></button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 border-t border-theme-border bg-theme-surface/80 space-y-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">New Category</label>
                  <Input value={newCategoryData.name} onChange={e => setNewCategoryData({ ...newCategoryData, name: e.target.value })} placeholder="Enter Name..." className="h-9 text-[10px]" />
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Parent (Optional)</label>
                  <select
                    className="w-full h-9 bg-theme-surface border border-theme-border rounded-xl px-3 text-[10px] font-black uppercase outline-none focus:border-indigo-500 transition-all"
                    value={newCategoryData.parent_id}
                    onChange={e => setNewCategoryData({ ...newCategoryData, parent_id: e.target.value })}
                  >
                    <option value="">-- No Parent (Main) --</option>
                    {organizedCategories.filter(p => !p.parent_id).map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <Button onClick={handleAddCategory} className="w-full h-9 bg-indigo-600 border-none text-[10px] font-bold shadow-lg shadow-indigo-600/20">Add Category</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ExpensesPage;
