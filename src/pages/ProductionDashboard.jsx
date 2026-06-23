import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import CountUp from "react-countup";
import ProductionSidebar from "../components/ProductionSidebar";
import ProductionProjects from "./ProductionProjects";
import ProductionReports from "./ProductionReports";
import ProductionWeeklyUpdates from "./ProductionWeeklyUpdates";
import API from "../api/api";
import Profile from "./Profile";
import { CartesianGrid } from "recharts";
import "../styles/ProductionDashboard.css";
import DeliveryGraph from "./DeliveryGraph";


import {
  FaUserPlus,
  FaShoppingCart,
  FaCheckCircle,
  FaChartBar,
  FaWindowClose
} from "react-icons/fa";




import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer
} from "recharts";
import ManagerReport from "./ManagerReport";

export default function ProductionDashboard() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [globalSearch, setGlobalSearch] = useState("");
 
 
  
  const [stats, setStats] = useState({
  total: 0,
  leads: 0,
  booked: 0,
  delivered: 0,
});

const [prevStats, setPrevStats] = useState({
  total: 0,
  leads: 0,
  booked: 0,
  delivered: 0,
});
    const [user, setUser] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [deliveryReminder, setDeliveryReminder] = useState([]);
const [showDeliveryPopup, setShowDeliveryPopup] = useState(false);

const SERVER_URL = process.env.REACT_APP_API_URL;

