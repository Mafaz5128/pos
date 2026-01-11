import React, { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";

export default function Layout({ shopName }) {
  const [sidebarWidth, setSidebarWidth] = useState(240);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-[#0a0a0c] text-theme-main selection:bg-brand/30 transition-colors duration-500 overflow-x-hidden relative">

      {/* Global Immersive Background Layer */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 right-0 w-[60vw] h-[60vw] bg-brand/5 rounded-full blur-[150px] animate-pulse"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-violet-600/5 rounded-full blur-[150px] animate-pulse delay-1000"></div>
        <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '60px 60px' }}></div>
      </div>

      {/* Global Scanline Effect */}
      <div className="fixed inset-0 pointer-events-none z-[100] opacity-[0.03] bg-gradient-to-b from-transparent via-white/5 to-transparent h-[200%] w-full -top-full animate-scanline"></div>

      {/* Main Framework Chassis */}
      <div
        className="flex-1 min-h-screen flex flex-col transition-all duration-700 ease-[0.16, 1, 0.3, 1] relative z-10"
        style={{ marginRight: sidebarWidth }}
      >
        <TopBar
          onMenuClick={() => setMobileOpen(true)}
          showMenuButton={true}
        />

        <main className={`flex-1 overflow-x-hidden custom-scrollbar relative z-10 ${location.pathname === '/home' ? 'p-0' : 'p-2 lg:p-4'}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, x: 30, filter: 'blur(15px)' }}
              animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, x: -30, filter: 'blur(15px)' }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="h-full"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <Sidebar
        shopName={shopName}
        onWidthChange={setSidebarWidth}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />
    </div>
  );
}
