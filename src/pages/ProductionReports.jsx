// src/pages/ProductionReports.jsx
import { useEffect, useState, useCallback } from "react";
import API, { getProjectBOM } from "../api/api"; // fetch BOM items
import { FaBoxes, FaArrowLeft } from "react-icons/fa"; // icons for View BOM / Close modal
import "../styles/Users.css";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function ProductionReports() {
  const [projects, setProjects] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [search] = useState("");
  const [showDeliveryForm, setShowDeliveryForm] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState(null);
  const [users, setUsers] = useState([]);
  const [showDeliveries, setShowDeliveries] = useState(false);
  const [invoiceFile, setInvoiceFile] = useState(null);

  const [form, setForm] = useState({
    invoice_no: "",
    invoice_date: "",
    description: "",
    delivered_quantity: ""
  });

  // View BOM Modal state
  const [viewBomModalOpen, setViewBomModalOpen] = useState(false);
  const [selectedBomProject, setSelectedBomProject] = useState(null);
  const [selectedBomItems, setSelectedBomItems] = useState([]);
  const [, setProjectBomMap] = useState({}); // project_id => total BOM value
  const [projectBomItemsMap, setProjectBomItemsMap] = useState({});

  const [showRescheduleModal, setShowRescheduleModal] = useState(false);

const [rescheduleForm, setRescheduleForm] = useState({
  remaining_quantity: "",
  new_delivery_month: ""
});
  const calculateDeliveredValue = (bomItems, qty) => {
  return bomItems.reduce((sum, item) => {
    return sum + (
      Number(item.per_unit_qty || 0) *
      Number(item.item_price || 0) *
      qty
    );
  }, 0);
};

  const fetchUsers = async () => {
    try {
      const res = await API.get("/users/all");
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleMonthChange = (e) => {
    setSelectedMonth(e.target.value);
    setShowDeliveries(false);
  };

  const handleShow = () => {
    setShowDeliveries(true);
  };
  // ---------------- FETCH PROJECT BOM ----------------
 useEffect(() => {
  const fetchAllBOM = async () => {
    const map = {};
    const itemsMap = {};

    await Promise.all(
      projects.map(async p => {
        try {
          const res = await API.get(`/project-bom/${p.id}`);
          const items = (res.data.data || []).filter(i => i.is_selected === 1);

          itemsMap[p.id] = items;

          const total = items.reduce((sum, i) => {
            return sum +
              Number(i.per_unit_qty || 0) *
              Number(i.quantity || 0) *
              Number(i.item_price || 0);
          }, 0);

          map[p.id] = total;

        } catch {
          map[p.id] = 0;
          itemsMap[p.id] = [];
        }
      })
    );

    setProjectBomMap(map);
    setProjectBomItemsMap(itemsMap); // 🔥 IMPORTANT
  };

  if (projects.length > 0) fetchAllBOM();
}, [projects]);


const fetchAllDeliveries = useCallback(async (projectsList) => {
  try {
    const resList = await Promise.all(
      projectsList.map(p => API.get(`/project-deliveries/${p.id}`))
    );

    let allDeliveries = resList.flatMap((res, i) => {
      const p = projectsList[i];
      if (!res.data || !res.data.data) return [];

      const salesperson = users.find(
        u => Number(u.id) === Number(p.salesperson_id)
      );

      return res.data.data.map(d => ({
        ...d,
        project_id: p.id,
        project_title: p.project_title,
        customer_name: p.customer_name || "-",
        salesperson_name: salesperson?.username || salesperson?.name || "-",
        delivery_quantity: Number(d.delivery_quantity || 0),
        delivered_quantity: Number(d.delivered_quantity || 0),
        delivery_value: Number(d.delivery_value || 0),
        status: d.status || "PENDING",
        boms: d.boms || [],
        is_completed: d.is_completed || 0
      }));
    });

// Table delivered value logic
allDeliveries = allDeliveries.map(d => {
  let finalDeliveredQty = d.delivered_quantity;

  // Parent adjustment
  if (!d.rescheduled_from) {
    const rescheduledQty = allDeliveries
      .filter(cd => cd.rescheduled_from === d.id)
      .reduce((sum, r) => sum + Number(r.delivered_quantity || 0), 0);

    finalDeliveredQty -= rescheduledQty;
  }
const alreadyRescheduled =
  allDeliveries.some(
    rd => rd.rescheduled_from === d.id
  );
  const totalRescheduledQty =
  allDeliveries
    .filter(
      rd => rd.rescheduled_from === d.id
    )
    .reduce(
      (sum, r) =>
        sum + Number(r.delivery_quantity || 0),
      0
    );

const pendingRescheduleQty =
  (
    Number(d.delivery_quantity || 0)
    - Number(d.delivered_quantity || 0)
    - totalRescheduledQty
  );
  // Get BOM items
  const bomItems = projectBomItemsMap[d.project_id] || [];

  // 🔥 REAL CALCULATION
 const deliveredValue = calculateDeliveredValue(bomItems, finalDeliveredQty);

  return {
  ...d,
  delivered_quantity_adjusted: finalDeliveredQty,
  delivered_value: deliveredValue,
  already_rescheduled: alreadyRescheduled,
  pending_reschedule_qty:
  pendingRescheduleQty,
};
});
    setDeliveries(allDeliveries);
  } catch (err) {
    console.error(err);
  }
}, [users, projectBomItemsMap]);

  const fetchProjects = useCallback(async () => {
    try {
      const res = await API.get("/projects");
      setProjects(res.data.data || res.data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
    fetchProjects();
    setSelectedMonth(new Date().toISOString().slice(0, 7));
  }, [fetchProjects]);

useEffect(() => {
  if (
    users.length > 0 &&
    projects.length > 0 &&
    Object.keys(projectBomItemsMap).length > 0 // ✅ ADD THIS
  ) {
    fetchAllDeliveries(projects);
  }
}, [users, projects, projectBomItemsMap, fetchAllDeliveries]);

  // ---------- Open Delivery Form for marking completed ----------
const openDeliveryForm = (delivery) => {
  // Ensure all fields exist and are numbers
  const safeDelivery = {
    ...delivery,
    delivery_quantity: Number(delivery.delivery_quantity || 0),
    delivered_quantity: Number(delivery.delivered_quantity || 0),
    delivery_value: Number(delivery.delivery_value || 0),
    delivered_value: Number(delivery.delivered_value || 0),
    status: delivery.status || "PENDING",
    is_completed: delivery.is_completed || 0
  };

  setSelectedDelivery(safeDelivery);
  setInvoiceFile(null);

  // Default form values
  setForm({
    invoice_no: safeDelivery.invoice_no || "",
    invoice_date: safeDelivery.invoice_date ? safeDelivery.invoice_date.split("T")[0] : "",
    description: safeDelivery.description || "",
    delivered_quantity: safeDelivery.delivery_quantity - safeDelivery.delivered_quantity
  });

  setShowDeliveryForm(true);
};
const formatDate = (date) => {
  if (!date) return "";
  const d = new Date(date);
  return d.toLocaleDateString("en-CA"); // YYYY-MM-DD format
};
// ---------- View Delivery / Invoice History ----------
const viewDelivery = (delivery) => {
  const relatedDeliveries = deliveries.filter(
    d => d.id === delivery.id || d.rescheduled_from === delivery.id || d.id === delivery.rescheduled_from
  );

  const invoiceDetails = relatedDeliveries
    .filter(d => d.invoice_no)
    .map(d => {
      let deliveredQty = Number(d.delivered_quantity || 0);

      // Subtract children only for parent
      if (!d.rescheduled_from) {
        const rescheduledDelivered = relatedDeliveries
          .filter(cd => cd.rescheduled_from === d.id)
          .reduce((sum, r) => sum + Number(r.delivered_quantity || 0), 0);
        deliveredQty -= rescheduledDelivered;
      }

    const bomItems = projectBomItemsMap[d.project_id] || [];

const deliveredValue = calculateDeliveredValue(bomItems, deliveredQty);

      return {
        invoice_no: d.invoice_no,
        invoice_date: formatDate(d.invoice_date),
        qty: deliveredQty,
        value: deliveredValue
      };
    });

  // ✅ Total delivered value = sum of all related rows
  const totalDeliveredValue = invoiceDetails.reduce((sum, inv) => sum + inv.value, 0);

  setSelectedDelivery(delivery);
  setForm(prev => ({
    ...prev,
    invoiceDetails,
    totalDeliveredValue
  }));

  setShowDeliveryForm(true);
};

const submitDelivery = async () => {
  if (!selectedDelivery) return;

  try {
    const deliveredQty = Number(form.delivered_quantity);

    // ================= UNIT PRICE CALC =================
    const unitPrice =
      selectedDelivery.delivery_quantity > 0
        ? selectedDelivery.delivery_value / selectedDelivery.delivery_quantity
        : 0;

    // ================= FORM DATA (FOR FILE UPLOAD) =================
    const data = new FormData();

    data.append("invoice_no", form.invoice_no);
    data.append("invoice_date", form.invoice_date);
    data.append("description", form.description);
    data.append("delivered_quantity", deliveredQty);

    // 🔥 NEW: FILE SUPPORT
    if (invoiceFile) {
      data.append("invoice_file", invoiceFile);
    }

    // ================= API CALL =================
    await API.put(
      `/project-deliveries/complete/${selectedDelivery.id}`,
      data,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    // ================= SEND EMAIL =================
    await API.post(
      `/project-deliveries/send-invoice-mail/${selectedDelivery.id}`
    );

    // ================= LOCAL STATE UPDATE =================
    setDeliveries((prev) =>
      prev.map((d) => {
        if (d.id !== selectedDelivery.id) return d;

        const newDeliveredQty = deliveredQty;
        const newDeliveredValue = newDeliveredQty * unitPrice;

        let newStatus = "PENDING";

        if (newDeliveredQty >= d.delivery_quantity) {
          newStatus = "DELIVERED";
        } else if (newDeliveredQty > 0) {
          newStatus = "PARTIAL_DELIVERED";
        }

        return {
          ...d,
          delivered_quantity: newDeliveredQty,
          delivered_value: newDeliveredValue,
          is_completed: newDeliveredQty >= d.delivery_quantity ? 1 : 0,
          status: newStatus,
        };
      })
    );

    // ================= RESET UI =================
    setShowDeliveryForm(false);
    setInvoiceFile(null);

    // ================= REFRESH DATA =================
    await fetchAllDeliveries(projects);

    toast.success("Delivery updated & invoice sent!");

  } catch (err) {
    console.error("Submit Delivery Error:", err);
    toast.error(
      err.response?.data?.message || "Error submitting delivery"
    );
  }
};

  const filteredDeliveries = deliveries.filter(d => {
    const monthStr = d.delivery_month?.slice(0, 7);
    const monthMatch = selectedMonth ? monthStr === selectedMonth : true;

    const searchValue = search.trim().toLowerCase();
    const searchMatch =
      searchValue === "" ||
      (d.project_title || "").toLowerCase().includes(searchValue) ||
      (d.customer_name || "").toLowerCase().includes(searchValue) ||
      (d.delivery_value || "").toString().includes(searchValue) ||
      (d.status || "").toLowerCase().includes(searchValue);

    return monthMatch && searchMatch;
  });

  const groupedByMonth = filteredDeliveries.reduce((acc, d) => {
    const month = new Date(d.delivery_month)
      .toLocaleString("default", { month: "long", year: "numeric" });
    if (!acc[month]) acc[month] = [];
    acc[month].push(d);
    return acc;
  }, {});

  const monthOrder = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const sortedMonths = Object.keys(groupedByMonth).sort((a,b) => {
    const [monthA, yearA] = a.split(" ");
    const [monthB, yearB] = b.split(" ");
    if (yearA !== yearB) return Number(yearA) - Number(yearB);
    return monthOrder.indexOf(monthA) - monthOrder.indexOf(monthB);
  });
const openRescheduleModal = (delivery) => {

  const remainingQty =
  Number(delivery.pending_reschedule_qty || 0);

  setSelectedDelivery(delivery);

  setRescheduleForm({
    remaining_quantity: remainingQty,
    new_delivery_month: ""
  });

  setShowRescheduleModal(true);
};
const submitReschedule = async () => {

  try {

 await API.post(
  `/project-deliveries/reschedule-by-production/${selectedDelivery.id}`,
  {
    ...rescheduleForm,
    new_delivery_month:
      rescheduleForm.new_delivery_month + "-01"
  }
);

    toast.success("Delivery rescheduled");

    setShowRescheduleModal(false);

    fetchAllDeliveries(projects);

  } catch (err) {

    console.error(err);

    toast.error(
      err.response?.data?.message ||
      "Reschedule failed"
    );
  }
};
  // ----------- View BOM Modal ----------
const openViewBOM = async (delivery) => {
  setSelectedBomProject(delivery);

  try {
    const items = await getProjectBOM(delivery.project_id); // ✅ correct id

    setSelectedBomItems(
  items.filter(item => Number(item.is_selected) === 1)
);
  } catch (err) {
    console.error("BOM fetch error:", err);
    setSelectedBomItems([]);
  }

  setViewBomModalOpen(true);
};


  return (
    <div className="users-container">
      <h2>Production Planning</h2>

      {/* Month & Search Filter */}
      <div style={{ marginBottom: "20px", display: "flex", gap: "10px", alignItems: "center" }}>
        <input
          type="month"
          value={selectedMonth}
          onChange={handleMonthChange}
          className="search-input"
        />
        <button className="btn-show" onClick={handleShow}>Show</button>
      </div>

      {/* Month-wise tables */}
      {showDeliveries ? (
        sortedMonths.length === 0 ? (
          <p>No deliveries found</p>
        ) : (
          sortedMonths.map(month => (
            <div key={month} style={{ marginBottom: "40px" }}>
              <h3>{month}</h3>
              <table className="delivery-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Customer</th>
                    <th>Salesperson</th>
                    <th>Quantity</th>
                    <th>Delivered Qty</th>
                    <th>Total Value</th>
                    <th>BOM</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {groupedByMonth[month].map(d => (
                    <tr key={d.id} className={d.is_completed === 1 ? "row-completed" : "row-pending"}>
                      <td>{d.project_title}</td>
                      <td>{d.customer_name}</td>
                      <td>{d.salesperson_name}</td>
                      <td>{d.delivery_quantity}</td>
                      <td>{d.delivered_quantity_adjusted}</td>
<td>
  {Number(d.delivered_value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR"
  })}
</td>
                      <td>
                        <button className="btn-view" onClick={() => openViewBOM(d)}>
                          <FaBoxes /> View BOM
                        </button>
                      </td>
                      <td>
                        {d.status === "DELIVERED" && <span className="completed-badge">Delivered</span>}
                        {d.status === "PARTIAL_DELIVERED" && <span className="partial-badge">Partial</span>}
                        {d.status === "PENDING" && <span className="pending-badge">Pending</span>}
                      </td>
                      <td>
  <span
    style={{
      padding: "4px 10px",
      borderRadius: "20px",
      fontWeight: "600",
      fontSize: "12px",
      color: "#fff",

      background:
        d.priority === "HIGH"
          ? "#ef4444"   // red
          : d.priority === "MEDIUM"
          ? "#eab308"   // yellow
          : "#22c55e"   // green
    }}
  >
    {d.priority || "MEDIUM"}
  </span>
</td>
                      <td>
                       <div style={{
  display: "flex",
  gap: "6px",
  flexWrap: "wrap"
}}>

  {d.is_completed !== 1 && (
    <button
      className="btn-view"
      onClick={() => openDeliveryForm(d)}
    >
      Mark Delivered
    </button>
  )}

{d.status === "PARTIAL_DELIVERED"
 && d.pending_reschedule_qty > 0 && (
    <button
      className="btn-view"
      onClick={() => openRescheduleModal(d)}
    >
      Reschedule
    </button>
  )}

  {d.is_completed === 1 && (
    <button
      className="view-btn"
      onClick={() => viewDelivery(d)}
    >
      View
    </button>
  )}

</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))
        )
      ) : null}

      {/* Delivery Modal */}
      {showDeliveryForm && selectedDelivery && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Delivery Details - {selectedDelivery.project_title}</h3>
            <div className="modal-header-actions">
            <button className="modal-backarrow-btn" onClick={() => setShowDeliveryForm(false)}>
  <FaArrowLeft />
</button>
</div>
            {selectedDelivery.is_completed !== 1 ? (
              <>
                <input
                  type="text"
                  placeholder="Invoice No"
                  value={form.invoice_no}
                  onChange={(e)=>setForm({...form, invoice_no:e.target.value})}
                />
                <input
                  type="date"
                  value={formatDate(form.invoice_date)}
                  onChange={(e)=>setForm({...form, invoice_date:e.target.value})}
                />
                <input
  type="file"
  accept=".pdf,.png,.jpg,.jpeg"
  onChange={(e) => setInvoiceFile(e.target.files[0])}
/>
{invoiceFile && (
  <p style={{ fontSize: "12px", color: "green" }}>
    Selected file: {invoiceFile.name}
  </p>
)}
              </>
            ) : (
              <div>
                <strong>Invoice History:</strong>
                {form.invoiceDetails && form.invoiceDetails.length > 0 ? (
  <table style={{ marginTop:"8px", width:"100%" }}>
    <thead>
      <tr>
        <th>Invoice</th>
        <th>Date</th>
        <th>Qty</th>
        <th>Value</th>
      </tr>
    </thead>
    <tbody>
  {form.invoiceDetails.map((inv, idx) => (
    <tr key={idx}>
      <td>{inv.invoice_no}</td>
      <td>{inv.invoice_date}</td>
      <td>{inv.qty}</td>
      <td>{inv.value.toLocaleString("en-IN", { style: "currency", currency: "INR" })}</td>
    </tr>
  ))}
  <tr style={{ fontWeight: "bold" }}>
    <td colSpan="3" style={{ textAlign: "right" }}>Total Delivered Value:</td>
    <td>{form.totalDeliveredValue.toLocaleString("en-IN", { style: "currency", currency: "INR" })}</td>
  </tr>
</tbody>
  </table>
) : <p>No invoices yet</p>}
              </div>
            )}

            <textarea
              placeholder="Description"
              value={form.description}
              onChange={(e)=>setForm({...form,description:e.target.value})}
              readOnly={selectedDelivery.is_completed === 1}
            />

            <input
              type="number"
              value={selectedDelivery.delivery_quantity}
              readOnly
            />

            <input
              type="number"
              value={form.delivered_quantity}
              max={selectedDelivery.delivery_quantity}
              onChange={(e)=>setForm({...form, delivered_quantity:e.target.value})}
              readOnly={selectedDelivery.is_completed === 1}
            />

            <div className="modal-buttons" style={{ marginTop:"10px" }}>
              <button onClick={() => setShowDeliveryForm(false)} className="cancel-btn">Close</button>
              {selectedDelivery.is_completed !== 1 && <button onClick={submitDelivery} className="save-btn">Submit</button>}
            </div>
          </div>
        </div>
      )}

      {/* View BOM Modal */}
      {viewBomModalOpen && selectedBomProject && (
        <div className="modal-overlay" onClick={e => e.target.classList.contains("modal-overlay") && setViewBomModalOpen(false)}>
          <div className="modal-content large-modal">
            <div className="modal-header-actions">
            <button className="modal-backarrow-btn" onClick={() => setViewBomModalOpen(false)}>
  <FaArrowLeft />
</button>
</div>
            <h3>BOM - {selectedBomProject.project_title}</h3>

            <table className="bom-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Per Unit Qty</th>
                  <th>Quantity</th>
                  <th>Item Price</th>
                  <th>Total Price</th>
                </tr>
              </thead>
              <tbody>
                {selectedBomItems.length > 0 ? selectedBomItems.map(item => {
                  const totalPrice = (item.quantity * item.item_price).toFixed(2);
                  return (
                    <tr key={item.id}>
                      <td>{item.item_name}</td>
                      <td>{item.per_unit_qty}</td>
                      <td>{item.quantity}</td>
                      <td>{item.item_price}</td>
                      <td>{totalPrice}</td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan="5" style={{ textAlign: "center" }}>No selected BOM items</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* RESCHEDULE MODAL */}

{showRescheduleModal && selectedDelivery && (

  <div className="modal-overlay">

    <div className="modal-content">

      <h3>
        Reschedule Delivery
      </h3>

      <div className="modal-header-actions">

        <button
          className="modal-backarrow-btn"
          onClick={() =>
            setShowRescheduleModal(false)
          }
        >
          <FaArrowLeft />
        </button>

      </div>

      <label>
        Remaining Quantity
      </label>

      <input
  type="number"
  value={rescheduleForm.remaining_quantity}
  max={
    Number(selectedDelivery.delivery_quantity || 0) -
    Number(selectedDelivery.delivered_quantity || 0)
  }
  onChange={(e) =>
    setRescheduleForm({
      ...rescheduleForm,
      remaining_quantity: e.target.value
    })
  }
/>

      <label>
        New Delivery Month
      </label>

      <input
        type="month"
        value={rescheduleForm.new_delivery_month}
        onChange={(e) =>
          setRescheduleForm({
            ...rescheduleForm,
            new_delivery_month: e.target.value
          })
        }
      />

      <div
        className="modal-buttons"
        style={{ marginTop: "15px" }}
      >

        <button
          className="cancel-btn"
          onClick={() =>
            setShowRescheduleModal(false)
          }
        >
          Cancel
        </button>

        <button
          className="save-btn"
          onClick={submitReschedule}
        >
          Reschedule
        </button>

      </div>

    </div>

  </div>

)}
 <ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
}