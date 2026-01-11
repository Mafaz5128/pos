import React from "react";
import { motion } from "framer-motion";

const variants = {
  primary: "bg-brand text-white shadow-[0_8px_20px_-6px_rgba(var(--brand-rgb),0.4)] hover:brightness-110 active:brightness-90",
  secondary: "bg-theme-surface border border-theme-border text-theme-main shadow-sm hover:bg-theme-hover active:bg-theme-sidebar",
  danger: "bg-red-500 text-white shadow-[0_8px_20px_-6px_rgba(239,35,60,0.4)] hover:bg-red-600 active:bg-red-700",
  ghost: "bg-transparent hover:bg-theme-hover text-theme-sub hover:text-theme-main active:bg-theme-sidebar",
  success: "bg-emerald-500 text-white shadow-[0_8px_20px_-6px_rgba(16,185,129,0.4)] hover:bg-emerald-600 active:bg-emerald-700",
};

const sizes = {
  sm: "px-4 py-2 text-[10px] tracking-widest",
  md: "px-6 py-3 text-[11px] tracking-[0.2em]",
  lg: "px-8 py-4 text-xs tracking-[0.25em]",
  icon: "p-3",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  disabled = false,
  loading = false,
  onClick,
  type = "button",
  ...props
}) {
  return (
    <motion.button
      whileHover={!disabled && !loading ? { scale: 1.02, y: -1 } : {}}
      whileTap={!disabled && !loading ? { scale: 0.98 } : {}}
      className={`
        relative inline-flex items-center justify-center font-black uppercase rounded-2xl transition-all duration-300
        disabled:opacity-50 disabled:cursor-not-allowed disabled:grayscale
        ${variants[variant]}
        ${sizes[size]}
        ${className}
      `}
      disabled={disabled || loading}
      onClick={onClick}
      type={type}
      {...props}
    >
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-inherit rounded-xl">
          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        </div>
      )}
      <span className={`flex items-center gap-2 ${loading ? 'opacity-0' : 'opacity-100'}`}>
        {children}
      </span>
    </motion.button>
  );
}
