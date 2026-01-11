import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { User, Lock, Eye, EyeOff, LogIn, ShieldCheck, Zap, Globe, Activity, Cpu } from "lucide-react";
import Logo from "../assets/Main.png";
import api from "../api/axios";
import { useSettings } from "../context/SettingsContext";
import Button from "../components/ui/Button";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const { refreshSettings } = useSettings();

  const handleLogin = async () => {
    setError("");
    if (!username || !password) {
      setError("Username and Password required");
      return;
    }

    try {
      setLoading(true);
      const response = await api.post("/login", { username, password });
      const { token, user } = response.data.data;

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));

      await refreshSettings();
      navigate("/home");
    } catch (err) {
      setError(err.response?.data?.message || "Login Failed");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") handleLogin();
  };

  return (
    <div className="w-screen min-h-screen flex flex-col justify-center items-center bg-[#0a0a0c] selection:bg-orange-500/30 overflow-hidden px-4 py-8 relative">
      {/* Immersive Background Nodes */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-5%] w-[40vw] h-[40vw] bg-orange-600/10 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-5%] w-[40vw] h-[40vw] bg-violet-600/5 rounded-full blur-[120px] animate-pulse delay-1000"></div>
        <div className="absolute top-[20%] right-[10%] w-[20vw] h-[20vw] bg-blue-600/5 rounded-full blur-[100px] animate-pulse delay-2000"></div>

        {/* Subtle Grid Pattern */}
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="glass-panel-premium rounded-[3rem] p-10 sm:p-14 border border-white/5 shadow-2xl relative overflow-hidden group">
          {/* Scanline Effect */}
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-transparent via-white/[0.02] to-transparent h-[200%] w-full -top-full animate-scanline"></div>

          <div className="relative z-10 space-y-12">
            {/* Entry Header */}
            <div className="text-center space-y-6">
              <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="flex justify-center"
              >
                <div className="relative group">
                  <div className="absolute inset-0 bg-orange-600/20 blur-3xl rounded-full opacity-50 group-hover:opacity-80 transition-opacity duration-1000"></div>
                  <img src={Logo} alt="Logo" className="relative z-10 w-32 h-auto drop-shadow-[0_0_15px_rgba(234,88,12,0.3)] group-hover:scale-105 transition-transform duration-700" />
                </div>
              </motion.div>
              <div>
                <h1 className="text-4xl font-black text-white uppercase tracking-tighter leading-none">Welcome Back</h1>
                <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em] mt-3 flex items-center justify-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-ping"></span>
                  Please sign in to continue
                </p>
              </div>
            </div>

            {/* Error Message */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center gap-3 overflow-hidden shadow-lg shadow-rose-500/5"
                >
                  <Zap size={16} className="flex-shrink-0 animate-bounce" />
                  <span className="text-[10px] font-black uppercase tracking-widest">{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Auth Form */}
            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-[10px] font-black text-white/40 uppercase tracking-widest ml-1">Username</label>
                <div className="relative group">
                  <User className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-orange-500 transition-colors" size={20} />
                  <input
                    type="text"
                    placeholder="Enter Username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    onKeyDown={handleKeyPress}
                    className="w-full h-16 pl-16 pr-6 bg-white/[0.03] border border-white/5 rounded-[1.5rem] text-white font-black uppercase text-sm focus:bg-white/[0.05] focus:border-orange-500 outline-none transition-all shadow-inner"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black text-white/40 uppercase tracking-widest ml-1">Password</label>
                <div className="relative group">
                  <Lock className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-orange-500 transition-colors" size={20} />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={handleKeyPress}
                    className="w-full h-16 pl-16 pr-14 bg-white/[0.03] border border-white/5 rounded-[1.5rem] text-white font-black uppercase text-sm focus:bg-white/[0.05] focus:border-orange-500 outline-none transition-all shadow-inner"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-6 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <Button
                onClick={handleLogin}
                disabled={loading}
                className={`w-full h-18 rounded-[1.8rem] text-base font-black uppercase tracking-[0.4em] shadow-2xl relative overflow-hidden group/btn ${loading ? 'opacity-50' : 'bg-orange-600 border-orange-600 shadow-orange-600/30'}`}
              >
                {loading ? (
                  <div className="flex items-center gap-3"><Activity size={20} className="animate-spin" /> Logging in...</div>
                ) : (
                  <div className="flex items-center gap-3"><LogIn size={20} /> Login</div>
                )}
                {/* Glow Overlay */}
                <div className="absolute inset-0 opacity-0 group-hover/btn:opacity-100 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-all duration-1000"></div>
              </Button>
            </div>

            {/* Footer Removed */}
          </div>
        </div>
      </motion.div>

      {/* Brand Signature */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="mt-12 text-center"
      >

        <p className="text-[8px] font-black text-white/20 uppercase tracking-[0.6em] mt-4">Powered by MACS Corporation</p>
      </motion.div>
    </div>
  );
}