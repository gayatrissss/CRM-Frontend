import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import CountUp from "react-countup";
import "../styles/ProductionDashboard.css";
import AdminDashboardCharts from "../pages/AdminDashboardCharts";

import Users from "./Users";
import Segments from "./Segments";
import Products from "./Products";
import Customers from "./Customers";
import Projects from "./Projects";
import Reports from "./Reports";
import CEOReports from "./CEOReports";
import Profile from "./Profile";
import DeliveryGraph from "./DeliveryGraph";
import LeadsFYGraph from "./LeadsFYGraph";
import logo from "../assets/chemito-logo.png";
import ProductionProgress from "./ProductionProgress";
import ProjectMarginReport from "./ProjectMarginReport";

import {
FaTachometerAlt,
FaProjectDiagram,
FaIndustry,
FaChartBar,
FaUsers,
FaLayerGroup,
FaBox,
FaUserFriends,
FaSearch,
FaSignOutAlt,
FaCog,
FaTasks,
FaFileAlt
} from "react-icons/fa";

import {
  getUsers,
  getSegments,
  getProducts,
  getCustomers,
  getProjects,
  getProjectBOM
} from "../api/api";

export default function CEODashboard() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [summary, setSummary] = useState({});
  const [globalSearch, setGlobalSearch] = useState("");
  const [configOpen, setConfigOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [chartData, setChartData] = useState([]);

  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [openSidebar, setOpenSidebar] = useState(false);

  const [user, setUser] = useState(null);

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

const SERVER_URL = process.env.REACT_APP_API_URL;
  /* =========================
        LOAD USER
  ========================= */
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    setUser(storedUser);
  }, []);
  useEffect(() => {
  const updateUser = () => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    setUser(storedUser);
  };

  window.addEventListener("userUpdated", updateUser);

  return () => window.removeEventListener("userUpdated", updateUser);
}, []);

  /* =========================
        MOBILE SIDEBAR
  ========================= */
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);

      if (window.innerWidth > 768) {
        setOpenSidebar(false);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  /* =========================
        FETCH SUMMARY
  ========================= */
  useEffect(() => {
    fetchSummary();
  }, []);

  const fetchSummary = async () => {
    try {
      const [usersRes, segmentsRes, productsRes, customersRes, projectsRes] =
        await Promise.all([
          getUsers(),
          getSegments(),
          getProducts(),
          getCustomers(),
          getProjects(),
        ]);

      const users = usersRes.data;
      const customers = customersRes.data;
      const projects = projectsRes.data;

      const customerMap = {};
      customers.forEach((c) => {
        customerMap[c.id] = c.customer_name;
      });

      const customerProjectCount = {};
      projects.forEach((p) => {
        const name = customerMap[p.customer_id];
        if (!name) return;

        customerProjectCount[name] =
          (customerProjectCount[name] || 0) + 1;
      });

      const topCustomers = Object.entries(customerProjectCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

      setSummary({
        users: users.length,
        segments: segmentsRes.data.length,
        products: productsRes.data.length,
        customers: customers.length,
        projects: projects.length,
        topCustomers,
      });
      // 📊 CHART DATA PREP
// 📊 CHART DATA PREP
const chart = await Promise.all(
  projects.map(async (p) => {
    const items = await getProjectBOM(p.id);

    const totals = items.reduce((acc, item) => {
      if (Number(item.is_selected) !== 1) return acc;

      const perUnit = Number(item.per_unit_qty) || 0;
      const qty = Number(item.quantity) || 0;
      const price = Number(item.item_price) || 0;
      const cost = Number(item.unit_cost) || 0;

      acc.totalSales += perUnit * qty * price;
      acc.totalCost += perUnit* cost * qty;
      return acc;
    }, { totalSales: 0, totalCost: 0 });

    const margin = totals.totalSales - totals.totalCost;
    const marginPercent = totals.totalSales > 0 ? (margin / totals.totalSales) * 100 : 0;
    const customerName = customerMap[p.customer_id] || "Unknown";

return {
  id: p.id,
  name: `${p.project_title}__${p.id}`, // 🔥 unique banaya
  displayName: p.project_title, // 👈 UI ke liye
  customer: customerName,
  marginRs: Number(margin.toFixed(2)),
  marginPercent: Number(marginPercent.toFixed(2)),
};
  })
);

// sort top 10 by marginRs
const top10 = chart.sort((a, b) => b.marginRs - a.marginRs).slice(0, 10);
setChartData(top10);
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    }
  };

  /* =========================
        LOGOUT
  ========================= */
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("token");
localStorage.removeItem("activeTabId");
sessionStorage.removeItem("tabId");
    navigate("/login");
  };

  /* =========================
        GLOBAL SEARCH
  ========================= */
  const handleGlobalSearch = async (e) => {
    if (e.key === "Enter" && globalSearch.trim()) {

      const value = globalSearch.toLowerCase();

      try {

        const [usersRes, segmentsRes, productsRes, customersRes, projectsRes] =
          await Promise.all([
            getUsers(),
            getSegments(),
            getProducts(),
            getCustomers(),
            getProjects(),
          ]);

        if (usersRes.data.some(u => u.username?.toLowerCase().includes(value))) {
          setActiveTab("users");
          return;
        }

        if (segmentsRes.data.some(s => s.segment_name?.toLowerCase().includes(value))) {
          setActiveTab("segments");
          return;
        }

        if (productsRes.data.some(p => p.product_name?.toLowerCase().includes(value))) {
          setActiveTab("products");
          return;
        }

        if (customersRes.data.some(c => c.customer_name?.toLowerCase().includes(value))) {
          setActiveTab("customers");
          return;
        }

        if (projectsRes.data.some(p => p.project_title?.toLowerCase().includes(value))) {
          setActiveTab("projects");
          return;
        }

        alert("No data found");

      } catch (err) {
        console.error("Search error:", err);
      }
    }
  };

  const menuItems = [
  { key: "dashboard", label: "Dashboard", icon: <FaTachometerAlt /> },
  { key: "projects", label: "Projects", icon: <FaProjectDiagram /> },
  { key: "production planning", label: "Production Planning", icon: <FaIndustry /> },
  { key: "reports", label: "Reports", icon: <FaChartBar /> },
  { key: "production progress", label: "Production Progress", icon: <FaTasks /> },
  { key: "project margin report", label: "Project Margin Report", icon: <FaFileAlt /> }
];

  /* =========================
        CONTENT
  ========================= */
  const renderContent = () => {

    switch (activeTab) {

      case "dashboard":
        return (
          <>
            <h1 style={{ marginBottom: "30px", display: "flex", alignItems: "center", gap: "10px" }}>
  Welcome, {user?.username}

  <span className="crown-wrapper">
  <span className="crown">👑</span>
  <span className="crown">👑</span>
</span>
</h1>


            <div style={{display:"flex",alignItems:"center",gap:"8px"}}>
<FaSearch/>
<input
type="text"
placeholder="Global Search..."
value={globalSearch}
onChange={(e) => setGlobalSearch(e.target.value)}
onKeyDown={handleGlobalSearch}
style={{
  padding:"12px",
  width:"300px",
  borderRadius:"10px",
  border:"1px solid #ddd",
  boxShadow:"0 2px 8px rgba(0,0,0,0.1)"
}}
/>
</div>
 {/* 📊 CHARTS */}
<div style={{ marginTop: "40px", marginBottom: "80px" }}>
 <LeadsFYGraph />
 
  <DeliveryGraph />
 
  <AdminDashboardCharts chartData={chartData} />
</div>

            <div style={{ ...gridStyle, marginTop: "10px" }}>
              <PremiumCard title="Users" value={summary.users} color="#6366f1" icon={<FaUsers/>}/>
              <PremiumCard title="Segments" value={summary.segments} color="#10b981" icon={<FaLayerGroup/>} />
              <PremiumCard title="Products" value={summary.products} color="#f59e0b"icon={<FaBox/>} />
              <PremiumCard title="Customers" value={summary.customers} color="#3b82f6"icon={<FaUserFriends/>} />
              <PremiumCard title="Projects" value={summary.projects} color="#ef4444" icon={<FaProjectDiagram/>} />
            </div>

            <div style={topCustomerBox}>
              <h2>🏆 Top 3 Customers</h2>

              {summary.topCustomers?.map(([customer_name, count], i) => (
                <div key={i} style={customerRow}>
                  <span>
                    {i === 0 && "🥇 "}
                    {i === 1 && "🥈 "}
                    {i === 2 && "🥉 "}
                    {customer_name}
                  </span>

                  <strong>{count} Projects</strong>
                </div>
              ))}
            </div>
           
          </>
        );

      case "users":
        return <Users globalSearch={globalSearch} />;

      case "segments":
        return <Segments globalSearch={globalSearch} />;

      case "products":
        return <Products globalSearch={globalSearch} />;

      case "customers":
        return <Customers globalSearch={globalSearch} />;

      case "projects":
        return <Projects globalSearch={globalSearch} />;

      case "reports":
        return <Reports />;
        case "production planning":
          return <CEOReports/>
        case "production progress":
          return <ProductionProgress />;
        case "project margin report":
          return <ProjectMarginReport />;
        case "profile":
  return <Profile user={user} setUser={setUser} />;

      default:
        return null;
    }
  };

  return (
    <div style={{ display: "flex", height: "100vh" }}>

      {/* SIDEBAR */}
      <div
        style={{
          ...sidebarStyle,
          display: isMobile && !openSidebar ? "none" : "flex"
        }}
      >

        <div>
      <div
  style={{
    display: "flex",
    justifyContent:"left",
    alignItems: "left",
    marginBottom: "20px",
    marginTop: "-5px"
  }}
>
  <img
    src={logo}
    alt="Chemito Logo"
    style={{
      width: "155px",

      // ❌ removed white background
      background: "transparent",

      // ❌ removed padding box
      padding: "0px",

      // ❌ removed white shadow
      boxShadow: "none",

      borderRadius: "0px",

      // 🔥 makes black logo visible nicely
      filter: "drop-shadow(0 2px 6px rgba(255,255,255,0.15))"
    }}
  />
</div>
          <h2 style={{ marginBottom: "30px" }}>Admin Panel</h2>

          {menuItems.map((item) => (
  <button
    key={item.key}
    onClick={() => setActiveTab(item.key)}
    style={{
      ...menuButton,
     background:
  activeTab === item.key
    ? "linear-gradient(135deg, #22c1b5, #0f766e)"
    : "transparent",
      display: "flex",
      alignItems: "center",
      gap: "10px"
    }}
  >
    {item.icon}
    {item.label}
  </button>
))}

        </div>

        {/* CONFIG DROPUP */}
{/* CONFIG DROPUP */}
<div style={{ position: "relative", marginTop: "auto" }}>
  <button
    onClick={() => setConfigOpen(prev => !prev)}
    style={{
      ...menuButton,
      width: "100%",

      // 🦚 Active Peacock Green
      background: configOpen
        ? "linear-gradient(135deg, #22c1b5, #0f766e)"
        : "rgba(255,255,255,0.06)",

      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",

      border: "1px solid rgba(255,255,255,0.08)",
      backdropFilter: "blur(6px)",
      boxShadow: configOpen
        ? "0 8px 25px rgba(0,0,0,0.25)"
        : "none",

      transition: "all 0.3s ease"
    }}
  >
    <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
      <FaCog />
      Config
    </span>

    <span
      style={{
        display: "inline-block",
        transition: "transform 0.3s",
        transform: configOpen ? "rotate(180deg)" : "rotate(0deg)"
      }}
    >
      ▼
    </span>
  </button>

  {configOpen && (
    <div
      style={{
        position: "absolute",
        bottom: "58px",
        left: 0,
        width: "100%",

        // 🦚 Peacock dropdown
        background:
          "linear-gradient(180deg, #1b6f6a 0%, #145a55 50%, #0b3d3a 100%)",

        borderRadius: "14px",
        overflow: "hidden",

        border: "1px solid rgba(255,255,255,0.08)",

        boxShadow: "0 10px 30px rgba(0,0,0,0.35)",

        backdropFilter: "blur(10px)",

        zIndex: 10,

        animation: "slideUp 0.3s ease",
      }}
    >
      {["users", "segments", "products", "customers"].map((item) => (
        <button
          key={item}
          onClick={() => {
            setActiveTab(item);
            setConfigOpen(false);
          }}
          style={{
            width: "100%",
            padding: "14px 16px",
            border: "none",
            background: "transparent",
            color: "#ffffff",
            textAlign: "left",
            cursor: "pointer",
            fontSize: "14px",

            borderBottom: "1px solid rgba(255,255,255,0.06)",

            transition: "all 0.25s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background =
              "linear-gradient(135deg, #22c1b5, #0f766e)";
            e.currentTarget.style.paddingLeft = "22px";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.paddingLeft = "16px";
          }}
        >
          {item.charAt(0).toUpperCase() + item.slice(1)}
        </button>
      ))}
    </div>
  )}
</div>

{/* LOGOUT */}
<button onClick={handleLogout} style={logoutBtn}>
  <FaSignOutAlt style={{marginRight:"8px"}}/>
  Logout
</button>

{/* CSS for animation */}
<style>
{`
  @keyframes slideUp {
    0% {
      transform: translateY(20px);
      opacity: 0;
    }
    100% {
      transform: translateY(0);
      opacity: 1;
    }
  }
`}
</style>

      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>

  {/* 🔥 TOPBAR */}
  <div style={topbarStyle}>
    {isMobile && (
  <button
    onClick={() => setOpenSidebar(!openSidebar)}
    style={{
      marginRight: "10px",
      padding: "8px 12px",
      borderRadius: "6px",
      border: "none",
      background: "#4f46e5",
      color: "#fff",
      cursor: "pointer"
    }}
  >
    ☰
  </button>
)}

    <div>
  <h3 style={{ margin: 0 }}>Admin Dashboard</h3>

  <p style={{
    margin: 0,
    fontSize: "13px",
    color: "#64748b"
  }}>
    {greeting}, {user?.username || "Admin"}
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
    onMouseEnter={e => e.currentTarget.style.transform = "scale(1.1)"}
    onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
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
        onMouseEnter={e => e.currentTarget.style.background = "#f3f4f6"}
        onMouseLeave={e => e.currentTarget.style.background = "transparent"}
        onClick={() => {
          setActiveTab("profile");
          setProfileOpen(false);
        }}
      >
        👤 Profile
      </button>

      <button
        style={dropdownBtnStyle}
        onMouseEnter={e => e.currentTarget.style.background = "#f3f4f6"}
        onMouseLeave={e => e.currentTarget.style.background = "transparent"}
        onClick={handleLogout}
      >
        🚪 Logout
      </button>
    </div>
  )}
