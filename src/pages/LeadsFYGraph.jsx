import { useEffect, useState } from "react";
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

export default function LeadsFYGraph() {

  const getDefaultFY = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth() + 1;
    return month < 4
      ? `${year - 1}-${String(year).slice(2)}`
      : `${year}-${String(year + 1).slice(2)}`;
  };

  const [year, setYear] = useState(getDefaultFY());
  const [data, setData] = useState([]);
  const [years, setYears] = useState([]);
  const [salespersons, setSalespersons] = useState([]);
  const [selectedSP, setSelectedSP] = useState("ALL");
  const [type, setType] = useState("LEAD");
  const [hiddenBars,] = useState([]);


  // 🔥 NEW (MODAL)
  const [selectedProjects, setSelectedProjects] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalSP, setModalSP] = useState("");
  useEffect(() => {
    API.get("/reports/available-years")
      .then(res => setYears(res.data.map(y => y.financial_year)))
      .catch(err => console.error(err));
  }, []);

  const getMonthLabel = (monthStr) => {
    const m = parseInt(monthStr.split("-")[1]);
    const names = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return names[m - 1];
  };

  useEffect(() => {
    API.get(`/reports/leads-fy-graph?year=${year}&salesperson_id=${selectedSP}&type=${type}`)
      .then(res => {
        const rows = res.data;

        const spSet = new Set();
        rows.forEach(r => {
          Object.keys(r).forEach(key => {
            if (key !== "month" && key !== "projects") {
              spSet.add(key);
            }
          });
        });

        const spList = Array.from(spSet);
        setSalespersons(prev => {
  const merged = new Set([...prev, ...spList]);
  return Array.from(merged);
});

        const formatted = rows.map(row => {
          const obj = {
            month: row.month,
            monthLabel: getMonthLabel(row.month),
            projects: row.projects || {}
          };

          spList.forEach(sp => {
            obj[sp] = row[sp] || 0;
          });

          return obj;
        });

        setData(formatted);
      })
      .catch(err => console.error(err));
  }, [year, selectedSP, type]);

