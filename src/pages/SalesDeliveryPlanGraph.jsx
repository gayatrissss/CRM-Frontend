import { useEffect, useState, useCallback ,useMemo} from "react";
import API from "../api/api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend,

} from "recharts";

export default function SalesDeliveryPlanGraph({ userId }) {
  const [chartData, setChartData] = useState([]);
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [viewType, setViewType] = useState("planned");

  const [year, setYear] = useState("");
  const [yearOptions, setYearOptions] = useState([]);
  const isStacked = projects.length > 5;

  /* ================= FY MONTHS ================= */
  const months =useMemo(() => [
    "Apr","May","Jun","Jul","Aug","Sep",
    "Oct","Nov","Dec","Jan","Feb","Mar"
  ], []);

  /*const getFYMonth = useCallback((dateStr) => {
    const d = new Date(dateStr);
    const month = d.getMonth();
    return months[(month + 9) % 12];
  }, [months]);*/

  /* ================= FETCH YEARS ================= */
  useEffect(() => {
    const fetchYears = async () => {
      try {
        const res = await API.get("/reports/available-years");
        setYearOptions(res.data || []);

        if (res.data.length > 0) {
          setYear(res.data?.[0]?.financial_year || ""); // default latest
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchYears();
  }, []);
  /* ================= TRANSFORM ================= */
 const transformData = useCallback((data) => {
  const result = {};
  const projectsSet = new Set();

  months.forEach(m => {
    result[m] = { month: m };
  });

  data.forEach(item => {
    if (!item.month || !item.project_title) return;

    const d = new Date(item.month);
    const monthIndex = d.getMonth();
    const fyIndex = (monthIndex + 9) % 12;
    const month = months[fyIndex];

    const project = item.project_title.trim().replace(/\s+/g, " ");

    const planned = Number(item.planned_qty || 0);
    const delivered = Number(item.delivered_qty || 0);

    const pending = Math.max(planned - delivered, 0);

    if (!result[month]) return;

   const plannedValue = Number(item.planned_value || 0);
const deliveredValue = Number(item.delivered_value || 0);

result[month][`${project}_delivered`] =
  (result[month][`${project}_delivered`] || 0) + delivered;

result[month][`${project}_planned`] =
  (result[month][`${project}_planned`] || 0) + pending;

// 🔥 ADD VALUE
result[month][`${project}_delivered_value`] =
  (result[month][`${project}_delivered_value`] || 0) + deliveredValue;

result[month][`${project}_planned_value`] =
  (result[month][`${project}_planned_value`] || 0) + plannedValue;

    projectsSet.add(project);
  });

  return {
    chartData: months.map(m => result[m]),
    projects: Array.from(projectsSet)
  };
}, [months]);
  /* ================= FETCH GRAPH ================= */
  const fetchGraph = useCallback(async () => {
    if (!year) return;

    try {
      const res = await API.get("/reports/delivery-plan", {
        params: {
          year,
          salesperson_id: userId
        }
      });

      const { chartData, projects } = transformData(res.data || []);
      setChartData(chartData);
      setProjects(projects);

    } catch (err) {
      console.error("Graph Error:", err);
    }
  }, [userId, year,transformData]);

  useEffect(() => {
    if (userId && year) fetchGraph();
  }, [fetchGraph, userId, year]);



  /* ================= TOOLTIP ================= */
  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || payload.length === 0) return null;
const filtered = payload.filter(
  (p) =>
    p.value !== undefined &&
    p.value !== null &&
    Number(p.value) > 0
);

    if (filtered.length === 0) return null;

    return (
      <div
  style={{
    background: "#1e293b",
    padding: "10px",
    borderRadius: "6px",
    color: "#fff",
    fontSize: "13px"
  }}
>
  <strong>{label}</strong>

  {filtered.map((item, i) => {
    const cleanName = item.name
      .replace("_planned", "")
      .replace("_delivered", "");

    const isPlanned = item.dataKey.includes("_planned");

    const valueKey = isPlanned
      ? `${cleanName}_planned_value`
      : `${cleanName}_delivered_value`;

    const value = item.payload[valueKey] || 0;

    return (
      <div key={i}>
        <div>
          {cleanName}: {item.value}
        </div>
        <div style={{ fontSize: "12px", color: "#94a3b8" }}>
          ₹ {value.toLocaleString("en-IN")}
        </div>
      </div>
    );
  })}
</div>
    );
  };

  return (
    <div className="dashboard-card">

      <h3>
        📦 My Delivery Plan ({viewType === "planned" ? "Pending" : "Delivered"})
      </h3>

      {/* ================= YEAR DROPDOWN ================= */}
      <div style={{ marginBottom: "10px", position: "relative", zIndex: 10  }}>
        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          style={{ padding: "6px 10px" }}
        >
          {yearOptions.map((y) => (
  <option key={y.financial_year} value={y.financial_year}>
    {y.financial_year}
  </option>
))}
        </select>
      </div>

      {/* ================= TOGGLE ================= */}
      <div style={{ marginBottom: "10px", position: "relative", zIndex: 10 }}>
        <button
          onClick={() => setViewType("planned")}
          style={{
            marginRight: "10px",
            background: viewType === "planned" ? "#007bff" : "#ccc",
            color: "#fff",
            border: "none",
            padding: "6px 12px",
            borderRadius: "5px"
          }}
        >
          Planned (Pending)
        </button>

        <button
          onClick={() => setViewType("delivered")}
          style={{
            background: viewType === "delivered" ? "#28a745" : "#ccc",
            color: "#fff",
            border: "none",
            padding: "6px 12px",
            borderRadius: "5px"
          }}
        >
          Delivered
        </button>
      </div>

      {/* ================= CHART ================= */}
      <div style={{ width: "100%", height: 320 }}>
  <ResponsiveContainer>
    <BarChart
  data={chartData}
  barGap={isStacked ? 2 : 10}
  barCategoryGap={isStacked ? "30%" : "15%"}
>
      
      {/* 🔥 GRADIENT */}
      <defs>
  {projects.map((p, index) => {
    const safeId = p.replace(/\s+/g, "-");

    return (
      <linearGradient
        id={`barGrad-${safeId}`}
        key={safeId}
        x1="0"
        y1="0"
        x2="0"
        y2="1"
      >
        <stop offset="0%" stopColor={`hsl(${index * 60}, 85%, 65%)`} />
        <stop offset="100%" stopColor={`hsl(${index * 60}, 85%, 35%)`} />
      </linearGradient>
    );
  })}
</defs>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis dataKey="month" />
      <YAxis />
      <Tooltip content={<CustomTooltip />} />
      <Legend />
{projects.map((p, index) => {
  const key =
    viewType === "planned"
      ? `${p}_planned`
      : `${p}_delivered`;

 const safeId = p.replace(/\s+/g, "-");

  return (
    <Bar
      key={key}
      dataKey={key}
      name={p}
      barSize={isStacked ? 40 : 30}
      maxBarSize={50}
      stackId={isStacked ? "a" : undefined}

      fill={`url(#barGrad-${safeId})`}  // 🔥 FIXED

      isAnimationActive={true}
      animationDuration={900}
      animationEasing="ease-out"

      shape={(props) => {
  const { x, y, width, height, payload } = props;
  const safeId = p.replace(/\s+/g, "-");

  const value = payload?.[key] || 0;
  if (value === 0) return null;

  return (
    <g
      onMouseEnter={() => setActiveProject(p)}
      onMouseLeave={() => setActiveProject(null)}
      style={{
        cursor: "pointer",
        transform: activeProject === p ? "scaleY(1.05)" : "scaleY(1)",
        transformOrigin: "bottom",
        transition: "all 0.25s ease"
      }}
    >
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={`url(#barGrad-${safeId})`}
        rx={6}
        style={{
          filter:
            activeProject === p
              ? "brightness(1.2) drop-shadow(0px 6px 12px rgba(0,0,0,0.4))"
              : "drop-shadow(0px 3px 6px rgba(0,0,0,0.25))"
        }}
      />
    </g>
  );
}}
    />
  );
})}
    </BarChart>
  </ResponsiveContainer>
</div>
    </div>
  );
}