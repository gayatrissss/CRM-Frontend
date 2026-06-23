// src/pages/SalesDashboard.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import SalesSidebar from "../components/SalesSidebar";
import Segments from "./SalesSegments";
import Products from "./SalesProducts";
import Customers from "./SalesCustomers";
import Projects from "./SalesProjects";
import Profile from "./Profile";
import SalesYearlyGraph from "../pages/SalesYearlyGraph";
import SalesDeliveryPlanGraph from "../pages/SalesDeliveryPlanGraph";
import ProductionProgress from "./ProductionProgress";
import SalesProductionReport from "./SalesProductionReport";
import API from "../api/api";
import "../styles/dashboard.css";
import CountUp from "react-countup";

import {
FaSearch,
FaUsers,
FaBox,
FaProjectDiagram,
FaCheckCircle,
} from "react-icons/fa";

export default function SalesDashboard() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [globalSearch, setGlobalSearch] = useState("");
  const [user, setUser] = useState(null);
const [profileOpen, setProfileOpen] = useState(false);
const [showReminder, setShowReminder] = useState(false);
const [dueFollowups, setDueFollowups] = useState([]);


const SERVER_URL = process.env.REACT_APP_API_URL;

useEffect(() => {
  const storedUser = JSON.parse(localStorage.getItem("user"));
  setUser(storedUser);
}, []); // 👈 THIS LINE IMPORTANT
useEffect(() => {
  fetchDueFollowUps();
}, []);
useEffect(() => {
  const updateUser = () => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    setUser(storedUser);
  };

  window.addEventListener("userUpdated", updateUser);

  return () => window.removeEventListener("userUpdated", updateUser);
}, []);
const fetchDueFollowUps = async () => {
  try {
    const res = await API.get("/followups/due/list");

    if (res.data.data.length > 0) {
      setDueFollowups(res.data.data);
      setShowReminder(true);
    }
  } catch (err) {
    console.error("Reminder fetch error:", err);
  }
};
const navigate = useNavigate();
const initials = user?.username
  ?.split(" ")
  .map((n) => n[0])
  .join("")
  .slice(0, 2)
  .toUpperCase();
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
      case "segments": return <Segments globalSearch={globalSearch} />;
      case "products": return <Products globalSearch={globalSearch} />;
      case "customers": return <Customers globalSearch={globalSearch} />;
      case "projects": return <Projects globalSearch={globalSearch} />;
      case "production progress": return <ProductionProgress />;
      case "Sales Production Report": return <SalesProductionReport />;
      case "profile":
  return <Profile user={user} setUser={setUser} />;
      default: return <DashboardSummary />;
    }
  };
const [time, setTime] = useState(new Date());

