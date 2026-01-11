import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import api from "../api/axios";
import { useSettings } from "../context/SettingsContext";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { formatCurrency, formatQuantity } from "../utils/format";
import { format } from "date-fns";
import {
  FileText,
  ShoppingCart,
  Plus,
  X,
  RotateCcw,
  Search,
  Trash2,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  Package,
  ArrowDownLeft,
  Trash,
  Calendar,
  Activity,
  Target
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

const ReturnsPage = () => {
  const { currency, theme } = useSettings();
  const [returnType, setReturnType] = useState('sale');
  const [invoiceId, setInvoiceId] = useState('');
  const [purchaseId, setPurchaseId] = useState('');
  const [invoices, setInvoices] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [availableItems, setAvailableItems] = useState([]);
  const [reason, setReason] = useState('');
  const [items, setItems] = useState([]);
  const [totals, setTotals] = useState({ total_amount: 0, total_discount: 0, total_tax: 0 });
  const [showItemModal, setShowItemModal] = useState(false);
  const [itemSearchTerm, setItemSearchTerm] = useState('');
  const [selectedItemIds, setSelectedItemIds] = useState([]);
  const [returnsList, setReturnsList] = useState([]);
  const [expandedRow, setExpandedRow] = useState(null);

  useEffect(() => {
    fetchInvoices();
    fetchPurchasesList();
    fetchItems();
    fetchReturns();
  }, []);

  const fetchInvoices = async () => {
    try { const res = await api.get("/sales/history?limit=100"); setInvoices(res.data.data.data || []); } catch (err) { console.error(err); }
  };
  const fetchPurchasesList = async () => {
    try { const res = await api.get("/purchases"); setPurchases(res.data.data || []); } catch (err) { console.error(err); }
  };
  const fetchItems = async () => {
    try { const res = await api.get("/items"); setAvailableItems(res.data.data || []); } catch (err) { console.error(err); }
  };
  const fetchReturns = async () => {
    try { const res = await api.get("/returns"); setReturnsList(res.data.data || []); } catch (err) { console.error(err); }
  };

  const handleInvoiceSelect = async (e) => {
    const invId = e.target.value;
    setInvoiceId(invId);
    if (!invId) return;
    try {
      const res = await api.get(`/sales/${invId}`);
      const mappedItems = (res.data.data.items || []).map(item => ({
        item_id: item.item_id, item_code: item.item_code, item_name: item.item_name,
        quantity: item.quantity, max_quantity: item.quantity, unit_price: item.unit_price,
        discount_percent: item.discount_percent, tax_percent: item.tax_percent,
        total_price: item.total_price, invoice_item_id: item.id
      }));
      setItems(mappedItems);
      calculateTotals(mappedItems);
      toast.info(`Items loaded from Invoice ${res.data.data.invoice.invoice_number}`);
    } catch (err) { toast.error("Failed to load invoice items"); }
  };

  const handlePurchaseSelect = async (e) => {
    const purId = e.target.value;
    setPurchaseId(purId);
    if (!purId) return;
    try {
      const res = await api.get(`/purchases/${purId}`);
      const mappedItems = (res.data.data.items || []).map(item => ({
        item_id: item.item_id, item_code: item.item_code, item_name: item.item_name,
        quantity: item.quantity, max_quantity: item.quantity, unit_price: item.unit_price,
        discount_percent: item.discount_percent, tax_percent: item.tax_percent,
        total_price: item.total_price, purchase_item_id: item.id
      }));
      setItems(mappedItems);
      calculateTotals(mappedItems);
      toast.info(`Items loaded from Purchase #${purId}`);
    } catch (err) { toast.error("Failed to load purchase items"); }
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...items];
    let finalVal = value;
    if (field === 'quantity') {
      const newVal = parseFloat(value);
      if ((returnType === 'sale' || returnType === 'purchase') && newItems[index].max_quantity) {
        if (newVal > parseFloat(newItems[index].max_quantity)) {
          toast.warn(`Limit exceed: Max ${newItems[index].max_quantity}`);
          finalVal = newItems[index].max_quantity;
        }
      }
      if (returnType === 'wastage' && newItems[index].current_stock !== undefined) {
        if (newVal > parseFloat(newItems[index].current_stock)) {
          toast.warn(`Insufficient stock: Available ${newItems[index].current_stock}`);
          finalVal = newItems[index].current_stock;
        }
      }
    }
    newItems[index][field] = finalVal;
    const qty = parseFloat(newItems[index].quantity || 0);
    const price = parseFloat(newItems[index].unit_price || 0);
    const disc = parseFloat(newItems[index].discount_percent || 0);
    const tax = parseFloat(newItems[index].tax_percent || 0);
    const discounted = price - (price * disc / 100);
    const taxed = discounted + (discounted * tax / 100);
    newItems[index].total_price = (taxed * qty).toFixed(2);
    setItems(newItems);
    calculateTotals(newItems);
  };

  const calculateTotals = (itemsList) => {
    let total = 0, discount = 0, tax = 0;
    itemsList.forEach(item => {
      const qty = parseFloat(item.quantity || 0);
      const price = parseFloat(item.unit_price || 0);
      const d = price * (parseFloat(item.discount_percent || 0) / 100) * qty;
      const t = ((price - d / qty) * (parseFloat(item.tax_percent || 0) / 100)) * qty;
      total += (price * qty) - d + t;
      discount += d;
      tax += t;
    });
    setTotals({ total_amount: total.toFixed(2), total_discount: discount.toFixed(2), total_tax: tax.toFixed(2) });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/returns", {
        return_type: returnType, invoice_id: returnType === 'sale' ? invoiceId : null,
        purchase_id: returnType === 'purchase' ? purchaseId : null,
        reason, items, ...totals
      });
      toast.success('Return processed successfully');
      setItems([]); setInvoiceId(''); setPurchaseId(''); setReason('');
      setTotals({ total_amount: 0, total_discount: 0, total_tax: 0 });
      fetchReturns();
    } catch (err) { toast.error(err.response?.data?.message || 'Operation failed'); }
  };

  const addSelectedItems = () => {
    const newItems = [...items];
    selectedItemIds.forEach(id => {
      if (newItems.some(i => i.item_id === id)) return;
      const itemData = availableItems.find(i => i.id === id);
      if (itemData) {
        const cost = parseFloat(itemData.cost_price || 0);
        const sell = parseFloat(itemData.selling_price || 0);
        const price = cost > 0 ? cost : (sell > 0 ? sell : 0);

        newItems.push({
          item_id: itemData.id,
          item_code: itemData.item_code,
          item_name: itemData.item_name,
          quantity: 1,
          current_stock: itemData.quantity,
          unit_price: price,
          discount_percent: 0,
          tax_percent: 0,
          total_price: price.toFixed(2)
        });
      }
    });
    setItems(newItems);
    calculateTotals(newItems);
    setShowItemModal(false);
    setSelectedItemIds([]);
  };

  return (
    <div className="space-y-4 pb-4 animate-fade-in h-[calc(100vh-6rem)] overflow-y-auto px-1 custom-scrollbar">
      <ToastContainer theme="dark" position="top-right" />

      {/* Header Section */}
      <div className="flex flex-col xl:flex-row justify-between items-center gap-4 bg-theme-surface/40 backdrop-blur-md p-4 rounded-[2rem] border border-theme-border shadow-xl">
        <div>
          <p className="text-[9px] font-black text-theme-light uppercase tracking-[0.2em] opacity-60">Manage Product Returns & Wastage</p>
        </div>

        <div className="flex gap-1.5 bg-theme-hover p-1.5 rounded-xl border border-theme-border shadow-inner overflow-x-auto no-scrollbar">
          {[
            { id: 'sale', label: 'Sales Return', icon: FileText },
            { id: 'purchase', label: 'Purchase Return', icon: ShoppingCart },
            { id: 'wastage', label: 'Wastage', icon: ShieldAlert },
          ].map(type => (
            <button
              key={type.id}
              onClick={() => { setReturnType(type.id); setItems([]); setInvoiceId(''); setPurchaseId(''); }}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg transition-all font-black text-[9px] uppercase tracking-widest whitespace-nowrap ${returnType === type.id
                ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/20 scale-105 z-10'
                : 'text-theme-light hover:text-theme-main hover:bg-theme-surface'
                }`}
            >
              <type.icon size={12} /> {type.label}
            </button>
          ))}
        </div>
      </div>

      <main className="space-y-4">
        <Card className="p-0 border-theme-border shadow-2xl overflow-hidden group">
          <div className="p-4 border-b border-theme-border bg-theme-surface/40 flex items-center justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/5 rounded-full blur-[80px] -mr-32 -mt-32"></div>
            <div className="flex items-center gap-3 relative z-10">
              <div className="w-10 h-10 rounded-[1rem] bg-orange-500/10 text-orange-500 flex items-center justify-center shadow-inner"><Activity size={20} /></div>
              <div>
                <h3 className="text-[10px] font-black text-theme-main uppercase tracking-[0.3em]">Process Return</h3>
                <p className="text-[8px] font-black text-theme-light uppercase tracking-widest mt-0.5 opacity-60">Enter return or wastage details below</p>
              </div>
            </div>
          </div>

          <div className="p-4 space-y-4">
            {/* Selection Controls */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="xl:col-span-12">
                {returnType === 'sale' && (
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Select Invoice</label>
                    <select
                      value={invoiceId}
                      onChange={handleInvoiceSelect}
                      className="w-full h-10 bg-theme-hover border border-theme-border rounded-xl px-4 text-theme-main font-black uppercase text-[10px] focus:border-orange-500 transition-all appearance-none outline-none shadow-inner"
                    >
                      <option value="">Select Invoice</option>
                      {invoices.map(inv => (
                        <option key={inv.id} value={inv.id}>
                          {inv.invoice_number} | {format(new Date(inv.created_at), 'MMM dd, HH:mm')} | {formatCurrency(inv.total_amount, currency)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {returnType === 'purchase' && (
                  <div className="space-y-2">
                    <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Select Purchase</label>
                    <select
                      value={purchaseId}
                      onChange={handlePurchaseSelect}
                      className="w-full h-10 bg-theme-hover border border-theme-border rounded-xl px-4 text-theme-main font-black uppercase text-[10px] focus:border-orange-500 transition-all appearance-none outline-none shadow-inner"
                    >
                      <option value="">Select Purchase</option>
                      {purchases.map(p => (
                        <option key={p.purchase_id} value={p.purchase_id}>
                          #{p.purchase_id} | {format(new Date(p.purchase_date), 'MMM dd, HH:mm')} | {p.supplier_name.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {returnType === 'wastage' && (
                  <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-xl bg-rose-500/20 text-rose-500"><ShieldAlert size={18} /></div>
                      <div>
                        <h4 className="text-[10px] font-black text-rose-500 uppercase tracking-widest">Wastage Mode Active</h4>
                        <p className="text-[8px] font-black text-rose-500/60 uppercase mt-0.5 italic">Record items as damaged or expired.</p>
                      </div>
                    </div>
                    <Button onClick={() => setShowItemModal(true)} variant="ghost" className="text-[9px] px-3 h-8 border-rose-500/30 text-rose-500 hover:bg-rose-500 hover:text-white">Add Items</Button>
                  </div>
                )}
              </div>

              <div className="xl:col-span-12">
                <label className="text-[9px] font-black text-theme-light uppercase tracking-widest ml-1 opacity-60">Reason</label>
                <textarea
                  value={reason} onChange={e => setReason(e.target.value)}
                  className="w-full mt-2 p-4 bg-theme-hover border border-theme-border rounded-2xl text-theme-main font-bold text-xs outline-none focus:border-orange-500 transition-all shadow-inner h-24 no-scrollbar"
                  placeholder="Enter reason for return or wastage..."
                />
              </div>
            </div>

            {/* Manifest Table */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <h4 className="text-[9px] font-black text-theme-light uppercase tracking-[0.4em]">Items</h4>
                <span className="text-[9px] font-black text-orange-500 uppercase tracking-widest">{items.length} Items Selected</span>
              </div>
              <div className="overflow-hidden border border-theme-border rounded-[1.5rem] bg-theme-hover/20 shadow-inner">
                <table className="w-full text-left">
                  <thead className="bg-theme-hover text-[8px] font-black text-theme-light uppercase tracking-widest border-b border-theme-border/50">
                    <tr>
                      <th className="p-3 pl-6">Item Name</th>
                      <th className="p-3 text-center">Quantity</th>
                      <th className="p-3 text-right w-40">Price</th>
                      <th className="p-3 text-right pr-6">Total</th>
                      <th className="p-3 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-theme-border/30">
                    {items.map((item, index) => (
                      <tr key={index} className="hover:bg-theme-surface/60 group transition-all">
                        <td className="p-3 pl-6">
                          <div className="text-[10px] font-black text-theme-main uppercase tracking-tight">{item.item_name}</div>
                          <div className="text-[8px] font-black text-theme-light uppercase tracking-tighter opacity-40">CODE: {item.item_code}</div>
                        </td>
                        <td className="p-3">
                          <div className="flex flex-col items-center gap-1">
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                className="w-14 bg-theme-hover border border-theme-border rounded-lg p-1.5 text-center font-black text-[10px] text-orange-500"
                                value={Math.floor(item.quantity)}
                                onChange={e => handleItemChange(index, 'quantity', e.target.value)}
                              />
                              {(returnType === 'wastage') && (
                                <button
                                  type="button"
                                  onClick={() => handleItemChange(index, 'quantity', item.current_stock)}
                                  className="px-1.5 py-1 bg-orange-500/10 hover:bg-orange-500 text-orange-500 hover:text-white rounded text-[8px] font-black uppercase transition-all"
                                >
                                  Max
                                </button>
                              )}
                            </div>
                            {item.max_quantity && <span className="text-[7px] font-black text-theme-light opacity-30 uppercase tracking-widest">MAX {Math.floor(item.max_quantity)}</span>}
                            {(returnType === 'wastage' && item.current_stock !== undefined) && (
                              <span className="text-[7px] font-black text-theme-light opacity-30 uppercase tracking-widest">Stock {Math.floor(item.current_stock)}</span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-right">
                          {returnType === 'wastage' ? (
                            <input type="number" className="w-20 bg-transparent border-b border-theme-border text-right font-black text-[10px] text-theme-sub outline-none focus:border-orange-500" value={item.unit_price} onChange={e => handleItemChange(index, 'unit_price', e.target.value)} />
                          ) : (
                            <span className="text-[10px] font-black text-theme-main">{currency} {parseFloat(item.unit_price).toLocaleString()}</span>
                          )}
                        </td>
                        <td className="p-3 text-right pr-6 font-black text-theme-main text-xs">
                          {currency} {parseFloat(item.total_price).toLocaleString()}
                        </td>
                        <td className="p-3">
                          <button type="button" onClick={() => setItems(items.filter((_, i) => i !== index))} className="text-theme-light hover:text-rose-500 transition-all opacity-0 group-hover:opacity-100"><Trash size={12} /></button>
                        </td>
                      </tr>
                    ))}
                    {items.length === 0 && (
                      <tr><td colSpan="5" className="p-10 text-center opacity-20"><div className="flex flex-col items-center gap-2"><RotateCcw size={32} className="animate-spin-slow" /><span className="text-[9px] font-black uppercase tracking-[0.4em]">No items added yet</span></div></td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Totals & Submit */}
            <div className="flex flex-col xl:flex-row justify-between items-end gap-6 pt-6 border-t border-theme-border relative overflow-hidden">
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-orange-500/5 rounded-full blur-3xl"></div>
              <div className="flex-1 w-full max-w-lg grid grid-cols-2 gap-3 relative z-10">
                <div className="p-4 rounded-2xl bg-theme-hover/40 border border-theme-border shadow-inner">
                  <p className="text-[8px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-50">Tax</p>
                  <p className="text-xs font-black text-theme-main">{currency} {parseFloat(totals.total_tax).toLocaleString()}</p>
                </div>
                <div className="p-4 rounded-2xl bg-theme-hover/40 border border-theme-border shadow-inner">
                  <p className="text-[8px] font-black text-theme-light uppercase tracking-widest mb-0.5 opacity-50">Discount</p>
                  <p className="text-xs font-black text-theme-main">-{currency} {parseFloat(totals.total_discount).toLocaleString()}</p>
                </div>
              </div>

              <div className="text-right flex flex-col items-end relative z-10">
                <div className="text-[9px] font-black text-theme-light uppercase tracking-[0.3em] mb-1">Total Amount</div>
                <div className="text-3xl font-black text-theme-main tracking-tighter mb-4 bg-gradient-to-br from-theme-main to-orange-600 bg-clip-text text-transparent">
                  {currency} {parseFloat(totals.total_amount).toLocaleString()}
                </div>
                <Button type="submit" size="lg" className="px-10 bg-orange-600 border-orange-600 shadow-orange-600/30 uppercase tracking-[0.3em] h-12 rounded-2xl text-[10px]" onClick={handleSubmit}>
                  <RotateCcw className="mr-2" size={16} /> Submit Return
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Audit Logs */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="h-4 w-1 bg-orange-500 rounded-full"></div>
            <h2 className="text-xs font-black text-theme-main uppercase tracking-[0.3em]">Recent Returns</h2>
          </div>

          <Card className="p-0 border-theme-border shadow-2xl overflow-hidden bg-theme-hover/20">
            <div className="responsive-table-container">
              <table className="w-full text-left">
                <thead className="bg-theme-hover text-[8px] font-black text-theme-light uppercase tracking-[0.2em] border-b border-theme-border">
                  <tr>
                    <th className="p-3 w-10 text-center">#</th>
                    <th className="p-3">Return ID</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Reason</th>
                    <th className="p-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-theme-border/50 text-xs">
                  {returnsList.map(ret => (
                    <React.Fragment key={ret.return_id}>
                      <tr className={`hover:bg-theme-hover group transition-all cursor-pointer ${expandedRow === ret.return_id ? 'bg-theme-hover/50' : ''}`} onClick={() => setExpandedRow(expandedRow === ret.return_id ? null : ret.return_id)}>
                        <td className="p-3 text-center">
                          <div className={`transition-transform duration-300 ${expandedRow === ret.return_id ? 'rotate-180 text-orange-600 shadow-indigo-600/10' : 'text-theme-light'}`}>
                            <ChevronDown size={12} />
                          </div>
                        </td>
                        <td className="p-3">
                          <span className="font-mono text-[9px] font-black text-theme-light uppercase tracking-widest">RECL-{ret.return_id.toString().padStart(5, '0')}</span>
                        </td>
                        <td className="p-3 text-[10px] font-black text-theme-main uppercase tracking-tight">{format(new Date(ret.return_date), 'MMM dd, yyyy')}</td>
                        <td className="p-3">
                          <span className={`px-2 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest border ${ret.return_type === 'sale' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : ret.return_type === 'purchase' ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-500' : 'bg-rose-500/10 border-rose-500/20 text-rose-500'}`}>
                            {ret.return_type}
                          </span>
                        </td>
                        <td className="p-3 max-w-xs truncate text-[9px] font-black text-theme-light uppercase opacity-60">{ret.reason || 'No reason provided'}</td>
                        <td className="p-3 text-right font-black text-theme-main text-sm tracking-tighter">{currency} {parseFloat(ret.total_amount).toLocaleString()}</td>
                      </tr>
                      <AnimatePresence>
                        {expandedRow === ret.return_id && (
                          <motion.tr initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="bg-theme-hover/30">
                            <td colSpan="6" className="p-0">
                              <div className="p-6 pl-12 animate-fade-in space-y-4">
                                <div className="flex items-center gap-3">
                                  <div className="h-[1px] flex-1 bg-theme-border"></div>
                                  <span className="text-[8px] font-black text-theme-light uppercase tracking-[0.4em]">Return Details</span>
                                  <div className="h-[1px] flex-1 bg-theme-border"></div>
                                </div>
                                <div className="overflow-hidden border border-theme-border rounded-[1.5rem] bg-theme-surface shadow-2xl">
                                  <table className="w-full text-xs text-left">
                                    <thead className="bg-theme-hover text-theme-light text-[8px] font-black uppercase tracking-widest">
                                      <tr><th className="p-3 pl-6">Item</th><th className="p-3">Code</th><th className="p-3 text-center">Qty</th><th className="p-3 text-right">Price</th><th className="p-3 text-right pr-6">Total</th></tr>
                                    </thead>
                                    <tbody className="divide-y divide-theme-border/30">
                                      {ret.items.map((item, idx) => (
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
        </div>
      </main>

      {/* Wastage Selection Modal */}
      {createPortal(
        <div className={theme}>
          <AnimatePresence>
            {showItemModal && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-xl z-[100] flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="w-full max-w-md bg-theme-surface border border-theme-border rounded-[2rem] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
                >
                  <div className="p-4 border-b border-theme-border bg-theme-surface/80 flex justify-between items-center backdrop-blur-md">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-[1rem] bg-orange-600/10 text-orange-600 flex items-center justify-center shadow-inner"><Package size={20} /></div>
                      <div>
                        <h2 className="text-lg font-black text-theme-main uppercase tracking-tighter leading-none">Select Items</h2>
                        <p className="text-[8px] font-black text-theme-light uppercase tracking-[0.3em] mt-1 opacity-60">{availableItems.length} Available Items</p>
                      </div>
                    </div>
                    <button onClick={() => setShowItemModal(false)} className="w-8 h-8 rounded-lg bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light hover:text-red-500 transition-all"><X size={16} /></button>
                  </div>

                  <div className="p-5 flex-1 overflow-y-auto no-scrollbar space-y-4">
                    <div className="relative group">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-theme-light group-focus-within:text-orange-500 transition-colors" size={14} />
                      <input type="text" placeholder="Search items..." className="w-full h-9 pl-10 pr-4 bg-theme-hover border border-theme-border rounded-xl font-black uppercase text-[10px] focus:border-orange-500 outline-none transition-all shadow-inner" value={itemSearchTerm} onChange={e => setItemSearchTerm(e.target.value)} />
                    </div>

                    <div className="grid grid-cols-1 gap-2">
                      {availableItems.filter(i => i.item_name.toLowerCase().includes(itemSearchTerm.toLowerCase())).map(item => (
                        <button
                          key={item.id}
                          onClick={() => setSelectedItemIds(prev => prev.includes(item.id) ? prev.filter(x => x !== item.id) : [...prev, item.id])}
                          className={`flex items-center justify-between p-3 rounded-2xl border-2 transition-all ${selectedItemIds.includes(item.id) ? 'border-orange-600 bg-orange-600 text-white shadow-lg' : 'border-theme-border bg-theme-hover text-theme-main hover:border-orange-500/30'}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-lg flex items-center justify-center border-2 ${selectedItemIds.includes(item.id) ? 'border-white bg-white/20' : 'border-theme-border'}`}>
                              {selectedItemIds.includes(item.id) && <CheckSquare size={10} />}
                            </div>
                            <div className="text-left">
                              <p className="font-black text-[11px] uppercase tracking-tight leading-none mb-1">{item.item_name}</p>
                              <p className={`text-[8px] font-black uppercase tracking-widest ${selectedItemIds.includes(item.id) ? 'text-white/60' : 'text-theme-light opacity-60'}`}>
                                {item.item_code} | {currency} {parseFloat(item.cost_price || item.selling_price).toLocaleString()}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={`text-[7px] font-black uppercase tracking-[0.2em] mb-0.5 ${selectedItemIds.includes(item.id) ? 'text-white/40' : 'opacity-40'}`}>Stock</p>
                            <p className={`text-[12px] font-black tracking-tighter ${selectedItemIds.includes(item.id) ? 'text-white' : 'text-orange-500'}`}>
                              {Math.floor(item.quantity)}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 border-t border-theme-border bg-theme-surface/60 flex justify-end gap-3 backdrop-blur-md">
                    <Button variant="ghost" size="sm" onClick={() => setShowItemModal(false)} className="px-4 h-9 text-[9px] font-bold">Cancel</Button>
                    <Button onClick={addSelectedItems} size="sm" disabled={selectedItemIds.length === 0} className="px-6 h-9 bg-orange-600 border-none shadow-lg shadow-orange-600/20 text-[9px] font-bold">Add Items</Button>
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

export default ReturnsPage;
