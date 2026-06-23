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

export default function BookingRevenueFYGraph() {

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

  useEffect(() => {
    API.get("/reports/available-years")
      .then(res => setYears(res.data.map(y => y.financial_year)))
      .catch(err => console.error(err));
  }, []);

  useEffect(() => {
    API.get(`/reports/booking-vs-revenue-fy?year=${year}`)
      .then(res => {
        const monthNames = [
          "Apr","May","Jun","Jul","Aug","Sep",
          "Oct","Nov","Dec","Jan","Feb","Mar"
        ];
        const formatted = res.data.map((d, i) => ({
          ...d,
          monthLabel: monthNames[i]
        }));
        setData(formatted);
      })
      .catch(err => console.error(err));
  }, [year]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          background: "rgba(15,23,42,0.95)",
          padding: "12px",
          borderRadius: "12px",
          border: "1px solid #334155",
          boxShadow: "0 10px 25px rgba(0,0,0,0.6)"
        }}>
          <p style={{ color: "#e2e8f0", marginBottom: "5px" }}>{label}</p>
          <p style={{ color: "#60a5fa" }}>Booking: ₹{payload[0].value.toLocaleString("en-IN")}</p>
          <p style={{ color: "#34d399" }}>Revenue: ₹{payload[1].value.toLocaleString("en-IN")}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{
      marginTop: "40px",
      padding: "25px",
      borderRadius: "20px",
      background: "linear-gradient(135deg,#020617,#0f172a,#1e293b)",
      boxShadow: "0 25px 60px rgba(0,0,0,0.8)"
    }}>

      {/* HEADER */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        marginBottom: "25px"
      }}>
        <h3 style={{ color: "#e2e8f0", fontWeight: "600" }}>
          Booking vs Revenue (FY) 🚀
        </h3>

        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          style={{
            padding: "8px 14px",
            borderRadius: "10px",
            background: "#020617",
            color: "#e2e8f0",
            border: "1px solid #334155"
          }}
        >
          {years.map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      <ResponsiveContainer width="100%" height={360}>
        <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
          
          {/* 🔹 Gradient Definitions */}
          <defs>
            <linearGradient id="bookingGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity={1}/>
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity={0.6}/>
            </linearGradient>
            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22c55e" stopOpacity={1}/>
              <stop offset="100%" stopColor="#16a34a" stopOpacity={0.6}/>
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey="monthLabel" stroke="#94a3b8" />
          <YAxis stroke="#94a3b8" tickFormatter={(val) => `₹${(val/1000).toFixed(0)}k`} />
          <Tooltip content={<CustomTooltip />} />
          <Legend />

          {/* 🔹 Bars */}
          <Bar dataKey="booking" fill="url(#bookingGradient)" radius={[5,5,0,0]} barSize={30} />
          <Bar dataKey="revenue" fill="url(#revenueGradient)" radius={[5,5,0,0]} barSize={30} />

        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}