useEffect(() => {
  const timer = setInterval(() => {
    setTime(new Date());
  }, 1000);

  return () => clearInterval(timer);
}, []);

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
const hours = new Date().getHours();
const greeting =
  hours < 12 ? "Good Morning ☀️" :
  hours < 17 ? "Good Afternoon 🌤️" :
  "Good Evening 🌙";
 const getStatus = (date) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const d = new Date(date);
  d.setHours(0, 0, 0, 0);

  if (d < today) return "🔴 Overdue";
  if (d.getTime() === today.getTime()) return "🟡 Today";
  return "🟢 Upcoming";
};
  return (
    <div className="dashboard-container">
      <SalesSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <div className="dashboard-main">
        {showReminder && (
  <div style={{
    position: "fixed",
    top: "20px",
    right: "20px",
    background: "#fff",
    padding: "20px",
    borderRadius: "12px",
    boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
    zIndex: 999
  }}>
    <h4>🔔 Follow-up Reminder</h4>

    {dueFollowups.map(f => (
      <p key={f.id}>
        {f.project_title} - {getStatus(f.next_followup_date)}
      </p>
    ))}

    <button
      onClick={async () => {
        for (let f of dueFollowups) {
          await API.post("/followups/seen", { id: f.id });
        }
        setShowReminder(false);
      }}
      style={{
        marginTop: "10px",
        padding: "8px 12px",
        background: "#4f46e5",
        color: "#fff",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer"
      }}
    >
      Close
    </button>
  </div>
)}
       <div className="topbar">

 <div>
  <h3 style={{ margin: 0 }}>Sales Dashboard</h3>

  <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
    {greeting}, {user?.username || "User"}
  </p>

  {/* ⏱️ LIVE CLOCK */}
  <p style={{ margin: 0, fontSize: "12px", color: "#94a3b8" }}>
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
          <div className="global-search-wrapper">
<FaSearch className="search-icon"/>
            <input
              type="text"
              placeholder="Global Search..."
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              onKeyDown={async (e) => {
                if (e.key === "Enter" && globalSearch.trim()) {
                  const value = globalSearch.toLowerCase();
                  try {
                    const [productsRes, customersRes, segmentsRes, projectsRes] = await Promise.all([
                      API.get("/products"),
                      API.get("/customers"),
                      API.get("/segments"),
                      API.get("/projects"),
                    ]);

                    if (productsRes.data.some(p => p.product_name?.toLowerCase().includes(value))) { setActiveTab("products"); return; }
                    if (customersRes.data.some(c => c.customer_name?.toLowerCase().includes(value))) { setActiveTab("customers"); return; }
                    if (segmentsRes.data.some(s => s.segment_name?.toLowerCase().includes(value))) { setActiveTab("segments"); return; }
                    if (projectsRes.data.some(p => p.project_title?.toLowerCase().includes(value))) { setActiveTab("projects"); return; }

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
function DashboardSummary() {
 const [currentUser, setCurrentUser] = useState(null);

const getInsight = () => {
  if (summary.completedProjects > summary.activeProjects)
    return "🚀 Great! Most projects are delivered";

  if (summary.activeProjects > summary.completedProjects)
    return "⚠️ Many projects are still in progress";

  return "✅ Balanced workflow";
};

useEffect(() => {
  const storedUser = localStorage.getItem("user");
  if (storedUser) {
    setCurrentUser(JSON.parse(storedUser));
  }
}, []);
  const [summary, setSummary] = useState({
    customers: 0,
    products: 0,
    activeProjects: 0,
    completedProjects: 0,
    previousMonthOrders: 0,
    thisMonthOrders: 0,
  });
  const [prevSummary, setPrevSummary] = useState({});
  const [, setMonthlyData] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

 const fetchDashboardData = async () => {
  try {
    const [customersRes, productsRes, projectsRes] = await Promise.all([
      API.get("/customers"),
      API.get("/products"),
      API.get("/projects"),
    ]);
    
    const userProjects = projectsRes.data; // all projects, no filtering

    const getYearMonth = (dateStr) => {
      if (!dateStr) return { year: 0, month: 0 };
      // Handle "YYYY-MM" or "YYYY-MM-DD"
      const parts = dateStr.split("-");
      return { year: Number(parts[0]), month: Number(parts[1]) };
    };

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    let prevMonth = currentMonth - 1;
    let prevYear = currentYear;
    if (prevMonth === 0) { prevMonth = 12; prevYear -= 1; }

   const activeStatuses = ["BOOKED", "PARTIAL_DELIVERED"];
const completedStatuses = ["DELIVERED"];

const activeProjects = userProjects.filter(p =>
  activeStatuses.includes((p.order_booking_status || "").toUpperCase())
).length;

const completedProjects = userProjects.filter(p =>
  completedStatuses.includes((p.order_booking_status || "").toUpperCase())
).length;

    const thisMonthOrders = userProjects
      .filter(p => {
        const { year, month } = getYearMonth(p.order_month);
        return year === currentYear && month === currentMonth;
      })
      .reduce((sum, p) => sum + Number(p.order_quantity || 0), 0);

    const previousMonthOrders = userProjects
      .filter(p => {
        const { year, month } = getYearMonth(p.order_month);
        return year === prevYear && month === prevMonth;
      })
      .reduce((sum, p) => sum + Number(p.order_quantity || 0), 0);

    setSummary((prev) => {
  setPrevSummary(prev); // 👈 previous save
  return {
    customers: customersRes.data.length,
    products: productsRes.data.length,
    activeProjects,
    completedProjects,
    thisMonthOrders,
    previousMonthOrders,
  };
});

    setMonthlyData([
      { month: "Prev Month", orders: previousMonthOrders },
      { month: "This Month", orders: thisMonthOrders },
    ]);

  } catch (err) {
    console.error("Dashboard fetch error:", err);
  }
};

  return (
    <div className="dashboard-summary">
      <h1>
  Welcome {currentUser?.username || "Salesperson"} 💼

</h1>
    <div className="dashboard-card">
  <SalesYearlyGraph />
</div>
    {/* 🔥 NEW GRAPH */}
<SalesDeliveryPlanGraph userId={currentUser?.id} />

      <p className="dashboard-subtitle">Sales Dashboard Overview</p>

      <div className="dashboard-cards">
        <AnimatedCard title="Total Customers"  value={summary.customers} 
  prevValue={prevSummary.customers} color="#3b82f6" icon={<FaUsers/>} />

<AnimatedCard title="Total Products"  value={summary.products} 
  prevValue={prevSummary.products} color="#f59e0b" icon={<FaBox/>} />

<AnimatedCard title="Active Projects"  value={summary.activeProjects} 
  prevValue={prevSummary.activeProjects} color="#10b981" icon={<FaProjectDiagram/>} />

<AnimatedCard title="Completed Projects"  value={summary.completedProjects} 
  prevValue={prevSummary.completedProjects} color="#ef4444" icon={<FaCheckCircle/>} />
      </div>
      <div style={{
  marginTop: "20px",
  padding: "15px",
  borderRadius: "10px",
  background: "rgba(59,130,246,0.1)",
  color: "#1d4ed8",
  fontWeight: "500"
}}>
  {getInsight()}
</div>
    </div>
  );
}

/* ================= ANIMATED CARD ================= */
function AnimatedCard({ title, value,prevValue, color, icon }) {
  const [hovered, setHovered] = useState(false);
 

  return (
    <div
      className="premium-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: `linear-gradient(135deg, ${color}, #1e293b)`,
        position: "relative",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        transform: hovered ? "translateY(-5px) scale(1.03)" : "scale(1)",
        boxShadow: hovered
          ? "0 15px 35px rgba(0,0,0,0.25)"
          : "0 8px 20px rgba(0,0,0,0.15)",
        transition: "all 0.3s ease",
        cursor: "pointer"
      }}
    >
      {/* Glow effect */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: hovered
            ? "linear-gradient(120deg, rgba(255,255,255,0.2), transparent)"
            : "transparent",
          transition: "0.3s",
        }}
      />

      <div>
        <h4>{title}</h4>

        <h2>
          {hovered ? (
            <CountUp end={value} duration={1.5} separator="," />
          ) : (
            value
          )}
        </h2>
        
      </div>

      <div style={{ fontSize: "28px", opacity: 0.8 }}>
        {icon}
      </div>
    </div>
  );
}