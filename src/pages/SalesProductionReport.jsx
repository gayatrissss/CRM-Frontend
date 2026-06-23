// src/pages/CEOReports.jsx

import { useEffect, useState, useCallback ,useMemo} from "react";
import { useNavigate } from "react-router-dom";
import API from "../api/api";
import "../styles/Users.css";
import * as XLSX from "xlsx";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function CEOReports() {
    const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [search] = useState("");

  const [showDeliveryForm, setShowDeliveryForm] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState(null);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const [projectBomItemsMap, setProjectBomItemsMap] = useState({});
  const BASE_URL = process.env.REACT_APP_API_URL;
  // REPORT FILTERS
  const [reportType, setReportType] = useState("monthly");

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );

  const [selectedQuarter, setSelectedQuarter] = useState("Q1");

  const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear()
  );

  const [form, setForm] = useState({
    invoiceDetails: []
  });

  // QUARTERS
const quarterMonths = useMemo(() => ({
  Q1: ["04", "05", "06"], // Apr-Jun
  Q2: ["07", "08", "09"], // Jul-Sep
  Q3: ["10", "11", "12"], // Oct-Dec
  Q4: ["01", "02", "03"], // Jan-Mar
}), []);
const loggedUser = JSON.parse(
  localStorage.getItem("user")
);

