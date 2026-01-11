import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from "../api/axios";
import { useSettings } from "../context/SettingsContext";
import { useReactToPrint } from "react-to-print";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Search,
  Banknote,
  CreditCard,
  Printer,
  ChevronDown,
  Layout,
  FileText,
  X,
  Package,
  Lock,
  Unlock,
  AlertTriangle,
  Zap,
  Receipt
} from "lucide-react";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import CashSessionModal from "../components/CashSessionModal";

// Import custom templates
import ThermalReceipt from "../components/printing/ThermalReceipt";
import A4Invoice from "../components/printing/A4Invoice";
import A5Invoice from "../components/printing/A5Invoice";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const Billing = () => {
  const settings = useSettings();
  const { currency, defaultBillSize } = settings;
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paidAmount, setPaidAmount] = useState(0);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [processingSale, setProcessingSale] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showInvoice, setShowInvoice] = useState(false);
  const [saleData, setSaleData] = useState({});
  const [flatDiscount, setFlatDiscount] = useState(0);
  const [mobileView, setMobileView] = useState('menu'); // 'menu' or 'cart'
  const [sessionInfo, setSessionInfo] = useState({ isOpen: false });
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);
  const [selectedBillSize, setSelectedBillSize] = useState(defaultBillSize || '80mm');

  const invoiceRef = useRef();

  useEffect(() => {
    fetchSessionStatus();
  }, []);

  const fetchSessionStatus = async () => {
    try {
      const res = await api.get("/cash-session/status");
      setSessionInfo(res.data.data);
    } catch (error) {
      console.error("Session fetch error", error);
    }
  };

  const handlePrint = useReactToPrint({
    content: () => invoiceRef.current,
    documentTitle: `Invoice_${saleData.invoice_number}`,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [categoriesRes, itemsRes, inventoryRes] = await Promise.all([
          api.get("/categories"),
          api.get("/items"),
          api.get("/inventory")
        ]);

        setCategories(categoriesRes.data.data || []);
        setItems(itemsRes.data.data || []);
        setInventory(inventoryRes.data.data || []);
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const inventoryMap = useCallback(() => {
    const map = {};
    if (Array.isArray(inventory)) inventory.forEach(item => map[item.item_code] = item.quantity);
    return map;
  }, [inventory]);

  const getItemStock = useCallback((itemCode) => inventoryMap()[itemCode] || 0, [inventoryMap]);

  const isItemAvailable = useCallback((item) => {
    if (item.is_stock_item === 0) return { available: true, isNonStock: true };
    const stockQuantity = getItemStock(item.item_code);
    return { available: stockQuantity > 0, isNonStock: false };
  }, [getItemStock]);

  const addToCart = (item) => {
    const { available, isNonStock } = isItemAvailable(item);

    if (!isNonStock && !available) {
      toast.error('Item out of stock');
      return;
    }

    setCart(prevCart => {
      const existing = prevCart.find(i => i.item_code === item.item_code);
      if (existing) {
        return prevCart.map(i => i.item_code === item.item_code ? { ...i, quantity: (parseInt(i.quantity) || 0) + 1 } : i);
      }
      return [...prevCart, {
        item_id: item.id,
        item_code: item.item_code,
        item_name: item.item_name,
        unit_price: parseFloat(item.selling_price) || 0,
        quantity: 1,
        discount_percent: parseFloat(item.default_discount) || 0,
        tax_percent: parseFloat(item.tax) || 0,
        isNonStock
      }];
    });
  };

  const updateQuantity = (itemCode, newQty) => {
    if (newQty <= 0) return removeFromCart(itemCode);
    setCart(prev => prev.map(item => item.item_code === itemCode ? { ...item, quantity: newQty } : item));
  };

  const removeFromCart = (itemCode) => {
    setCart(prev => prev.filter(item => item.item_code !== itemCode));
  };

  const processSale = async () => {
    if (cart.length === 0) return toast.error('Cart is empty');

    setProcessingSale(true);
    try {
      const payload = {
        items: cart,
        payment_method: paymentMethod,
        paid_amount: parseFloat(paidAmount) || 0,
        notes: notes,
        created_by: 1,
        flat_discount: parseFloat(flatDiscount) || 0,
      };

      const res = await api.post("/sales", payload);
      setSaleData({
        ...payload,
        invoice_number: res.data.data.invoice_number,
        date: new Date(),
        subtotal,
        item_discount: itemDiscount,
        total_tax: totalTax,
        total_amount: totalAmount
      });
      toast.success('Sale successful!');
      setShowInvoice(true);
      setCart([]);
      setPaidAmount(0);
      setFlatDiscount(0);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Sale failed');
    } finally {
      setProcessingSale(false);
    }
  };


  const { subtotal, itemDiscount, totalTax, totalAmount } = React.useMemo(() => {
    let subtotal = 0, itemDiscount = 0, totalTax = 0;
    cart.forEach(item => {
      const total = item.unit_price * item.quantity;
      const discount = (total * item.discount_percent) / 100;
      subtotal += total;
      itemDiscount += discount;
      totalTax += ((total - discount) * item.tax_percent) / 100;
    });
    const total = Math.max(0, subtotal - itemDiscount - parseFloat(flatDiscount || 0) + totalTax);
    return { subtotal, itemDiscount, totalTax, totalAmount: total };
  }, [cart, flatDiscount]);

  const filteredItems = React.useMemo(() => {
    return items.filter(item => {
      const catMatch = selectedCategory === null || item.category_id === selectedCategory;
      const searchMatch = item.item_name.toLowerCase().includes(searchTerm.toLowerCase());
      return catMatch && searchMatch;
    });
  }, [items, selectedCategory, searchTerm]);

  const getImageUrl = (url) => {
    if (!url) return null;
    return url.startsWith('/') ? `${API_BASE_URL}${url}` : `${API_BASE_URL}/${url}`;
  };

  if (loading) return (
    <div className="flex flex-col h-screen items-center justify-center text-theme-main bg-theme-app animate-pulse">
      <div className="w-12 h-12 border-4 border-brand border-t-transparent rounded-full animate-spin mb-4" />
      <span className="text-[10px] font-black uppercase tracking-[0.3em]">Loading...</span>
    </div>
  );

  const handleQtyChange = (itemCode, value) => {
    if (value === "") {
      setCart(prev => prev.map(item => item.item_code === itemCode ? { ...item, quantity: "" } : item));
      return;
    }
    const val = parseInt(value);
    if (!isNaN(val) && val >= 0) {
      updateQuantity(itemCode, val);
    }
  };

  const handleQtyBlur = (itemCode, value) => {
    if (value === "" || parseInt(value) === 0) {
      updateQuantity(itemCode, 1);
    }
  };

  return (
    <div className="min-h-screen bg-theme-app animate-fade-in relative pb-10">
      <ToastContainer theme="dark" position="top-right" />
      <style>{`
        input[type=number]::-webkit-inner-spin-button, 
        input[type=number]::-webkit-outer-spin-button { 
          -webkit-appearance: none; 
          margin: 0; 
        }
        input[type=number] { -moz-appearance: textfield; }
      `}</style>


      {/* Main Layout Container */}
      <div className="flex flex-col md:flex-row h-[calc(100vh-5rem)] overflow-hidden">

        {/* LEFT COLUMN: Cart Area */}
        <aside className={`
          flex-col bg-theme-sidebar border-r border-theme-border shadow-2xl z-30 h-full
          ${mobileView === 'cart' ? 'flex w-full absolute inset-0 md:relative' : 'hidden md:flex md:w-[40%] flex-shrink-0 relative'} 
        `}>
          {/* Cart Header */}
          <div className="p-4 border-b border-theme-border bg-theme-surface/40 backdrop-blur-md">
            <div className="flex justify-between items-center mb-3">
              <div>
                <h2 className="text-lg font-black text-theme-main flex items-center gap-2 uppercase tracking-tighter">
                  <span className="p-1.5 rounded-lg bg-brand/10 text-brand shadow-inner"><ShoppingCart size={16} /></span>
                  Current Order
                </h2>
              </div>
              {cart.length > 0 && (
                <button
                  onClick={() => setCart([])}
                  className="p-1.5 rounded-lg bg-red-500/5 text-red-500 hover:bg-red-500 hover:text-white transition-all active:scale-90"
                  title="Clear Cart"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>

            <div className="grid grid-cols-12 gap-1 text-[9px] font-black uppercase tracking-[0.2em] text-theme-light opacity-60 border-t border-theme-border pt-3">
              <div className="col-span-5">Item</div>
              <div className="col-span-3 text-center">Qty</div>
              <div className="col-span-3 text-right">Total</div>
              <div className="col-span-1"></div>
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 custom-scrollbar">
            <AnimatePresence mode='popLayout'>
              {cart.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="h-full flex flex-col items-center justify-center text-theme-light"
                >
                  <div className="w-16 h-16 rounded-full bg-theme-hover flex items-center justify-center mb-4 border border-theme-border shadow-inner">
                    <ShoppingCart size={24} className="opacity-20" />
                  </div>
                  <p className="text-xs font-black uppercase tracking-widest opacity-40">Cart Empty</p>
                </motion.div>
              ) : (
                cart.map((item, idx) => (
                  <motion.div
                    key={`cart-item-${item.item_code}-${idx}`}
                    layout
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="grid grid-cols-12 gap-2 items-center bg-theme-surface border border-theme-border p-2 rounded-xl group hover:border-brand/30 relative overflow-hidden"
                  >
                    {/* Item Info */}
                    <div className="col-span-5 relative z-10">
                      <h4 className="font-black text-theme-main text-[10px] leading-tight truncate">
                        {item.item_name}
                      </h4>
                      <div className="text-[8px] font-bold text-theme-light uppercase tracking-widest mt-0.5 flex items-center gap-1">
                        <span className="text-brand/80">{currency}{item.unit_price}</span>
                        {item.discount_percent > 0 && <span className="text-[7px] bg-emerald-500/10 text-emerald-500 px-1 rounded">-{item.discount_percent}%</span>}
                      </div>
                    </div>

                    {/* Quantity Controls */}
                    <div className="col-span-3 flex items-center justify-between bg-theme-hover rounded-lg p-0.5 border border-theme-border">
                      <button
                        onClick={() => updateQuantity(item.item_code, (parseInt(item.quantity) || 0) - 1)}
                        className="w-5 h-5 flex items-center justify-center rounded bg-theme-surface text-theme-main hover:bg-brand hover:text-white transition-all shadow-sm active:scale-90"
                      >
                        <Minus size={10} strokeWidth={3} />
                      </button>
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => handleQtyChange(item.item_code, e.target.value)}
                        onBlur={() => handleQtyBlur(item.item_code, item.quantity)}
                        className="w-6 bg-transparent text-center text-[10px] font-black text-theme-main outline-none"
                      />
                      <button
                        onClick={() => updateQuantity(item.item_code, (parseInt(item.quantity) || 0) + 1)}
                        className="w-5 h-5 flex items-center justify-center rounded bg-theme-surface text-theme-main hover:bg-brand hover:text-white transition-all shadow-sm active:scale-90"
                      >
                        <Plus size={10} strokeWidth={3} />
                      </button>
                    </div>

                    {/* Total Value */}
                    <div className="col-span-3 text-right">
                      <p className="text-[10px] font-black text-theme-main tracking-tight">
                        {((item.unit_price * (parseInt(item.quantity) || 0)) - ((item.unit_price * (parseInt(item.quantity) || 0) * item.discount_percent) / 100)).toFixed(0)}
                      </p>
                    </div>

                    {/* Delete Button */}
                    <div className="col-span-1 flex justify-center">
                      <button
                        onClick={() => removeFromCart(item.item_code)}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-500 hover:text-white transition-all"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>

          {/* Totals & Actions Footer */}
          <div className="p-3 bg-theme-surface border-t border-theme-border shadow-[0_-10px_40px_rgba(0,0,0,0.1)] z-10">
            <div className="space-y-1 mb-2">
              <div className="flex justify-between items-center text-[9px] font-black text-theme-light uppercase tracking-widest">
                <span>Subtotal</span>
                <span className="text-theme-main">{currency} {subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-[9px] font-black text-theme-light uppercase tracking-widest">
                <span>Tax</span>
                <span className="text-theme-main">{currency} {totalTax.toLocaleString()}</span>
              </div>
              <div className="pt-1 border-t border-dashed border-theme-border mt-0.5">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-[9px] font-black text-theme-light uppercase tracking-[0.2em]">Total</p>
                    <h2 className="text-xl font-black text-brand tracking-tighter leading-none">{currency} {totalAmount.toLocaleString()}</h2>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-black text-theme-main px-2 py-0.5 bg-theme-hover rounded-md border border-theme-border">{cart.reduce((s, i) => s + (parseInt(i.quantity) || 0), 0)} Items</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-2">
              <button
                onClick={() => setPaymentMethod('cash')}
                className={`py-1.5 px-1 rounded-xl border flex flex-col items-center gap-1 transition-all ${paymentMethod === 'cash' ? 'bg-brand border-brand text-white shadow-lg' : 'border-theme-border bg-theme-hover text-theme-light opacity-60 hover:opacity-100'}`}
              >
                <Banknote size={14} />
                <span className="text-[8px] font-black uppercase tracking-widest">Cash</span>
              </button>
              <button
                onClick={() => setPaymentMethod('card')}
                className={`py-1.5 px-1 rounded-xl border flex flex-col items-center gap-1 transition-all ${paymentMethod === 'card' ? 'bg-brand border-brand text-white shadow-lg' : 'border-theme-border bg-theme-hover text-theme-light opacity-60 hover:opacity-100'}`}
              >
                <CreditCard size={14} />
                <span className="text-[8px] font-black uppercase tracking-widest">Card</span>
              </button>
            </div>

            <Button
              variant={(cart.length > 0 && sessionInfo.isOpen) ? "success" : "secondary"}
              size="lg"
              className={`w-full py-4 text-xs tracking-[0.2em] font-black uppercase transition-all duration-300 shadow-none ${cart.length > 0 && sessionInfo.isOpen ? 'border-2 border-red-500' : ''}`}
              onClick={processSale}
              disabled={cart.length === 0 || processingSale || !sessionInfo.isOpen}
              loading={processingSale}
            >
              {sessionInfo.isOpen ? "Complete Sale" : "Session Closed"}
            </Button>
          </div>
        </aside>


        {/* RIGHT COLUMN: Product Catalog */}
        <main className={`
          flex-1 flex flex-col h-full overflow-hidden bg-theme-app relative
          ${mobileView === 'menu' ? 'flex' : 'hidden md:flex'}
        `}>
          {/* Search & Categories Bar */}
          <div className="p-4 border-b border-theme-border bg-theme-surface/60 backdrop-blur-md sticky top-0 z-20">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="relative group w-full">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-light" size={16} />
                  <input
                    type="text"
                    placeholder="SEARCH CATALOG..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full h-10 pl-10 pr-4 bg-theme-hover border border-theme-border rounded-xl text-theme-main focus:bg-theme-surface focus:border-brand focus:ring-2 focus:ring-brand/5 outline-none transition-all text-xs font-black uppercase tracking-tight"
                  />
                </div>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar-hide">
                <button
                  onClick={() => setSelectedCategory(null)}
                  className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap border ${selectedCategory === null ? 'bg-brand border-brand text-white' : 'bg-theme-surface text-theme-light border-theme-border hover:border-brand/30'}`}
                >
                  All
                </button>
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap border ${selectedCategory === cat.id ? 'bg-brand border-brand text-white' : 'bg-theme-surface text-theme-light border-theme-border hover:border-brand/30'}`}
                  >
                    {cat.category_name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Product Grid - Denser Layout */}
          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
            <div className="grid grid-cols-3 min-[480px]:grid-cols-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3">
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item) => {
                  const { available, isNonStock } = isItemAvailable(item);
                  const isClickable = available || (isNonStock ? true : false);

                  return (
                    <motion.div
                      key={`menu-item-${item.id}`}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.1 }}
                    >
                      <Card
                        hover
                        onClick={() => isClickable && addToCart(item)}
                        className={`
                          !p-0 h-full border flex flex-col overflow-hidden relative group !rounded-xl
                          ${isClickable
                            ? 'bg-theme-surface border-theme-border hover:border-brand shadow-sm'
                            : 'bg-theme-hover border-theme-border opacity-60 grayscale cursor-not-allowed'}
                        `}
                      >
                        {/* Stock Warning Overlay */}
                        {!isClickable && (
                          <div className="absolute inset-0 z-10 bg-black/40 backdrop-blur-[1px] flex items-center justify-center">
                            <span className="text-[8px] font-black text-white uppercase tracking-widest bg-red-500 px-2 py-1 rounded">Out of Stock</span>
                          </div>
                        )}

                        <div className="relative h-24 sm:h-28 w-full bg-theme-hover border-b border-theme-border overflow-hidden">
                          {item.image_url ? (
                            <img
                              src={getImageUrl(item.image_url)}
                              alt={item.item_name}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-theme-light opacity-10">
                              <Package size={24} />
                            </div>
                          )}

                          <div className="absolute top-1.5 right-1.5 flex flex-col gap-1">
                            {!isNonStock && (
                              <div className={`px-1.5 py-0.5 rounded backdrop-blur-md border text-[8px] font-black uppercase tracking-tighter ${available ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-500' : 'bg-red-500/20 border-red-500/40 text-red-500'}`}>
                                {getItemStock(item.item_code)}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="p-2.5 flex flex-col flex-1 relative bg-theme-surface">
                          <h3 className="font-bold text-theme-main text-[10px] leading-tight mb-2 line-clamp-2 min-h-[2.4em] group-hover:text-brand transition-colors">
                            {item.item_name}
                          </h3>

                          <div className="mt-auto flex items-end justify-between gap-1">
                            <div>
                              <div className="flex items-baseline gap-0.5">
                                <span className="text-[10px] font-black text-brand tracking-tighter">{currency}</span>
                                <span className="font-black text-theme-main text-sm tracking-tighter leading-none">
                                  {parseFloat(item.selling_price).toFixed(0)}
                                </span>
                              </div>
                            </div>
                            <div className="w-6 h-6 rounded-lg bg-theme-hover text-theme-light flex items-center justify-center group-hover:bg-brand group-hover:text-white transition-all shadow-sm active:scale-90 border border-theme-border">
                              <Plus size={12} strokeWidth={4} />
                            </div>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        </main>
      </div>


      {/* Day Lock Overlay */}
      {!sessionInfo.isOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-black/60 backdrop-blur-xl animate-fade-in">
          <Card className="max-w-md p-10 text-center border-red-500/40 shadow-[0_30px_60px_-15px_rgba(239,35,60,0.4)] relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-red-500"></div>
            <div className="w-24 h-24 rounded-[2.5rem] bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-8 border border-red-500/10 shadow-inner group-hover:scale-110 transition-transform">
              <Lock size={44} />
            </div>
            <h2 className="text-3xl font-black text-theme-main mb-4 uppercase tracking-tighter drop-shadow-sm">Register Closed</h2>
            <p className="text-theme-light text-[11px] font-bold mb-10 leading-relaxed uppercase tracking-widest opacity-60">
              Please open a cash session to start processing customer orders.
            </p>
            <Button
              variant="danger"
              size="lg"
              className="w-full shadow-red-500/30"
              onClick={() => setIsSessionModalOpen(true)}
            >
              <Unlock size={18} className="mr-3" /> Open Register
            </Button>
            <div className="mt-6 flex items-center justify-center gap-2 text-theme-light opacity-30">
              <Zap size={10} />
              <span className="text-[8px] font-black uppercase tracking-[0.3em]">Secure Transaction</span>
            </div>
          </Card>
        </div>
      )}

      <CashSessionModal
        isOpen={isSessionModalOpen}
        onClose={() => setIsSessionModalOpen(false)}
        onSessionChange={fetchSessionStatus}
      />


      {/* MOBILE NAVIGATION BAR (Sticky Bottom) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-20 bg-theme-surface border-t border-theme-border z-[70] flex items-center px-4 justify-between gap-4 shadow-[0_-10px_30px_rgba(0,0,0,0.1)] backdrop-blur-md">
        <div className="flex flex-col">
          <span className="text-[9px] text-theme-light uppercase font-black tracking-widest opacity-60">Total Billable</span>
          <span className="text-brand font-black text-2xl tracking-tighter">{currency} {totalAmount.toFixed(0)}</span>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setMobileView(mobileView === 'menu' ? 'cart' : 'menu')}
            className="px-5 py-3 rounded-2xl bg-theme-hover text-theme-main border border-theme-border flex items-center gap-3 text-[10px] font-black transition-all active:scale-95 uppercase tracking-widest"
          >
            {mobileView === 'menu' ? (
              <>
                <ShoppingCart size={18} className="text-brand" />
                <span className="bg-brand text-white w-5 h-5 rounded-full flex items-center justify-center text-[8px]">{cart.reduce((s, i) => s + (parseInt(i.quantity) || 0), 0)}</span>
              </>
            ) : (
              <>
                <Layout size={18} className="text-brand" />
                Inventory
              </>
            )}
          </button>

          {mobileView === 'cart' && cart.length > 0 && (
            <button
              onClick={processSale}
              disabled={processingSale}
              className="px-8 py-3 rounded-2xl bg-brand text-white shadow-lg shadow-brand/30 text-[10px] font-black active:scale-95 transition-all uppercase tracking-widest"
            >
              PAY {currency}{totalAmount.toFixed(0)}
            </button>
          )}
        </div>
      </div>

      {/* Professional Bill Preview Modal */}
      <AnimatePresence>
        {showInvoice && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 lg:p-12">
            <motion.div
              key="modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowInvoice(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xl"
            />

            <motion.div
              key="modal-content"
              initial={{ opacity: 0, scale: 0.95, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 30 }}
              className="glass-panel-premium w-full max-w-5xl rounded-[2.5rem] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col md:flex-row max-h-[92vh] border border-theme-border"
            >
              {/* Left Side: Controls */}
              <div className="w-full md:w-72 bg-theme-surface/80 border-r border-theme-border p-6 flex flex-col overflow-y-auto">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white shadow-xl shadow-emerald-500/20 flex items-center justify-center">
                    <Printer size={20} />
                  </div>
                  <div>
                    <h3 className="font-black text-theme-main text-base leading-tight uppercase tracking-tighter">Print Bill</h3>
                    <p className="text-emerald-500 text-[9px] font-black uppercase tracking-[0.2em]">Ready</p>
                  </div>
                </div>

                <div className="space-y-10 flex-1">
                  <section>
                    <label className="block text-[9px] font-black text-theme-light uppercase tracking-[0.3em] mb-3 opacity-60">Bill Size</label>
                    <div className="grid grid-cols-1 gap-1.5">
                      {[
                        { id: '80mm', label: '80mm', desc: 'Thermal', icon: Zap },
                        { id: 'A4', label: 'A4 Page', desc: 'Enterprise', icon: FileText },
                        { id: 'A5', label: 'A5 Page', desc: 'Compact', icon: Receipt }
                      ].map(size => (
                        <button
                          key={size.id}
                          onClick={() => setSelectedBillSize(size.id)}
                          className={`
                            p-3 rounded-xl border-2 transition-all text-left flex items-center gap-3 relative group
                            ${selectedBillSize === size.id
                              ? 'bg-brand/5 border-brand shadow-inner'
                              : 'bg-theme-hover border-theme-border text-theme-light opacity-60 hover:opacity-100 hover:border-brand/40'}
                          `}
                        >
                          <div className={`p-1.5 rounded-lg ${selectedBillSize === size.id ? 'bg-brand text-white' : 'bg-theme-surface text-theme-light border border-theme-border'}`}>
                            <size.icon size={14} />
                          </div>
                          <div>
                            <div className={`text-[10px] font-black uppercase tracking-tight ${selectedBillSize === size.id ? 'text-brand' : 'text-theme-main'}`}>{size.label}</div>
                            <div className="text-[8px] font-bold opacity-60 uppercase tracking-widest leading-none">{size.desc}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>

                  <div className="p-4 rounded-2xl bg-theme-sidebar/50 text-theme-main border border-brand/20 relative overflow-hidden">
                    <div className="relative z-10">
                      <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-[0.2em] text-theme-light mb-2">
                        <span>Invoice</span>
                        <span className="font-mono bg-brand/10 text-brand px-2 py-0.5 rounded text-[8px]">{saleData.invoice_number}</span>
                      </div>
                      <div className="flex justify-between items-end">
                        <span className="text-[8px] font-bold text-theme-sub uppercase tracking-widest">Total</span>
                        <span className="text-xl font-black text-theme-main tracking-tighter leading-none">{currency}{parseFloat(saleData.total_amount || 0).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 space-y-3">
                  <Button
                    variant="success"
                    size="md"
                    className="w-full py-4 group relative overflow-hidden"
                    onClick={handlePrint}
                  >
                    <Printer size={18} className="group-hover:scale-110 transition-transform" />
                    Print
                  </Button>
                  <button
                    onClick={() => setShowInvoice(false)}
                    className="w-full py-3 rounded-xl bg-theme-hover text-theme-sub font-black uppercase tracking-[0.2em] text-[10px] hover:bg-theme-surface hover:text-red-500 transition-all border border-theme-border active:scale-95"
                  >
                    Close
                  </button>
                </div>
              </div>

              {/* Right Side: Virtual Document Surface */}
              <div className="flex-1 overflow-hidden bg-theme-hover/50 p-4 flex justify-center items-center custom-scrollbar relative">
                <div className="absolute top-0 left-0 w-full h-full opacity-[0.02] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, var(--brand) 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>
                <div
                  className="shadow-2xl bg-white relative transition-all duration-500 transform-gpu origin-center"
                  style={{
                    maxHeight: '100%',
                    transform: selectedBillSize === '80mm' ? 'scale(0.85)' : selectedBillSize === 'A4' ? 'scale(0.35)' : 'scale(0.55)'
                  }}
                >
                  {selectedBillSize === '80mm' && (
                    <ThermalReceipt
                      ref={invoiceRef}
                      saleData={saleData}
                      cart={saleData.items || cart}
                      totalAmount={parseFloat(saleData.total_amount || totalAmount)}
                      subtotal={saleData.subtotal || (saleData.items || cart).reduce((sum, item) => sum + (item.unit_price * item.quantity), 0)}
                      itemDiscount={saleData.item_discount || (saleData.items || cart).reduce((sum, item) => sum + ((item.unit_price * item.quantity * item.discount_percent) / 100), 0)}
                      billDiscount={parseFloat(saleData.flat_discount || flatDiscount || 0)}
                      totalTax={saleData.total_tax || (saleData.items || cart).reduce((sum, item) => sum + ((item.unit_price * item.quantity * item.tax_percent) / 100), 0)}
                      settings={settings}
                    />
                  )}
                  {selectedBillSize === 'A4' && (
                    <A4Invoice
                      ref={invoiceRef}
                      saleData={saleData}
                      cart={saleData.items || cart}
                      totalAmount={parseFloat(saleData.total_amount || totalAmount)}
                      subtotal={saleData.subtotal || (saleData.items || cart).reduce((sum, item) => sum + (item.unit_price * item.quantity), 0)}
                      itemDiscount={saleData.item_discount || (saleData.items || cart).reduce((sum, item) => sum + ((item.unit_price * item.quantity * item.discount_percent) / 100), 0)}
                      billDiscount={parseFloat(saleData.flat_discount || flatDiscount || 0)}
                      totalTax={saleData.total_tax || (saleData.items || cart).reduce((sum, item) => sum + ((item.unit_price * item.quantity * item.tax_percent) / 100), 0)}
                      settings={settings}
                    />
                  )}
                  {selectedBillSize === 'A5' && (
                    <A5Invoice
                      ref={invoiceRef}
                      saleData={saleData}
                      cart={saleData.items || cart}
                      totalAmount={parseFloat(saleData.total_amount || totalAmount)}
                      subtotal={saleData.subtotal || (saleData.items || cart).reduce((sum, item) => sum + (item.unit_price * item.quantity), 0)}
                      itemDiscount={saleData.item_discount || (saleData.items || cart).reduce((sum, item) => sum + ((item.unit_price * item.quantity * item.discount_percent) / 100), 0)}
                      billDiscount={parseFloat(saleData.flat_discount || flatDiscount || 0)}
                      totalTax={saleData.total_tax || (saleData.items || cart).reduce((sum, item) => sum + ((item.unit_price * item.quantity * item.tax_percent) / 100), 0)}
                      settings={settings}
                    />
                  )}
                </div>
              </div>

              <button
                onClick={() => setShowInvoice(false)}
                className="absolute top-8 right-8 p-3 rounded-2xl bg-theme-surface shadow-2xl text-theme-main hover:text-red-500 transition-all md:hidden z-20"
              >
                <X size={24} />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Billing;