</div>
  </div>

  {/* MAIN CONTENT */}
  <div style={mainContentStyle}>
    {renderContent()}
  </div>

</div>
    </div>
  );
}

/* ================= STYLES ================= */

const topbarStyle = {
  height: "80px",
  background: "linear-gradient(90deg, #ffffff, #f1f5f9)",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  padding: "0 25px",
  borderBottom: "1px solid #e5e7eb",
  boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
  position: "sticky",
  top: 0,
  zIndex: 100,
};

const avatarStyle = {
  width: "55px",   // bigger avatar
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
  transition: "transform 0.2s",
};

const dropdownStyle = {
  position: "absolute",
  top: "65px", // just below the avatar
  right: "0",
  background: "#fff",
  borderRadius: "12px",
  boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
  overflow: "hidden",
  zIndex: 10,
  minWidth: "180px",
  animation: "fadeIn 0.25s ease-in-out",
};

const dropdownBtnStyle = {
  width: "100%",
  padding: "12px 18px",
  textAlign: "left",
  border: "none",
  background: "transparent",
  cursor: "pointer",
  fontSize: "15px",
  display: "flex",
  alignItems: "center",
  gap: "8px",
  transition: "background 0.2s",
};


<style>
{`
@keyframes fadeIn {
  0% { opacity: 0; transform: translateY(-10px); }
  100% { opacity: 1; transform: translateY(0); }
}
`}
</style>
const sidebarStyle = {
  width: "240px",

  // 🦚 Peacock Green Gradient
  background: "linear-gradient(180deg, #1b6f6a 0%, #145a55 45%, #0b3d3a 100%)",

  color: "#fff",
  padding: "25px",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",

  // ✨ premium effect
  boxShadow: "4px 0 25px rgba(0,0,0,0.25)",
  borderRight: "1px solid rgba(255,255,255,0.08)",

  transition: "all 0.3s ease"
};

