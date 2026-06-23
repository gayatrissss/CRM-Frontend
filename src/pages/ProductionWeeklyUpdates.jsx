import { useEffect, useState } from "react";
import API from "../api/api";
import "../styles/Users.css";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "../styles/ProductionWeeklyUpdates.css";

export default function ProductionWeeklyUpdates() {

const [deliveries, setDeliveries] = useState([]);

const [selectedMonth, setSelectedMonth] =
  useState(
    new Date()
      .toISOString()
      .slice(0, 7)
  );

const [showData, setShowData] =
  useState(false);

  const [selectedDelivery, setSelectedDelivery] =
    useState(null);

  const [showModal, setShowModal] =
    useState(false);

  const [historyModal, setHistoryModal] =
    useState(false);

  const [history, setHistory] =
    useState([]);

  const [form, setForm] = useState({
    completed_qty: "",
    remarks: "",
    week_label: "",
    update_date: ""
  });
const formatDate = (dateString) => {

  if (!dateString) return "-";

  return new Date(dateString)
    .toLocaleDateString(
      "en-CA",
      {
        timeZone: "Asia/Kolkata"
      }
    );
};
  // =====================================
  // FETCH DELIVERIES
  // =====================================
  const fetchDeliveries = async () => {

    try {

      const res = await API.get(
        "/projects"
      );

      const projects =
        res.data.data || res.data;

      let allDeliveries = [];

      for (const p of projects) {

        const deliveryRes =
          await API.get(
            `/project-deliveries/${p.id}`
          );

        const rows =
          deliveryRes.data.data || [];

        const mapped = rows.map(d => ({
          ...d,
          project_title:
            p.project_title,
          customer_name:
            p.customer_name
        }));

        allDeliveries.push(...mapped);
      }

      setDeliveries(allDeliveries);

    } catch (err) {

      console.error(err);

      toast.error(
        "Failed to load deliveries"
      );
    }
  };

  useEffect(() => {
    fetchDeliveries();
    setSelectedMonth(
  new Date()
    .toISOString()
    .slice(0, 7)
);
  }, []);

  // =====================================
  // OPEN UPDATE MODAL
  // =====================================
  const openUpdateModal = (delivery) => {

    setSelectedDelivery(delivery);

    setForm({
      completed_qty: "",
      remarks: "",
      week_label: "",
     update_date:
  new Date()
    .toLocaleDateString(
      "en-CA",
      {
        timeZone: "Asia/Kolkata"
      }
    )
    });

    setShowModal(true);
  };

  // =====================================
  // SUBMIT UPDATE
  // =====================================
  const submitUpdate = async () => {

    try {

      await API.post(
        `/production-updates/${selectedDelivery.id}`,
        {
          ...form,
          completed_qty:
            Number(form.completed_qty)
        }
      );

      toast.success(
        "Weekly update added"
      );

      setShowModal(false);

      fetchDeliveries();

    } catch (err) {

      console.error(err);

      toast.error(
        err.response?.data?.message ||
        "Error adding update"
      );
    }
  };

  // =====================================
  // VIEW HISTORY
  // =====================================
  const openHistory = async (delivery) => {

    try {

      const res = await API.get(
        `/production-updates/${delivery.id}`
      );

      setHistory(
        res.data.data || []
      );

      setSelectedDelivery(delivery);

      setHistoryModal(true);

    } catch (err) {

      console.error(err);

      toast.error(
        "Failed to load history"
      );
    }
  };
const filteredDeliveries =
  deliveries.filter(d => {

    const month =
      d.delivery_month?.slice(0, 7);

    return selectedMonth
      ? month === selectedMonth
      : true;
  });

  return (
    <div className="week-users-container">

      <h2>
        Production Weekly Updates
      </h2>
        <div
  style={{
    display: "flex",
    gap: "10px",
    marginBottom: "20px",
    alignItems: "center"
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

  <button
    className="week-btn-view"
    onClick={() =>
      setShowData(true)
    }
  >
    Show
  </button>

</div>
      {/* ================= TABLE ================= */}

      <div className="week-table-wrapper">
  <table className="week-delivery-table">

        <thead>
          <tr>
            <th>Project</th>
            <th>Customer</th>
            <th>Planned Qty</th>
            <th>Completed Qty</th>
            <th>Progress</th>
            <th>Priority</th>
            <th>Status</th>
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
                <td>

  <span
    style={{
      padding: "5px 12px",
      borderRadius: "20px",
      color: "#fff",
      fontWeight: "600",
      fontSize: "12px",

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

                  {d.status === "DELIVERED" && (
                    <span
                      className="week-completed-badge"
                    >
                      Delivered
                    </span>
                  )}

                  {d.status === "PARTIAL_DELIVERED" && (
                    <span
                      className="week-partial-badge"
                    >
                      Partial
                    </span>
                  )}

                  {d.status === "PENDING" && (
                    <span
                      className="week-pending-badge"
                    >
                      Pending
                    </span>
                  )}

                </td>

                {/* ================= ACTION ================= */}

                <td
                  style={{
                    display: "flex",
                    gap: "8px"
                  }}
                >

                  {d.is_completed !== 1 && (
                    <button
                      className="week-btn-view"
                      onClick={() =>
                        openUpdateModal(d)
                      }
                    >
                      Weekly Update
                    </button>
                  )}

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
          }
          )}
          {showData &&
 filteredDeliveries.length === 0 && (

  <tr>
    <td
      colSpan="8"
      style={{
        textAlign: "center",
        padding: "20px"
      }}
    >
      No deliveries found
    </td>
  </tr>
)}

        </tbody>

      </table>
</div>

      {/* ================= UPDATE MODAL ================= */}

      {showModal && selectedDelivery && (

        <div className="week-modal-overlay">

          <div className="week-modal-content">

            <h3>
              Weekly Update
            </h3>

            <p>
              <strong>
                Project:
              </strong>{" "}
              {selectedDelivery.project_title}
            </p>

            <p>
              <strong>
                Remaining Qty:
              </strong>{" "}
              {
                Number(
                  selectedDelivery.delivery_quantity
                ) -
                Number(
                  selectedDelivery.delivered_quantity || 0
                )
              }
            </p>

            <select
  value={form.week_label}
  onChange={(e) =>
    setForm({
      ...form,
      week_label: e.target.value
    })
  }
>

  <option value="">
    Select Week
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

            <input
              type="date"
              value={form.update_date}
              onChange={(e)=>
                setForm({
                  ...form,
                  update_date:
                    e.target.value
                })
              }
            />

            <input
              type="number"
              placeholder="Completed Qty"
              value={form.completed_qty}
              onChange={(e)=>
                setForm({
                  ...form,
                  completed_qty:
                    e.target.value
                })
              }
            />

            <textarea
              placeholder="Remarks"
              value={form.remarks}
              onChange={(e)=>
                setForm({
                  ...form,
                  remarks:
                    e.target.value
                })
              }
            />

            <div
              className="week-modal-buttons"
            >

              <button
                className="week-cancel-btn"
                onClick={() =>
                  setShowModal(false)
                }
              >
                Cancel
              </button>

              <button
                className="week-save-btn"
                onClick={submitUpdate}
              >
                Submit
              </button>

            </div>

          </div>

        </div>
      )}

      {/* ================= HISTORY MODAL ================= */}

      {historyModal && (

        <div className="week-modal-overlay">

          <div
            className="week-modal-content"
            style={{
              width: "700px"
            }}
          >

            <h3>
              Production History
            </h3>

            <table
              className="week-delivery-table"
            >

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
                        textAlign:
                          "center"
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

      <ToastContainer
        position="top-right"
        autoClose={3000}
      />

    </div>
  );
}