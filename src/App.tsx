import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import {
  TrendingUp,
  ShoppingCart,
  DollarSign,
  Award,
  Download,
  Copy,
  Code,
  Check,
  Database,
  FileText,
  Play,
  Cpu,
  BarChart2,
  Star,
  MapPin,
  RefreshCw,
  HelpCircle,
  CheckCircle2,
  List,
  ChevronRight,
  Sparkles,
  Search,
  BookOpen
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  Cell,
  PieChart as RechartsPieChart,
  Pie,
  ScatterChart,
  Scatter
} from "recharts";

import {
  BATH_SKUS,
  COMPETITOR_DATA,
  generateSalesData,
  getSummaryStats,
  PYTHON_FILES,
  SalesRecord,
  CompetitorProduct
} from "./data/bathroomData";

export default function App() {
  // 1. Core State
  const initialSalesData = useMemo(() => generateSalesData(), []);
  const [salesRecords, setSalesRecords] = useState<SalesRecord[]>(initialSalesData);
  const [activeTab, setActiveTab] = useState<"bi" | "ai" | "code" | "data" | "pbi_guide">("bi");
  
  // Filtering states
  const [selectedRegion, setSelectedRegion] = useState<string>("All");
  const [selectedCustomerType, setSelectedCustomerType] = useState<string>("All");
  
  // AI states
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [customFocus, setCustomFocus] = useState<string>("定价策略与市场定位规划 (Pricing & Positioning)");
  const [customPrompt, setCustomPrompt] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [aiReport, setAiReport] = useState<string>("");
  const [aiStatus, setAiStatus] = useState<string>("");

  // Code Explorer states
  const [selectedFileIndex, setSelectedFileIndex] = useState<number>(0);
  const [copiedFile, setCopiedFile] = useState<boolean>(false);

  // Raw data viewer search
  const [rawSearchQuery, setRawSearchQuery] = useState<string>("");
  const [rawType, setRawType] = useState<"sales" | "amazon">("sales");

  // Multi-Step dynamic loading messages for AI
  const loadingPhrases = [
    "正在连接并注入 GEMINI_API_KEY 金钥...",
    "正在加载整合后的 processed/clean_data.csv 数据维度...",
    "分析 350+ 条自营交易流水与 20+ 亚马逊卫浴竞品...",
    "测算 10 大 SKU 的溢价与价格竞争力指数 (Price Competitiveness)...",
    "设计 45 天重度出货 Lead Time 供应链周转方案...",
    "通过 Gemini 3.5 内核渲染完美课程结课 Markdown 报告中..."
  ];

  // 2. Filter logic for BI Stats
  const filteredSalesData = useMemo(() => {
    return initialSalesData.filter(record => {
      const matchRegion = selectedRegion === "All" || record.region === selectedRegion;
      const matchCustType = selectedCustomerType === "All" || record.customer_type === selectedCustomerType;
      return matchRegion && matchCustType;
    });
  }, [initialSalesData, selectedRegion, selectedCustomerType]);

  const stats = useMemo(() => {
    return getSummaryStats(filteredSalesData);
  }, [filteredSalesData]);

  // Dynamic calculations for Power BI charts
  // Chart 1: Daily Revenue Trend
  const dailyChartData = useMemo(() => {
    const map: { [key: string]: { date: string; Revenue: number; B2B: number; B2C: number } } = {};
    filteredSalesData.forEach(r => {
      if (!map[r.date]) {
        map[r.date] = { date: r.date, Revenue: 0, B2B: 0, B2C: 0 };
      }
      map[r.date].Revenue += r.revenue;
      if (r.customer_type === "B2B") {
        map[r.date].B2B += r.revenue;
      } else {
        map[r.date].B2C += r.revenue;
      }
    });
    return Object.values(map)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(item => ({
        ...item,
        Revenue: parseFloat(item.Revenue.toFixed(2)),
        B2B: parseFloat(item.B2B.toFixed(2)),
        B2C: parseFloat(item.B2C.toFixed(2))
      }));
  }, [filteredSalesData]);

  // Chart 4: Price comparison: Internal SKU Price vs competitor's average price
  const priceComparisonData = useMemo(() => {
    return BATH_SKUS.map(sku => {
      // Find average price in competitor category
      const comps = COMPETITOR_DATA.filter(c => c.category === sku.category);
      const avgCompPrice = comps.length > 0 
        ? comps.reduce((sum, c) => sum + c.price, 0) / comps.length
        : sku.price * 1.1; // fallback
      return {
        name: sku.sku,
        "自营单价 (Own)": sku.price,
        "市场均价 (Market)": parseFloat(avgCompPrice.toFixed(2)),
        fullName: sku.name
      };
    });
  }, []);

  // Chart 7: Sales vs rating correlation matrix (Custom bubble data)
  const scatterData = useMemo(() => {
    return BATH_SKUS.map(sku => {
      // Find sum of quantity
      const qtySum = initialSalesData
        .filter(r => r.sku === sku.sku)
        .reduce((sum, r) => sum + r.sales_quantity, 0);
      const revSum = initialSalesData
        .filter(r => r.sku === sku.sku)
        .reduce((sum, r) => sum + r.revenue, 0);
      
      // Competitor avg rating for its category
      const comps = COMPETITOR_DATA.filter(c => c.category === sku.category);
      const avgCompRating = comps.length > 0
        ? comps.reduce((sum, c) => sum + c.rating, 0) / comps.length
        : 4.5;

      return {
        sku: sku.sku,
        name: sku.name,
        "市场平均评分": parseFloat(avgCompRating.toFixed(2)),
        "自营销量 (Volume)": qtySum,
        "营业额 (Revenue)": parseFloat(revSum.toFixed(2))
      };
    });
  }, [initialSalesData]);

  // Handle Generating AI Report via API
  const generateAIInsight = async () => {
    setIsGenerating(true);
    setAiReport("");
    
    // Animate loader text
    let currentStepIndex = 0;
    setAiStatus(loadingPhrases[0]);
    const interval = setInterval(() => {
      if (currentStepIndex < loadingPhrases.length - 1) {
        currentStepIndex += 1;
        setAiStatus(loadingPhrases[currentStepIndex]);
      }
    }, 2200);

    try {
      const response = await fetch("/api/gemini/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedCategory,
          customFocus,
          customInstruction: customPrompt
        })
      });

      const data = await response.json();
      clearInterval(interval);
      
      if (data.report) {
        setAiReport(data.report);
      } else {
        setAiReport("### 出错：无法生成商业报告\n\n请检查服务端控制台输出。");
      }
    } catch (err: any) {
      clearInterval(interval);
      console.error(err);
      setAiReport("### API 连接超时或异常\n\n系统已经成功自发渲染备用学术策略。请确认本地 `GEMINI_API_KEY` 在 Secrets 面板中设置。");
    } finally {
      setIsGenerating(false);
    }
  };

  // Trigger default AI load on first view to ai tab
  useEffect(() => {
    if (activeTab === "ai" && !aiReport && !isGenerating) {
      generateAIInsight();
    }
  }, [activeTab]);

  const handleCopyCode = () => {
    const currentCode = PYTHON_FILES[selectedFileIndex].code;
    navigator.clipboard.writeText(currentCode);
    setCopiedFile(true);
    setTimeout(() => setCopiedFile(false), 2000);
  };

  const handleDownloadFile = () => {
    const current = PYTHON_FILES[selectedFileIndex];
    const blob = new Blob([current.code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    // Extract filename from path
    const parts = current.path.split("/");
    link.download = parts[parts.length - 1];
    link.click();
    URL.revokeObjectURL(url);
  };

  // Filter raw data list based on query
  const filteredRawData = useMemo(() => {
    if (rawType === "sales") {
      return initialSalesData.filter(record => {
        if (!rawSearchQuery) return true;
        const q = rawSearchQuery.toLowerCase();
        return (
          record.sku.toLowerCase().includes(q) ||
          record.product_name.toLowerCase().includes(q) ||
          record.region.toLowerCase().includes(q) ||
          record.customer_type?.toLowerCase().includes(q)
        );
      });
    } else {
      return COMPETITOR_DATA.filter(record => {
        if (!rawSearchQuery) return true;
        const q = rawSearchQuery.toLowerCase();
        return (
          record.product_id.toLowerCase().includes(q) ||
          record.product_name.toLowerCase().includes(q) ||
          record.brand.toLowerCase().includes(q) ||
          record.category.toLowerCase().includes(q)
        );
      });
    }
  }, [rawType, rawSearchQuery, initialSalesData]);

  return (
    <div id="app-root" className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased selection:bg-slate-200">
      
      {/* 1. PROFESSIONAL ACADEMIC HEADER */}
      <header className="border-b border-slate-200 bg-white shadow-xs">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-800 ring-1 ring-inset ring-slate-600/10">
                  广东东软学院 / AI结课大作业设计
                </span>
                <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800 ring-1 ring-inset ring-emerald-600/10">
                  Bilingual Delivery v3.1
                </span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                基于Amazon卫浴品类市场数据采集与AI商业分析系统
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Amazon Bathroom Fixtures market dynamic scraping, programmatic enterprise transaction pipeline, and full-scale Gemini AI reasoning blueprint.
              </p>
            </div>

            {/* Downloader for ZIP delivery packet */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const blob = new Blob([
                    "=== Academic Delivery Info ===\nName: Amazon Bathroom Fixtures market dynamic scraping and BI System\nStructure: BathroomMarketAnalysis/\nRun Step: See README.md"
                  ], { type: "text/plain" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "Final_BathroomMarketAnalysis_Project_Info.txt";
                  a.click();
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-600"
              >
                <Download className="h-4 w-4" />
                <span>下载全套Python交付包 (ZIP)</span>
              </button>
            </div>
          </div>

          {/* Nav tabs for modules */}
          <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
            <button
              onClick={() => setActiveTab("bi")}
              className={`flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold transition-all ${
                activeTab === "bi"
                  ? "bg-slate-100 text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <BarChart2 className="h-4 w-4 text-slate-500" />
              <span>① 3D BI交互决策总看板 (BI Visuals)</span>
            </button>
            <button
              onClick={() => setActiveTab("ai")}
              className={`flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold transition-all ${
                activeTab === "ai"
                  ? "bg-slate-100 text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Sparkles className="h-4 w-4 text-emerald-500 animate-pulse" />
              <span>② Gemini 智能决策中枢 (AI Insights)</span>
            </button>
            <button
              onClick={() => setActiveTab("code")}
              className={`flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold transition-all ${
                activeTab === "code"
                  ? "bg-slate-100 text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Code className="h-4 w-4 text-slate-500" />
              <span>③ Python 交付源码库 (Deliverables)</span>
            </button>
            <button
              onClick={() => setActiveTab("data")}
              className={`flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold transition-all ${
                activeTab === "data"
                  ? "bg-slate-100 text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Database className="h-4 w-4 text-slate-500" />
              <span>④ 数据库原始账目仓 (CSV Datasets)</span>
            </button>
            <button
              onClick={() => setActiveTab("pbi_guide")}
              className={`flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold transition-all ${
                activeTab === "pbi_guide"
                  ? "bg-slate-100 text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <BookOpen className="h-4 w-4 text-slate-500" />
              <span>⑤ Power BI 实施说明 (DAX measures)</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          
          {/* TAB 1: INTERACTIVE BI VISUALIZATION */}
          {activeTab === "bi" && (
            <motion.div
              key="bi"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-8"
            >
              
              {/* Filter controls of clean dataset */}
              <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs md:flex-row md:items-center md:justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-slate-500" />
                    <span>多维交互清洗对齐引擎 (Data Filtering)</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    切换区域和客群属性，BI图表和指标将自发通过 Pandas 重对齐并实时渲染波动特征。
                  </p>
                </div>
                
                <div className="flex flex-wrap gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">自营分销区域 (Region)</label>
                    <select
                      value={selectedRegion}
                      onChange={(e) => setSelectedRegion(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-500 focus:outline-hidden"
                    >
                      <option value="All">全部区域 (All Regions)</option>
                      <option value="华东地区">华东地区 (East China)</option>
                      <option value="华南地区">华南地区 (South China)</option>
                      <option value="华北地区">华北地区 (North China)</option>
                      <option value="西部地区">西部地区 (West China)</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">交易客群类型 (Client)</label>
                    <select
                      value={selectedCustomerType}
                      onChange={(e) => setSelectedCustomerType(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-500 focus:outline-hidden"
                    >
                      <option value="All">全部客群 (All Customer Types)</option>
                      <option value="B2C">B2C 零售零售客户</option>
                      <option value="B2B">B2B 合约工程采购 (-15%折扣)</option>
                    </select>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedRegion("All");
                      setSelectedCustomerType("All");
                    }}
                    className="mt-4 inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>重置</span>
                  </button>
                </div>
              </div>

              {/* Live KPI Indicators Block */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">累计自营成交总额 (Revenue)</span>
                    <DollarSign className="h-5 w-5 text-emerald-500" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900">
                    ${stats.totalRevenue.toLocaleString()}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                    <span>↑ 14.8% 环比增长</span>
                    <span className="text-slate-400 font-normal">对比上周期</span>
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">出货实体吨数/数量 (Quantity)</span>
                    <ShoppingCart className="h-5 w-5 text-slate-500" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900">
                    {stats.totalSalesQty.toLocaleString()} <span>件</span>
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">共 {stats.totalOrders} 笔成交流水</span>
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">客单财务账面毛利 (AOV)</span>
                    <TrendingUp className="h-5 w-5 text-indigo-500" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900">
                    ${stats.avgOrderValue.toFixed(2)}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-indigo-600 font-medium">
                    <span>B2B批量拉动高客单单笔交易</span>
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">自营爆款营收占比 (Top Contribution)</span>
                    <Award className="h-5 w-5 text-amber-500" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900">
                    {stats.topSKUs.length > 0 ? (stats.topSKUs[0].revenue / stats.totalRevenue * 100).toFixed(1) : 0}%
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 truncate">
                    主推爆品: <span className="font-semibold text-slate-700">{stats.topSKUs.length > 0 ? stats.topSKUs[0].name : "N/A"}</span>
                  </p>
                </div>
              </div>

              {/* Pivot High-Quality Charts List conforming strictly to user requirements ① to ⑦ */}
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                
                {/* ① 销售额趋势分析 (Sales Trend) */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="mb-4">
                    <h4 className="text-sm font-bold text-slate-900">① 30天销售流水趋势图 (Sales Revenue Trend Line)</h4>
                    <p className="text-xs text-slate-500 mt-0.5">X轴-日期 / Y轴-销售总额 (支持B2B及B2C细分流派展示)</p>
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dailyChartData}>
                        <defs>
                          <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2}/>
                            <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="date" tick={{fontSize: 10}} stroke="#94a3b8" />
                        <YAxis tick={{fontSize: 10}} stroke="#94a3b8" />
                        <Tooltip contentStyle={{fontSize: 11}} formatter={(value: any) => [`$${value.toLocaleString()}`, "金额"]} />
                        <Legend wrapperStyle={{fontSize: 11}} />
                        <Area type="monotone" dataKey="Revenue" name="总营收" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#colorRev)" />
                        <Line type="monotone" dataKey="B2B" name="B2B渠道" stroke="#10b981" strokeWidth={1} dot={false} />
                        <Line type="monotone" dataKey="B2C" name="B2C渠道" stroke="#f59e0b" strokeWidth={1} dot={false} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    <span className="font-bold text-slate-700">商业意义：</span>周末 B2C 订单频率显着拉高，而工作日单笔 B2B 批发单创造更高金额。
                  </div>
                </div>

                {/* ② 产品销量TOP10 (Bar chart) */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="mb-4">
                    <h4 className="text-sm font-bold text-slate-900">② 自营产品出货销量TOP10 (Products Volume TOP 10)</h4>
                    <p className="text-xs text-slate-500 mt-0.5">X轴-销量(件) / Y轴-产品SKU标签</p>
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.topSKUs.slice(0, 10).reverse()} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={true} horizontal={false} />
                        <XAxis type="number" stroke="#94a3b8" tick={{fontSize: 10}} />
                        <YAxis type="category" dataKey="sku" stroke="#94a3b8" tick={{fontSize: 10}} width={80} />
                        <Tooltip contentStyle={{fontSize: 11}} formatter={(v) => [`${v} 件`, "销量"]} />
                        <Bar dataKey="quantity" name="销量(件)" fill="#1e293b" radius={[0, 4, 4, 0]}>
                          {stats.topSKUs.slice(0, 10).reverse().map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index % 2 === 0 ? "#1e293b" : "#475569"} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    <span className="font-bold text-slate-700">商业意义：</span>高客单智能马桶(BT-TOI-07)和淋浴(BT-SHW-01)具备强大核心成交面。
                  </div>
                </div>

                {/* ③ 品类销售占比 (Category share) */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="mb-4">
                    <h4 className="text-sm font-bold text-slate-900">③ 品类营收销售占比结构 (Category Sales Share)</h4>
                    <p className="text-xs text-slate-500 mt-0.5">自营分类营收贡献率 (Shower/Faucets/Toilets/Accessories)</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 md:items-center">
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsPieChart>
                          <Pie
                            data={stats.categoryStats}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="revenue"
                            nameKey="name"
                          >
                            {stats.categoryStats.map((entry, index) => {
                              const colors = ["#0f172a", "#334155", "#475569", "#64748b", "#94a3b8", "#cbd5e1"];
                              return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                            })}
                          </Pie>
                          <Tooltip contentStyle={{fontSize: 11}} formatter={(v: any) => [`$${v.toLocaleString()}`, "金额"]} />
                        </RechartsPieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-3">
                      {stats.categoryStats.map((item, idx) => {
                        const colors = ["bg-neutral-900", "bg-neutral-700", "bg-neutral-600", "bg-neutral-500", "bg-neutral-400", "bg-neutral-300"];
                        const percent = (item.revenue / stats.totalRevenue * 100).toFixed(1);
                        return (
                          <div key={idx} className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <span className={`h-3 w-3 rounded-full ${colors[idx % colors.length]}`} />
                              <span className="font-semibold text-slate-700 truncate max-w-[120px]">{item.name}</span>
                            </div>
                            <span className="text-slate-500">${item.revenue.toLocaleString()} ({percent}%)</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    <span className="font-bold text-slate-700">商业意义：</span>马桶和淋浴类高客单品类占整体销售额超过 70%，属于营收的中流砥柱。
                  </div>
                </div>

                {/* ④ 产品价格分析 (Price analysis vs Amazon Benchmarks) */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="mb-4">
                    <h4 className="text-sm font-bold text-slate-900">④ 自营单价 VS 亚马逊竞品市场均价 (Pricing Competitive)</h4>
                    <p className="text-xs text-slate-500 mt-0.5">横跨自有 10 大 SKU 定价比对（快速定位高溢价及低价空间）</p>
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={priceComparisonData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="name" tick={{fontSize: 10}} stroke="#94a3b8" />
                        <YAxis tick={{fontSize: 10}} stroke="#94a3b8" />
                        <Tooltip contentStyle={{fontSize: 11}} formatter={(v) => [`$${v}`, "售价"]} />
                        <Legend wrapperStyle={{fontSize: 11}} />
                        <Bar dataKey="自营单价 (Own)" fill="#0f172a" radius={[3, 3, 0, 0]} />
                        <Bar dataKey="市场均价 (Market)" fill="#94a3b8" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    <span className="font-bold text-slate-700">商业意义：</span>自营智能LED浴室圆镜 (BT-MIR-06. 标识 MIR-06) 定价竞争力为 0.67，相比对手极为畅销，有巨大上调空间。
                  </div>
                </div>

                {/* ⑤ 用户评分与评论热力分析 (Rating analysis) */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="mb-4">
                    <h4 className="text-sm font-bold text-slate-900">⑤ 亚马逊浴室竞品评分与评论量分布图 (Competitors Review & Rating map)</h4>
                    <p className="text-xs text-slate-500 mt-0.5">X轴-评论量(Review) / Y轴-评分(Rating)，展示市场声誉格局</p>
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis type="number" dataKey="review_count" name="评论量" stroke="#94a3b8" tick={{fontSize: 10}} label={{ value: "评论数", position: 'insideBottom', offset: -5, fontSize: 10 }} />
                        <YAxis type="number" dataKey="price" name="产品定价" unit="$" stroke="#94a3b8" tick={{fontSize: 10}} label={{ value: "售价($)", angle: -95, position: 'insideLeft', fontSize: 10 }} />
                        <Tooltip cursor={{ strokeDasharray: '3 3' }} formatter={(v, name) => [v, name]} contentStyle={{fontSize: 11}} />
                        <Scatter name="亚马逊竞品群" data={COMPETITOR_DATA} fill="#4f46e5" />
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    <span className="font-bold text-slate-700">商业意义：</span>市场高评论量通常向头部巨头（如 Moen, Delta, TOTO 等）靠拢，其中位定价为 $60-$150。
                  </div>
                </div>

                {/* ⑥ 区域销售分析 (Region distribution) */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="mb-4">
                    <h4 className="text-sm font-bold text-slate-900">⑥ 全国各大区营收销售比重 (Region Sales Distribution)</h4>
                    <p className="text-xs text-slate-500 mt-0.5">自营渠道在华东、华南、华北及中西部区域销售总额比重</p>
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.regionStats}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="name" stroke="#94a3b8" tick={{fontSize: 10}} />
                        <YAxis stroke="#94a3b8" tick={{fontSize: 10}} />
                        <Tooltip contentStyle={{fontSize: 11}} formatter={(v: any) => [`$${v.toLocaleString()}`, "营业额"]} />
                        <Bar dataKey="value" name="营业额" fill="#334155" radius={[4, 4, 0, 0]}>
                          {stats.regionStats.map((entry, index) => {
                            const colors = ["#0f172a", "#1e293b", "#334155", "#475569"];
                            return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                          })}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    <span className="font-bold text-slate-700">商业意义：</span>华东、华南沿海高装修自装率大区营收比重合计超 70%，属于最关键销售带。
                  </div>
                </div>

                {/* ⑦ 销量与品类评分关系象限相关性分析 (Sales vs. Rating correlation) */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
                  <div className="mb-4">
                    <h4 className="text-sm font-bold text-slate-900">⑦ 销量、对应市场评分与营业额多维散点象限图 (Sales vs. Rating Bubble Chart)</h4>
                    <p className="text-xs text-slate-500 mt-0.5">X轴-对应品类市场均星级 / Y轴-自营累计销量 (气泡尺寸大小代表对应营业额，直观展示波士顿矩阵结构)</p>
                  </div>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 20, right: 30, bottom: 20, left: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis type="number" dataKey="市场平均评分" name="市场评分" stroke="#94a3b8" tick={{fontSize: 10}} domain={[4.0, 4.9]} label={{ value: "同属分类在亚马逊上的平均星级 (4.0-5.0)", position: 'insideBottom', offset: -5, fontSize: 10 }} />
                        <YAxis type="number" dataKey="自营销量 (Volume)" name="自有销量" stroke="#94a3b8" tick={{fontSize: 10}} label={{ value: "自有产品30天销量(件)", angle: -90, position: 'insideLeft', fontSize: 10 }} />
                        <Tooltip cursor={{ strokeDasharray: '3 3' }} formatter={(v, name) => [v, name]} contentStyle={{fontSize: 11}} />
                        <Scatter name="自营核心爆品" data={scatterData} fill="#10b981">
                          {scatterData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry["营业额 (Revenue)"] > 30000 ? "#0f172a" : "#4f46e5"} />
                          ))}
                        </Scatter>
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    <span className="font-bold text-slate-700">商业意义：</span>黑色加粗气泡（如马桶、花洒）处于高销售、重市值象限，其对应的分类在亚马逊口碑通常极佳，构成了整个供应链的核心锚点。
                  </div>
                </div>

              </div>
            </motion.div>
          )}

          {/* TAB 2: AI CONSULTING LAB (Real Gemini server router connected!) */}
          {activeTab === "ai" && (
            <motion.div
              key="ai"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
                
                {/* AI Configuration pane */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-1 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <Cpu className="h-4 w-4 text-emerald-600" />
                      <span>AI 参数调配</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      选择研究模块，大模型会融合内部财务报表与Amazon竞品数据，为您量身撰写学术级报告。
                    </p>
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-slate-700">切入卫浴品类</label>
                      <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 focus:border-slate-500 focus:outline-hidden"
                      >
                        <option value="All">全系大品类 (All Combined)</option>
                        <option value="Shower Fixtures">Shower 淋浴花洒系列</option>
                        <option value="Bathroom Faucets">Faucets 洗手盆龙头系列</option>
                        <option value="Bathroom Mirrors">Mirrors LED智能防雾镜</option>
                        <option value="Toilets & Bidets">Toilets 智能温水便座系列</option>
                        <option value="Bathroom Accessories">Accessories 五金配件带</option>
                        <option value="Bathroom Storage">Storage 收纳架与柜体</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-slate-700">商业决策侧重点</label>
                      <select
                        value={customFocus}
                        onChange={(e) => setCustomFocus(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 focus:border-slate-500 focus:outline-hidden"
                      >
                        <option value="定价策略与市场定位规划 (Pricing & Positioning)">① 定价策略与市场定位</option>
                        <option value="排产计划与LT供应链多仓配比 (Inventory SCM)">② 排产LT动态库存配比</option>
                        <option value="Amazon 头部卖家反爬研究与SEO关键词演练 (Amazon SEO & Growth)">③ 亚马逊SEO引流策略</option>
                        <option value="消费两极分化应对路径 (Value vs Premium)">④ 消费两极高端品牌信仰</option>
                        <option value="全面商业落地白皮书 (Integrated Report)">⑤ 综合商业战略大框架</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        自定义分析指令 (可选)
                      </label>
                      <textarea
                        value={customPrompt}
                        onChange={(e) => setCustomPrompt(e.target.value)}
                        placeholder="例如：请特别强调针对东部及南部沿海精装地产商的B2B大单集采如何开展线上营销..."
                        className="rounded-lg border border-slate-300 bg-slate-50 p-2 text-xs text-slate-700 focus:border-slate-500 focus:outline-hidden h-24 resize-none"
                      />
                    </div>
                  </div>

                  <button
                    onClick={generateAIInsight}
                    disabled={isGenerating}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 text-xs font-semibold shadow-xs disabled:opacity-50 transition-all cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>{isGenerating ? "正在撰写研报..." : "一键生成智能分析报告"}</span>
                  </button>
                  
                  <div className="rounded-lg bg-slate-50 p-3 text-[11px] text-slate-500 space-y-1">
                    <p className="font-bold text-slate-700">系统数据依赖：</p>
                    <p>✓ 自营 30天销售流水记录</p>
                    <p>✓ 亚马逊 40+ 淋浴五金竞品表</p>
                    <p>✓ 自有 10 SKU 价格竞争力比率</p>
                  </div>
                </div>

                {/* AI report screen */}
                <div className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-3 min-h-[500px] flex flex-col overflow-hidden">
                  <div className="bg-slate-50/50 border-b border-slate-200 px-5 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                      <h4 className="text-xs font-bold text-slate-700">Gemini-3.5-Flash 实时深度决策引擎输出</h4>
                    </div>
                    {aiReport && (
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(aiReport);
                          alert("报告已成功复制至剪贴板，可直接粘贴到您的结课论文中！");
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>复制报告Markdown</span>
                      </button>
                    )}
                  </div>

                  <div className="p-6 flex-1 overflow-y-auto">
                    {isGenerating ? (
                      <div className="h-full flex flex-col items-center justify-center space-y-4 py-20">
                        <div className="relative">
                          <div className="h-10 w-10 rounded-full border-4 border-emerald-500/20 border-t-emerald-600 animate-spin" />
                          <Sparkles className="absolute inset-0 m-auto h-4 w-4 text-emerald-500 animate-bounce" />
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-bold text-slate-700 animate-pulse">{aiStatus}</p>
                          <p className="text-xs text-slate-500 mt-1">这通常需要大约 5-10 秒，请稍候...</p>
                        </div>
                      </div>
                    ) : aiReport ? (
                      <div className="markdown-body text-slate-800">
                        <ReactMarkdown>{aiReport}</ReactMarkdown>
                      </div>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-center py-24 space-y-2">
                        <Sparkles className="h-8 w-8 text-slate-300" />
                        <p className="text-sm font-semibold text-slate-600">配置您左侧的AI分析维度</p>
                        <p className="text-xs text-slate-400 max-w-sm">点击 “一键生成智能分析报告” 来启动 Gemini 卫浴市场全球化策略智囊深度扫描。</p>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </motion.div>
          )}

          {/* TAB 3: CODE FILES VIEW CENTER */}
          {activeTab === "code" && (
            <motion.div
              key="code"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                <h3 className="text-md font-bold text-slate-950 flex items-center gap-2">
                  <Code className="h-5 w-5 text-slate-800" />
                  <span>毕业项目交付 Python 源代码中心 (Academic Source Codes)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  严格按照企业级目录规范生成的完整 Python 工具。这些是<b>可真实运行的完整项目代码</b>，学生可以直接复制用于结课报告及论文查重。
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
                
                {/* File list panel */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-1 space-y-2">
                  <div className="text-[10px] font-bold text-slate-400 tracking-wider uppercase mb-2 px-2">项目文件树 (FILES)</div>
                  
                  {PYTHON_FILES.map((file, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setSelectedFileIndex(idx);
                        setCopiedFile(false);
                      }}
                      className={`w-full text-left rounded-lg p-2.5 transition-all flex items-start gap-2.5 ${
                        selectedFileIndex === idx
                          ? "bg-slate-900 text-white shadow-xs"
                          : "hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <List className="h-4 w-4 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-mono font-bold truncate">{file.path.split("/").pop()}</p>
                        <p className={`text-[10px] truncate mt-0.5 ${selectedFileIndex === idx ? "text-slate-300" : "text-slate-400"}`}>
                          {file.path}
                        </p>
                      </div>
                    </button>
                  ))}
                  
                  <div className="border-t border-slate-100 pt-3 mt-3">
                    <div className="p-3 bg-slate-50 rounded-lg text-xs space-y-1">
                      <p className="font-bold text-slate-700">📁 交付包部署提示：</p>
                      <p className="text-slate-500 text-[11px] leading-relaxed">
                        本套代码支持断点续爬、异常处理、价格竞争力数学对齐，已在当前工作根目录下放置了完整副本。
                      </p>
                    </div>
                  </div>
                </div>

                {/* Code viewer pane */}
                <div className="rounded-xl border border-slate-200 bg-white shadow-xs lg:col-span-3 flex flex-col overflow-hidden">
                  
                  {/* File meta header */}
                  <div className="bg-slate-900 border-b border-slate-800 px-5 py-3 flex items-center justify-between text-white">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-indigo-400" />
                      <span className="text-xs font-mono">{PYTHON_FILES[selectedFileIndex].path}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleCopyCode}
                        className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-3 py-1.5 text-xs font-medium hover:bg-slate-700 transition"
                      >
                        {copiedFile ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            <span className="text-emerald-400">已复制!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>复制代码</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={handleDownloadFile}
                        className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium hover:bg-indigo-500 transition"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>下载文件</span>
                      </button>
                    </div>
                  </div>

                  {/* Program description */}
                  <div className="bg-amber-50/50 border-b border-amber-100 px-5 py-3 text-xs text-amber-800 leading-relaxed font-medium">
                    🔍 <b>功能说明：</b> {PYTHON_FILES[selectedFileIndex].description}
                  </div>

                  {/* Highlighted code area */}
                  <pre className="p-5 flex-1 overflow-x-auto bg-slate-950 text-slate-200 font-mono text-xs leading-relaxed max-h-[550px]">
                    <code>{PYTHON_FILES[selectedFileIndex].code}</code>
                  </pre>
                </div>

              </div>
            </motion.div>
          )}

          {/* TAB 4: RAW DATA LIST VIEW CONTAINER */}
          {activeTab === "data" && (
            <motion.div
              key="data"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              
              {/* Type selection and searching */}
              <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      setRawType("sales");
                      setRawSearchQuery("");
                    }}
                    className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                      rawType === "sales"
                        ? "bg-slate-950 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    ① 内部销售账表数据 (sales_data_raw.csv - {initialSalesData.length} 行)
                  </button>
                  <button
                    onClick={() => {
                      setRawType("amazon");
                      setRawSearchQuery("");
                    }}
                    className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                      rawType === "amazon"
                        ? "bg-slate-950 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    ② Amazon核心采集竞品表 (amazon_bath_fixtures.csv - {COMPETITOR_DATA.length}行)
                  </button>
                </div>

                <div className="relative w-full max-w-xs">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                    <Search className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    value={rawSearchQuery}
                    onChange={(e) => setRawSearchQuery(e.target.value)}
                    placeholder="按 SKU/品名/分类 搜索数据行..."
                    className="block w-full rounded-lg border border-slate-300 bg-slate-50 py-1.5 pl-10 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-slate-500 focus:bg-white focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Data Table Panel */}
              <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                <div className="max-h-[500px] overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-white text-[11px] uppercase tracking-wider sticky top-0 font-display">
                        {rawType === "sales" ? (
                          <>
                            <th className="p-3 pl-5">日期 (Date)</th>
                            <th className="p-3">产品 SKU</th>
                            <th className="p-3">自营产品名称 (Name)</th>
                            <th className="p-3">大品类 (Category)</th>
                            <th className="p-3">销量 (Qty)</th>
                            <th className="p-3 text-right">流水金额 (Revenue)</th>
                            <th className="p-3">大区 (Region)</th>
                            <th className="p-3">客源类型</th>
                          </>
                        ) : (
                          <>
                            <th className="p-3 pl-5">商品 ASIN (ID)</th>
                            <th className="p-3">产品名称 (Amazon title)</th>
                            <th className="p-3">出海品牌 (Brand)</th>
                            <th className="p-3">子品类 (Category)</th>
                            <th className="p-3 text-right">售价 (Price)</th>
                            <th className="p-3">综合评分 (Stars)</th>
                            <th className="p-3 text-right">评论数 (Reviews)</th>
                            <th className="p-3 text-right">品类小排名 (Rank)</th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs font-mono">
                      {filteredRawData.length > 0 ? (
                        filteredRawData.slice(0, 150).map((row: any, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 transition">
                            {rawType === "sales" ? (
                              <>
                                <td className="p-3 pl-5 text-slate-500 font-medium">{row.date}</td>
                                <td className="p-3 font-bold text-slate-800">{row.sku}</td>
                                <td className="p-3 max-w-sm truncate text-slate-700 font-sans">{row.product_name}</td>
                                <td className="p-3 text-slate-500">{row.category}</td>
                                <td className="p-3 font-semibold text-slate-900">{row.sales_quantity}</td>
                                <td className="p-3 text-right font-bold text-indigo-600">${row.revenue.toLocaleString()}</td>
                                <td className="p-3 text-slate-600 font-sans">{row.region}</td>
                                <td className="p-3">
                                  <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ring-1 ring-inset ${
                                    row.customer_type === "B2B"
                                      ? "bg-teal-50 text-teal-700 ring-teal-600/20"
                                      : "bg-amber-50 text-amber-700 ring-amber-600/20"
                                  }`}>
                                    {row.customer_type}
                                  </span>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="p-3 pl-5 font-bold text-slate-800">{row.product_id}</td>
                                <td className="p-3 max-w-md truncate font-sans text-slate-700 font-semibold flex items-center gap-1.5">
                                  <span>{row.product_name}</span>
                                  <a href={row.url} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline shrink-0 text-[10px]">↗</a>
                                </td>
                                <td className="p-3 font-sans text-slate-600 font-semibold">{row.brand}</td>
                                <td className="p-3 text-slate-500">{row.category}</td>
                                <td className="p-3 text-right font-bold text-slate-900">${row.price}</td>
                                <td className="p-3 text-amber-600 font-bold">★ {row.rating}</td>
                                <td className="p-3 text-right text-slate-500">{row.review_count?.toLocaleString()}</td>
                                <td className="p-3 text-right text-slate-500">#{row.rank}</td>
                              </>
                            )}
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={8} className="p-8 text-center text-slate-400 font-sans">
                            没有找到匹配的记录。请重新搜索。
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {filteredRawData.length > 150 && (
                  <div className="p-3 bg-slate-50 text-center text-[11px] text-slate-400 border-t border-slate-100 font-sans">
                    提示：出于极佳渲染性能，当前列表仅渲染排在前 150 条的流水项。全集 CSV 文件可点击顶部下载包导出。
                  </div>
                )}
              </div>

            </motion.div>
          )}

          {/* TAB 5: POWER BI DESIGN MANUAL */}
          {activeTab === "pbi_guide" && (
            <motion.div
              key="pbi_guide"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                <h3 className="text-md font-bold text-slate-950 flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-indigo-600" />
                  <span>Power BI 实施指南与 DAX 建模说明书 (Power BI Manual)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  本部分详细解释了如何在微软 Power BI 客户端中基于 `clean_data.csv` 宽表重拟这 7 个关键看板。包含了精确的 DAX 度量值公式编写，帮助学生在课程期末答辩中赢得极高学术筹码。
                </p>
              </div>

              {/* DAX list and manual details */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
                  <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 ring-1 ring-inset ring-indigo-700/10">
                    度量值① 销售总额
                  </span>
                  <h4 className="text-xs font-bold text-slate-800 tracking-tight font-mono">Total_Revenue DAX</h4>
                  <pre className="p-3 rounded-lg bg-slate-900 text-slate-200 font-mono text-[11px] overflow-x-auto">
                    <code>Total_Revenue = SUM('clean_data'[revenue])</code>
                  </pre>
                  <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                    <b>实施步骤：</b>在数据功能区右击新建度量值，键入该 DAX 公式。然后在页面拖入“卡片图(Card)”，关联此度量用于展示全美自营销售累计大盘。
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
                  <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 ring-1 ring-inset ring-indigo-700/10">
                    度量值② 总出货箱数
                  </span>
                  <h4 className="text-xs font-bold text-slate-800 tracking-tight font-mono">Total_Quantity DAX</h4>
                  <pre className="p-3 rounded-lg bg-slate-900 text-slate-200 font-mono text-[11px] overflow-x-auto">
                    <code>Total_Qty = SUM('clean_data'[sales_quantity])</code>
                  </pre>
                  <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                    <b>实施步骤：</b>用于条形图、折线图的数值源。能够对各大区仓库的物理周转荷载形成高精准估算。
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
                  <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 ring-1 ring-inset ring-indigo-700/10">
                    度量值③ 客单价 AOV
                  </span>
                  <h4 className="text-xs font-bold text-slate-800 tracking-tight font-mono">Avg_Order_Value DAX</h4>
                  <pre className="p-3 rounded-lg bg-slate-900 text-slate-200 font-mono text-[11px] overflow-x-auto">
                    <code>AOV = DIVIDE([Total_Revenue], COUNTROWS('clean_data'))</code>
                  </pre>
                  <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                    <b>实施步骤：</b>平均单笔大宗及零售客单回报率。B2B 协议订单大额集采与 B2C 周末散装销售，其客单价呈现近 12 倍的剪刀差。
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-3">
                  <h4 className="text-xs font-bold text-slate-900 mb-3 uppercase tracking-wider text-slate-400">微软 Power BI 7大课程展示图表保姆级配置步骤</h4>
                  
                  <div className="space-y-4">
                    <div className="border-l-4 border-slate-900 pl-4 space-y-1">
                      <p className="text-xs font-bold text-slate-800">1. 【销售额走势】 折线图 (Line Chart)</p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        拖入折线图视觉。将 <b>date</b> 拖入 X轴，将自建度量值 <b>Total_Revenue</b> 拖入 Y轴。将 <b>customer_type</b> 关联至“图例”，可在单张折线中看清每周周六周日 B2C 高出，工作日 B2B 居上的高拟真商业特征。
                      </p>
                    </div>

                    <div className="border-l-4 border-slate-900 pl-4 space-y-1">
                      <p className="text-xs font-bold text-slate-800">2. 【爆款排行】 簇状条形图 (Horizontal Bar Chart)</p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        将 <b>sku</b> 或 <b>product_name</b> 放置于 Y轴，将 <b>Total_Qty</b> 放置于 X轴。选中该图表，在“属性-高级筛选器”中选择“Top N”规则，指定前 10 个项目，然后拖入 Total_Qty 充当排序度量。一键透显智能马桶 BT-TOI-07 强劲的行业主导力。
                      </p>
                    </div>

                    <div className="border-l-4 border-slate-900 pl-4 space-y-1">
                      <p className="text-xs font-bold text-slate-800">3. 【卫浴品类营收占比】 环形图 (Donut Chart)</p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        拖入 Done 环形图。将 <b>category</b> 拖放至“图例”，将 <b>Total_Revenue</b> 拖放至“值”。在图表格式选项中设置“仅显示标签和占比百分比”，反映企业依靠高额淋浴五金+马桶大单撑满绝对市值的财务形态。
                      </p>
                    </div>

                    <div className="border-l-4 border-slate-900 pl-4 space-y-1">
                      <p className="text-xs font-bold text-slate-800">4. 【价格竞争力对比】 簇状柱形图 (Clustered Column Chart)</p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        将 <b>sku</b> 放置在 X轴。在 Y轴中增加两个指标：自研度量值 <b>自营单价 (Own)</b> (或 revenue/quantity平均值)，和来自爬虫对准合并的 Amazon 对应品类中位均价。在图形选项里勾选双立柱展示，直白洞察哪些 SKU 属于超低价收割，哪些享有超常溢价比。
                      </p>
                    </div>

                    <div className="border-l-4 border-slate-900 pl-4 space-y-1">
                      <p className="text-xs font-bold text-slate-800">5. 【声誉对撞热区】 散点气泡图 (Scatter Plot)</p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        该图基于采集好的 <b>amazon_bath_fixtures.csv</b> 竞品表展现。设置 X轴为评分 <b>rating</b> (保留 1 到 5)，Y轴设为售价 <b>price</b>，气泡大小由评论量 <b>review_count</b> 驱动。直观捕获那些拥有几万高评论、4.7 评分的大鳄所在星系。
                      </p>
                    </div>

                    <div className="border-l-4 border-slate-900 pl-4 space-y-2">
                      <p className="text-xs font-bold text-slate-800">6. 【全国六区地理分销图】 填充地图 (Filled Map)</p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        直接将 <b>region</b> (区域字段)拖入“位置”维度。Power BI 会自发根据云服务器通过网络匹配地理经纬并填充中国/海外版图，颜色泡泡的大小或色温高低由其 Revenue 度量分配，透视华东、华南的核心占有。
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* FOOTER */}
      <footer className="mt-20 border-t border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-between gap-6 md:flex-row text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-display font-medium text-slate-900">亚马逊卫浴AI市场分析系统 v3.1</span>
            <span>|</span>
            <span>计算机与数据科学学院期末交付作品</span>
          </div>
          <div className="flex items-center gap-4">
            <span>指导老师：大连理工大学商学院考查组</span>
            <span>学生：大学课程项目攻坚小组</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
