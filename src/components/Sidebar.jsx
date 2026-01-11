import React, { useState, useEffect } from "react";
import {
  Settings,
  Home,
  LayoutDashboard,
  UtensilsCrossed,
  DollarSign,
  Package,
  LogOut,
  ChevronLeft,
  ChevronRight,
  User as UserIcon,
  Menu,
  X,
  ShoppingCart,
  Receipt,
  Store,
  Clock,
  Unlock,
  Lock,
  FileBarChart,
  Users,
  Undo2,
  Zap,
  Activity,
  ShieldCheck,
  Disc
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useSettings } from "../context/SettingsContext";
import api from "../api/axios";
import CashSessionModal from "./CashSessionModal";

const SIDEBAR_WIDTH = {
  FULL: 240,
  COLLAPSED: 70,
  HIDDEN: 0,
};

export default function SideBar({ onWidthChange, mobileOpen, setMobileOpen }) {
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);
  const [sessionStatus, setSessionStatus] = useState({ isOpen: false });
  const location = useLocation();
  const navigate = useNavigate();
  const { shopName, shopLogo, theme } = useSettings();

  const logoUrl = shopLogo && (shopLogo.startsWith('http') ? shopLogo : `${import.meta.env.VITE_API_BASE_URL}${shopLogo}`);

  useEffect(() => {
    fetchSessionStatus();
  }, []);

  const fetchSessionStatus = async () => {
    try {
      const res = await api.get("/cash-session/status");
      setSessionStatus(res.data.data);
    } catch (error) {
      console.error("Failed to fetch session status", error);
    }
  };

  const navItems = [
    { name: "Billing", icon: <Store size={22} />, path: "/home", desc: "Point of Sale" },
    { name: "Dashboard", icon: <Activity size={22} />, path: "/dashboard", desc: "Overview" },
    { name: "Inventory", icon: <Package size={22} />, path: "/inventory", desc: "Manage Items" },
    { name: "Purchases", icon: <ShoppingCart size={22} />, path: "/purchasing", desc: "Suppliers & Orders" },
    { name: "Expenses", icon: <Receipt size={22} />, path: "/expenses", desc: "Track Expenses" },
    { name: "Payroll", icon: <Users size={22} />, path: "/payroll", desc: "Staff & Salaries" },
    { name: "Reports", icon: <FileBarChart size={22} />, path: "/reports", desc: "Analytics" },
    { name: "Returns", icon: <Undo2 size={22} />, path: "/returns", desc: "Manage Returns" },
  ];

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const currentWidth = isMobile
    ? SIDEBAR_WIDTH.HIDDEN
    : collapsed
      ? SIDEBAR_WIDTH.COLLAPSED
      : SIDEBAR_WIDTH.FULL;

  useEffect(() => {
    if (onWidthChange) onWidthChange(currentWidth);
  }, [currentWidth, onWidthChange]);

  useEffect(() => {
    if (setMobileOpen) setMobileOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  const isActive = (path) => location.pathname === path;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-theme-sidebar/95 backdrop-blur-3xl border-l border-white/5 text-theme-main transition-all duration-500 overflow-hidden relative">
      {/* Dynamic Background Effect */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-brand/20 to-transparent"></div>
        <div className="absolute bottom-0 left-0 w-full h-64 bg-gradient-to-t from-violet-600/10 to-transparent"></div>
      </div>

      {/* Header Section */}
      {/* Header Section */}
      <div className={`relative z-10 flex transition-all duration-500 border-b border-white/10 ${collapsed ? 'flex-col items-center justify-center gap-2 py-4 h-auto' : 'flex-row items-center px-5 gap-4 h-20'}`}>

        {/* Toggle Button (Rounded Border) */}
        {!isMobile && (
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={`
              flex items-center justify-center flex-shrink-0 w-8 h-8 rounded-full border border-white/10 text-theme-light hover:text-brand hover:border-brand hover:bg-white/5 transition-all shadow-sm
              order-1 ${collapsed ? 'rotate-180' : ''}
            `}
          >
            <ChevronRight size={16} />
          </button>
        )}

        {/* Logo & Shop Name (Hidden when collapsed) */}
        {!collapsed && (
          <div
            className="flex items-center gap-3 transition-all duration-300 min-w-0 order-2 flex-1"
            onClick={() => navigate('/settings')}
          >
            <motion.div layoutId="logo" className="flex items-center gap-3 cursor-pointer group w-full overflow-hidden">
              <div className="relative w-10 h-10 rounded-xl bg-brand/10 border border-white/5 flex items-center justify-center shadow-sm overflow-hidden group-hover:border-brand transition-colors flex-shrink-0">
                {logoUrl ? <img src={logoUrl} className="w-full h-full object-cover" /> : <Store size={20} className="text-brand" />}
              </div>
              <div className="flex flex-col min-w-0">
                <h1 className="text-sm font-black text-theme-main tracking-tight uppercase truncate">
                  {shopName || 'OneCafe'}
                </h1>
                <p className="text-[9px] text-theme-light font-bold uppercase tracking-widest opacity-50 truncate">POS System</p>
              </div>
            </motion.div>
          </div>
        )}
      </div>



      {/* Menu Items */}
      <div className="flex-1 overflow-y-auto py-6 space-y-2 custom-scrollbar relative z-10 px-4">
        <nav className="space-y-1">
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`
                  relative flex items-center gap-3 transition-all duration-500 group
                  ${collapsed ? "justify-center w-10 h-10 mx-auto rounded-lg" : "px-3 py-2.5 rounded-xl mx-2"}
                  ${active
                    ? "bg-brand text-white shadow-lg shadow-brand/20"
                    : "text-theme-light hover:text-theme-main hover:bg-white/5"
                  }
                `}
                title={collapsed ? item.name : ""}
              >
                {/* Active Orbital Effect */}
                {active && !collapsed && (
                  <motion.div layoutId="nav-glow" className="absolute inset-0 bg-gradient-to-l from-white/10 to-transparent rounded-xl pointer-events-none" />
                )}

                <div className={`flex-shrink-0 transition-all duration-300 ${collapsed ? '' : 'mr-3'}`}>
                  {item.icon}
                </div>

                {!collapsed && (
                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] font-bold tracking-wide truncate">{item.name}</span>
                  </div>
                )}

                {/* Status Dot for Active Items in Collapsed Mode */}
                {active && collapsed && (
                  <motion.div layoutId="nav-dot" className="absolute -left-1 w-1 h-4 bg-white rounded-r-full shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section */}
      <div className={`p-6 space-y-3 relative z-10 ${collapsed ? 'px-2' : ''}`}>
        <div className={`h-[1px] w-full bg-white/5 ${collapsed ? 'mb-2' : 'mb-6'}`}></div>

        {/* Session Status Overlay */}
        <button
          onClick={() => setIsSessionModalOpen(true)}
          className={`
              w-full flex items-center transition-all duration-500 border active:scale-95
              ${collapsed ? 'justify-center w-10 h-10 mx-auto rounded-lg' : 'gap-3 px-3 py-2.5 rounded-xl mx-2'}
              ${sessionStatus.isOpen
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-500'}
            `}
        >
          <div className="flex-shrink-0">
            <Disc size={18} className={sessionStatus.isOpen ? 'animate-spin-slow' : ''} />
          </div>
          {!collapsed && (
            <div className="text-left flex-1">
              <span className="block text-[9px] font-black uppercase tracking-[0.25em] leading-none opacity-60 mb-1">System Status</span>
              <span className="text-[10px] font-black uppercase tracking-widest">{sessionStatus.isOpen ? 'Online' : 'Offline'}</span>
            </div>
          )}
        </button>

        {/* Action Controls */}
        <div className="flex flex-col gap-2">
          <button
            onClick={() => navigate('/settings')}
            className={`
                    flex items-center gap-3 transition-all duration-300 text-theme-light hover:text-theme-main
                    ${collapsed ? "justify-center w-10 h-10 mx-auto rounded-lg hover:bg-white/5" : "px-3 py-2.5 rounded-xl mx-2 hover:bg-white/5"}
                `}
          >
            <Settings size={18} className="transition-transform duration-500 group-hover:rotate-90" />
            {!collapsed && <span className="text-[10px] font-bold uppercase tracking-wider">Settings</span>}
          </button>
          <button
            onClick={handleLogout}
            className={`
                    flex items-center gap-3 transition-all duration-300 text-rose-500/60 hover:text-rose-500
                    ${collapsed ? "justify-center w-10 h-10 mx-auto rounded-lg hover:bg-rose-500/10" : "px-3 py-2.5 rounded-xl mx-2 hover:bg-rose-500/10"}
                `}
          >
            <LogOut size={18} />
            {!collapsed && <span className="text-[10px] font-bold uppercase tracking-wider">Logout</span>}
          </button>
        </div>
      </div>

    </div>
  );

  return (
    <>
      <AnimatePresence>
        {isMobile && mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-40 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside
        className={`
          fixed top-0 right-0 h-screen z-50 shadow-[0_0_80px_rgba(0,0,0,0.4)] transition-all duration-700 ease-[0.16, 1, 0.3, 1]
          ${isMobile
            ? (mobileOpen ? "translate-x-0 w-[240px]" : "translate-x-full w-[240px]")
            : (collapsed ? "w-[70px]" : "w-[240px]")
          }
        `}
      >
        <SidebarContent />
      </aside>

      <CashSessionModal
        isOpen={isSessionModalOpen}
        onClose={() => setIsSessionModalOpen(false)}
        onSessionChange={fetchSessionStatus}
      />
    </>
  );
}
