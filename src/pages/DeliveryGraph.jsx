import { useEffect, useState, useCallback } from "react";
import API from "../api/api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend
} from "recharts";

export default function ProductionDeliveryPlanGraph() {

  // 🔥 DEFAULT FY
  const getDefaultFY = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth() + 1;

    return month < 4
      ? `${year - 1}-${String(year).slice(2)}`
      : `${year}-${String(year + 1).slice(2)}`;
  };

  const [financialYear, setFinancialYear] = useState(getDefaultFY());
  const [salesperson, setSalesperson] = useState("ALL");

  const [years, setYears] = useState([]);
  const [salespersons, setSalespersons] = useState([]);

  const [chartData, setChartData] = useState([]);
  const [projects, setProjects] = useState([]);
  const [mode, setMode] = useState("PLANNED"); // PLANNED | DELIVERED
const [metric, setMetric] = useState("QTY"); // QTY | VALUE


  // 🔥 YEARS DROPDOWN (same API)
  useEffect(() => {
    API.get("/reports/available-years")
      .then(res => setYears(res.data.map(y => y.financial_year)))
      .catch(console.error);
  }, []);

  // 🔥 TRANSFORM DATA
  const transformData = useCallback((data) => {
  const months = ["Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec","Jan","Feb","Mar"];
  const result = {};
  const projectsSet = new Set();
  const spSet = new Set();

  months.forEach(m => { result[m] = { month: m }; });

  data.forEach(item => {
  if (!item.month) return;

  if (item.salesperson_name) {
    spSet.add(item.salesperson_name);
  }

  const parts = item.month.split("-");
  if (parts.length < 2) return;

  const monthIndex = Number(parts[1]) - 1;

  const monthMap = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const monthName = monthMap[monthIndex];

  const projectName = item.project_title || "Unknown";

  const value =
    mode === "PLANNED"
      ? (metric === "VALUE"
          ? Number(item.planned_value || 0)
          : Number(item.planned_qty || 0))
      : (metric === "VALUE"
          ? Number(item.delivered_value || 0)
          : Number(item.delivered_qty || 0));

  // 🔥 ADD HERE
  if (mode === "PLANNED" && value === 0) return;
  if (mode === "DELIVERED" && value === 0) return;

  if (!result[monthName]) return;

  result[monthName][projectName] =
    (result[monthName][projectName] || 0) + value;

  projectsSet.add(projectName);
});

setSalespersons(prev => {
  const merged = new Set([...prev, ...Array.from(spSet)]);
  return Array.from(merged);
});
  return {
    chartData: months.map(m => result[m]),
    projects: Array.from(projectsSet)
  };
}, [mode, metric]); // ✅ dependency add

  // 🔥 MAIN API CALL (SAME API ✅)
  const fetchGraph = useCallback(async () => {
  try {
    const res = await API.get("/reports/delivery-plan-all", {
      params: {
        year: financialYear,
        salesperson_id: salesperson !== "ALL" ? salesperson : undefined,
      }
    });

    const { chartData, projects } = transformData(res.data || []);
    setChartData(chartData);
    setProjects(projects);

  } catch (err) {
    console.error("Graph error:", err);
  }
}, [financialYear, salesperson, transformData]); // ✅ added

  useEffect(() => {
    fetchGraph();
  }, [fetchGraph]);



  // 🔥 TOOLTIP
 const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: "rgba(15, 23, 42, 0.85)",
        backdropFilter: "blur(10px)",
        border: "1px solid rgba(148, 163, 184, 0.2)",
        padding: 12,
        borderRadius: 12,
        color: "#fff",
        boxShadow: "0 8px 30px rgba(0,0,0,0.3)"
      }}>
        <strong>{label}</strong>
        {payload.map((p, i) => (
          <div key={i} style={{ color: p.color }}>
            {p.name}: {formatValue(p.value)}
          </div>
        ))}
      </div>
    );
  }
  return null;
};

  const formatINR = (num) => {
    return Math.round(Number(num || 0)).toLocaleString("en-IN");
  };

  const formatValue = (val) => {
    return metric === "VALUE"
      ? `₹${formatINR(val)}`
      : val;
  };
