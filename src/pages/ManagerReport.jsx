// src/pages/ManagerReport.jsx
import { useState } from "react";
import API from "../api/api";
import { toast, ToastContainer } from "react-toastify";
import "../styles/ManagerReport.css";
import * as XLSX from "xlsx";

export default function ManagerReport() {
  const getDefaultDates = () => {
    const today = new Date();
    const year = today.getFullYear();
    return {
      start: `${year}-01-01`,
      end: `${year}-12-31`
    };
  };

  const { start, end } = getDefaultDates();
  const [startDate, setStartDate] = useState(start);
  const [endDate, setEndDate] = useState(end);
  const [data, setData] = useState([]);
  

  const fetchReport = async () => {
    if (!startDate || !endDate) {
      toast.error("Select dates");
      return;
    }

    try {
      const res = await API.get("/reports/delivery", {
        params: { start: startDate, end: endDate }
      });

      const deliveries = res.data || [];

      // Backend already calculates delivered_quantity_adjusted
      // Just sort by delivery_month
      const sorted = deliveries.sort(
        (a, b) => new Date(a.delivery_month) - new Date(b.delivery_month)
      );

      setData(sorted);
    } catch (err) {
      console.error(err);
      toast.error("Error fetching report");
    }
  };
const exportExcel = () => {
  if (data.length === 0) {
    toast.info("No data to export");
    return;
  }

  const excelData = data.map((row) => ({
    Project: row.project_title,
    Customer: row.customer_name,
    DeliveryMonth: row.delivery_month?.split("T")[0],
    PlannedQty: row.delivery_quantity,
    DeliveredQty: row.delivered_quantity_adjusted,
    Status:
      row.is_completed === 1
        ? "Delivered"
        : "Pending",
    InvoiceNo: row.invoice_no || "-",
    InvoiceDate: row.invoice_date
      ? row.invoice_date.split("T")[0]
      : "-",
  }));

  // totals
  const totalPlannedQty = data.reduce(
    (sum, row) => sum + Number(row.delivery_quantity || 0),
    0
  );

  const totalDeliveredQty = data.reduce(
    (sum, row) =>
      sum + Number(row.delivered_quantity_adjusted || 0),
    0
  );

  // total row
  excelData.push({
    Project: "TOTAL",
    Customer: "",
    DeliveryMonth: "",
    PlannedQty: totalPlannedQty,
    DeliveredQty: totalDeliveredQty,
    Status: "",
    InvoiceNo: "",
    InvoiceDate: "",
  });

  const ws = XLSX.utils.json_to_sheet([]);

  // title
  XLSX.utils.sheet_add_aoa(
    ws,
    [["DELIVERY REPORT"]],
    { origin: "A1" }
  );

  // date range
  XLSX.utils.sheet_add_aoa(
    ws,
    [[`From: ${startDate}   To: ${endDate}`]],
    { origin: "A2" }
  );

  // table
  XLSX.utils.sheet_add_json(
    ws,
    excelData,
    {
      origin: "A4",
      skipHeader: false,
    }
  );

  // widths
  ws["!cols"] = [
    { wch: 30 },
    { wch: 25 },
    { wch: 18 },
    { wch: 15 },
    { wch: 15 },
    { wch: 15 },
    { wch: 20 },
    { wch: 18 },
  ];

  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    wb,
    ws,
    "Delivery Report"
  );

  XLSX.writeFile(
    wb,
    `Delivery_Report_${startDate}_to_${endDate}.xlsx`
  );
};
  return (
    <div className="report-container">
      <h2 className="report-title">📊 Delivery Report</h2>

      {/* Filters */}
      <div className="report-filters">
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
        <button onClick={fetchReport}>Get Report</button>
        <button onClick={exportExcel}>
    📊 Export Excel
</button>
      </div>

      {/* Table */}
      <table className="report-table">
        <thead>
          <tr>
            <th>Project</th>
            <th>Customer</th>
            <th>Delivery Month</th>
            <th>Planned Qty</th>
            <th>Delivered Qty</th>
            <th>Status</th>
            <th>Invoice No</th>
            <th>Invoice Date</th>
          </tr>
        </thead>
        <tbody>
          {data.length > 0 ? (
            data.map((row, i) => (
              <tr
                key={i}
                className={row.rescheduled_from ? "rescheduled-row" : ""}
              >
                <td>{row.project_title}</td>
                <td>{row.customer_name}</td>
                <td>{row.delivery_month?.split("T")[0]}</td>
                <td>{row.delivery_quantity}</td>
                <td>{row.delivered_quantity_adjusted}</td>
                <td>
                  {row.is_completed === 1 ? (
                    <span className="status-delivered">✅ Delivered</span>
                  ) : (
                    <span className="status-pending">⏳ Pending</span>
                  )}
                </td>
                <td>{row.invoice_no || "-"}</td>
                <td>{row.invoice_date ? row.invoice_date.split("T")[0] : "-"}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="8" className="no-data">
                No data found
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
}