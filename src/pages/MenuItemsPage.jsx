import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import api from "../api/axios";
import { useSettings } from "../context/SettingsContext";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  Package,
  Layers,
  BarChart2,
  Search,
  Plus,
  Edit2,
  AlertCircle,
  X,
  Trash2,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Tag,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  MoreVertical
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const InventoryManagement = () => {
  const { currency, theme } = useSettings();
  const [activeTab, setActiveTab] = useState("items");
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const [editingItem, setEditingItem] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editingStock, setEditingStock] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState({ id: null, name: '', type: '' });

  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(50);

  const [itemForm, setItemForm] = useState({
    item_name: "", category_id: "", barcode: "",
    cost_price: 0, selling_price: 0, default_discount: 0,
    tax: 0, is_stock_item: "YES", image_url: ""
  });

  const [categoryForm, setCategoryForm] = useState({
    category_name: "", description: "", default_discount: 0, default_tax: 0, image: null
  });

  const [stockForm, setStockForm] = useState({ quantity: 0, reorder_level: 10 });
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    fetchData();
  }, []);

  const resetItemForm = () => {
    setEditingItem(null);
    setItemForm({
      item_name: "", category_id: "", barcode: "",
      cost_price: 0, selling_price: 0, default_discount: 0,
      tax: 0, is_stock_item: "YES", image_url: ""
    });
  };

  const resetCategoryForm = () => {
    setEditingCategory(null);
    setCategoryForm({
      category_name: "", description: "", default_discount: 0, default_tax: 0, image: null
    });
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [itemsRes, catRes, invRes] = await Promise.all([
        api.get("/items"),
        api.get("/categories"),
        api.get("/inventory")
      ]);
      setItems(itemsRes.data.data || []);
      setCategories(catRes.data.data || []);
      setInventory(invRes.data.data || []);
    } catch (err) {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const getImageUrl = (url) => {
    if (!url) return null;
    return url.startsWith('/') ? `${API_BASE_URL}${url}` : `${API_BASE_URL}/${url}`;
  };

  const handleItemSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    Object.keys(itemForm).forEach(key => {
      if (key === 'is_stock_item') formData.append(key, itemForm[key] === "YES" ? 1 : 0);
      else formData.append(key, itemForm[key]);
    });

    try {
      if (editingItem) {
        await api.put(`/items/${editingItem.id}`, formData);
        toast.success("Item updated successfully");
      } else {
        await api.post("/items", formData);
        toast.success("New item added");
      }
      fetchData();
      setItemModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Operation failed");
    }
  };

  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    try {
      let res;
      if (editingCategory) {
        await api.put(`/categories/${editingCategory.id}`, categoryForm);
        res = { data: { data: { category_id: editingCategory.id } } };
        toast.success("Category updated successfully");
      } else {
        res = await api.post("/categories", categoryForm);
        toast.success("Category added successfully");
      }

      const categoryId = res.data.data.category_id || res.data.data.id;
      if (categoryForm.image) {
        const imgData = new FormData();
        imgData.append("image", categoryForm.image);
        await api.post(`/categories/${categoryId}/image`, imgData);
      }
      fetchData();
      setCategoryModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Operation failed");
    }
  };

  const handleStockUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/inventory/${editingStock.id}`, stockForm);
      toast.success("Stock updated successfully");
      fetchData();
      setStockModalOpen(false);
    } catch (err) {
      toast.error("Update failed");
    }
  };

  const handleDeleteItem = (id, name) => {
    setDeleteTarget({ id, name, type: 'item' });
    setDeleteModalOpen(true);
  };

  const handleDeleteCategory = (id, name) => {
    setDeleteTarget({ id, name, type: 'category' });
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    try {
      if (deleteTarget.type === 'item') {
        await api.delete(`/items/${deleteTarget.id}`);
        toast.success("Item deleted successfully");
      } else if (deleteTarget.type === 'category') {
        await api.delete(`/categories/${deleteTarget.id}`);
        toast.success("Category deleted successfully");
      }
      fetchData();
      setDeleteModalOpen(false);
    } catch (err) {
      const msg = err.response?.data?.message || "Action failed";
      toast.error(msg);
    }
  };

  const handleToggleItemStatus = async (id) => {
    try {
      await api.patch(`/items/${id}/status`);
      toast.info("Status toggled");
      fetchData();
    } catch (err) {
      toast.error("Failed to toggle status");
    }
  };

  const handleToggleCategoryStatus = async (id) => {
    try {
      await api.patch(`/categories/${id}/status`);
      toast.info("Status toggled");
      fetchData();
    } catch (err) {
      toast.error("Failed to toggle status");
    }
  };

  const filteredItems = items.filter(i => {
    const matchesSearch = i.item_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.item_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.barcode?.includes(searchTerm);
    const matchesCategory = selectedCategory === "all" || i.category_id.toString() === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const filteredCategories = categories.filter(c =>
    c.category_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredInventory = inventory.filter(inv => {
    const item = items.find(i => i.item_code === inv.item_code);
    return item?.item_name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const paginatedData = () => {
    const data = activeTab === 'items' ? filteredItems : (activeTab === 'categories' ? filteredCategories : filteredInventory);
    return data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  };

  const totalPages = () => {
    const data = activeTab === 'items' ? filteredItems : (activeTab === 'categories' ? filteredCategories : filteredInventory);
    return Math.ceil(data.length / itemsPerPage);
  };

  return (
    <div className="space-y-1 pb-10 animate-fade-in min-h-screen flex flex-col px-2">
      <ToastContainer theme="dark" position="top-right" />

      {/* Header Area - Larger & More Prominent */}
      <div className="flex-none flex flex-row justify-between items-center bg-theme-surface/40 backdrop-blur-md p-3 rounded-xl border border-theme-border shadow-sm mb-2">
        <div>
          <p className="text-sm font-black text-theme-light uppercase tracking-tighter opacity-70 px-2">Menu Items & Inventory Control</p>
        </div>

        <div className="flex gap-1 bg-theme-hover p-1 rounded-lg border border-theme-border">
          {[
            { id: 'items', label: 'Items', icon: Tag },
            { id: 'categories', label: 'Categories', icon: Layers },
            { id: 'stocks', label: 'Inventory', icon: BarChart2 },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setCurrentPage(1); }}
              className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all font-bold text-[11px] uppercase tracking-tighter ${activeTab === tab.id
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                : 'text-theme-light hover:text-theme-main hover:bg-theme-surface'
                }`}
            >
              <tab.icon size={14} /> {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Metrics Dashboard - Larger Boxes */}
      <div className="flex-none flex flex-wrap gap-2 animate-fade-in mb-2">
        <div className="flex-1 min-w-[140px] bg-theme-surface/40 border border-theme-border rounded-xl p-3 flex items-center gap-3">
          <div className="p-2 bg-orange-500/10 text-orange-500 rounded-lg"><Zap size={18} /></div>
          <div>
            <p className="text-[9px] font-bold text-theme-light uppercase tracking-tighter opacity-50 leading-none mb-1">Total Count</p>
            <h3 className="text-xl font-black text-theme-main leading-none">{activeTab === 'items' ? items.length : (activeTab === 'categories' ? categories.length : inventory.length)}</h3>
          </div>
        </div>

        {activeTab === 'stocks' && (
          <div className="flex-1 min-w-[140px] bg-theme-surface/40 border border-red-500/20 rounded-xl p-3 flex items-center gap-3">
            <div className="p-2 bg-red-500/10 text-red-500 rounded-lg"><AlertCircle size={18} /></div>
            <div>
              <p className="text-[9px] font-bold text-red-500/60 uppercase tracking-tighter leading-none mb-1">Stock Alerts</p>
              <h3 className="text-xl font-black text-red-500 leading-none">{inventory.filter(i => i.quantity <= i.reorder_level).length}</h3>
            </div>
          </div>
        )}

        <div className="flex-1 min-w-[140px] bg-theme-surface/40 border border-theme-border rounded-xl p-3 flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg"><Layers size={18} /></div>
          <div>
            <p className="text-[9px] font-bold text-theme-light uppercase tracking-tighter opacity-50 leading-none mb-1">System Health</p>
            <h3 className="text-xl font-black text-emerald-500 leading-none border-none">Active</h3>
          </div>
        </div>

        <div className="flex-1 min-w-[140px] bg-gradient-brand text-white rounded-xl p-3 flex items-center gap-3 shadow-md">
          <div className="p-2 bg-white/20 rounded-lg"><BarChart2 size={18} /></div>
          <div>
            <p className="text-[9px] font-bold uppercase tracking-tighter opacity-80 leading-none mb-1">Inventory Value</p>
            <h3 className="text-xl font-black leading-none">
              {currency} {items.reduce((sum, item) => sum + (parseFloat(item.cost_price || 0) * (inventory.find(i => i.item_code === item.item_code)?.quantity || 0)), 0).toLocaleString()}
            </h3>
          </div>
        </div>
      </div>

      {/* Main Operations Card */}
      <Card className="flex flex-col p-0 border border-theme-border shadow-xl relative">
        {/* Filter Bar - Sticky & Solid - Fixed Height 50px */}
        <div className="h-[50px] px-3 flex flex-row justify-between items-center gap-2 border-b border-theme-border bg-theme-surface sticky top-0 z-40 shadow-sm">
          <div className="relative group flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-light group-focus-within:text-orange-500 transition-colors" size={14} />
            <input
              type="text"
              placeholder="Filter items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-9 pl-9 pr-3 bg-theme-hover border border-theme-border rounded-lg text-theme-main placeholder:text-theme-light placeholder:opacity-40 focus:bg-theme-surface focus:border-orange-500 outline-none transition-all text-[11px] font-bold"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-none">
            {activeTab === 'items' && (
              <select
                className="h-9 bg-theme-hover border border-theme-border rounded-lg px-2 text-[10px] font-bold text-theme-main focus:border-orange-500 outline-none transition-all"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="all">All Categories</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.category_name}</option>)}
              </select>
            )}
            <Button
              variant="secondary"
              className="h-9 px-3 border text-[10px]"
              onClick={() => { setSearchTerm(""); setSelectedCategory("all"); }}
            >
              <Filter size={12} /> Clear
            </Button>
            {activeTab !== 'stocks' && (
              <Button
                size="sm"
                onClick={() => {
                  if (activeTab === 'items') { resetItemForm(); setItemModalOpen(true); }
                  else { resetCategoryForm(); setCategoryModalOpen(true); }
                }}
                className="h-9 px-4 bg-orange-500 border-none text-[10px] font-bold"
              >
                <Plus size={12} /> {activeTab === 'items' ? 'Add' : 'New'}
              </Button>
            )}
          </div>
        </div>

        {/* Dynamic Table Section */}
        <div className="relative min-h-[500px]">
          <table className="w-full text-left border-collapse table-fixed">
            <thead className="bg-theme-surface text-theme-main sticky top-[50px] z-30 shadow-md border-b border-theme-border">
              <tr className="text-[10px] font-black uppercase tracking-widest text-theme-light">
                {activeTab === 'items' && (
                  <>
                    <th className="p-3 pl-4 w-[300px]">Item Detail</th>
                    <th className="p-3 hidden md:table-cell w-[150px]">Category</th>
                    <th className="p-3 text-right w-[120px]">Price</th>
                    <th className="p-3 text-center hidden sm:table-cell w-[120px]">Type</th>
                    <th className="p-3 text-center w-[120px]">Status</th>
                    <th className="p-3 text-right pr-4 w-[120px]">Actions</th>
                  </>
                )}
                {activeTab === 'categories' && (
                  <>
                    <th className="p-3 pl-4 w-[300px]">Category Name</th>
                    <th className="p-3 hidden md:table-cell">Description</th>
                    <th className="p-3 text-center w-[150px]">Discount / Tax</th>
                    <th className="p-3 text-center w-[120px]">Status</th>
                    <th className="p-3 text-right pr-4 w-[120px]">Actions</th>
                  </>
                )}
                {activeTab === 'stocks' && (
                  <>
                    <th className="p-3 pl-4 w-[350px]">Item Name</th>
                    <th className="p-3 text-center w-[120px]">In Hand</th>
                    <th className="p-3 text-center hidden sm:table-cell w-[120px]">Alert</th>
                    <th className="p-3 text-center w-[120px]">Status</th>
                    <th className="p-3 text-right pr-4 w-[120px]">Update</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-theme-border/30 text-xs">
              {paginatedData().map((entry, idx) => {
                if (activeTab === 'items') {
                  return (
                    <tr key={`item-${entry.id}`} className="hover:bg-theme-hover/50 transition-all group border-b border-theme-border/10">
                      <td className="p-3 pl-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-theme-hover border border-theme-border flex items-center justify-center overflow-hidden relative flex-shrink-0">
                            {entry.image_url ? (
                              <img src={getImageUrl(entry.image_url)} className="w-full h-full object-cover" alt="" />
                            ) : (
                              <Package size={16} className="text-theme-light opacity-30" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-black text-theme-main tracking-tight uppercase leading-none truncate text-[12px] mb-1">{entry.item_name}</p>
                            <p className="text-[10px] font-bold text-theme-light uppercase tracking-widest opacity-40">
                              {entry.item_code}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 hidden md:table-cell">
                        <span className="text-[10px] font-bold text-theme-light uppercase tracking-widest bg-theme-hover/50 px-3 py-1 rounded-lg border border-theme-border/50">
                          {entry.category_name || 'NONE'}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex flex-col items-end leading-none">
                          <span className="font-black text-theme-main text-[13px] tracking-tight">{currency} {parseFloat(entry.selling_price).toLocaleString()}</span>
                        </div>
                      </td>
                      <td className="p-3 text-center hidden sm:table-cell">
                        <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest border ${entry.is_stock_item ? 'bg-indigo-500/5 border-indigo-500/20 text-indigo-500' : 'bg-purple-500/5 border-purple-500/20 text-purple-500'}`}>
                          {entry.is_stock_item ? 'Stock' : 'Non-Stock'}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => handleToggleItemStatus(entry.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest border transition-all hover:scale-105 active:scale-95 ${entry.status === 'ACTIVE' ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-500' : 'bg-red-500/5 border-red-500/20 text-red-500'}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${entry.status === 'ACTIVE' ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]' : 'bg-red-500'}`}></span>
                          {entry.status === 'ACTIVE' ? 'ACTIVE' : 'DEACTIVE'}
                        </button>
                      </td>
                      <td className="p-1 text-right pr-3">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => { setEditingItem(entry); setItemForm({ ...entry, is_stock_item: entry.is_stock_item ? "YES" : "NO", image_url: "" }); setItemModalOpen(true); }}
                            className="p-2 rounded-lg bg-theme-hover text-theme-light hover:bg-orange-500 hover:text-white transition-all border border-theme-border"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(entry.id, entry.item_name)}
                            className="p-2 rounded-lg bg-theme-hover text-red-400 hover:bg-red-500 hover:text-white transition-all border border-theme-border"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                } else if (activeTab === 'categories') {
                  return (
                    <tr key={`cat-${entry.id}`} className="hover:bg-theme-hover/50 transition-all group border-b border-theme-border/10">
                      <td className="p-3 pl-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-theme-hover border border-theme-border flex items-center justify-center overflow-hidden flex-shrink-0">
                            {entry.image_url ? (
                              <img src={getImageUrl(entry.image_url)} className="w-full h-full object-cover" alt="" />
                            ) : (
                              <Layers size={18} className="text-theme-light opacity-30" />
                            )}
                          </div>
                          <p className="font-black text-theme-main tracking-tight uppercase text-[12px] leading-none">{entry.category_name}</p>
                        </div>
                      </td>
                      <td className="p-3 hidden md:table-cell">
                        <p className="text-[10px] font-medium text-theme-light/60 uppercase tracking-tight leading-none truncate max-w-[250px]">
                          {entry.description || 'No description'}
                        </p>
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex flex-row gap-2 justify-center leading-none">
                          <span className="text-emerald-500 font-black text-[10px]">-{entry.default_discount}%</span>
                          <span className="text-indigo-500 font-black text-[10px]">T:{entry.default_tax}%</span>
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => handleToggleCategoryStatus(entry.id)}
                          className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest border transition-all hover:scale-105 active:scale-95 ${entry.is_active ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-500' : 'bg-red-500/5 border-red-500/20 text-red-500'}`}
                        >
                          {entry.is_active ? 'ACTIVE' : 'DEACTIVE'}
                        </button>
                      </td>
                      <td className="p-3 text-right pr-4">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => { setEditingCategory(entry); setCategoryForm({ ...entry, image: null }); setCategoryModalOpen(true); }}
                            className="p-2 rounded-lg bg-theme-hover text-theme-light hover:bg-orange-500 hover:text-white transition-all border border-theme-border"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteCategory(entry.id, entry.category_name)}
                            className="p-2 rounded-lg bg-theme-hover text-red-400 hover:bg-red-500 hover:text-white transition-all border border-theme-border"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                } else {
                  const item = items.find(i => i.item_code === entry.item_code);
                  if (!item) return null;
                  const isLow = entry.quantity <= entry.reorder_level;
                  return (
                    <tr key={`stock-${entry.id}`} className="hover:bg-theme-hover/50 transition-all group border-b border-theme-border/10">
                      <td className="p-3 pl-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-2 h-2 rounded-full ${isLow ? 'bg-red-500 shadow-lg shadow-red-500/50 animate-pulse' : 'bg-emerald-500'}`}></div>
                          <div>
                            <p className="font-black text-theme-main tracking-tight uppercase text-[12px] leading-none mb-1">{item.item_name}</p>
                            <p className="text-[9px] font-bold text-theme-light uppercase tracking-widest opacity-40 leading-none">{entry.item_code}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <span className={`font-black text-[13px] tracking-tight leading-none ${isLow ? 'text-red-500' : 'text-emerald-500'}`}>
                          {entry.quantity}
                        </span>
                      </td>
                      <td className="p-3 text-center hidden sm:table-cell text-theme-light font-bold text-[10px] tracking-widest opacity-40">{entry.reorder_level}</td>
                      <td className="p-3 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest border ${isLow ? 'bg-red-500/5 border-red-500/20 text-red-500' : 'bg-emerald-500/5 border-emerald-500/20 text-emerald-500'}`}>
                          {isLow ? 'Low' : 'OK'}
                        </span>
                      </td>
                      <td className="p-3 text-right pr-4">
                        <button
                          onClick={() => { setEditingStock(entry); setStockForm({ quantity: entry.quantity, reorder_level: entry.reorder_level }); setStockModalOpen(true); }}
                          className="p-2 rounded-lg bg-theme-hover text-orange-500 hover:bg-orange-500 hover:text-white transition-all border border-theme-border"
                        >
                          <Zap size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                }
              })}
            </tbody>
          </table>
        </div>

        {/* Advanced Pagination */}
        <div className="flex-none p-2 border-t border-theme-border bg-theme-surface/60 flex flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold text-theme-light uppercase tracking-wider opacity-40">Pages</span>
            <div className="flex gap-1">
              {[1, 2, 3].map(i => <div key={i} className={`w-1 h-1 rounded-full ${i <= totalPages() ? 'bg-orange-500' : 'bg-theme-border'}`}></div>)}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold text-theme-main uppercase tracking-widest">{currentPage}/{totalPages() || 1}</span>
            <div className="flex gap-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => prev - 1)}
                className="p-1.5 rounded-lg bg-theme-hover text-theme-light hover:text-orange-500 disabled:opacity-20 transition-all border border-theme-border"
              >
                <ChevronLeft size={12} />
              </button>
              <button
                disabled={currentPage >= totalPages()}
                onClick={() => setCurrentPage(prev => prev + 1)}
                className="p-1.5 rounded-lg bg-theme-hover text-theme-light hover:text-orange-500 disabled:opacity-20 transition-all border border-theme-border"
              >
                <ChevronRight size={12} />
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* MODALS SECTION */}
      {createPortal(
        <div className={theme}>
          <AnimatePresence>
            {/* ITEM MODAL */}
            {itemModalOpen && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/60 backdrop-blur-xl"
                  onClick={() => setItemModalOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 30 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 30 }}
                  className="glass-panel-premium w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-[2.5rem] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] border border-theme-border relative custom-scrollbar bg-theme-surface"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="p-6 border-b border-theme-border bg-theme-surface/80 flex justify-between items-center sticky top-0 z-10 backdrop-blur-md">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shadow-inner"><Package size={20} /></div>
                      <div>
                        <h2 className="text-lg font-black text-theme-main uppercase tracking-tighter">{editingItem ? 'Update Item' : 'Add Item'}</h2>
                        <p className="text-[9px] font-bold text-theme-light uppercase tracking-wider opacity-60">System Configuration</p>
                      </div>
                    </div>
                    <button onClick={() => setItemModalOpen(false)} className="w-10 h-10 rounded-xl bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light hover:text-red-500 transition-all shadow-sm"><X size={18} /></button>
                  </div>

                  <form onSubmit={handleItemSubmit} className="p-8 space-y-6">
                    <div className="flex flex-col md:flex-row gap-6">
                      <div className="md:w-1/3 flex flex-col gap-4">
                        <div className="aspect-square rounded-[1.5rem] bg-theme-hover border-2 border-dashed border-theme-border flex items-center justify-center overflow-hidden relative group cursor-pointer shadow-inner hover:border-orange-500/50 transition-colors">
                          {itemForm.image_url ? (
                            <img src={typeof itemForm.image_url === 'string' ? getImageUrl(itemForm.image_url) : URL.createObjectURL(itemForm.image_url)} alt="Preview" className="w-full h-full object-cover" />
                          ) : (
                            <div className="flex flex-col items-center gap-2 opacity-30 group-hover:opacity-100 transition-opacity text-theme-main">
                              <ImageIcon size={40} />
                              <span className="text-[9px] font-black uppercase tracking-widest text-center">Upload Art</span>
                            </div>
                          )}
                          <input
                            type="file"
                            className="absolute inset-0 opacity-0 cursor-pointer"
                            onChange={(e) => e.target.files[0] && setItemForm({ ...itemForm, image_url: e.target.files[0] })}
                          />
                        </div>
                        <div className="p-4 rounded-2xl bg-theme-surface/50 border border-theme-border">
                          <div className="flex justify-between items-center text-[10px] font-bold">
                            <span className="text-theme-light uppercase opacity-50">Type</span>
                            <span className={`uppercase tracking-widest px-2 py-0.5 rounded-md border ${itemForm.is_stock_item === "YES" ? "bg-indigo-500/10 text-indigo-500 border-indigo-500/20" : "bg-purple-500/10 text-purple-500 border-purple-500/20"}`}>{itemForm.is_stock_item === "YES" ? "Stock" : "Service"}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex-1 space-y-5">
                        <div className="grid grid-cols-1 gap-4">
                          <Input label="Item Name" value={itemForm.item_name} onChange={e => setItemForm({ ...itemForm, item_name: e.target.value })} placeholder="E.g. Double Cheeseburger" className="h-11 text-xs font-bold" />
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-theme-light uppercase tracking-wider ml-1">Section Assignment</label>
                            <div className="relative">
                              <select
                                className="w-full h-11 bg-theme-hover border border-theme-border rounded-xl px-4 text-theme-main font-bold text-xs focus:border-orange-500 transition-all appearance-none outline-none"
                                value={itemForm.category_id}
                                onChange={e => setItemForm({ ...itemForm, category_id: e.target.value })}
                              >
                                <option value="">Select Section...</option>
                                {categories.map(c => <option key={c.id} value={c.id} className="bg-theme-surface text-theme-main">{c.category_name}</option>)}
                              </select>
                              <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 text-theme-light rotate-90 pointer-events-none" size={14} />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <Input label="Selling Price" type="number" step="0.01" value={itemForm.selling_price} onChange={e => setItemForm({ ...itemForm, selling_price: e.target.value })} className="h-11 text-xs font-bold" />
                          <Input label="Cost Price" type="number" step="0.01" value={itemForm.cost_price} onChange={e => setItemForm({ ...itemForm, cost_price: e.target.value })} className="h-11 text-xs font-bold" />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <Input label="Barcode ID" value={itemForm.barcode} onChange={e => setItemForm({ ...itemForm, barcode: e.target.value })} className="h-11 text-xs font-bold" />
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-theme-light uppercase tracking-wider ml-1">Configuration</label>
                            <div className="relative">
                              <select
                                className="w-full h-11 bg-theme-hover border border-theme-border rounded-xl px-4 text-theme-main font-bold text-xs focus:border-orange-500 transition-all appearance-none outline-none"
                                value={itemForm.is_stock_item}
                                onChange={e => setItemForm({ ...itemForm, is_stock_item: e.target.value })}
                              >
                                <option value="YES">Track Stock</option>
                                <option value="NO">Non-Stock Item</option>
                              </select>
                              <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 text-theme-light rotate-90 pointer-events-none" size={14} />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-6 flex justify-end gap-3 border-t border-theme-border">
                      <Button variant="ghost" className="px-6 h-11 text-xs font-black uppercase tracking-wider opacity-60 hover:opacity-100" onClick={() => setItemModalOpen(false)}>Discard</Button>
                      <Button type="submit" className="px-8 h-11 bg-orange-500 border-none text-xs font-black uppercase tracking-wider shadow-lg shadow-orange-500/20">Save Item</Button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}

            {/* CATEGORY MODAL */}
            {categoryModalOpen && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/60 backdrop-blur-xl"
                  onClick={() => setCategoryModalOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 30 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 30 }}
                  className="glass-panel-premium w-full max-w-md rounded-[2.5rem] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] border border-theme-border relative overflow-hidden bg-theme-surface"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="p-6 border-b border-theme-border bg-theme-surface/80 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shadow-inner"><Layers size={20} /></div>
                      <h2 className="text-lg font-black text-theme-main uppercase tracking-tighter">{editingCategory ? 'Update Section' : 'Add Section'}</h2>
                    </div>
                    <button onClick={() => setCategoryModalOpen(false)} className="w-10 h-10 rounded-xl bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light hover:text-red-500 transition-all shadow-sm"><X size={18} /></button>
                  </div>
                  <form onSubmit={handleCategorySubmit} className="p-8 space-y-5">
                    <div className="flex items-center gap-4 p-4 rounded-2xl bg-theme-hover border border-theme-border relative overflow-hidden group">
                      <div className="w-16 h-16 rounded-2xl bg-theme-surface border border-dashed border-theme-border flex items-center justify-center overflow-hidden flex-shrink-0 relative">
                        {categoryForm.image && categoryForm.image instanceof File ? (
                          <img src={URL.createObjectURL(categoryForm.image)} alt="Preview" className="w-full h-full object-cover" />
                        ) : editingCategory && editingCategory.image_url ? (
                          <img src={getImageUrl(editingCategory.image_url)} alt="Current" className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="text-theme-light opacity-20" size={24} />
                        )}
                        <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => e.target.files[0] && setCategoryForm({ ...categoryForm, image: e.target.files[0] })} />
                      </div>
                      <div>
                        <p className="text-xs font-black uppercase tracking-widest text-theme-main">Symbol Icon</p>
                        <p className="text-[9px] font-bold text-theme-light opacity-50 leading-tight mt-1">Visual identifier used in<br /> the terminal grid.</p>
                      </div>
                    </div>

                    <Input label="Section Title" value={categoryForm.category_name} onChange={e => setCategoryForm({ ...categoryForm, category_name: e.target.value })} className="h-10 text-xs" />
                    <Input label="Description" value={categoryForm.description} onChange={e => setCategoryForm({ ...categoryForm, description: e.target.value })} className="h-10 text-xs" />

                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Discount %" type="number" value={categoryForm.default_discount} onChange={e => setCategoryForm({ ...categoryForm, default_discount: e.target.value })} className="h-10 text-xs" />
                      <Input label="Tax %" type="number" value={categoryForm.default_tax} onChange={e => setCategoryForm({ ...categoryForm, default_tax: e.target.value })} className="h-10 text-xs" />
                    </div>

                    <div className="pt-6 flex justify-end gap-3 border-t border-theme-border">
                      <Button variant="ghost" className="px-6 h-10 text-xs font-bold" onClick={() => setCategoryModalOpen(false)}>Abort</Button>
                      <Button type="submit" className="px-8 h-10 bg-orange-500 border-none text-xs font-bold shadow-lg shadow-orange-500/20">Authorize Change</Button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}

            {/* STOCK CALIBRATION MODAL */}
            {stockModalOpen && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/60 backdrop-blur-xl"
                  onClick={() => setStockModalOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 30 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 30 }}
                  className="glass-panel-premium w-full max-w-sm rounded-[2.5rem] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] border border-theme-border relative overflow-hidden bg-theme-surface"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="p-6 border-b border-theme-border bg-theme-surface/80 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shadow-inner"><BarChart2 size={20} /></div>
                      <h2 className="text-lg font-black text-theme-main uppercase tracking-tighter">Update Stock</h2>
                    </div>
                    <button onClick={() => setStockModalOpen(false)} className="w-10 h-10 rounded-xl bg-theme-hover border border-theme-border flex items-center justify-center text-theme-light hover:text-red-500 transition-all shadow-sm"><X size={18} /></button>
                  </div>
                  <div className="p-8 space-y-6">
                    <div className="p-6 rounded-[1.5rem] bg-orange-500 text-white shadow-xl shadow-orange-500/20 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-3xl -mr-12 -mt-12"></div>
                      <p className="text-[10px] font-bold uppercase tracking-wider opacity-80 mb-1">Item Name</p>
                      <h3 className="text-xl font-black tracking-tighter uppercase drop-shadow-md">
                        {items.find(i => i.id === editingStock?.item_id)?.item_name}
                      </h3>
                      <Zap size={48} className="absolute -bottom-4 -right-4 opacity-10 group-hover:scale-110 transition-transform duration-700" />
                    </div>

                    <form onSubmit={handleStockUpdate} className="space-y-5">
                      <Input label="Current Stock" type="number" value={stockForm.quantity} onChange={e => setStockForm({ ...stockForm, quantity: e.target.value })} icon={Package} />
                      <Input label="Low Stock Alert Level" type="number" value={stockForm.reorder_level} onChange={e => setStockForm({ ...stockForm, reorder_level: e.target.value })} icon={AlertCircle} />

                      <div className="pt-6 flex justify-end gap-3 border-t border-theme-border">
                        <Button variant="ghost" size="lg" onClick={() => setStockModalOpen(false)} className="flex-1 h-11 text-xs font-bold">Cancel</Button>
                        <Button type="submit" size="lg" className="flex-1 h-11 bg-orange-500 border-orange-500 shadow-orange-500/20 px-0 text-xs font-bold">Update Stock</Button>
                      </div>
                    </form>
                  </div>
                </motion.div>
              </div>
            )}

            {/* DELETE CONFIRMATION MODAL */}
            {deleteModalOpen && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/60 backdrop-blur-xl"
                  onClick={() => setDeleteModalOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 30 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 30 }}
                  className="glass-panel-premium w-full max-w-sm rounded-[2.5rem] shadow-[0_50px_100px_-20px_rgba(239,68,68,0.3)] border border-red-500/30 overflow-hidden bg-theme-surface"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="p-8 flex flex-col items-center text-center space-y-6">
                    <div className="w-24 h-24 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center shadow-inner animate-pulse">
                      <AlertCircle size={48} />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-theme-main uppercase tracking-tighter">Confirm Delete</h3>
                      <p className="text-xs font-bold text-theme-light mt-3 px-4 leading-relaxed opacity-80">
                        Are you sure you want to delete <br />
                        <span className="text-red-500 font-extrabold text-sm decoration-red-500/30 underline underline-offset-4">"{deleteTarget.name}"</span>?
                      </p>
                    </div>
                    <div className="flex gap-3 w-full pt-6 border-t border-theme-border">
                      <Button variant="ghost" size="lg" onClick={() => setDeleteModalOpen(false)} className="flex-1 h-12 text-xs font-bold">Cancel</Button>
                      <Button onClick={confirmDelete} size="lg" className="flex-1 h-12 bg-red-500 border-red-500 shadow-red-500/30 hover:bg-red-600 text-xs font-bold">Delete Item</Button>
                    </div>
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

export default InventoryManagement;