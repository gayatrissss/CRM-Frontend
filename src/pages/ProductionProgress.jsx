import { useEffect, useState } from "react";

import API from "../api/api";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

import "../styles/ProductionWeeklyUpdates.css";

export default function ProductionProgress() {

  const [deliveries, setDeliveries] =
    useState([]);

  const [selectedMonth, setSelectedMonth] =
    useState(
      new Date()
        .toISOString()
        .slice(0,7)
    );
    const [selectedWeek, setSelectedWeek] =
  useState("");
  const [showData, setShowData] =
    useState(false);

  const [history, setHistory] =
    useState([]);

  const [historyModal, setHistoryModal] =
    useState(false);

    const user =
  JSON.parse(
    localStorage.getItem("user")
  );

const userType =
  user?.user_type || "";

const userId =
  Number(user?.id);

  // ====================================
  // FETCH REPORT
  // ====================================
const formatDate = (dateString) => {

  if (!dateString) return "-";

  const date = new Date(dateString);

  const year = date.getFullYear();

  const month =
    String(
      date.getMonth() + 1
    ).padStart(2, "0");

  const day =
    String(
      date.getDate()
    ).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

/*const getWeekOfMonth = (dateString) => {

  if (!dateString) return "";

  const date = new Date(dateString);

  const day = date.getDate();

  if (day >= 1 && day <= 7)
    return "WEEK1";

  if (day >= 8 && day <= 14)
    return "WEEK2";

  if (day >= 15 && day <= 21)
    return "WEEK3";

  if (day >= 22 && day <= 28)
    return "WEEK4";

  return "WEEK5";
};*/
  const fetchProgress =
    async () => {

      try {

        const res =
          await API.get(
            "/production-updates/progress-report/all"
          );

        setDeliveries(
          res.data.data || []
        );

      } catch (err) {

        console.error(err);
      }
    };

  useEffect(() => {

    fetchProgress();

  }, []);

  // ====================================
  // FILTER
  // ====================================

  const filteredDeliveries =
deliveries.filter((d) => {

  // ======================
  // MONTH FILTER
  // ======================

  let month = "";

  if (d.latest_update) {

    // local date conversion fix
    const dt = new Date(d.latest_update);

    const year = dt.getFullYear();

    const mon = String(
      dt.getMonth() + 1
    ).padStart(2, "0");

    month = `${year}-${mon}`;
  }

  const monthMatch =
    selectedMonth
      ? month === selectedMonth
      : true;

  // ======================
  // WEEK FILTER
  // ======================

  const dbWeek =
  String(d.week_label || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");

const selected =
  String(selectedWeek || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");

const weekMatch =
  selected
    ? dbWeek === selected
    : true;

  // ======================
  // USER FILTER
  // ======================

  let roleMatch = true;

  if (
    userType === "SALESPERSON"
  ) {

    roleMatch =
      Number(d.salesperson_id) ===
      userId;
  }

  return (
    monthMatch &&
    weekMatch &&
    roleMatch
  );
});
  // ====================================
  // HISTORY
  // ====================================

  const openHistory =
    async (delivery) => {

      try {

        const res =
          await API.get(
            `/production-updates/${delivery.id}`
          );

        setHistory(
          res.data.data || []
        );

        setHistoryModal(true);

      } catch (err) {

        console.error(err);
      }
    };
const exportToExcel = () => {
  const data = filteredDeliveries.map((d) => {
    const progress =
      Number(d.delivery_quantity) > 0
        ? (
            (Number(d.delivered_quantity || 0) /
              Number(d.delivery_quantity)) *
            100
          ).toFixed(0)
        : 0;

    const remaining =
      Number(d.delivery_quantity) -
      Number(d.delivered_quantity || 0);

    return {
      Project: d.project_title,
      Customer: d.customer_name,
      Planned_Qty: d.delivery_quantity,
      Completed_Qty: d.delivered_quantity || 0,
      Remaining_Qty: remaining,
      Week: d.week_label || "-",
      Progress_Percent: `${progress}%`,
      Priority: d.priority || "MEDIUM",
      Status: d.status,
      Last_Update: formatDate(d.latest_update),
      Remarks: d.latest_remark || "-"
    };
  });

  const worksheet =
    XLSX.utils.json_to_sheet(data);

  const workbook =
    XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    "Production Progress"
  );

  const excelBuffer =
    XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array"
    });

  const fileData = new Blob(
    [excelBuffer],
    {
      type:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    }
  );

  saveAs(
    fileData,
    `Production_Progress_${selectedMonth}.xlsx`
  );
};
  return (

    <div className="week-users-container">

      <h2>
        Production Progress Report
      </h2>

      {/* ================= FILTER ================= */}

      <div
        style={{
          display:"flex",
          gap:"10px",
          marginBottom:"20px"
        }}
      >

        <input
          type="month"
          className="week-search-input"
          value={selectedMonth}
          onChange={(e)=>
            setSelectedMonth(
              e.target.value
            )
          }
        />
        <select
  className="week-search-input"
  value={selectedWeek}
  onChange={(e) =>
    setSelectedWeek(
      e.target.value
    )
  }
>

  <option value="">
    All Weeks
  </option>

  <option value="WEEK1">
    Week 1
  </option>

  <option value="WEEK2">
    Week 2
  </option>

  <option value="WEEK3">
    Week 3
  </option>

  <option value="WEEK4">
    Week 4
  </option>

  <option value="WEEK5">
    Week 5
  </option>

</select>
        <button
          className="week-btn-view"
          onClick={() =>
            setShowData(true)
          }
        >
          Show
        </button>
          <button
  className="week-btn-view"
  onClick={exportToExcel}
>
  Export Excel
</button>
      </div>

      {/* ================= TABLE ================= */}

      <div className="table-wrapper">

        <table className="week-delivery-table">

          <thead>

            <tr>

              <th>Project</th>

              <th>Customer</th>

              <th>Planned Qty</th>

              <th>Completed Qty</th>

              <th>Remaining</th>
              <th>Week</th>

              <th>Progress</th>

              <th>Priority</th>

              <th>Status</th>

              <th>Last Update</th>

              <th>Remarks</th>

              <th>Action</th>

            </tr>

          </thead>

          <tbody>

            {showData &&
             filteredDeliveries.map(d => {

              const progress =
                d.delivery_quantity > 0
                  ? (
                      Number(
                        d.delivered_quantity || 0
                      ) /
                      Number(
                        d.delivery_quantity
                      )
                    ) * 100
                  : 0;

              const remaining =
                Number(
                  d.delivery_quantity
                ) -
                Number(
                  d.delivered_quantity || 0
                );

              return (

                <tr key={d.id}>

                  <td>
                    {d.project_title}
                  </td>

                  <td>
                    {d.customer_name}
                  </td>

                  <td>
                    {d.delivery_quantity}
                  </td>

                  <td>
                    {d.delivered_quantity || 0}
                  </td>

                  <td>
                    {remaining}
                  </td>

                  {/* ================= PROGRESS ================= */}

                  {/* ================= WEEK ================= */}

<td>
  {d.week_label || "-"}
</td>

{/* ================= PROGRESS ================= */}

<td>

  <div className="week-progress-wrapper">

    <div
      className="week-progress-fill"
      style={{
        width: `${progress}%`
      }}
    />

  </div>

  <small>
    {Math.round(progress)}%
  </small>

</td>

                  {/* ================= PRIORITY ================= */}

                  <td>

                    <span
                      style={{
                        padding:"5px 12px",
                        borderRadius:"20px",
                        color:"#fff",
                        fontWeight:"600",
                        fontSize:"12px",

                        background:
                          d.priority === "HIGH"
                            ? "#ef4444"
                            : d.priority === "MEDIUM"
                            ? "#eab308"
                            : "#22c55e"
                      }}
                    >
                      {d.priority || "MEDIUM"}
                    </span>

                  </td>

                  {/* ================= STATUS ================= */}

                  <td>

                    {d.status ===
                      "DELIVERED" && (

                      <span
                        className="week-completed-badge"
                      >
                        Delivered
                      </span>
                    )}

                    {d.status ===
                      "PARTIAL_DELIVERED" && (

                      <span
                        className="week-partial-badge"
                      >
                        Partial
                      </span>
                    )}

                    {d.status ===
                      "PENDING" && (

                      <span
                        className="week-pending-badge"
                      >
                        Pending
                      </span>
                    )}

                  </td>

                  {/* ================= LAST UPDATE ================= */}

                 <td>{formatDate(d.latest_update)}</td>

                  {/* ================= REMARK ================= */}

                  <td>

                    {d.latest_remark || "-"}

                  </td>

                  {/* ================= ACTION ================= */}

                  <td>

                    <button
                      className="week-view-btn"
                      onClick={() =>
                        openHistory(d)
                      }
                    >
                      View History
                    </button>

                  </td>

                </tr>
              );
            })}

            {/* ================= NO DATA ================= */}

            {showData &&
             filteredDeliveries.length === 0 && (

              <tr>

                <td
                  colSpan="11"
                  style={{
                    textAlign:"center",
                    padding:"20px"
                  }}
                >
                  No deliveries found
                </td>

              </tr>
            )}

          </tbody>

        </table>

      </div>

      {/* ================= HISTORY MODAL ================= */}

      {historyModal && (

        <div className="week-modal-overlay">

          <div
            className="week-modal-content"
            style={{
              width:"700px"
            }}
          >

            <h3>
              Production History
            </h3>

            <table className="week-delivery-table">

              <thead>

                <tr>

                  <th>Week</th>

                  <th>Date</th>

                  <th>Qty</th>

                  <th>Remarks</th>

                </tr>

              </thead>

              <tbody>

                {history.length > 0 ? (

                  history.map(h => (

                    <tr key={h.id}>

                      <td>
                        {h.week_label}
                      </td>

                     <td>{formatDate(h.update_date)}</td>

                      <td>
                        {h.completed_qty}
                      </td>

                      <td>
                        {h.remarks}
                      </td>

                    </tr>
                  ))
                ) : (

                  <tr>

                    <td
                      colSpan="4"
                      style={{
                        textAlign:"center"
                      }}
                    >
                      No updates found
                    </td>

                  </tr>
                )}

              </tbody>

            </table>

            <div
              className="week-modal-buttons"
            >

              <button
                className="week-cancel-btn"
                onClick={() =>
                  setHistoryModal(false)
                }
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