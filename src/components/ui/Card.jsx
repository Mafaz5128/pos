import React from "react";
import { motion } from "framer-motion";

export default function Card({ children, className = "", hover = false, ...props }) {
    return (
        <motion.div
            className={`
        glass-panel-premium rounded-3xl p-6 transition-all duration-300
        ${hover ? "hover-lift active-press cursor-pointer" : ""}
        ${className}
      `}
            {...props}
        >
            {children}
        </motion.div>
    );
}
