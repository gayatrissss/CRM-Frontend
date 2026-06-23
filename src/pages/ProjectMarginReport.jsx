// src/pages/ProjectMarginReport.jsx

import { useEffect, useMemo, useState } from "react";
import API from "../api/api";
import "../styles/Users.css";
import * as XLSX from "xlsx";
import { FaFileExcel } from "react-icons/fa";
import {
  FaChartLine,
  FaSearch,
  FaArrowUp,
  FaArrowDown
} from "react-icons/fa";

export default function ProjectMarginReport() {

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // ================= FETCH =================
  useEffect(() => {
    fetchReport();
  }, []);

  const fetchReport = async () => {
    try {

      setLoading(true);

      const res = await API.get(
        "/reports/margin-comparison"
      );

      setReports(res.data.data || []);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ================= SEARCH =================
  const filteredReports = useMemo(() => {

    const q = search.toLowerCase();

    return reports.filter(r =>
      (r.project_title || "")
        .toLowerCase()
        .includes(q) ||

      (r.customer_name || "")
        .toLowerCase()
        .includes(q) ||

      (r.booking_status || "")
        .toLowerCase()
        .includes(q)
    );

  }, [reports, search]);

  // ================= TOTALS =================
  const totals = useMemo(() => {

    return filteredReports.reduce((acc, r) => {

      acc.sales += Number(r.sales || 0);

      acc.expectedCost +=
        Number(r.adminCost || 0);

      acc.actualCost +=
        Number(r.pmCost || 0);

      acc.expectedMargin +=
        Number(r.adminMargin || 0);

      acc.actualMargin +=
        Number(r.pmMargin || 0);

      return acc;

    }, {
      sales: 0,
      expectedCost: 0,
      actualCost: 0,
      expectedMargin: 0,
      actualMargin: 0
    });

  }, [filteredReports]);
  const expectedMarginPercent =
  totals.sales > 0
    ? (
        (totals.expectedMargin / totals.sales) *
        100
      ).toFixed(2)
    : 0;

const actualMarginPercent =
  totals.sales > 0
    ? (
        (totals.actualMargin / totals.sales) *
        100
      ).toFixed(2)
    : 0;

  // ================= FORMAT =================
  const formatINR = (num) => {
    return Number(num || 0)
      .toLocaleString("en-IN", {
        maximumFractionDigits: 0
      });
  };
const exportToExcel = () => {

  const excelData = filteredReports.map((r) => {

    const variance =
      Number(r.pmMargin || 0) -
      Number(r.adminMargin || 0);

    const expectedPercent =
      Number(r.adminMarginPercent || 0);

    const actualPercent =
      Number(r.pmMarginPercent || 0);

    const isLoss =
      Number(r.pmMargin || 0) < 0;

    const overBudget =
      Number(r.pmCost || 0) >
      Number(r.adminCost || 0);

    let performance = "GOOD";

    if (isLoss) {
      performance = "LOSS";
    } else if (overBudget) {
      performance = "OVER BUDGET";
    } else if (variance < 0) {
      performance = "LOW";
    }

    return {
      Project: r.project_title || "-",
      Customer: r.customer_name || "-",
      Status: r.booking_status || "-",

      Sales: Number(r.sales || 0),

      "Expected Cost":
        Number(r.adminCost || 0),

      "Actual Cost":
        Number(r.pmCost || 0),

      "Expected Margin":
        Number(r.adminMargin || 0),

      "Actual Margin":
        Number(r.pmMargin || 0),

      "Expected %": expectedPercent,

      "Actual %": actualPercent,

      Variance: variance,

      Performance: performance
    };

  });

  // SUMMARY ROW
  excelData.push({
    Project: "TOTAL",

    Sales: totals.sales,

    "Expected Cost":
      totals.expectedCost,

    "Actual Cost":
      totals.actualCost,

    "Expected Margin":
      totals.expectedMargin,

    "Actual Margin":
      totals.actualMargin
  });

  const ws =
    XLSX.utils.json_to_sheet(excelData);

  // COLUMN WIDTH
  ws["!cols"] = [
    { wch: 35 },
    { wch: 28 },
    { wch: 20 },
    { wch: 15 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 14 },
    { wch: 14 },
    { wch: 15 },
    { wch: 18 }
  ];

  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    wb,
    ws,
    "Project Margin Report"
  );

  XLSX.writeFile(
    wb,
    `Project_Margin_Report.xlsx`
  );
};
  // ================= UI =================
  return (
    <div className="dashboard-layout">

      <div className="dashboard-content">

        {/* HEADER */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "20px"
          }}
        >
          <h2>
            <FaChartLine
              style={{ marginRight: "10px" }}
            />
            Project Margin Report
          </h2>

     <div
  style={{
    display: "flex",
    gap: "10px",
    alignItems: "center"
  }}
>

  <button
    onClick={exportToExcel}
    style={{
      background: "#16a34a",
      color: "#fff",
      border: "none",
      padding: "10px 14px",
      borderRadius: "8px",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      gap: "8px",
      fontWeight: "600"
    }}
  >
    <FaFileExcel />
    Export Excel
  </button>

  <div className="search-box">
    <FaSearch className="search-icon" />

    <input
      type="text"
      placeholder="Search project/customer..."
      value={search}
      onChange={(e) =>
        setSearch(e.target.value)
      }
      className="search-input"
    />
  </div>

</div>
        </div>

        {/* SUMMARY */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit,minmax(220px,1fr))",
            gap: "15px",
            marginBottom: "20px"
          }}
        >

          {/* SALES */}
          <div className="summary-card">
            <div className="summary-label">
              Total Sales
            </div>

            <div className="summary-value">
              ₹ {formatINR(totals.sales)}
            </div>
          </div>

          {/* EXPECTED */}
          <div className="summary-card">
            <div className="summary-label">
  Expected Margin %
