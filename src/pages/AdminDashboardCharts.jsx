import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

export default function AdminDashboardCharts({ chartData }) {

  // 🔹 Custom Tooltip for Margin Rs & %
 const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
   const data = payload?.[0]?.payload;
    return (
      <div style={{
        background: "#0f172a",
        borderRadius: "12px",
        padding: "10px 14px",
        color: "#fff",
        border: "1px solid #334155",
      }}>
        {/* ✅ Customer Name */}
        <p style={{ margin: 0, fontWeight: 600 }}>
          👤 Customer: {data.customer}
        </p>

        {/* ✅ Project Name */}
        <p style={{ margin: "4px 0", color: "#cbd5f5" }}>
  📁 Project: {data.displayName}
</p>

        {/* ✅ Margin % */}
        <p style={{ margin: "4px 0", color: "#38bdf8" }}>
          📊 Margin %: {data.marginPercent.toFixed(2)}%
        </p>

        {/* ✅ Margin Rs */}
        <p style={{ margin: "4px 0", color: "#60a5fa" }}>
          💰 Margin ₹: ₹{data.marginRs.toLocaleString("en-IN")}
        </p>
      </div>
    );
  }
  return null;
};

  return (
    <div
      style={{
        marginTop: "40px",
        gap:"20px",
        padding: "25px",
        borderRadius: "20px",
        background: "linear-gradient(135deg, #0e3261, #3084f3)",
        boxShadow: "0 10px 30px rgba(59,130,246,0.2)",
        backdropFilter: "blur(12px)",
      }}
    >
      <h3>Margin Chart</h3>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
  <XAxis 
  dataKey="name"
  angle={-25}
  textAnchor="end"
  height={80}
  stroke="#cbd5f5"
  tickFormatter={(value) => value.split("_")[0]} // 🔥 only show project name
/>
          <YAxis 
            stroke="#cbd5f5"
            yAxisId="left"
            orientation="left"
          />
          <YAxis 
            stroke="#60a5fa"
            yAxisId="right"
            orientation="right"
            tickFormatter={(value) => `₹${value.toLocaleString("en-IN")}`}
          />
          <Tooltip content={<CustomTooltip />} />

          {/* 🔹 Single Line for Margin % */}
          <Line
            type="monotone"
            dataKey="marginPercent"
            yAxisId="left"
            stroke="#38bdf8"
            strokeWidth={3}
            dot={{ r: 4 }}
            activeDot={{ r: 7 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}