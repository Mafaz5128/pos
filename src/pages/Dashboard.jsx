import React, { useEffect, useState } from "react";
import { Bar, Line, Doughnut } from "react-chartjs-2";
import { useSettings } from "../context/SettingsContext";
import {
  Chart as ChartJS,
  LineElement,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
  ArcElement,
  Title
} from "chart.js";
import {
  TrendingUp,
  ShoppingCart,
  Package,
  AlertCircle,
  DollarSign,
  Users,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  PieChart
} from "lucide-react";
import Card from "../components/ui/Card";

ChartJS.register(
  LineElement,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip,
  Legend,
  ArcElement,
  Title
);

import api from "../api/axios";

const getChartOptions = (isDark) => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom',
      labels: {
        color: isDark ? '#F5FBE6' : '#2b2d42',
        font: { family: 'Inter', weight: 'bold', size: 10 },
        padding: 20,
        usePointStyle: true,
      }
    },
    tooltip: {
      backgroundColor: isDark ? '#1b2f3b' : '#ffffff',
      titleColor: isDark ? '#F5FBE6' : '#2b2d42',
      bodyColor: isDark ? '#F5FBE6' : '#2b2d42',
      borderColor: isDark ? '#215E61' : '#e5e5e5',
      borderWidth: 1,
      padding: 12,
      boxPadding: 6,
      usePointStyle: true,
    },
    title: { display: false }
  },
  scales: {
    x: {
      position: 'top',
      grid: { color: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(43, 45, 66, 0.05)', drawBorder: false },
      ticks: {
        color: isDark ? '#9fb3b8' : '#4f5b6f',
        font: { weight: 'bold', size: 9 },
        padding: 5
      }
    },
    y: {
      grid: { display: false },
      ticks: {
        color: isDark ? '#9fb3b8' : '#4f5b6f',
        font: { weight: 'bold', size: 10 },
        padding: 8
      }
    }
  },
  indexAxis: 'y'
});

