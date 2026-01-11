import React, { useState, useEffect, useCallback } from "react";
import api from "../api/axios";
import { useSettings } from "../context/SettingsContext";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  Store,
  DollarSign,
  Plus,
  FileText,
  Edit2,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Paperclip,
  Save,
  Search,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatCurrency, formatQuantity } from "../utils/format";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

const PurchaseManagementSystem = () => {
  const { currency } = useSettings();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [suppliers, setSuppliers] = useState([]);
  const [supplierForm, setSupplierForm] = useState({
    supplier_name: '', contact_person: '', phone: '',
    email: '', address: '', description: ''
  });
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [purchases, setPurchases] = useState([]);
  const [purchaseForm, setPurchaseForm] = useState({
    supplier_id: '',
    purchase_date: new Date().toISOString().slice(0, 10),
    description: '',
    total_amount: 0,
    total_discount: 0,
    total_tax: 0,
    items: [{
      item_id: '', item_code: '', item_name: '', quantity: 1,
      unit: 'pcs', unit_price: 0, discount_percent: 0,
      tax_percent: 0, total_price: 0, description: ''
    }],
    invoice_image: null
  });
  const [editingPurchase, setEditingPurchase] = useState(null);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [loading, setLoading] = useState(false);
  const [availableItems, setAvailableItems] = useState([]);
  const [expandedRow, setExpandedRow] = useState(null);
  const [purchaseItemsCache, setPurchaseItemsCache] = useState({});
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [supRes, purRes, itemsRes] = await Promise.all([
        api.get("/suppliers"),
        api.get("/purchases"),
        api.get("/items")
      ]);
      setSuppliers(supRes.data.data || []);
      setPurchases(purRes.data.data || []);
      setAvailableItems(itemsRes.data.data || []);
    } catch (err) {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleSupplierSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      if (editingSupplier) {
        await api.put(`/suppliers/${editingSupplier.supplier_id}`, supplierForm);
        toast.success('Supplier profile updated');
      } else {
        await api.post(`/suppliers`, supplierForm);
        toast.success('New supplier registered');
      }
      fetchData();
      setActiveTab('suppliers');
      setEditingSupplier(null);
      setSupplierForm({ supplier_name: '', contact_person: '', phone: '', email: '', address: '', description: '' });
    } catch (err) {
      toast.error("Operation failed");
    } finally {
      setLoading(false);
    }
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...purchaseForm.items];
    newItems[index][field] = value;

    const qty = parseFloat(newItems[index].quantity || 0);
    const price = parseFloat(newItems[index].unit_price || 0);
    const discount = parseFloat(newItems[index].discount_percent || 0);
    const tax = parseFloat(newItems[index].tax_percent || 0);

    const discountedPrice = price - (price * discount / 100);
    const taxedPrice = discountedPrice + (discountedPrice * tax / 100);
    newItems[index].total_price = (taxedPrice * qty).toFixed(2);

    setPurchaseForm(prev => ({ ...prev, items: newItems }));
    calculatePurchaseTotals(newItems);
  };

  const calculatePurchaseTotals = (itemsList) => {
    let total_amount = 0, total_discount = 0, total_tax = 0;
    itemsList.forEach(item => {
      const qty = parseFloat(item.quantity || 0);
      const price = parseFloat(item.unit_price || 0);
      const discount = parseFloat(item.discount_percent || 0);
      const tax = parseFloat(item.tax_percent || 0);
      const lineDiscount = price * discount / 100 * qty;
      const lineTax = ((price - lineDiscount / qty) * tax / 100) * qty;
      const lineTotal = (price * qty) - lineDiscount + lineTax;
      total_amount += lineTotal;
      total_discount += lineDiscount;
      total_tax += lineTax;
    });
    setPurchaseForm(prev => ({
      ...prev,
      total_amount: total_amount.toFixed(2),
      total_discount: total_discount.toFixed(2),
      total_tax: total_tax.toFixed(2)
    }));
  };

  const handlePurchaseSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('supplier_id', purchaseForm.supplier_id);
      formData.append('purchase_date', purchaseForm.purchase_date);
      formData.append('description', purchaseForm.description || '');
      formData.append('total_amount', purchaseForm.total_amount);
      formData.append('total_tax', purchaseForm.total_tax);
      formData.append('total_discount', purchaseForm.total_discount);
      formData.append('items', JSON.stringify(purchaseForm.items));
      if (purchaseForm.invoice_image instanceof File) {
        formData.append('invoice_image', purchaseForm.invoice_image);
      }

      if (editingPurchase) {
        await api.put(`/purchases/${editingPurchase.purchase_id}`, purchaseForm);
        toast.success('Purchase order updated');
      } else {
        await api.post(`/purchases`, formData);
        toast.success('New purchase created');
      }
      fetchData();
      setActiveTab('purchases');
      setEditingPurchase(null);
      setPurchaseForm({
        supplier_id: '',
        purchase_date: new Date().toISOString().slice(0, 10),
        description: '',
        total_amount: 0,
        total_discount: 0,
        total_tax: 0,
        items: [{ item_id: '', item_code: '', item_name: '', quantity: 1, unit: 'pcs', unit_price: 0, discount_percent: 0, tax_percent: 0, total_price: 0, description: '' }],
        invoice_image: null
      });
    } catch (err) {
      toast.error("Operation process error");
    } finally {
      setLoading(false);
    }
  };

  const toggleRow = async (purchaseId) => {
    if (expandedRow === purchaseId) { setExpandedRow(null); return; }
    setExpandedRow(purchaseId);
    if (!purchaseItemsCache[purchaseId]) {
      try {
        const res = await api.get(`/purchases/${purchaseId}`);
        setPurchaseItemsCache(prev => ({ ...prev, [purchaseId]: res.data.data.items || [] }));
      } catch (err) { console.error(err); }
    }
  };

  const stats = {
    totalSuppliers: suppliers.length,
    totalPurchases: purchases.length,
    totalInvestment: purchases.reduce((sum, p) => sum + parseFloat(p.total_amount || 0), 0),
    todayInvestment: purchases.filter(p => new Date(p.purchase_date).toDateString() === new Date().toDateString()).reduce((sum, p) => sum + parseFloat(p.total_amount || 0), 0),
    recentPurchases: purchases.slice(0, 5)
  };

  return (
    <div className="space-y-4 pb-4 animate-fade-in h-[calc(100vh-6rem)] overflow-y-auto px-1 custom-scrollbar">
      <ToastContainer theme="dark" position="top-right" />

      {/* Header / Nav Area */}
      <div className="flex flex-col xl:flex-row justify-between items-center gap-4 bg-theme-surface/40 backdrop-blur-md p-4 rounded-[2rem] border border-theme-border shadow-xl">
        <div>
          <p className="text-[9px] font-black text-theme-light uppercase tracking-[0.2em] opacity-60">Manage Purchases & Suppliers</p>
        </div>

        <div className="flex gap-1.5 bg-theme-hover p-1.5 rounded-xl border border-theme-border shadow-inner overflow-x-auto no-scrollbar max-w-full">
          {[
            { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
            { id: 'suppliers', label: 'Suppliers', icon: Users },
            { id: 'purchases', label: 'History', icon: FileText },
            { id: 'purchase-form', label: 'New Purchase', icon: Plus },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg transition-all font-black text-[9px] uppercase tracking-widest whitespace-nowrap ${activeTab === tab.id
                ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/20 scale-105 z-10'
                : 'text-theme-light hover:text-theme-main hover:bg-theme-surface'
                }`}
            >
              <tab.icon size={12} /> {tab.label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
        >
          {activeTab === 'dashboard' && (
            <div className="space-y-4">
              {/* KPI Board */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card hover className="p-4 relative overflow-hidden group">
                  <p className="text-[9px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-60">Total Suppliers</p>
                  <h3 className="text-2xl font-black text-theme-main tracking-tighter">{stats.totalSuppliers}</h3>
                  <div className="mt-2 flex items-center gap-1.5 text-[8px] font-black text-blue-500 uppercase tracking-widest bg-blue-500/5 px-2 py-0.5 rounded-lg w-fit">
                    <Briefcase size={10} /> Active Suppliers
                  </div>
                  <Store size={60} className="absolute -bottom-4 -right-4 opacity-5 group-hover:opacity-10 transition-opacity" />
                </Card>

                <Card hover className="p-4 relative overflow-hidden group">
                  <p className="text-[9px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-60">Total Purchases</p>
                  <h3 className="text-2xl font-black text-theme-main tracking-tighter">{stats.totalPurchases}</h3>
                  <div className="mt-2 flex items-center gap-1.5 text-[8px] font-black text-emerald-500 uppercase tracking-widest bg-emerald-500/5 px-2 py-0.5 rounded-lg w-fit">
                    <Zap size={10} /> Fulfilled
                  </div>
                  <ShoppingCart size={60} className="absolute -bottom-4 -right-4 opacity-5 group-hover:opacity-10 transition-opacity" />
                </Card>

                <Card hover className="p-4 relative overflow-hidden group bg-gradient-brand text-white">
                  <p className="text-[9px] font-black uppercase tracking-widest mb-0.5 opacity-80">Total Value</p>
                  <h3 className="text-2xl font-black text-white tracking-tighter">{currency} {stats.totalInvestment.toLocaleString()}</h3>
                  <div className="mt-2 font-black text-[8px] uppercase tracking-widest bg-white/20 px-2 py-0.5 rounded-full w-fit">Total Spent</div>
                  <DollarSign size={60} className="absolute -bottom-4 -right-4 opacity-10" />
                </Card>

                <Card hover className="p-4 relative overflow-hidden group border-b-4 border-b-violet-500/30">
                  <p className="text-[9px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-60">Today's Purchases</p>
                  <h3 className="text-2xl font-black text-violet-500 tracking-tighter">{currency} {stats.todayInvestment.toLocaleString()}</h3>
                  <div className="mt-2 font-black text-[8px] uppercase tracking-widest opacity-60">Total Daily Transacted</div>
                  <Calendar size={60} className="absolute -bottom-4 -right-4 opacity-5" />
                </Card>
              </div>

              {/* Recent Pipeline */}
              <Card className="p-0 overflow-hidden border border-theme-border shadow-2xl">
                <div className="p-4 border-b border-theme-border bg-theme-surface/40 flex justify-between items-center">
                  <h3 className="text-[10px] font-black text-theme-main uppercase tracking-[0.2em]">Recent Purchases</h3>
                  <Button variant="ghost" size="sm" onClick={() => setActiveTab('purchases')} className="text-[9px] font-black">VIEW ALL</Button>
                </div>
                <div className="responsive-table-container">
                  <table className="w-full text-left">
                    <thead className="bg-theme-hover text-theme-light text-[9px] uppercase font-black tracking-widest">
                      <tr>
                        <th className="p-3">Reference</th>
                        <th className="p-3">Supplier</th>
                        <th className="p-3">Date</th>
                        <th className="p-3 text-right">Amount</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-theme-border/30 text-xs">
                      {stats.recentPurchases.map(p => (
                        <tr key={p.purchase_id} className="hover:bg-theme-hover transition-all group">
                          <td className="p-3 font-black text-theme-light text-[9px] uppercase tracking-widest">#PROC-{p.purchase_id.toString().padStart(5, '0')}</td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-lg bg-theme-hover flex items-center justify-center text-theme-light group-hover:bg-violet-500 group-hover:text-white transition-all"><Store size={12} /></div>
                              <span className="font-black text-theme-main uppercase tracking-tight">{p.supplier_name}</span>
                            </div>
                          </td>
                          <td className="p-3 font-bold text-theme-sub text-[10px] uppercase">{new Date(p.purchase_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                          <td className="p-3 text-right font-black text-theme-main text-base tracking-tighter">{currency} {parseFloat(p.total_amount).toLocaleString()}</td>
                          <td className="p-3 text-right">
                            <button onClick={() => { setActiveTab('purchase-form'); setEditingPurchase(p); }} className="p-2 rounded-xl bg-theme-hover text-theme-light hover:bg-violet-600 hover:text-white transition-all border border-theme-border"><Edit2 size={12} /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'suppliers' && (
            <Card className="p-0 overflow-hidden border border-theme-border shadow-2xl">
              <div className="p-4 border-b border-theme-border bg-theme-surface/40 flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                  <h2 className="text-lg font-black text-theme-main uppercase tracking-widest">Supplier List</h2>
                  <p className="text-[9px] font-black text-theme-light uppercase tracking-widest mt-0.5 opacity-60">Manage Suppliers</p>
                </div>
                <div className="flex items-center gap-2 w-full md:w-auto">
                  <div className="relative flex-1 md:w-48">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-light" size={14} />
                    <input type="text" placeholder="Search supplier..." className="w-full h-9 pl-9 pr-3 bg-theme-hover border border-theme-border rounded-xl text-[10px] font-black uppercase tracking-tight outline-none focus:border-violet-500 transition-all" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                  </div>
                  <Button onClick={() => { setEditingSupplier(null); setActiveTab('supplier-form'); }} className="h-9 px-4 bg-violet-600 border-violet-600 shadow-violet-600/20 text-[10px]">
                    <Plus size={14} /> Add Supplier
                  </Button>
                </div>
              </div>
              <div className="responsive-table-container">
                <table className="w-full text-left">
                  <thead className="bg-theme-hover text-theme-light text-[9px] uppercase font-black tracking-[0.2em]">
                    <tr>
                      <th className="p-3">Supplier</th>
                      <th className="p-3">Reference Person</th>
                      <th className="p-3">Contact Number</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-theme-border/30 text-xs">
                    {suppliers.filter(s => s.supplier_name.toLowerCase().includes(searchTerm.toLowerCase())).map(s => (
                      <tr key={s.supplier_id} className="hover:bg-theme-hover group transition-all">
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light group-hover:scale-110 transition-transform"><Store size={16} /></div>
                            <div>
                              <p className="font-black text-theme-main uppercase tracking-wide">{s.supplier_name}</p>
                              <p className="text-[9px] font-black text-theme-light uppercase tracking-widest opacity-60">{s.phone}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <p className="font-bold text-theme-main text-[11px] uppercase">{s.contact_person}</p>
                          <p className="text-[9px] font-black text-theme-light uppercase tracking-widest opacity-50">Authorized Name</p>
                        </td>
                        <td className="p-3">
                          <p className="font-black text-violet-600 text-[11px] uppercase tracking-widest">{s.phone}</p>
                          <p className="text-[9px] font-black text-theme-light lowercase italic opacity-60">{s.email}</p>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => setSelectedSupplier(s)} className="p-2 rounded-xl bg-theme-hover text-theme-light hover:bg-violet-600 hover:text-white transition-all shadow-sm border border-theme-border"><Eye size={14} /></button>
                            <button onClick={() => { setEditingSupplier(s); setSupplierForm(s); setActiveTab('supplier-form'); }} className="p-2 rounded-xl bg-theme-hover text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all shadow-sm border border-theme-border"><Edit2 size={14} /></button>
                            <button onClick={() => { if (window.confirm('Delete supplier?')) api.delete(`/suppliers/${s.supplier_id}`).then(fetchData); }} className="p-2 rounded-xl bg-theme-hover text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-sm border border-theme-border"><Trash2 size={14} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {activeTab === 'purchases' && (
            <Card className="p-0 overflow-hidden border border-theme-border shadow-2xl">
              <div className="p-4 border-b border-theme-border bg-theme-surface/40 flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                  <h2 className="text-lg font-black text-theme-main uppercase tracking-widest">Purchase History</h2>
                  <p className="text-[9px] font-black text-theme-light uppercase tracking-widest mt-0.5 opacity-60">All Purchase Records</p>
                </div>
                <Button onClick={() => { setEditingPurchase(null); setActiveTab('purchase-form'); }} className="h-9 px-6 bg-violet-600 border-violet-600 shadow-violet-600/20 text-[10px]">
                  <Plus size={14} /> New Purchase
                </Button>
              </div>
              <div className="responsive-table-container">
                <table className="w-full text-left">
                  <thead className="bg-theme-hover text-theme-light text-[9px] uppercase font-black tracking-[0.2em]">
                    <tr>
                      <th className="p-3 w-10 text-center select-none">#</th>
                      <th className="p-3">Reference No</th>
                      <th className="p-3">Supplier</th>
                      <th className="p-3">Date</th>
                      <th className="p-3 text-right">Total Amount</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-theme-border/30 text-xs">
                    {purchases.map(p => (
                      <React.Fragment key={p.purchase_id}>
                        <tr className={`hover:bg-theme-hover group transition-all ${expandedRow === p.purchase_id ? 'bg-theme-hover/50' : ''}`}>
                          <td className="p-3">
                            <button onClick={() => toggleRow(p.purchase_id)} className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${expandedRow === p.purchase_id ? 'bg-violet-600 text-white shadow-lg' : 'bg-theme-hover text-theme-light hover:bg-theme-surface'}`}>
                              {expandedRow === p.purchase_id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                            </button>
                          </td>
                          <td className="p-3 font-mono font-black text-[9px] text-theme-light uppercase tracking-widest">PROC-{p.purchase_id.toString().padStart(6, '0')}</td>
                          <td className="p-3 font-black text-theme-main uppercase tracking-tight">{p.supplier_name}</td>
                          <td className="p-3 font-bold text-theme-sub text-[10px] uppercase">{new Date(p.purchase_date).toLocaleDateString()}</td>
                          <td className="p-3 text-right font-black text-theme-main text-base tracking-tighter">{currency} {parseFloat(p.total_amount).toLocaleString()}</td>
                          <td className="p-3 text-right">
                            <div className="flex justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => setSelectedPurchase(p)} className="p-2 rounded-xl bg-theme-hover text-theme-light hover:bg-violet-600 hover:text-white transition-all border border-theme-border"><FileText size={12} /></button>
                              <button onClick={() => { setActiveTab('purchase-form'); setEditingPurchase(p); }} className="p-2 rounded-xl bg-theme-hover text-emerald-500 hover:bg-emerald-500 hover:text-white transition-all border border-theme-border"><Edit2 size={12} /></button>
                              <button onClick={() => { if (window.confirm('Delete purchase?')) api.delete(`/purchases/${p.purchase_id}`).then(fetchData); }} className="p-2 rounded-xl bg-theme-hover text-red-500 hover:bg-red-500 hover:text-white transition-all border border-theme-border"><Trash2 size={12} /></button>
                            </div>
                          </td>
                        </tr>
                        {/* Expanded Row Content */}
                        <AnimatePresence>
                          {expandedRow === p.purchase_id && (
                            <motion.tr initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="bg-theme-hover/20">
                              <td colSpan="6" className="p-0">
                                <div className="p-4 pl-16 animate-fade-in">
                                  <div className="flex items-center gap-3 mb-3">
                                    <div className="h-[1px] flex-1 bg-theme-border"></div>
                                    <span className="text-[8px] font-black text-theme-light uppercase tracking-[0.4em]">Item Details</span>
                                    <div className="h-[1px] flex-1 bg-theme-border"></div>
                                  </div>
                                  {!purchaseItemsCache[p.purchase_id] ? (
                                    <div className="flex items-center justify-center p-6"><Zap size={20} className="text-violet-500 animate-pulse" /></div>
                                  ) : (
                                    <div className="overflow-hidden border border-theme-border rounded-[1.5rem] bg-theme-surface shadow-2xl">
                                      <table className="w-full text-xs text-left">
                                        <thead className="bg-theme-hover text-theme-light text-[8px] font-black uppercase tracking-widest">
                                          <tr><th className="p-3 pl-6">ITEM</th><th className="p-3">CODE</th><th className="p-3 text-center">QTY</th><th className="p-3 text-right">PRICE</th><th className="p-3 text-right pr-6">TOTAL</th></tr>
                                        </thead>
                                        <tbody className="divide-y divide-theme-border/30">
                                          {purchaseItemsCache[p.purchase_id].map((item, idx) => (
                                            <tr key={idx} className="hover:bg-theme-hover/30">
                                              <td className="p-3 pl-6 font-black text-theme-main uppercase tracking-tight">{item.item_name}</td>
                                              <td className="p-3 font-mono font-bold text-theme-light uppercase opacity-60 text-[9px]">{item.item_code}</td>
                                              <td className="p-3 text-center"><span className="px-2 py-0.5 bg-theme-hover rounded-lg font-black text-theme-main text-[10px]">{item.quantity}</span></td>
                                              <td className="p-3 text-right font-bold text-theme-sub">{currency} {parseFloat(item.unit_price).toLocaleString()}</td>
                                              <td className="p-3 text-right pr-6 font-black text-theme-main">{currency} {parseFloat(item.total_price).toLocaleString()}</td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </motion.tr>
                          )}
                        </AnimatePresence>
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {activeTab === 'purchase-form' && (
            <Card className="max-w-6xl mx-auto p-0 border border-theme-border shadow-2xl rounded-[2rem] overflow-hidden">
              <div className="p-6 border-b border-theme-border bg-theme-surface/80 flex justify-between items-center backdrop-blur-md sticky top-0 z-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-violet-600/10 text-violet-600 flex items-center justify-center shadow-inner"><Plus size={24} /></div>
                  <div>
                    <h2 className="text-xl font-black text-theme-main uppercase tracking-tighter">{editingPurchase ? 'Edit Purchase' : 'New Purchase Order'}</h2>
                    <p className="text-[9px] font-black text-theme-light uppercase tracking-[0.3em] mt-0.5 opacity-60">Purchase Details</p>
                  </div>
                </div>
                <button onClick={() => setActiveTab('purchases')} className="w-10 h-10 rounded-xl bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light hover:text-red-500 transition-all"><X size={18} /></button>
              </div>

              <form onSubmit={handlePurchaseSubmit} className="p-6 space-y-6">
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                  <div className="xl:col-span-4 space-y-4">
                    <div className="p-4 rounded-[1.5rem] bg-theme-hover/50 border border-theme-border space-y-4">
                      <div className="space-y-2">
                        <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Select Supplier</label>
                        <select
                          className="w-full h-10 bg-theme-surface border border-theme-border rounded-xl px-3 text-theme-main font-black uppercase text-[10px] focus:border-violet-500 transition-all appearance-none outline-none shadow-inner"
                          value={purchaseForm.supplier_id}
                          onChange={e => setPurchaseForm({ ...purchaseForm, supplier_id: e.target.value })}
                          required
                        >
                          <option value="">SELECT SUPPLIER</option>
                          {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id} className="bg-theme-surface">{s.supplier_name}</option>)}
                        </select>
                      </div>
                      <Input label="Date" type="date" value={purchaseForm.purchase_date} onChange={e => setPurchaseForm({ ...purchaseForm, purchase_date: e.target.value })} />

                      <div className="pt-2">
                        <p className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 mb-2 opacity-60">Invoice Image</p>
                        <div className="aspect-video rounded-[1.5rem] bg-theme-surface border-2 border-dashed border-theme-border flex items-center justify-center relative group overflow-hidden shadow-inner">
                          {purchaseForm.invoice_image ? (
                            <img src={purchaseForm.invoice_image instanceof File ? URL.createObjectURL(purchaseForm.invoice_image) : getImageUrl(purchaseForm.invoice_image)} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                          ) : (
                            <div className="flex flex-col items-center gap-2 opacity-20 group-hover:opacity-40 transition-opacity">
                              <Paperclip size={24} />
                              <span className="text-[8px] font-black uppercase tracking-widest">Attach Invoice</span>
                            </div>
                          )}
                          <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={e => e.target.files[0] && setPurchaseForm({ ...purchaseForm, invoice_image: e.target.files[0] })} />
                        </div>
                      </div>
                    </div>

                    <div className="p-6 rounded-[1.5rem] bg-violet-600 text-white shadow-2xl relative overflow-hidden group">
                      <p className="text-[9px] font-black uppercase tracking-[0.3em] opacity-80 mb-1">Total Amount</p>
                      <h3 className="text-3xl font-black tracking-tighter drop-shadow-lg">{currency} {parseFloat(purchaseForm.total_amount).toLocaleString()}</h3>
                      <div className="h-[1px] bg-white/20 w-full my-4"></div>
                      <div className="space-y-1 opacity-80">
                        <p className="text-[10px] font-black uppercase tracking-widest">Final Net Total</p>
                        <p className="text-[8px] font-bold opacity-60 uppercase">Inclusive of all processed items</p>
                      </div>
                      <Zap size={80} className="absolute -bottom-6 -right-6 opacity-10 group-hover:scale-110 transition-transform duration-1000" />
                    </div>
                  </div>

                  <div className="xl:col-span-8 space-y-6">
                    <div className="flex justify-between items-center px-2">
                      <h3 className="text-[10px] font-black text-theme-main uppercase tracking-[0.3em] flex items-center gap-2"><span className="w-6 h-[1px] bg-violet-500/40"></span> Items</h3>
                      <Button type="button" variant="ghost" size="sm" onClick={() => setPurchaseForm(prev => ({ ...prev, items: [...prev.items, { item_id: '', item_code: '', item_name: '', quantity: 1, unit: 'pcs', unit_price: 0, discount_percent: 0, tax_percent: 0, total_price: 0, description: '' }] }))} className="text-[9px] border px-3 h-8">Add Item</Button>
                    </div>

                    <div className="overflow-hidden border border-theme-border rounded-[1.5rem] bg-theme-hover/30 shadow-inner">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-theme-hover text-theme-light text-[8px] font-black uppercase tracking-widest">
                          <tr>
                            <th className="p-3 pl-6">Item Name</th>
                            <th className="p-3 text-center">Qty</th>
                            <th className="p-3 text-right">Price</th>
                            <th className="p-3 text-right w-20">Disc %</th>
                            <th className="p-3 text-right pr-6">Total</th>
                            <th className="p-3 w-10"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-theme-border/50">
                          {purchaseForm.items.map((item, index) => (
                            <tr key={index} className="hover:bg-theme-surface/50 group transition-all">
                              <td className="p-3 pl-6">
                                <select
                                  className="w-full bg-transparent border-b border-theme-border focus:border-violet-500 outline-none text-[10px] font-black text-theme-main uppercase py-1"
                                  value={item.item_id}
                                  onChange={e => {
                                    const i = availableItems.find(x => x.id == e.target.value);
                                    if (i) handleItemChange(index, 'item_id', i.id);
                                    if (i) handleItemChange(index, 'item_name', i.item_name);
                                    if (i) handleItemChange(index, 'item_code', i.item_code);
                                    if (i) handleItemChange(index, 'unit_price', i.cost_price || 0);
                                  }}
                                >
                                  <option value="">SELECT ASSET</option>
                                  {availableItems.map(x => <option key={x.id} value={x.id} className="bg-theme-surface">{x.item_name}</option>)}
                                </select>
                              </td>
                              <td className="p-3 text-center">
                                <input type="number" className="w-14 bg-theme-hover border border-theme-border rounded-lg p-1.5 text-center font-black text-[10px] text-theme-main" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', e.target.value)} />
                              </td>
                              <td className="p-3 text-right">
                                <input type="number" className="w-20 bg-transparent border-b border-theme-border text-right font-bold text-[10px] text-theme-sub outline-none focus:border-violet-500" value={item.unit_price} onChange={e => handleItemChange(index, 'unit_price', e.target.value)} />
                              </td>
                              <td className="p-3 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <span className="text-[9px] opacity-20">-%</span>
                                  <input type="number" className="w-8 bg-transparent text-right font-bold text-[10px] text-theme-light outline-none" value={item.discount_percent} onChange={e => handleItemChange(index, 'discount_percent', e.target.value)} />
                                </div>
                              </td>
                              <td className="p-3 text-right pr-6 font-black text-theme-main text-xs tracking-tighter">
                                {currency} {parseFloat(item.total_price).toLocaleString()}
                              </td>
                              <td className="p-3">
                                <button type="button" onClick={() => setPurchaseForm(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }))} className="text-theme-light hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"><X size={14} /></button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <Input label="Note / Description" value={purchaseForm.description} onChange={e => setPurchaseForm({ ...purchaseForm, description: e.target.value })} placeholder="Enter note..." />

                    <div className="pt-6 flex justify-end gap-4 border-t border-theme-border">
                      <Button variant="ghost" size="lg" onClick={() => setActiveTab('purchases')} className="px-6 h-10 text-[10px]">Back</Button>
                      <Button type="submit" size="lg" className="px-8 h-10 bg-violet-600 border-violet-600 shadow-violet-600/20 text-[10px]">Save Purchase</Button>
                    </div>
                  </div>
                </div>
              </form>
            </Card>
          )}

          {activeTab === 'supplier-form' && (
            <Card className="max-w-3xl mx-auto p-0 border border-theme-border shadow-2xl rounded-[2rem] overflow-hidden">
              <div className="p-6 border-b border-theme-border bg-theme-surface/80 flex justify-between items-center backdrop-blur-md">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-violet-600/10 text-violet-600 flex items-center justify-center shadow-inner"><Users size={24} /></div>
                  <div>
                    <h2 className="text-xl font-black text-theme-main uppercase tracking-tighter">{editingSupplier ? 'Edit Supplier' : 'Add New Supplier'}</h2>
                    <p className="text-[9px] font-black text-theme-light uppercase tracking-[0.3em] mt-0.5 opacity-60">Supplier Details</p>
                  </div>
                </div>
                <button onClick={() => setActiveTab('suppliers')} className="w-10 h-10 rounded-xl bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light hover:text-red-500 transition-all"><X size={18} /></button>
              </div>
              <form onSubmit={handleSupplierSubmit} className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input label="Supplier Name" value={supplierForm.supplier_name} onChange={e => setSupplierForm({ ...supplierForm, supplier_name: e.target.value })} placeholder="Global Resource Corp" required />
                  <Input label="Contact Person" value={supplierForm.contact_person} onChange={e => setSupplierForm({ ...supplierForm, contact_person: e.target.value })} placeholder="Agent 001" required />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input label="Phone" value={supplierForm.phone} onChange={e => setSupplierForm({ ...supplierForm, phone: e.target.value })} placeholder="+X XXX XXX XXXX" required />
                  <Input label="Email" type="email" value={supplierForm.email} onChange={e => setSupplierForm({ ...supplierForm, email: e.target.value })} placeholder="liaison@entity.net" required />
                </div>
                <Input label="Address" value={supplierForm.address} onChange={e => setSupplierForm({ ...supplierForm, address: e.target.value })} placeholder="Warehouse Address" />
                <Input label="Description" value={supplierForm.description} onChange={e => setSupplierForm({ ...supplierForm, description: e.target.value })} placeholder="Describe the supplier..." />

                <div className="pt-6 flex justify-end gap-4 border-t border-theme-border">
                  <Button variant="ghost" size="lg" onClick={() => setActiveTab('suppliers')} className="px-6 h-10 text-[10px]">Cancel</Button>
                  <Button type="submit" size="lg" className="px-8 h-10 bg-violet-600 border-violet-600 shadow-violet-600/20 text-[10px]">Save Supplier</Button>
                </div>
              </form>
            </Card>
          )}
        </motion.div>
      </AnimatePresence>

      {/* MODALS SECTION */}
      <AnimatePresence>
        {selectedSupplier && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-2xl z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="glass-panel-premium w-full max-w-lg rounded-[2rem] shadow-2xl border border-theme-border p-0 overflow-hidden">
              <div className="p-6 border-b border-theme-border bg-theme-surface/80 flex justify-between items-center">
                <h3 className="text-xl font-black text-theme-main uppercase tracking-tighter">Supplier Details</h3>
                <button onClick={() => setSelectedSupplier(null)} className="w-10 h-10 rounded-xl bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light hover:text-red-500 transition-all"><X size={18} /></button>
              </div>
              <div className="p-6 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-[1.5rem] bg-violet-600/10 text-violet-600 flex items-center justify-center shadow-inner"><Store size={32} /></div>
                  <div>
                    <h4 className="text-xl font-black text-theme-main uppercase tracking-tighter leading-tight">{selectedSupplier.supplier_name}</h4>
                    <div className="flex gap-2 mt-1">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[8px] font-black uppercase tracking-widest border border-emerald-500/20 flex items-center gap-1"><Zap size={8} /> Active</span>
                      <span className="px-2 py-0.5 rounded-full bg-violet-600/10 text-violet-600 text-[8px] font-black uppercase tracking-widest border border-violet-600/20">Verified</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div><p className="text-[9px] font-black text-theme-light uppercase tracking-[0.3em] mb-0.5 opacity-60">Contact Person</p><p className="text-sm font-black text-theme-main uppercase">{selectedSupplier.contact_person}</p></div>
                    <div><p className="text-[9px] font-black text-theme-light uppercase tracking-[0.3em] mb-0.5 opacity-60">Contact</p><p className="text-sm font-black text-theme-main uppercase">{selectedSupplier.phone}</p><p className="text-[10px] font-bold text-violet-600 lowercase mt-0.5">{selectedSupplier.email}</p></div>
                  </div>
                  <div className="space-y-3">
                    <div><p className="text-[9px] font-black text-theme-light uppercase tracking-[0.3em] mb-0.5 opacity-60">Address</p><p className="text-[11px] font-bold text-theme-sub uppercase">{selectedSupplier.address || 'Address not defined'}</p></div>
                    <div><p className="text-[9px] font-black text-theme-light uppercase tracking-[0.3em] mb-0.5 opacity-60">Description</p><p className="text-[10px] font-bold text-theme-light uppercase italic">{selectedSupplier.description || 'No description provided.'}</p></div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Purchase Insight Modal */}
        {selectedPurchase && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-2xl z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="glass-panel-premium w-full max-w-3xl rounded-[2rem] shadow-2xl border border-theme-border p-0 overflow-hidden flex flex-col max-h-[85vh]">
              <div className="p-6 border-b border-theme-border bg-theme-surface/80 flex justify-between items-center backdrop-blur-md shrink-0">
                <div>
                  <h3 className="text-xl font-black text-theme-main uppercase tracking-tighter">Purchase Details</h3>
                  <p className="text-[9px] font-black text-theme-light uppercase tracking-widest mt-0.5">REF: PROC-{selectedPurchase.purchase_id.toString().padStart(6, '0')}</p>
                </div>
                <button onClick={() => setSelectedPurchase(null)} className="w-10 h-10 rounded-xl bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light hover:text-red-500 transition-all"><X size={18} /></button>
              </div>
              <div className="p-6 overflow-y-auto no-scrollbar flex-1 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-theme-hover/50 border border-theme-border">
                    <p className="text-[9px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-60">Supplier</p>
                    <p className="font-black text-theme-main uppercase tracking-tight text-sm">{selectedPurchase.supplier_name}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-theme-hover/50 border border-theme-border">
                    <p className="text-[9px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-60">Date</p>
                    <p className="font-black text-theme-main uppercase tracking-tight text-sm">{new Date(selectedPurchase.purchase_date).toLocaleDateString()}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-violet-600 text-white shadow-lg">
                    <p className="text-[9px] font-black uppercase tracking-widest mb-0.5 opacity-80">Total Amount</p>
                    <p className="text-xl font-black tracking-tighter">{currency} {parseFloat(selectedPurchase.total_amount).toLocaleString()}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[9px] font-black text-theme-light uppercase tracking-[0.4em] px-2">Item Details</h4>
                  <div className="overflow-hidden border border-theme-border rounded-[1.5rem] bg-theme-surface shadow-2xl">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-theme-hover text-theme-light text-[8px] font-black uppercase tracking-widest">
                        <tr><th className="p-3 pl-6">ITEM</th><th className="p-3 text-center">QTY</th><th className="p-3 text-right">UNIT</th><th className="p-3 text-right pr-6">TOTAL</th></tr>
                      </thead>
                      <tbody className="divide-y divide-theme-border/30">
                        {(selectedPurchase.items || []).map((item, idx) => (
                          <tr key={idx} className="hover:bg-theme-hover/30">
                            <td className="p-3 pl-6 font-black text-theme-main uppercase tracking-tight">{item.item_name}</td>
                            <td className="p-3 text-center"><span className="px-2 py-0.5 bg-theme-hover rounded-lg font-black text-theme-main text-[10px]">{item.quantity}</span></td>
                            <td className="p-3 text-right font-bold text-theme-sub">{currency} {parseFloat(item.unit_price).toLocaleString()}</td>
                            <td className="p-3 text-right pr-6 font-black text-theme-main">{currency} {parseFloat(item.total_price).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {selectedPurchase.attachment_url && (
                  <div className="space-y-4">
                    <h4 className="text-[9px] font-black text-theme-light uppercase tracking-[0.4em] px-2">Invoice Image</h4>
                    <div className="rounded-[2rem] overflow-hidden border border-theme-border bg-theme-hover p-3 shadow-inner">
                      <img src={getImageUrl(selectedPurchase.attachment_url)} alt="Invoice Evidence" className="w-full rounded-[1.5rem] shadow-2xl" />
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PurchaseManagementSystem;