const formatINR = (num) => {
  const n = Math.round(Number(num)); // 🔥 ROUND FIX
  if (isNaN(n)) return "0";

  return n.toLocaleString("en-IN");
};
const formatValue = (val) => {
  if (type === "IOF") {
    return "₹" + formatINR(val); // only IOF = money
  }
  return val; // LEAD + BOOKED = count
};

  // 🔥 CLEAN TOOLTIP (NO CLICK)
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    

    return (
      <div style={{
        background: "rgba(15,23,42,0.75)",
        backdropFilter: "blur(12px)",
        border: "1px solid rgba(148,163,184,0.2)",
        padding: "12px",
        borderRadius: "12px",
        color: "#fff",
        boxShadow: "0 8px 30px rgba(0,0,0,0.4)"
      }}>
        <p style={{ marginBottom: 6 }}>{label}</p>

        {payload.map((entry, i) => {
          const sp = entry.dataKey;
          const value = Number(entry.value);
          const projects = data.projects?.[sp] || [];
          const totalOrderQty = projects.reduce((sum, p) => {
  return sum + Number(p.order_qty || 0);
}, 0);

          return (
            <div key={i}>
              <b style={{ color: entry.color }}>
                {sp}: {formatValue(value)}
              </b>
              <div style={{
  fontSize: "12px",
  marginTop: "4px",
  color: "#38bdf8",
  fontWeight: "500"
}}>
  📦 Total Qty: {totalOrderQty}
</div>

              <ul style={{ fontSize: 12, paddingLeft: 14 }}>
                {projects.slice(0, 2).map((p, idx) => (
                  
                 <li key={idx}>
  {p.customer_name} — {formatINR(p.value)}  
  <br />
</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    );
  }
  return null;
};

  // 🔥 CLICK HANDLER (MAIN MAGIC)
  const handleBarClick = (data, sp) => {
    const projects = data?.projects?.[sp] || [];
    setSelectedProjects(projects);
    setModalSP(sp);
    setModalOpen(true);
  };
const totalValue = selectedProjects.reduce((sum, p) => {
  if (type === "IOF") {
    return sum + Number(p.value || 0);
  }
  return sum + 1; // LEAD / BOOKED = count
}, 0);
  return (
    
    <div style={{
      marginTop: "40px",
      padding: "25px",
      borderRadius: "20px",
      background: "linear-gradient(135deg,#020617,#0f172a,#1e293b)"
    }}>
      <div style={{
  display: "flex",
  justifyContent: "space-between",
  marginBottom: "25px",
  gap: "10px"
}}>
  <h2 style={{ color: "#e2e8f0" }}>Prospect</h2>
  <h3 style={{ color: "#e2e8f0" }}>
    {type === "BOOKED"
      ? "Booked Orders 📦"
      : type === "IOF"
      ? "IOF Data 📑"
      : "Leads 📊"}
  </h3>

  <div style={{ display: "flex", gap: "10px" }}>

    <select
      value={selectedSP}
      onChange={(e) => setSelectedSP(e.target.value)}
      style={selectStyle}
    >
      <option value="ALL">All</option>
      {salespersons.map((sp, i) => (
        <option key={i} value={sp}>{sp}</option>
      ))}
    </select>

    <select
      value={type}
      onChange={(e) => {
        setType(e.target.value);
        setSelectedSP("ALL");
      }}
      style={selectStyle}
    >
      <option value="LEAD">Leads</option>
      <option value="BOOKED">Booked</option>
      <option value="IOF">IOF</option>
    </select>

    <select
      value={year}
      onChange={(e) => setYear(e.target.value)}
      style={selectStyle}
    >
      {years.map(y => (
        <option key={y} value={y}>{y}</option>
      ))}
    </select>

  </div>
</div>

     <ResponsiveContainer width="100%" height={360}>
  <BarChart data={data} margin={{ left: 20, right: 20 }}>
    <defs>
  {/* 🔥 Glow */}
  <filter id="glow" height="200%" width="200%" x="-50%" y="-50%">
    <feGaussianBlur stdDeviation="4" result="blur"/>
    <feMerge>
      <feMergeNode in="blur"/>
      <feMergeNode in="SourceGraphic"/>
    </feMerge>
  </filter>

  {/* 🎨 Gradients */}
  {salespersons.map((sp, i) => {
    const gradients = [
      ["#38bdf8", "#0ea5e9"],
      ["#34d399", "#059669"],
      ["#fbbf24", "#d97706"],
      ["#f87171", "#dc2626"],
      ["#a78bfa", "#7c3aed"],
      ["#fb7185", "#be123c"]
    ];

    const [start, end] = gradients[i % gradients.length];

    return (
      <linearGradient key={sp} id={`grad-${i}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={start}/>
        <stop offset="100%" stopColor={end}/>
      </linearGradient>
    );
  })}
</defs>
          <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
<XAxis dataKey="monthLabel" stroke="#94a3b8" />
<YAxis
  width={80}
  tickMargin={10}
  stroke="#94a3b8"
  tickFormatter={(val) =>
    type === "IOF" ? `₹${formatINR(val)}` : val
  }
/>

          <Tooltip
  content={<CustomTooltip />}
  formatter={(value) => formatValue(Number(value))}
/>

          <Legend />

          {salespersons.map((sp, i) => {
            if (hiddenBars.includes(sp)) return null;

            return (
              <Bar
  key={i}
  dataKey={sp}
  stackId="a"
  fill={`url(#grad-${i})`}   // 🔥 gradient
  radius={[8, 8, 0, 0]}
  isAnimationActive={true}
  animationDuration={800}
  animationEasing="ease-out"

  activeBar={{
    filter: "url(#glow)",   // 🔥 glow on hover (default behavior)
    stroke: "#fff",
    strokeWidth: 1.5
  }}

  onClick={(data) => handleBarClick(data, sp)}
/>
            );
          })}
        </BarChart>
      </ResponsiveContainer>

      {/* 🔥 MODAL */}
      {modalOpen && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (e.target.classList.contains("modal-overlay")) {
              setModalOpen(false);
            }
          }}
        >
          <div className="modal-content large-modal">

            <div style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "10px"
            }}>
              <h3>{modalSP} Projects</h3>
              <div style={{
  marginBottom: "15px",
  padding: "10px",
  borderRadius: "10px",
  background: "rgba(56,189,248,0.1)",
  border: "1px solid #38bdf8",
  color: "#38bdf8",
  fontWeight: "600"
}}>
  {type === "IOF"
    ? `💰 Total Value: ₹${formatINR(totalValue)}`
    : `📊 Total Count: ${totalValue}`
  }
</div>
              <button
                onClick={() => setModalOpen(false)}
                style={{
                  background: "#000",
                  color: "#fff",
                  padding: "6px 10px",
                  borderRadius: "6px"
                }}
              >
                Close
              </button>
            </div>

            <div style={{ maxHeight: "400px", overflowY: "auto" }}>
              {selectedProjects.map((p, i) => (
                <div key={i} style={{
                  padding: "10px",
                  borderBottom: "1px solid #eee"
                }}>
                  <b>{p.name}</b><br/>
{p.customer_name}<br/>
Qty: {p.order_qty || 0} <br/>

 ₹{formatINR(p.value)}
                </div>
              ))}
            </div>

          </div>
        </div>
      )}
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