</div>

<div
  className="summary-value"
  style={{
    color:
      expectedMarginPercent < 0
        ? "#ef4444"
        : "#16a34a"
  }}
>
  {expectedMarginPercent}%
</div>
          </div>

          {/* ACTUAL */}
          <div className="summary-card">
           <div className="summary-label">
  Actual Margin %
</div>

<div
  className="summary-value"
  style={{
    color:
      actualMarginPercent < 0
        ? "#ef4444"
        : "#16a34a"
  }}
>
  {actualMarginPercent}%
</div>
          </div>

        </div>

        {/* TABLE */}
        <div className="table-wrapper">

          <table className="sales-table">

            <thead>
              <tr>

                <th>Project</th>

                <th>Customer</th>

                <th>Status</th>

                <th>Sales</th>

                <th>Expected Cost</th>

                <th>Actual Cost</th>

                <th>Expected %</th>

                <th>Actual %</th>

                <th>Variance</th>

                <th>Performance</th>

              </tr>
            </thead>

            <tbody>

              {!loading &&
                filteredReports.map((r) => {

                  const variance =
                    Number(r.pmMargin || 0) -
                    Number(r.adminMargin || 0);

                  const expectedPercent =
                    Number(r.adminMarginPercent || 0);

                  const actualPercent =
                    Number(r.pmMarginPercent || 0);

                  const isLoss =
                    Number(r.pmMargin || 0) < 0;

                  const overBudget =
                    Number(r.pmCost || 0) >
                    Number(r.adminCost || 0);

                  return (
                    <tr key={r.id}>

                      {/* PROJECT */}
                      <td
                        style={{
                          fontWeight: "600"
                        }}
                      >
                        {r.project_title}
                      </td>

                      {/* CUSTOMER */}
                      <td>
                        {r.customer_name || "-"}
                      </td>

                      {/* STATUS */}
                      <td>
                        {r.booking_status || "-"}
                      </td>

                      {/* SALES */}
                      <td>
                        ₹ {formatINR(r.sales)}
                      </td>

                      {/* EXPECTED COST */}
                      <td>
                        ₹ {formatINR(r.adminCost)}
                      </td>

                      {/* ACTUAL COST */}
                      <td>
                        ₹ {formatINR(r.pmCost)}
                      </td>

                      {/* EXPECTED % */}
                      <td
                        style={{
                          color:
                            expectedPercent < 0
                              ? "#ef4444"
                              : "#16a34a"
                        }}
                      >
                        {expectedPercent}%
                      </td>

                      {/* ACTUAL % */}
                      <td
                        style={{
                          color:
                            actualPercent < 0
                              ? "#ef4444"
                              : "#16a34a"
                        }}
                      >
                        {actualPercent}%
                      </td>

                      {/* VARIANCE */}
                      <td
                        style={{
                          color:
                            variance < 0
                              ? "#ef4444"
                              : "#16a34a",
                          fontWeight: "600"
                        }}
                      >
                        ₹ {formatINR(variance)}
                      </td>

                      {/* PERFORMANCE */}
                      <td>

                        {isLoss ? (

                          <span
                            style={{
                              color: "#ef4444",
                              fontWeight: "bold"
                            }}
                          >
                            LOSS
                          </span>

                        ) : overBudget ? (

                          <span
                            style={{
                              color: "#d97706",
                              fontWeight: "bold"
                            }}
                          >
                            OVER BUDGET
                          </span>

                        ) : variance >= 0 ? (

                          <span
                            style={{
                              color: "#16a34a",
                              fontWeight: "bold",
                              display: "flex",
                              alignItems: "center",
                              gap: "5px"
                            }}
                          >
                            <FaArrowUp />
                            GOOD
                          </span>

                        ) : (

                          <span
                            style={{
                              color: "#ef4444",
                              fontWeight: "bold",
                              display: "flex",
                              alignItems: "center",
                              gap: "5px"
                            }}
                          >
                            <FaArrowDown />
                            LOW
                          </span>

                        )}

                      </td>

                    </tr>
                  );
                })}

              {!loading &&
                filteredReports.length === 0 && (
                  <tr>
                    <td
                      colSpan="12"
                      style={{
                        textAlign: "center"
                      }}
                    >
                      No records found
                    </td>
                  </tr>
                )}

            </tbody>

          </table>

        </div>

      </div>

    </div>
  );
}