const StatCard = ({ title, value, change, icon: Icon, trend, color = "blue" }) => {
  const colors = {
    blue: "text-brand bg-brand/5 border-brand/10",
    green: "text-emerald-500 bg-emerald-500/5 border-emerald-500/10",
    orange: "text-orange-500 bg-orange-500/5 border-orange-500/10",
    red: "text-red-500 bg-red-500/5 border-red-500/10",
    purple: "text-purple-500 bg-purple-500/5 border-purple-500/10",
  };

  return (
    <Card hover className="relative group p-0 overflow-hidden border-b-4 border-b-transparent hover:border-b-brand transition-all duration-500">
      <div className="p-4">
        <div className="flex justify-between items-start mb-2">
          <div className={`p-2 rounded-xl border ${colors[color]} shadow-inner`}>
            <Icon size={18} />
          </div>
          {change && (
            <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${trend === 'up'
              ? 'bg-emerald-500/10 text-emerald-500'
              : 'bg-red-500/10 text-red-500'
              }`}>
              {trend === 'up' ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
              {Math.abs(change)}%
            </div>
          )}
        </div>
        <div>
          <p className="text-[9px] font-black text-theme-light uppercase tracking-[0.2em] mb-0.5">{title}</p>
          <h3 className="text-2xl font-black text-theme-main tracking-tight drop-shadow-sm">{value}</h3>
        </div>
      </div>
      {/* Background Decorative Element */}
      <div className="absolute -bottom-4 -right-4 opacity-5 group-hover:opacity-10 transition-opacity">
        <Icon size={80} />
      </div>
    </Card>
  );
};

export default function Dashboard() {
  const { currency, theme } = useSettings();
  const isDark = theme === 'dark';
  const chartOptions = getChartOptions(isDark);
  const [overview, setOverview] = useState({ today: {}, month: {} });
  const [productSales, setProductSales] = useState([]);
  const [categorySales, setCategorySales] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [inventory, setInventory] = useState({});
  const [valuation, setValuation] = useState(null);
  const [businessSummary, setBusinessSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [
        overviewRes,
        productRes,
        categoryRes,
        topRes,
        inventoryRes,
        summaryRes
      ] = await Promise.all([
        api.get("/dashboard/overview"),
        api.get("/dashboard/product-sales"),
        api.get("/dashboard/category-sales"),
        api.get("/dashboard/top-products?limit=5"),
        api.get("/dashboard/inventory-kpis"),
        api.get("/reports/business-summary")
      ]);

      setOverview(overviewRes.data.data);
      setProductSales(productRes.data.data);
      setCategorySales(categoryRes.data.data);
      setTopProducts(topRes.data.data);
      setInventory(inventoryRes.data.data);
      if (summaryRes.data.data) setBusinessSummary(summaryRes.data.data);

      const valRes = await api.get("/reports/inventory-valuation");
      setValuation(valRes.data.data);
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const productChart = {
    labels: productSales.map(p => p.item_name),
    datasets: [{
      label: "Sales Value",
      data: productSales.map(p => p.total_value),
      backgroundColor: isDark ? 'rgba(254, 127, 45, 0.8)' : 'rgba(239, 35, 60, 0.8)',
      borderRadius: 12,
      hoverBackgroundColor: isDark ? '#FE7F2D' : '#ef233c',
    }],
  };

  const getCategoryColors = (count) => {
    const baseColors = isDark
      ? ['#FE7F2D', '#215E61', '#4ade80', '#8b5cf6', '#f87171', '#3b82f6', '#fbbf24', '#f472b6', '#a78bfa', '#2dd4bf']
      : ['#ef233c', '#2b2d42', '#10b981', '#8b5cf6', '#d90429', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

    // Repeat colors if we have more categories than colors
    return Array.from({ length: count }, (_, i) => baseColors[i % baseColors.length]);
  };

  const categoryChart = {
    labels: categorySales.map(c => c.category_name),
    datasets: [{
      data: categorySales.map(c => c.total_value),
      backgroundColor: getCategoryColors(categorySales.length),
      borderWidth: 0,
      hoverOffset: 15
    }],
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-full min-h-[400px]">
        <div className="w-10 h-10 border-4 border-brand border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-4 animate-fade-in h-[calc(100vh-6rem)] overflow-y-auto px-1 custom-scrollbar">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold text-theme-light tracking-widest uppercase opacity-60">Overview</p>
        </div>
      </div>

      {/* Business Summarized (Premium Section) */}
      {businessSummary && (
        <Card className="border-brand/20 bg-brand/5 shadow-2xl p-0 overflow-hidden relative">
          <div className="absolute top-0 left-0 w-1 h-full bg-brand"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 lg:divide-x divide-theme-border/50">
            <div className="p-5 bg-gradient-brand text-white overflow-hidden relative">
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-3 opacity-80">
                  <div className="p-1.5 rounded-lg bg-white/20 backdrop-blur-md">
                    <TrendingUp size={14} />
                  </div>
                  <span className="text-[9px] font-black uppercase tracking-[0.2em]">Gross Revenue</span>
                </div>
                <h2 className="text-2xl font-black tracking-tighter drop-shadow-lg text-white">
                  {currency} {businessSummary.grossRevenue.toLocaleString()}
                </h2>
                <p className="text-[8px] font-black opacity-80 mt-1 uppercase tracking-widest bg-white/10 px-2 py-0.5 rounded-full inline-block">Total Sales</p>
              </div>
              <TrendingUp size={100} className="absolute -bottom-6 -right-6 opacity-10 rotate-12" />
            </div>

            <div className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-1.5 rounded-lg bg-orange-500/10 text-orange-500 border border-orange-500/20">
                  <Package size={14} />
                </div>
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-theme-light">Cost of Sales</span>
              </div>
              <h2 className="text-2xl font-black text-theme-main tracking-tighter drop-shadow-sm">{currency} {businessSummary.totalCOGS.toLocaleString()}</h2>
              <p className="text-[8px] font-black text-orange-500 mt-1 uppercase tracking-widest bg-orange-500/5 px-2 py-0.5 rounded-full inline-block text-nowrap">Cost of Goods Sold</p>
            </div>

            <div className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                  <Activity size={14} />
                </div>
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-theme-light">Inventory Value</span>
              </div>
              <h2 className="text-2xl font-black text-theme-main tracking-tighter drop-shadow-sm">{currency} {valuation?.total_cost_value ? Number(valuation.total_cost_value).toLocaleString() : 0}</h2>
              <p className="text-[8px] font-black text-indigo-500 mt-1 uppercase tracking-widest bg-indigo-500/5 px-2 py-0.5 rounded-full inline-block">Inventory Value</p>
            </div>


          </div>
        </Card>
      )}

      {/* KPIs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Today's Sales"
          value={`${currency} ${(overview.today.today_sales || 0).toLocaleString()}`}
          change={12} trend="up"
          icon={DollarSign}
          color="blue"
        />
        <StatCard
          title="Today's Orders"
          value={overview.today.today_invoices || 0}
          change={5} trend="up"
          icon={ShoppingCart}
          color="purple"
        />
        <StatCard
          title="Monthly Revenue"
          value={`${currency} ${(overview.month.month_sales || 0).toLocaleString()}`}
          change={8} trend="up"
          icon={TrendingUp}
          color="green"
        />
        <StatCard
          title="Total Products"
          value={inventory.total_products || 0}
          icon={Package}
          color="orange"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 !p-4">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-base font-black text-theme-main uppercase tracking-widest">Sales by Product</h3>
              <p className="text-[9px] font-bold text-theme-light tracking-widest uppercase opacity-60">Revenue Performance</p>
            </div>
            <div className="flex items-center gap-2 px-2 py-1 rounded-full bg-theme-hover border border-theme-border">
              <span className="w-1.5 h-1.5 rounded-full bg-brand"></span>
              <span className="text-[9px] font-black text-theme-light uppercase tracking-widest">Sales Value</span>
            </div>
          </div>
          <div className="flex-1 h-[420px] overflow-hidden flex flex-col">
            <div className="overflow-y-auto custom-scrollbar-minimal p-2 pr-4">
              <div style={{ height: `${Math.max(400, productSales.length * 35)}px` }}>
                <Bar data={productChart} options={getChartOptions(isDark)} />
              </div>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col !p-4">
          <div className="mb-4">
            <h3 className="text-base font-black text-theme-main uppercase tracking-widest">Sales by Category</h3>
            <p className="text-[9px] font-bold text-theme-light tracking-widest uppercase opacity-60">Revenue Distribution</p>
          </div>
          <div className="flex-1 min-h-[220px] flex items-center justify-center relative">
            {categorySales.length > 0 ? (
              <>
                <Doughnut data={categoryChart} options={{
                  cutout: '75%',
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: {
                        color: isDark ? '#F5FBE6' : '#2b2d42',
                        font: { family: 'Inter', weight: 'bold', size: 9 },
                        padding: 10,
                        usePointStyle: true
                      }
                    }
                  }
                }} />
                <div className="absolute inset-x-0 top-[40%] text-center pointer-events-none">
                  <span className="block text-[9px] font-black text-theme-light uppercase tracking-widest">Top split</span>
                  <span className="text-lg font-black text-theme-main max-w-[120px] mx-auto truncate block">
                    {categorySales[0]?.category_name || '-'}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center text-center p-6 opacity-30">
                <PieChart size={40} className="mb-2" />
                <p className="text-[10px] font-black uppercase tracking-widest leading-tight">No Sales Data<br />in this category</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Inventory & Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="!p-4">
          <div className="mb-4">
            <h3 className="text-base font-black text-theme-main uppercase tracking-widest">Inventory Status</h3>
            <p className="text-[9px] font-bold text-theme-light tracking-widest uppercase opacity-60">Stock Alerts</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/10 hover:bg-red-500/10 transition-colors group">
              <div className="flex items-center gap-2 mb-2 text-red-500">
                <AlertCircle size={16} />
                <span className="text-[9px] font-black uppercase tracking-widest">Out of Stock</span>
              </div>
              <p className="text-2xl font-black text-theme-main group-hover:scale-105 transition-transform origin-left">{inventory.out_of_stock || 0}</p>
              <div className="mt-3 h-1 w-full bg-red-500/10 rounded-full overflow-hidden">
                <div className="h-full bg-red-500" style={{ width: `${Math.min((inventory.out_of_stock / 50) * 100, 100)}%` }}></div>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-orange-500/5 border border-orange-500/10 hover:bg-orange-500/10 transition-colors group">
              <div className="flex items-center gap-2 mb-2 text-orange-500">
                <Activity size={16} />
                <span className="text-[9px] font-black uppercase tracking-widest">Low Stock</span>
              </div>
              <p className="text-2xl font-black text-theme-main group-hover:scale-105 transition-transform origin-left">{inventory.low_stock || 0}</p>
              <div className="mt-3 h-1 w-full bg-orange-500/10 rounded-full overflow-hidden">
                <div className="h-full bg-orange-500" style={{ width: `${Math.min((inventory.low_stock / 50) * 100, 100)}%` }}></div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="!p-4">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-base font-black text-theme-main uppercase tracking-widest">Top Selling Items</h3>
              <p className="text-[9px] font-bold text-theme-light tracking-widest uppercase opacity-60">Best Sellers</p>
            </div>
          </div>
          <div className="responsive-table-container">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-theme-light text-[9px] font-black uppercase tracking-widest border-b border-theme-border">
                  <th className="pb-2 px-2">Product Name</th>
                  <th className="pb-2 px-2 text-right">Quantity Sold</th>
                </tr>
              </thead>
              <tbody className="text-xs">
                {topProducts.map((p, i) => (
                  <tr key={i} className="border-b border-theme-border/30 last:border-0 hover:bg-theme-hover transition-colors group cursor-pointer">
                    <td className="py-2 px-2 font-black text-theme-main group-hover:text-brand transition-colors tracking-tight">{p.item_name}</td>
                    <td className="py-2 px-2 text-right">
                      <span className="bg-theme-hover px-3 py-1 rounded-full font-black text-[9px] text-theme-main uppercase tracking-widest group-hover:bg-brand group-hover:text-white transition-all shadow-sm">
                        {p.total_qty} units
                      </span>
                    </td>
                  </tr>
                ))}
                {topProducts.length === 0 && (
                  <tr>
                    <td colSpan="2" className="py-6 text-center text-[9px] font-black uppercase tracking-widest text-theme-light opacity-40 italic">No sales recorded</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}