useEffect(() => {
  const storedUser = JSON.parse(localStorage.getItem("user"));
  setUser(storedUser);
}, []); // 👈 THIS LINE IMPORTANT
useEffect(() => {
  fetchPendingDeliveries();
}, []);
useEffect(() => {
  const updateUser = () => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    setUser(storedUser);
  };

  window.addEventListener("userUpdated", updateUser);

  return () => window.removeEventListener("userUpdated", updateUser);
}, []);
const fetchPendingDeliveries = async () => {
  try {
    const res = await API.get("/project-deliveries/pending", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`
      }
    });

    console.log("🔥 Pending API Response:", res.data); // DEBUG

    if (res.data.data && res.data.data.length > 0) {
      setDeliveryReminder(res.data.data);
      setShowDeliveryPopup(true);
    }

  } catch (err) {
    console.error("❌ Delivery Reminder Error:", err);
  }
};
const navigate = useNavigate();
const initials = user?.username
  ?.split(" ")
  .map((n) => n[0])
  .join("")
  .slice(0, 2)
  .toUpperCase();
const [time, setTime] = useState(new Date());

useEffect(() => {
  const timer = setInterval(() => {
    setTime(new Date());
  }, 1000);

  return () => clearInterval(timer);
}, []);

const hours = time.getHours();

const greeting =
  hours < 12 ? "Good Morning ☀️" :
  hours < 17 ? "Good Afternoon 🌤️" :
  "Good Evening 🌙";

const formattedTime = time.toLocaleTimeString("en-IN", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit"
});
const formattedDate = time.toLocaleDateString("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short"
});


  useEffect(() => {
  if (activeTab !== "dashboard") return;

  const fetchProjects = async () => {
    try {
      const res = await API.get("/projects");
      const data = res.data;

      const total = data.length;

      const leads = data.filter(
        (p) => p.order_booking_status === "LEAD"
      ).length;

      const booked = data.filter(
        (p) =>
          p.order_booking_status === "BOOKED" ||
          p.order_booking_status === "PARTIAL_DELIVERED"
      ).length;

      const delivered = data.filter(
        (p) => p.order_booking_status === "DELIVERED"
      ).length;

      setStats((prevStats) => {
        setPrevStats(prevStats);
        return { total, leads, booked, delivered };
      });

    } catch (err) {
      console.error(err);
    }
  };

  fetchProjects();
}, [activeTab]);

  /* =========================
        LOGOUT
  ========================= */
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const renderContent = () => {
    switch (activeTab) {
      case "projects":
        return <ProductionProjects globalSearch={globalSearch} />;
      case "reports":
        return <ProductionReports />;
        case "managerReports":
          return <ManagerReport/>
          case "managerWeeklyUpdates":
            return <ProductionWeeklyUpdates />;
          case "profile":
            return <Profile user={user} setUser={setUser} />;
      default:
        return <DashboardSummary stats={stats} prevStats={prevStats} />;
    }
  };
const getDeliveryStatus = (d) => {
  const delivered = parseFloat(d.delivered_quantity || 0);
  const planned = parseFloat(d.delivery_quantity || 0);

  if (delivered === 0) return "🔴 Not Started";
  if (delivered > 0 && delivered < planned) return "🟡 Partial";
  if (delivered >= planned) return "🟢 Completed";

  return "";
};
  return (
    <div className="dashboard-layout">
      <ProductionSidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <div className="dashboard-content">
       {showDeliveryPopup && (
        
  <div style={{
    position: "fixed",
    bottom: "20px",
    right: "20px",
    background: "#fff",
    padding: "20px",
    borderRadius: "12px",
    boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
    zIndex: 999,
    width: "320px",
    maxHeight: "400px",
    overflowY: "auto"
  }}>
    <button
      onClick={() => setShowDeliveryPopup(false)}
      
    >
      <FaWindowClose />
    </button>
    <h4 style={{ marginBottom: "10px" }}>🚚 Delivery Reminder</h4>

    {deliveryReminder.map(d => (
      <div
        key={d.id}
        style={{
          marginBottom: "10px",
          padding: "10px",
          borderRadius: "8px",
          background: "#f9fafb",
          border: "1px solid #eee"
        }}
      >
        <div style={{ fontWeight: "600" }}>
          {d.project_title}
        </div>

        <div style={{ fontSize: "13px", marginTop: "5px" }}>
          {getDeliveryStatus(d)}
        </div>

        <div style={{ fontSize: "12px", color: "#555" }}>
          Qty: {d.delivered_quantity} / {d.delivery_quantity}
        </div>

        <div style={{ fontSize: "12px", color: "#888" }}>
          📅 {new Date(d.delivery_month).toLocaleDateString("en-IN")}
        </div>
      </div>
    ))}

    <button
      onClick={() => setShowDeliveryPopup(false)}
      style={{
        marginTop: "10px",
        width: "100%",
        padding: "8px",
        border: "none",
        background: "#8046e5",
        color: "#fff",
        borderRadius: "6px",
        cursor: "pointer"
      }}
    >
      Close
    </button>
  </div>
)}
       <div style={topbarStyle}>

  <div>
    <h3 style={{ margin: 0 }}>Production Dashboard</h3>

    <p style={{
      margin: 0,
      fontSize: "13px",
      color: "#64748b"
    }}>
      {greeting}, {user?.username || "User"}
    </p>

    {/* ⏱️ LIVE CLOCK */}
    <p style={{
      margin: 0,
      fontSize: "12px",
      color: "#94a3b8"
    }}>
      {formattedDate} • {formattedTime}
    </p>
  </div>

  <div style={{ position: "relative" }}>
    <div
    className="profile-icon"
      style={avatarStyle}
      onClick={() => setProfileOpen(!profileOpen)}
    >
    {user?.avatarUrl ? (
  <img
    src={user.avatarUrl}
    key={user.avatarUrl}
    alt="avatar"
    style={{ width: "100%", height: "100%", objectFit: "cover" }}
  />
) : user?.avatar ? (
  <img
    src={`${SERVER_URL}/uploads/${user.avatar}`}
    key={user.avatar}
    alt="avatar"
    style={{ width: "100%", height: "100%", objectFit: "cover" }}
  />
) : (
  initials
)}
    </div>

    {profileOpen && (
      <div style={dropdownStyle}>
        <button
          style={dropdownBtnStyle}
          onClick={() => {
            setActiveTab("profile");
            setProfileOpen(false);
          }}
        >
          👤 Profile
        </button>

        <button
          style={dropdownBtnStyle}
          onClick={handleLogout}
        >
          🚪 Logout
        </button>
      </div>
    )}
  </div>
</div>
        {activeTab === "dashboard" && (
          <div className="global-search-box">
            <input
              type="text"
              placeholder="Global Search..."
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              onKeyDown={async (e) => {
                if (e.key === "Enter" && globalSearch.trim()) {
                  const value = globalSearch.toLowerCase();
                  try {
                    const [projectsRes, productsRes, segmentsRes] =
                      await Promise.all([
                        API.get("/projects"),
                        API.get("/products"),
                        API.get("/segments"),
                      ]);

                    if (
                      projectsRes.data.some((p) =>
                        p.project_title?.toLowerCase().includes(value)
                      )
                    ) {
                      setActiveTab("projects");
                      return;
                    }

                    if (
                      productsRes.data.some((p) =>
                        p.product_name?.toLowerCase().includes(value)
                      )
                    ) {
                      setActiveTab("products");
                      return;
                    }

                    if (
                      segmentsRes.data.some((s) =>
                        s.segment_name?.toLowerCase().includes(value)
                      )
                    ) {
                      setActiveTab("segments");
                      return;
                    }

                    alert("No data found");
                  } catch (err) {
                    console.log("Search error:", err);
                  }
                }
              }}
            />
          </div>
        )}

        {renderContent()}
      </div>
    </div>
  );
}
const topbarStyle = {
  height: "80px",
  background: "#ffffff",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  padding: "0 25px",
  borderBottom: "1px solid #e5e7eb",
  boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
  position: "sticky",
  top: 0,
  zIndex: 100,
};

const avatarStyle = {
  width: "55px",
  height: "55px",
  borderRadius: "50%",
  background: "#4f46e5",
  color: "#fff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  fontWeight: "bold",
  fontSize: "18px",
  overflow: "hidden",
  border: "2px solid #ddd",
};

const dropdownStyle = {
  position: "absolute",
  top: "65px",
  right: "0",
  background: "#fff",
  borderRadius: "12px",
  boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
  overflow: "hidden",
  zIndex: 10,
  minWidth: "180px",
};

const dropdownBtnStyle = {
  width: "100%",
  padding: "12px 18px",
  textAlign: "left",
  border: "none",
  background: "transparent",
  cursor: "pointer",
};
<style>
{`
@keyframes fadeIn {
  0% { opacity: 0; transform: translateY(-10px); }
  100% { opacity: 1; transform: translateY(0); }
}
`}
</style>

/* ================= DASHBOARD SUMMARY ================= */
function DashboardSummary({ stats, prevStats }) {
   const [currentUser, setCurrentUser] = useState(null);
    const [customerGraphData, setCustomerGraphData] = useState([]);


useEffect(() => {
  const fetchGraphData = async () => {
    try {
      const res = await API.get("/reports/project-wise-order-delivered");

      const data = res.data.map((item) => ({
        customer: item.customer_name,
        project: item.project_title,
        orderQty: Number(item.order_qty || 0),
        deliveredQty: Number(item.delivered_qty || 0),
        bomValue: Number(item.bom_value || 0),
      }));

      // group by customer
      let customerMap = {};

      data.forEach((item) => {
        if (!customerMap[item.customer]) {
          customerMap[item.customer] = {
            customer: item.customer,
            orderValue: 0,
            deliveredValue: 0,
            projects: [],
          };
        }

        // IMPORTANT FIX: BOM VALUE is fixed per project
        const orderValue = item.bomValue * item.orderQty;
        const deliveredValue = item.bomValue * item.deliveredQty;

        customerMap[item.customer].orderValue += orderValue;
        customerMap[item.customer].deliveredValue += deliveredValue;

        customerMap[item.customer].projects.push({
          name: item.project,
          orderQty: item.orderQty,
          deliveredQty: item.deliveredQty,
          orderValue,
          deliveredValue,
        });
      });

      setCustomerGraphData(Object.values(customerMap));
    } catch (err) {
      console.error(err);
    }
  };

  fetchGraphData();
}, []);
  useEffect(() => {
  const storedUser = localStorage.getItem("user");
  if (storedUser) {
    setCurrentUser(JSON.parse(storedUser));
  }
}, []);


  return (
    <>
     <h1 className="dashboard-title">
  Welcome, {currentUser?.username || "Production Manager"} 👷‍♂️
</h1>

{/* 🔥 NEW GRAPH */}
<div style={{ marginTop: "30px" }}>
  <DeliveryGraph />
</div>

<div
  style={{
    marginTop: "40px",
    marginBottom: "80px", // ✅ bigger gap
    background: "linear-gradient(135deg, #0f172a, #1e293b, #334155)",
    padding: "25px",
    borderRadius: "16px",
    backdropFilter: "blur(12px)",
    border: "1px solid rgba(255,255,255,0.08)",
    boxShadow: "0 15px 40px rgba(0,0,0,0.6)",
    maxWidth: "100%",
    overflowX: "auto"
  }}
>
  <h3
    style={{
      marginBottom: "20px",
      color: "#e2e8f0",
      fontWeight: "600",
      letterSpacing: "0.5px"
    }}
  >
    Project-wise Order vs Delivered (BOM Value)
  </h3>

  <ResponsiveContainer width="100%" height={400}>
    <BarChart data={customerGraphData} layout="vertical">
      <defs>
  {/* Blue Gradient (Order) */}
  <linearGradient id="orderGradient" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stopColor="#60a5fa" />
    <stop offset="100%" stopColor="#3b82f6" />
  </linearGradient>

  {/* Pink Hover Gradient */}
  <linearGradient id="orderHoverGradient" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stopColor="#f472b6" />
    <stop offset="100%" stopColor="#ec4899" />
  </linearGradient>

  {/* Green Gradient (Delivered) */}
  <linearGradient id="deliveredGradient" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stopColor="#6ee7b7" />
    <stop offset="100%" stopColor="#10b981" />
  </linearGradient>
  <filter id="glow" height="200%" width="200%" x="-50%" y="-50%">
  <feGaussianBlur stdDeviation="4" result="blur"/>
  <feMerge>
    <feMergeNode in="blur"/>
    <feMergeNode in="SourceGraphic"/>
  </feMerge>
</filter>
</defs>
      
      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />

      <XAxis
        type="number"
        stroke="#cbd5f5"
        tick={{ fill: "#cbd5f5", fontSize: 12 }}
      />

      <YAxis
        dataKey="customer"
        type="category"
        width={180}
        stroke="#cbd5f5"
        tick={{ fill: "#cbd5f5", fontSize: 12 }}
      />

      <Tooltip
      wrapperStyle={{
    outline: "none",
    transition: "all 0.2s ease"
  }}
  contentStyle={{
    borderRadius: "12px",
    border: "none",
    backdropFilter: "blur(10px)"
  }}
  cursor={{ fill: "rgba(255,255,255,0.05)" }}
        content={({ active, payload }) => {
          if (!active || !payload || !payload.length) return null;

          const data = payload[0].payload;

          return (
            <div
              style={{
                background: "rgba(15, 23, 42, 0.95)",
                border: "1px solid rgba(255,255,255,0.1)",
                padding: "15px",
                borderRadius: "12px",
                color: "#e2e8f0",
                backdropFilter: "blur(10px)",
                boxShadow: "0 10px 30px rgba(0,0,0,0.6)"
              }}
            >
              <strong style={{ color: "#38bdf8" }}>
                {data.customer}
              </strong>

              <div style={{ marginTop: "8px" }}>
                📦 Order: ₹{data.orderValue.toLocaleString("en-IN")}
              </div>

              <div>
                🚚 Delivered: ₹{data.deliveredValue.toLocaleString("en-IN")}
              </div>

              <hr style={{ borderColor: "#334155" }} />

              {data.projects.map((p, i) => (
                <div key={i} style={{ fontSize: "12px", marginTop: "5px" }}>
                  <b>{p.name}</b><br />
                  Qty: {p.deliveredQty}/{p.orderQty}<br />
                  ₹{p.deliveredValue.toLocaleString("en-IN")} / ₹{p.orderValue.toLocaleString("en-IN")}
                </div>
              ))}
            </div>
          );
        }}
      />

      <Legend
        wrapperStyle={{
          color: "#e2e8f0",
          paddingTop: "10px"
        }}
      />

      {/* ORDER */}
    <Bar
  dataKey="orderValue"
  stackId="a"
  name="Order Value"
  fill="url(#orderGradient)"
  radius={[10, 10, 10, 10]}
  isAnimationActive={true}
  animationDuration={1200}
  animationEasing="ease-out"

  activeBar={{
    filter: "url(#glow)",   // 🔥 glow
    stroke: "#fff",
    strokeWidth: 1.5
  }}
/>
      {/* DELIVERED */}
     <Bar
  dataKey="deliveredValue"
  stackId="a"
  name="Delivered Value"
  fill="url(#deliveredGradient)"
  radius={[10, 10, 10, 10]}
  isAnimationActive={true}
  animationDuration={1200}
  animationEasing="ease-out"

  activeBar={{
    filter: "url(#glow)",   // 🔥 same hover
    stroke: "#fff",
    strokeWidth: 1.5
  }}
/>

    </BarChart>
  </ResponsiveContainer>
</div>

      <div style={{ marginTop: "100px" }}>
  <div className="dashboard-grid">
  
  <PremiumCard
    title="Total Projects"
    value={stats.total}
    prevValue={prevStats.total}
    color="#4e73df"
    icon={<FaChartBar />}
  />

  <PremiumCard
    title="Leads"
    value={stats.leads}
    prevValue={prevStats.leads}
    color="#f59e0b"
    icon={<FaUserPlus />}
  />

  <PremiumCard
    title="Booked"
    value={stats.booked}
    prevValue={prevStats.booked}
    color="#3b82f6"
    icon={<FaShoppingCart />}
  />

  <PremiumCard
    title="Delivered"
    value={stats.delivered}
    prevValue={prevStats.delivered}
    color="#10b981"
    icon={<FaCheckCircle />}
  />

</div>
      </div>

      
    </>
  );
}

/* ================= PREMIUM CARD ================= */
function PremiumCard({ title, value, prevValue, color, icon }) {
  const [hovered, setHovered] = useState(false);

  let trend = null;
  if (prevValue !== undefined) {
    if (value > prevValue) trend = "up";
    else if (value < prevValue) trend = "down";
  }

  return (
    <div
      className="premium-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: `linear-gradient(135deg, ${color}, #1e293b)`,
        transform: hovered ? "translateY(-6px) scale(1.03)" : "scale(1)",
        boxShadow: hovered
          ? "0 15px 40px rgba(0,0,0,0.4)"
          : "0 5px 20px rgba(0,0,0,0.15)",
        transition: "all 0.3s ease",
        cursor: "pointer",
        position: "relative",
        overflow: "hidden",
        padding: "20px",
        borderRadius: "12px",
        color: "#fff",
      }}
    >
      {/* BACKGROUND ICON */}
      {icon && (
        <div
          style={{
            position: "absolute",
            right: "10px",
            top: "10px",
            fontSize: "55px",
            opacity: 0.15,
            color: "#fff",
          }}
        >
          {icon}
        </div>
      )}

      

      <h4 style={{ margin: "5px 0" }}>{title}</h4>

      <h1 style={{ margin: "10px 0" }}>
        {hovered ? (
          <CountUp
            key={hovered ? "on" : "off"}   // 🔥 IMPORTANT FIX (re-trigger animation)
            end={value || 0}
            duration={1.2}
            separator=","
          />
        ) : (
          value || 0
        )}
      </h1>
      {/* SMALL ICON */}
      {icon && <div style={{ fontSize: "20px" }}>{icon}</div>}

      {trend && (
        <span
          style={{
            position: "absolute",
            top: "10px",
            right: "10px",
            fontSize: "18px",
            color: trend === "up" ? "#22c55e" : "#ef4444",
          }}
        >
          {trend === "up" ? "▲" : "▼"}
        </span>
      )}
    </div>
  );
}