const loggedSalespersonId = loggedUser?.id;

  // ---------------- CALCULATE VALUE ----------------

  const calculateDeliveredValue = (bomItems, qty) => {
  return bomItems.reduce((sum, item) => {

    const perUnitQty =
      Number(item.per_unit_qty || item.quantity || 0);

    const itemPrice =
      Number(
        item.item_price ||
        item.base_price ||
        item.price ||
        item.cost ||
        0
      );

    return sum + (perUnitQty * itemPrice * Number(qty || 0));

  }, 0);
};

  // ---------------- FORMAT DATE ----------------

  const formatDate = (date) => {
    if (!date) return "";

    const d = new Date(date);

    return d.toLocaleDateString("en-CA");
  };

  // ---------------- FETCH USERS ----------------

  const fetchUsers = async () => {
    try {
      const res = await API.get("/users/all");

      setUsers(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // ---------------- FETCH PROJECTS ----------------

 const fetchProjects = useCallback(async () => {
  try {
    const res = await API.get("/projects");

    const allProjects = res.data.data || res.data;

    const myProjects = allProjects.filter(
      (project) =>
        Number(project.salesperson_id) ===
        Number(loggedSalespersonId)
    );

    setProjects(myProjects);
  } catch (err) {
    console.error(err);
  }
}, [loggedSalespersonId]);
useEffect(() => {
  const user = JSON.parse(
    localStorage.getItem("user")
  );

  if (user?.user_type !== "SALESPERSON") {
    navigate("/");
  }
}, [navigate]);
  // ---------------- FETCH ALL BOM ----------------

  useEffect(() => {
    const fetchAllBOM = async () => {
      const itemsMap = {};

      await Promise.all(
        projects.map(async (p) => {
          try {
            const res = await API.get(`/project-bom/${p.id}`);

            itemsMap[p.id] = (res.data.data || []).filter(
              (i) => i.is_selected === 1
            );
          } catch {
            itemsMap[p.id] = [];
          }
        })
      );

      setProjectBomItemsMap(itemsMap);
    };

    if (projects.length > 0) {
      fetchAllBOM();
    }
  }, [projects]);

  // ---------------- FETCH REPORT DATA ----------------

  const fetchDeliveriesForMonth = useCallback(async () => {
    setLoading(true);

    try {
      const resList = await Promise.all(
        projects.map((p) =>
          API.get(`/project-deliveries/${p.id}`)
        )
      );

      const allDeliveries = resList.flatMap((res, i) => {
        const p = projects[i];

        if (!res.data || !res.data.data) return [];

        const projectDeliveries = res.data.data;

        const salesperson = users.find(
          (u) =>
            Number(u.id) === Number(p.salesperson_id)
        );

        return projectDeliveries
          .filter((d) => {
            if (!d.delivery_month) return false;

            const date = new Date(d.delivery_month);

            const year = String(date.getFullYear());

            const month = String(
              date.getMonth() + 1
            ).padStart(2, "0");

            // MONTHLY
            if (reportType === "monthly") {
              return (
                d.delivery_month?.slice(0, 7) ===
                selectedMonth
              );
            }

            // QUARTERLY
            if (reportType === "quarterly") {
              return (
                year === String(selectedYear) &&
                quarterMonths[selectedQuarter].includes(
                  month
                )
              );
            }

            // YEARLY
            if (reportType === "yearly") {
              return (
                year === String(selectedYear)
              );
            }

            return true;
          })

          .map((d) => {
            const deliveryQty = Number(
              d.delivery_quantity || 0
            );

            let finalDeliveredQty = Number(
              d.delivered_quantity || 0
            );

            if (!d.rescheduled_from) {
              const rescheduledQty =
                projectDeliveries
                  .filter(
                    (cd) =>
                      cd.rescheduled_from === d.id
                  )
                  .reduce(
                    (sum, r) =>
                      sum +
                      Number(
                        r.delivered_quantity || 0
                      ),
                    0
                  );

              finalDeliveredQty -=
                rescheduledQty;
            }

            const bomItems =
              projectBomItemsMap[p.id] || [];
              const plannedValue =
  calculateDeliveredValue(
    bomItems,
    deliveryQty
  );

            const deliveredValue =
              calculateDeliveredValue(
                bomItems,
                finalDeliveredQty
              );

            return {
              ...d,

              project_id: p.id,

              project_title:
                p.project_title || "-",

              customer_name:
                p.customer_name || "-",

              salesperson_name:
                salesperson?.username ||
                salesperson?.name ||
                "-",

              equipment:
                p.product_name || "-",

              delivery_quantity:
                deliveryQty,

              delivered_quantity:
                finalDeliveredQty,
                planned_value: plannedValue,
              delivered_value:
                deliveredValue,

              status:
                d.status || "PENDING"
            };
          });
      });

      setDeliveries(allDeliveries);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [
    projects,
    users,
    selectedMonth,
    selectedQuarter,
    selectedYear,
    reportType,
    projectBomItemsMap,
    quarterMonths
  ]);

  // ---------------- INITIAL LOAD ----------------

  useEffect(() => {
    fetchUsers();

    fetchProjects();
  }, [fetchProjects]);

  // ---------------- VIEW DELIVERY ----------------

  const viewDelivery = async (delivery) => {
    try {
      const res = await API.get(
        `/project-deliveries/${delivery.project_id}`
      );

      const allDeliveries =
        res.data.data || [];

      const relatedDeliveries =
        allDeliveries.filter(
          (d) =>
            d.id === delivery.id ||
            d.rescheduled_from ===
              delivery.id ||
            d.id ===
              delivery.rescheduled_from
        );

      const invoiceDetails =
        relatedDeliveries
          .filter((d) => d.invoice_no)

          .map((d) => {
            let deliveredQty = Number(
              d.delivered_quantity || 0
            );

            if (!d.rescheduled_from) {
              const rescheduledQty =
                relatedDeliveries
                  .filter(
                    (cd) =>
                      cd.rescheduled_from ===
                      d.id
                  )
                  .reduce(
                    (sum, r) =>
                      sum +
                      Number(
                        r.delivered_quantity ||
                          0
                      ),
                    0
                  );

              deliveredQty -=
                rescheduledQty;
            }

            const bomItems =
              projectBomItemsMap[
                delivery.project_id
              ] || [];

            return {
              invoice_no: d.invoice_no,

              invoice_date: formatDate(
                d.invoice_date
              ),

              qty: deliveredQty,

              value:
                calculateDeliveredValue(
                  bomItems,
                  deliveredQty
                )
            };
          });

      const totalDeliveredValue =
        invoiceDetails.reduce(
          (sum, inv) =>
            sum + Number(inv.value || 0),
          0
        );

      setSelectedDelivery(delivery);

      setForm({
        invoiceDetails,
        totalDeliveredValue
      });

      setShowDeliveryForm(true);
    } catch (err) {
      console.error(err);
    }
  };

  // ---------------- FILTER ----------------

  const filteredDeliveries =
    deliveries.filter((d) => {
      const searchValue = search
        .trim()
        .toLowerCase();

      const searchMatch =
        searchValue === "" ||
        (d.project_title || "")
          .toLowerCase()
          .includes(searchValue) ||
        (d.customer_name || "")
          .toLowerCase()
          .includes(searchValue) ||
        (d.status || "")
          .toLowerCase()
          .includes(searchValue);

      return searchMatch;
    });

  // ---------------- GROUP MONTHS ----------------

  const groupedByMonth =
    filteredDeliveries.reduce((acc, d) => {
      const month = new Date(
        d.delivery_month
      ).toLocaleString("default", {
        month: "long",
        year: "numeric"
      });

      if (!acc[month]) {
        acc[month] = [];
      }

      acc[month].push(d);

      return acc;
    }, {});

  const monthOrder = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December"
  ];

  const sortedMonths = Object.keys(
    groupedByMonth
  ).sort((a, b) => {
    const [monthA, yearA] = a.split(" ");

    const [monthB, yearB] = b.split(" ");

    if (yearA !== yearB) {
      return Number(yearA) - Number(yearB);
    }

    return (
      monthOrder.indexOf(monthA) -
      monthOrder.indexOf(monthB)
    );
  });
const exportToExcel = () => {
  const workbook = XLSX.utils.book_new();

  let grandTotals = {
    plannedQty: 0,
    plannedValue: 0,
    executedQty: 0,
    tillValue: 0,
  };

  Object.keys(groupedByMonth).forEach((month) => {
    const rows = groupedByMonth[month];

    const sheetData = rows.map((d, i) => {
      grandTotals.plannedQty += Number(d.delivery_quantity || 0);
      grandTotals.plannedValue += Number(d.planned_value || 0);
      grandTotals.executedQty += Number(d.delivered_quantity || 0);
      grandTotals.tillValue += Number(d.delivered_value || 0);

      return {
        "Sr No": i + 1,
        Customer: d.customer_name,
        Project: d.project_title,
        "Sales Person": d.salesperson_name,
        Equipment: d.equipment,
        "Planned Qty": d.delivery_quantity,
        "Planned Value": d.planned_value,
        "Executed Qty": d.delivered_quantity,
        "Till Date Value": d.delivered_value,
        Status: d.status,
      };
    });

    // ================= MONTH TOTAL (KEEP THIS) =================
    const totalRow = {
      "Sr No": "",
      Customer: "",
      Project: "",
      "Sales Person": "",
      Equipment: "TOTAL",
      "Planned Qty": rows.reduce((s, d) => s + Number(d.delivery_quantity || 0), 0),
      "Planned Value": rows.reduce((s, d) => s + Number(d.planned_value || 0), 0),
      "Executed Qty": rows.reduce((s, d) => s + Number(d.delivered_quantity || 0), 0),
      "Till Date Value": rows.reduce((s, d) => s + Number(d.delivered_value || 0), 0),
      Status: "",
    };

    sheetData.push(totalRow);

    const ws = XLSX.utils.json_to_sheet(sheetData);

    // ================= AUTO FILTER =================
    ws["!autofilter"] = { ref: "A1:J1" };

    // ================= COLUMN WIDTH =================
    ws["!cols"] = [
      { wch: 6 },
      { wch: 18 },
      { wch: 20 },
      { wch: 18 },
      { wch: 18 },
      { wch: 12 },
      { wch: 15 },
      { wch: 15 },
      { wch: 18 },
      { wch: 12 },
    ];

    XLSX.utils.book_append_sheet(workbook, ws, month);
  });

  // ================= GRAND TOTAL SHEET =================
  const grandSheet = XLSX.utils.json_to_sheet([
    {
      Metric: "TOTAL PLANNED QTY",
      Value: grandTotals.plannedQty,
    },
    {
      Metric: "TOTAL PLANNED VALUE",
      Value: grandTotals.plannedValue,
    },
    {
      Metric: "TOTAL EXECUTED QTY",
      Value: grandTotals.executedQty,
    },
    {
      Metric: "TOTAL TILL DATE VALUE",
      Value: grandTotals.tillValue,
    },
  ]);

  XLSX.utils.book_append_sheet(workbook, grandSheet, "GRAND TOTAL");

  XLSX.writeFile(workbook, `CEO_Report_${Date.now()}.xlsx`);
};

const exportToPDF = () => {
  try {
    const doc = new jsPDF("l", "mm", "a4");

    const data = Object.values(groupedByMonth).flat();

    // ================= HEADER =================
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("CEO PRODUCTION REPORT", 14, 14);

    // ================= REPORT INFO =================
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");

    let periodLabel = "";

    if (reportType === "monthly") {
      periodLabel = `Month: ${selectedMonth}`;
    } else if (reportType === "quarterly") {
      const quarterMap = {
        Q1: "Apr - Jun",
        Q2: "Jul - Sep",
        Q3: "Oct - Dec",
        Q4: "Jan - Mar",
      };

      periodLabel = `Quarter: ${selectedQuarter} (${quarterMap[selectedQuarter]}) | Year: ${selectedYear}`;
    } else {
      periodLabel = `Year: ${selectedYear}`;
    }

    const generatedOn = `Generated: ${new Date().toLocaleString()}`;

    doc.setDrawColor(200);
    doc.rect(14, 18, 180, 18);

    doc.text(`Report Type: ${reportType.toUpperCase()}`, 16, 25);
    doc.text(periodLabel, 16, 30);
    doc.text(generatedOn, 16, 35);

    // ================= MAIN TABLE =================
    const tableColumn = [
      "Sr No",
      "Month",
      "Customer",
      "Project",
      "Sales Person",
      "Equipment",
      "Planned Qty",
      "Planned Value",
      "Executed Qty",
      "Till Date Value",
      "Status",
    ];

    const tableRows = data.map((d, i) => {
      return [
        i + 1,

        new Date(d.delivery_month).toLocaleString("default", {
          month: "short",
          year: "numeric",
        }),

        d.customer_name || "-",
        d.project_title || "-",
        d.salesperson_name || "-",
        d.equipment || "-",

        d.delivery_quantity || 0,

        `Rs. ${Number(d.planned_value || 0).toLocaleString("en-IN")}`,

        d.delivered_quantity || 0,

        `Rs. ${Number(d.delivered_value || 0).toLocaleString("en-IN")}`,

        d.status || "-",
      ];
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,

      startY: 40,

      theme: "grid",

      styles: {
        fontSize: 7,
        cellPadding: 2,
        overflow: "linebreak",
        valign: "middle",
      },

      headStyles: {
        fillColor: [20, 20, 20],
        textColor: 255,
        fontStyle: "bold",
      },

      margin: {
        left: 10,
        right: 10,
      },

      // 🔥 COLUMN WIDTH FIX
      columnStyles: {
        0: { cellWidth: 12 },
        1: { cellWidth: 20 },
        2: { cellWidth: 38 },
        3: { cellWidth: 30 },
        4: { cellWidth: 28 },
        5: { cellWidth: 22 },
        6: { cellWidth: 18, halign: "right" },

        // Planned Value
        7: {
          cellWidth: 30,
          halign: "right",
        },

        8: { cellWidth: 18, halign: "right" },

        // Till Date Value
        9: {
          cellWidth: 30,
          halign: "right",
        },

        10: { cellWidth: 28 },
      },

      didParseCell: function (data) {
        // STATUS COLOR
        if (data.column.index === 10) {
          if (data.cell.text[0] === "PENDING") {
            data.cell.styles.textColor = [200, 0, 0];
          } else {
            data.cell.styles.textColor = [0, 120, 0];
          }
        }
      },

      didDrawPage: function () {
        const pageCount = doc.internal.getNumberOfPages();

        const pageCurrent =
          doc.internal.getCurrentPageInfo().pageNumber;

        doc.setFontSize(9);

        doc.text(
          `Page ${pageCurrent} of ${pageCount}`,
          265,
          200
        );
      },
    });

    // ================= GRAND TOTAL =================
    const grandPlannedQty = data.reduce(
      (s, d) => s + Number(d.delivery_quantity || 0),
      0
    );

    const grandPlannedValue = data.reduce(
      (s, d) => s + Number(d.planned_value || 0),
      0
    );

    const grandExecutedQty = data.reduce(
      (s, d) => s + Number(d.delivered_quantity || 0),
      0
    );

    const grandTillValue = data.reduce(
      (s, d) => s + Number(d.delivered_value || 0),
      0
    );

    // ================= GRAND TOTAL TABLE =================
    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 10,

      head: [["GRAND TOTAL", "VALUE"]],

      body: [
        ["Planned Qty", grandPlannedQty],

        [
          "Planned Value",
          `Rs. ${grandPlannedValue.toLocaleString("en-IN")}`,
        ],

        ["Executed Qty", grandExecutedQty],

        [
          "Till Date Value",
          `Rs. ${grandTillValue.toLocaleString("en-IN")}`,
        ],
      ],

      theme: "grid",

      styles: {
        fontSize: 10,
        cellPadding: 4,
      },

      headStyles: {
        fillColor: [0, 0, 0],
        textColor: 255,
        fontStyle: "bold",
      },

      columnStyles: {
        0: {
          cellWidth: 110,
          fontStyle: "bold",
        },

        1: {
          cellWidth: 110,
          halign: "right",
        },
      },

      margin: {
        left: 14,
        right: 14,
      },
    });

    // ================= SAVE PDF =================
    doc.save(`CEO_Report_${Date.now()}.pdf`);

  } catch (err) {
    console.error("PDF ERROR:", err);
    alert("PDF export failed");
  }
};
  return (
    <div className="users-container">

      <h2>Production Planning Report</h2>

      {/* FILTERS */}

      <div
        style={{
          marginBottom: "20px",
          display: "flex",
          gap: "10px",
          flexWrap: "wrap"
        }}
      >

        {/* REPORT TYPE */}

        <select
          value={reportType}
          onChange={(e) =>
            setReportType(e.target.value)
          }
          className="search-input"
        >
          <option value="monthly">
            Monthly
          </option>

          <option value="quarterly">
            Quarterly
          </option>

          <option value="yearly">
            Yearly
          </option>
        </select>

        {/* YEAR */}

        <select
          value={selectedYear}
          onChange={(e) =>
            setSelectedYear(e.target.value)
          }
          className="search-input"
        >
          {[2025, 2026, 2027, 2028].map(
            (y) => (
              <option key={y} value={y}>
                {y}
              </option>
            )
          )}
        </select>

        {/* MONTH */}

        {reportType === "monthly" && (
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) =>
              setSelectedMonth(e.target.value)
            }
            className="search-input"
          />
        )}

        {/* QUARTER */}

        {reportType === "quarterly" && (
          <select
            value={selectedQuarter}
            onChange={(e) =>
              setSelectedQuarter(
                e.target.value
              )
            }
            className="search-input"
          >
            <option value="Q1">
              Q1 (Apr-Jun)
            </option>

            <option value="Q2">
              Q2 (Jul-Sep)
            </option>

            <option value="Q3">
              Q3 (Oct-Dec)
            </option>

            <option value="Q4">
              Q4 (Jan-Mar)
            </option>
          </select>
        )}
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>

  {/* SHOW BUTTON */}
  <button
    className="btn-export"
    onClick={fetchDeliveriesForMonth}
    disabled={loading}
  >
    {loading ? "Loading..." : "Show"}
  </button>

  {/* EXCEL EXPORT */}
  <button
    className="btn-export"
    onClick={exportToExcel}
    disabled={!deliveries.length || loading}
  >
    📊 Export Excel
  </button>

  {/* PDF EXPORT */}
  <button
    className="btn-export"
    onClick={exportToPDF}
    disabled={!deliveries.length || loading}
  >
    📄 Export PDF
  </button>

</div>
      </div>

      {/* REPORT */}

      {sortedMonths.map((month) => {

        const monthData =
          groupedByMonth[month];

       const monthTotalPlannedQty = monthData.reduce(
  (sum, d) => sum + Number(d.delivery_quantity || 0),
  0
);

const monthTotalPlannedValue = monthData.reduce(
  (sum, d) => sum + Number(d.planned_value || 0),
  0
);

const monthTotalExecutedQty = monthData.reduce(
  (sum, d) => sum + Number(d.delivered_quantity || 0),
  0
);

const monthTotalTillDateValue = monthData.reduce(
  (sum, d) => sum + Number(d.delivered_value || 0),
  0
);
        return (
          <div
            key={month}
            className="report-month-section"
          >

            {/* MONTH HEADER */}

            <div className="month-header">
              {month}
            </div>

            <table className="report-table">

              <thead>
                <tr>
                  <th>Sr No</th>

                  <th>Customer</th>

                  <th>Project</th>

                  <th>Sales Person</th>

                  <th>Equipment</th>

                  <th>Qty</th>

                  <th>Value</th>

                  <th>Executed Qty</th>

                  <th>Total Till Date</th>

                  <th>Status</th>

                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {monthData.map(
                  (d, index) => (
                    <tr key={d.id}>

                      <td>
                        {index + 1}
                      </td>

                      <td>
                        {d.customer_name}
                      </td>

                      <td>
                        {d.project_title}
                      </td>

                      <td>
                        {d.salesperson_name}
                      </td>

                      <td>
                        {d.equipment}
                      </td>

                      <td>
                        {d.delivery_quantity}
                      </td>

                      <td>
                       {Number(
  d.planned_value || 0
).toLocaleString(
  "en-IN",
  {
    style: "currency",
    currency: "INR"
  }
)}
                      </td>

                      <td>
                        {d.delivered_quantity}
                      </td>

                      <td>
                        {Number(
                          d.delivered_value || 0
                        ).toLocaleString(
                          "en-IN",
                          {
                            style: "currency",
                            currency: "INR"
                          }
                        )}
                      </td>

                      <td>
                        {d.status}
                      </td>

                      <td>
                        <button
                          className="view-btn"
                          onClick={() =>
                            viewDelivery(d)
                          }
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  )
                )}

                {/* TOTAL */}

                <tr className="month-total-row">
  <td colSpan={5}>
    <strong>Total {month}</strong>
  </td>

  {/* Planned Qty */}
  <td>
    <strong>{monthTotalPlannedQty}</strong>
  </td>

  {/* Planned Value */}
  <td>
    <strong>
      {monthTotalPlannedValue.toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
      })}
    </strong>
  </td>

  {/* Executed Qty */}
  <td>
    <strong>{monthTotalExecutedQty}</strong>
  </td>

  {/* Till Date Value */}
  <td>
    <strong>
      {monthTotalTillDateValue.toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
      })}
    </strong>
  </td>

  {/* Status + Action empty */}
  <td></td>
  <td></td>
</tr>
              </tbody>
            </table>
          </div>
        );
      })}

      {/* MODAL */}

      {showDeliveryForm &&
        selectedDelivery && (
          <div className="modal-overlay">

            <div className="modal-content">

              <h3>
                Delivery Details -{" "}
                {
                  selectedDelivery.project_title
                }
              </h3>

              <div>

                <strong>
                  Invoice History
                </strong>

                {form.invoiceDetails &&
                form.invoiceDetails.length >
                  0 ? (
                  <table
                    style={{
                      marginTop: "10px",
                      width: "100%"
                    }}
                  >
                    <thead>
                      <tr>
                        <th>Invoice</th>

                        <th>Date</th>

                        <th>Qty</th>

                        <th>Value</th>
                        <th>File</th>
                      </tr>
                    </thead>

                    <tbody>
                      {form.invoiceDetails.map(
                        (inv, idx) => (
                          <tr key={idx}>

                            <td>
                              {
                                inv.invoice_no
                              }
                            </td>

                            <td>
                              {
                                inv.invoice_date
                              }
                            </td>

                            <td>
                              {inv.qty}
                            </td>

                            <td>
                              {Number(
                                inv.value || 0
                              ).toLocaleString(
                                "en-IN",
                                {
                                  style:
                                    "currency",
                                  currency:
                                    "INR"
                                }
                              )}
                            </td>
                            <td>
  {inv.invoice_file ? (
    <a
      href={`${BASE_URL}/uploads/invoices/${inv.invoice_file}`}
      target="_blank"
      rel="noreferrer"
    >
      View Invoice
    </a>
  ) : (
    "-"
  )}
</td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                ) : (
                  <p>
                    No invoices yet
                  </p>
                )}

                {form.invoiceDetails &&
                  form.invoiceDetails
                    .length > 0 && (
                    <div
                      style={{
                        marginTop:
                          "10px",
                        textAlign:
                          "right"
                      }}
                    >
                      <strong>
                        Total Delivered
                        Value:{" "}
                        {Number(
                          form.totalDeliveredValue ||
                            0
                        ).toLocaleString(
                          "en-IN",
                          {
                            style:
                              "currency",
                            currency:
                              "INR"
                          }
                        )}
                      </strong>
                    </div>
                  )}
              </div>

              <div className="modal-buttons">

                <button
                  onClick={() =>
                    setShowDeliveryForm(
                      false
                    )
                  }
                  className="cancel-btn"
                >
                  Close
                </button>

              </div>

            </div>
          </div>
        )}
    </div>
  );
}