const menuButton = {
  width: "100%",
  padding: "12px",
  border: "none",
  color: "#fff",
  textAlign: "left",
  borderRadius: "8px",
  marginBottom: "10px",
  cursor: "pointer",
};

const logoutBtn = {
  padding: "12px",
  borderRadius: "8px",
  background: "#050404",
  color: "#fff",
  border: "none",
  cursor: "pointer",
};

const mainContentStyle = {
  flex: 1,
  background: "#f9fafb",
  padding: "40px",
  overflowY: "auto",
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
  gap: "20px",
};

const topCustomerBox = {
  marginTop: "40px",
  background: "#ffffff",
  padding: "25px",
  borderRadius: "16px",
  boxShadow: "0 5px 25px rgba(0,0,0,0.08)",
};

const customerRow = {
  display: "flex",
  justifyContent: "space-between",
  padding: "12px 0",
  borderBottom: "1px solid #f3f4f6",
};

/* CARD */

function PremiumCard({ title, value, color, icon }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="admin-premium-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: `linear-gradient(135deg, ${color}, #1e293b)`,
        padding: "20px",
        borderRadius: "18px",
        boxShadow: hovered
          ? "0 15px 40px rgba(0,0,0,0.4)"
          : "0 5px 20px rgba(0,0,0,0.15)",
        transform: hovered ? "translateY(-6px) scale(1.03)" : "scale(1)",
        transition: "all 0.3s ease",
        cursor: "pointer",
        position: "relative",
        overflow: "hidden"
      }}
    >
      {/* Glow overlay */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          background: hovered
            ? "linear-gradient(120deg, rgba(255,255,255,0.15), transparent)"
            : "transparent",
          transition: "0.3s",
        }}
      />

      <h4 style={{ opacity: 0.85, fontSize: "14px" }}>{title}</h4>

      <h1 style={{ marginTop: "10px", fontSize: "28px" }}>
        {hovered ? (
          <CountUp end={value || 0} duration={1.2} separator="," />
        ) : (
          value || 0
        )}
      </h1>

      <div
        style={{
          fontSize: "30px",
          opacity: 0.85,
          position: "absolute",
          bottom: "15px",
          right: "15px"
        }}
      >
        {icon}
      </div>
    </div>
  );
}