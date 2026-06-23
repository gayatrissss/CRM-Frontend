// src/components/SalesSidebar.jsx

import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import logo from "../assets/chemito-logo.png";

import {
  FaTachometerAlt,
  FaLayerGroup,
  FaBox,
  FaUserFriends,
  FaProjectDiagram,
  FaSignOutAlt,
  FaTasks,
  FaIndustry,
} from "react-icons/fa";

export default function SalesSidebar({ activeTab, setActiveTab }) {
  const navigate = useNavigate();

  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);

      if (window.innerWidth > 768) {
        setOpen(false);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const menuItems = [
    {
      key: "dashboard",
      label: "Dashboard",
      icon: <FaTachometerAlt />,
    },
    {
      key: "segments",
      label: "Segments",
      icon: <FaLayerGroup />,
    },
    {
      key: "products",
      label: "Products",
      icon: <FaBox />,
    },
    {
      key: "customers",
      label: "Customers",
      icon: <FaUserFriends />,
    },
    {
      key: "projects",
      label: "Projects",
      icon: <FaProjectDiagram />,
    },
    {
      key: "production progress",
      label: "Production Progress",
      icon: <FaTasks />,
    },
    {
      key: "Sales Production Report",
      label: "Sales Production Report",
      icon: <FaIndustry />,
    }
  ];

  const logout = () => {
    localStorage.clear();
    localStorage.removeItem("token");
localStorage.removeItem("activeTabId");
sessionStorage.removeItem("tabId");
    navigate("/login");
  };

  return (
    <>
      {/* MOBILE MENU BUTTON */}
      {isMobile && (
        <button
          onClick={() => setOpen(!open)}
          style={mobileMenuBtn}
        >
          ☰
        </button>
      )}

      {/* OVERLAY */}
      {isMobile && open && (
        <div
          style={overlayStyle}
          onClick={() => setOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <div
        style={{
          ...sidebarStyle,
          ...(isMobile
            ? {
                position: "fixed",
                top: 0,
                left: open ? 0 : "-260px",
                zIndex: 1000,
                transition: "0.35s ease",
              }
            : {}),
        }}
      >
        <div>
          {/* LOGO */}
          <div
            style={{
              display: "flex",
              justifyContent: "left",
              alignItems: "left",
              marginBottom: "20px",
              marginTop: "-5px",
            }}
          >
            <img
              src={logo}
              alt="Chemito Logo"
              style={{
                width: "155px",
                background: "transparent",
                padding: "0px",
                boxShadow: "none",
                borderRadius: "0px",
                filter:
                  "drop-shadow(0 2px 6px rgba(255,255,255,0.15))",
              }}
            />
          </div>

          {/* TITLE */}
          <h2 style={{ marginBottom: "30px" }}>
            Sales Panel
          </h2>

          {/* MENU */}
          {menuItems.map((item) => (
            <button
              key={item.key}
              onClick={() => {
                setActiveTab(item.key);

                if (isMobile) setOpen(false);
              }}
              style={{
                ...menuButton,

                background:
                  activeTab === item.key
                    ? "linear-gradient(135deg, #22c1b5, #0f766e)"
                    : "transparent",

                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>

        {/* LOGOUT */}
        <button onClick={logout} style={logoutBtn}>
          <FaSignOutAlt style={{ marginRight: "8px" }} />
          Logout
        </button>
      </div>
    </>
  );
}

/* ================= MOBILE BUTTON ================= */

const mobileMenuBtn = {
  position: "fixed",
  top: "15px",
  left: "15px",
  padding: "8px 12px",
  borderRadius: "6px",
  border: "none",
  background: "#0f766e",
  color: "#fff",
  cursor: "pointer",
  zIndex: 1200,
  fontSize: "20px",
  boxShadow: "0 4px 15px rgba(0,0,0,0.25)",
};

/* ================= OVERLAY ================= */

const overlayStyle = {
  position: "fixed",
  top: 0,
  left: 0,
  width: "100%",
  height: "100%",
  background: "rgba(0,0,0,0.4)",
  zIndex: 999,
};

/* ================= SIDEBAR ================= */

const sidebarStyle = {
  width: "240px",

  // 🦚 SAME AS ADMIN
  background:
    "linear-gradient(180deg, #1b6f6a 0%, #145a55 45%, #0b3d3a 100%)",

  color: "#fff",

  padding: "25px",

  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",

  height: "100vh",

  // ✨ PREMIUM EFFECT
  boxShadow: "4px 0 25px rgba(0,0,0,0.25)",

  borderRight: "1px solid rgba(255,255,255,0.08)",

  transition: "all 0.3s ease",
};

/* ================= MENU BUTTON ================= */

const menuButton = {
  width: "100%",

  padding: "12px",

  border: "none",

  color: "#fff",

  textAlign: "left",

  borderRadius: "8px",

  marginBottom: "10px",

  cursor: "pointer",

  fontSize: "15px",

  transition: "all 0.3s ease",
};

/* ================= LOGOUT ================= */

const logoutBtn = {
  padding: "12px",

  borderRadius: "8px",

  background: "#050404",

  color: "#fff",

  border: "none",

  cursor: "pointer",

  fontSize: "15px",

  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};