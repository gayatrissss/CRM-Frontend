import { useEffect, useState, useCallback } from "react";
import API from "../api/api";
import "../styles/SalesYearlyGraph.css";
import { CartesianGrid } from "recharts";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

export default function SalesYearlyGraph() {
  const [chartData, setChartData] = useState([]);
  const [projects, setProjects] = useState([]);
  const [viewType, setViewType] = useState("qty"); // qty | value
  const [year, setYear] = useState("");
  const [yearOptions, setYearOptions] = useState([]);
  const [projectNameMap, setProjectNameMap] = useState({});
  const [projectTooltipMap, setProjectTooltipMap] = useState({});

useEffect(() => {
  if (yearOptions.length > 0 && !year) {
    setYear(yearOptions[0].value);
  }
}, [yearOptions, year]);
  // 🔥 ✅ ADD THIS (user fetch from localStorage)
  const user = JSON.parse(localStorage.getItem("user"));
const userId = user?.id;
const transformData = useCallback((data, viewType) => {
  const months = [
    "Apr","May","Jun","Jul","Aug","Sep",
    "Oct","Nov","Dec","Jan","Feb","Mar"
  ];

  const result = {};
  const projectsSet = new Set();

  months.forEach(m => {
    result[m] = { month: m };
  });

  const monthNames = [
    "Jan","Feb","Mar","Apr","May","Jun",
    "Jul","Aug","Sep","Oct","Nov","Dec"
  ];

  const projectNameMap = {};      // legend ke liye
const projectTooltipMap = {};   // tooltip ke liye

data.forEach(item => {
  const date = new Date(item.month);
  if (isNaN(date)) return;

  const monthLabel = monthNames[date.getMonth()];

  const value =
    viewType === "qty"
      ? Number(item.total_order_qty || 0)
      : Number(item.total_order_value || 0);

  const key = item.project_id; // 🔥 UNIQUE

 projectNameMap[key] = item.project_title; // 🔥 only project

projectTooltipMap[key] = item.customer_name
  ? `${item.project_title} (${item.customer_name})`
  : item.project_title;

  result[monthLabel][key] =
    (result[monthLabel][key] || 0) + value;

  projectsSet.add(key);


});

 return {
  chartData: months.map(m => result[m]),
  projects: Array.from(projectsSet),
  projectNameMap,
  projectTooltipMap
};
}, []);

const fetchData = useCallback(async () => {
  try {
    const res = await API.get(
      `/reports/yearly-sales?year=${year}&userId=${userId || ""}`
    );

    const { chartData, projects, projectNameMap, projectTooltipMap } =
  transformData(res.data, viewType);

setChartData(chartData);
setProjects(projects);
setProjectNameMap(projectNameMap);
setProjectTooltipMap(projectTooltipMap);
  } catch (err) {
    console.error("Graph API error:", err);
  }
}, [viewType, year, userId, transformData]); // 🔥 add this

const fetchYears = useCallback(async () => {
  try {
    const res = await API.get(
      `/reports/available-years?userId=${userId || ""}`
    );

    const formattedYears = res.data.map(y => ({
  value: y.financial_year,
  label: y.financial_year
}));

    setYearOptions(formattedYears);
  } catch (err) {
    console.error("Year fetch error:", err);
  }
}, [userId]);

useEffect(() => {
  if (userId) fetchYears();
}, [fetchYears,userId]);

useEffect(() => {
  if (year) {
    fetchData();
  }
}, [fetchData, year]);


  // 🎯 Tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="custom-tooltip">
          <strong>{label}</strong>

          {payload.map((p, i) => (
            <div key={i}>
              {projectTooltipMap[p.dataKey]}: {p.value.toLocaleString("en-IN")}
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="sales-graph-container">
      
      {/* HEADER */}
      <div className="sales-graph-header">
        <h3>Yearly Sales Report</h3>

        <div className="sales-graph-controls">
          
          {/* YEAR SELECT */}
        <select value={year} onChange={(e) => setYear(e.target.value)}>
  {yearOptions.map(y => (
    <option key={y.value} value={y.value}>
      {y.label}
    </option>
  ))}
</select>

          {/* TOGGLE */}
          <button
            className={`toggle-btn ${viewType === "qty" ? "active" : ""}`}
            onClick={() => setViewType("qty")}
          >
            Qty
          </button>

          <button
            className={`toggle-btn ${viewType === "value" ? "active" : ""}`}
            onClick={() => setViewType("value")}
          >
            Value
          </button>

        </div>
      </div>

      <div className="chart-wrapper">
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />

            {/* 🔥 GRADIENT DEFINITIONS */}
            <defs>
              {projects.map((p, index) => (
                <linearGradient
                  id={`netflixGrad-${index}`}
                  key={p}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={`hsl(${index * 50}, 100%, 65%)`} />
                  <stop offset="50%" stopColor={`hsl(${index * 50}, 90%, 45%)`} />
                  <stop offset="100%" stopColor={`hsl(${index * 50}, 80%, 25%)`} />
                </linearGradient>
              ))}
            </defs>

            <XAxis dataKey="month" interval={0} />
            <YAxis tickFormatter={(val) => val.toLocaleString("en-IN")} />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            {projects.map((p, index) => (
              <Bar
  key={p}
  dataKey={p}
  name={projectNameMap[p]} // 🔥 MAGIC
  stackId="a"
  fill={`url(#netflixGrad-${index})`}
  activeBar={{
    stroke: "#fff",
    strokeWidth: 1,
    fillOpacity: 0.8
  }}
/>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}