const renderActiveBar = (props) => {
  const { fill, x, y, width, height } = props;

  return (
    <g>
      {/* Glow */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={fill}
        stroke="#d30f81"
        filter="url(#glow)"   // ✅ correct usage
      />

      {/* Border */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill="none"
        strokeWidth={1.5}
        rx={4}
      />
    </g>
  );
};
  return (
    <div className="dashboard-card" style={{ position: "relative", zIndex: 1 }}>

      {/* 🔥 HEADER */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        marginBottom: "20px",
        gap: "10px"
      }}>
        <h3 style={{ color: "#e2e8f0" }}>
          📦 Projects Delivery Plan ({mode === "PLANNED" ? "📊 Planned" : "🚚 Delivered"} - {metric === "VALUE" ? "💰 Value" : "📦 Qty"})
        </h3>

       <div style={{
  display: "flex",
  gap: "10px",
  position: "relative",
  zIndex: 9999   // 🔥 important
}}>
          <button
  className={`toggle-btn ${mode === "PLANNED" ? "active" : ""}`}
  onClick={() => setMode("PLANNED")}
>
  Planned
</button>

<button
  className={`toggle-btn ${mode === "DELIVERED" ? "active" : ""}`}
  onClick={() => setMode("DELIVERED")}
>
  Delivered
</button>

          {/* SALES PERSON */}
          <select
            value={salesperson}
            onChange={(e) => setSalesperson(e.target.value)}
            style={selectStyle}
          >
            <option value="ALL">All</option>
            {salespersons.map((sp, i) => (
              <option key={i} value={sp}>{sp}</option>
            ))}
          </select>

          <button
  className={`toggle-btn ${metric === "QTY" ? "active" : ""}`}
  onClick={() => setMetric("QTY")}
>
  Qty
</button>

<button
  className={`toggle-btn ${metric === "VALUE" ? "active" : ""}`}
  onClick={() => setMetric("VALUE")}
>
  Value
</button>

          {/* YEAR */}
          <select
            value={financialYear}
            onChange={(e) => setFinancialYear(e.target.value)}
            style={selectStyle}
          >
            {years.map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

        </div>
      </div>

      {/* 🔥 CHART */}
     <ResponsiveContainer width="100%" height={360} style={{ pointerEvents: "auto" }}>
      
        <BarChart data={chartData}>
          <defs>
         <filter id="glow" height="200%" width="200%" x="-50%" y="-50%">
    <feGaussianBlur stdDeviation="4" result="blur"/>
    <feMerge>
      <feMergeNode in="blur"/>
      <feMergeNode in="SourceGraphic"/>
    </feMerge>
  </filter>
  {projects.map((p, index) => {
    const gradients = [
      ["#3b82f6", "#1d4ed8"],
      ["#22c55e", "#15803d"],
      ["#f59e0b", "#b45309"],
      ["#e879f9", "#a21caf"],
      ["#f87171", "#b91c1c"],
      ["#a78bfa", "#6d28d9"]
    ];

    const [start, end] = gradients[index % gradients.length];

    return (
      <linearGradient key={p} id={`grad-${index}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={start} stopOpacity={1}/>
        <stop offset="100%" stopColor={end} stopOpacity={0.8}/>
      </linearGradient>
    );
  })}
</defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
<XAxis dataKey="month" stroke="#94a3b8" />
<YAxis
  stroke="#94a3b8"
  tickFormatter={(val) =>
    metric === "VALUE" ? `₹${formatINR(val)}` : val
  }
/>
          <Tooltip content={<CustomTooltip />} />
          <Legend />

          {projects.map((p, index) => {

            return (
             <Bar
  key={p}
  dataKey={p}
  stackId="a"
  fill={`url(#grad-${index})`}   // 🔥 gradient
  radius={[6, 6, 0, 0]}         // rounded top
  activeBar={renderActiveBar}   // 🔥 glow hover
  isAnimationActive={true}
  animationDuration={800}
  animationEasing="ease-out"
/>
            );
          })}

        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const selectStyle = {
  padding: "8px 14px",
  borderRadius: "10px",
  background: "#020617",
  color: "#e2e8f0",
  border: "1px solid #334155"
};