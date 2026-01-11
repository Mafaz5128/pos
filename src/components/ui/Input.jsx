import React from "react";
import { Search } from "lucide-react";

export default function Input({
    label,
    error,
    icon: Icon,
    className = "",
    containerClassName = "",
    ...props
}) {
    return (
        <div className={`flex flex-col gap-2 ${containerClassName}`}>
            {label && (
                <label className="text-[10px] font-black text-theme-light uppercase tracking-widest ml-1">
                    {label}
                </label>
            )}
            <div className="relative group">
                {Icon && (
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-theme-light group-focus-within:text-brand transition-colors">
                        <Icon size={16} />
                    </div>
                )}
                <input
                    className={`
            w-full bg-theme-hover border border-theme-border rounded-2xl px-4 py-3
            text-theme-main placeholder:text-theme-light placeholder:opacity-40
            focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/5
            transition-all duration-300 group-hover:border-theme-light/30
            ${Icon ? 'pl-11' : ''}
            ${error ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/5' : ''}
            ${className}
          `}
                    {...props}
                />
            </div>
            {error && (
                <p className="text-xs text-red-400 ml-1 mt-0.5">{error}</p>
            )}
        </div>
    );
}
