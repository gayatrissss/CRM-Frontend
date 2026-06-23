import { useEffect, useState } from "react";
import API, { getProjectBOM } from "../api/api";
import { FaArrowLeft, FaEye } from "react-icons/fa"; // ✅ added FaEye
import "../styles/Reports.css";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function CustomerProductReport() {
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState("ALL");
  const [data, setData] = useState([]);

  // BOM Modal state
  const [viewBomModalOpen, setViewBomModalOpen] = useState(false);
  const [selectedBomProject, setSelectedBomProject] = useState(null);
  const [selectedBomItems, setSelectedBomItems] = useState([]);

  const fetchCustomers = async () => {
    try {
      const res = await API.get("/customers");
      setCustomers(res.data.data || res.data);
    } catch (err) {
      console.error(err);
      toast.error("Error fetching customers");
    }
  };

  const fetchReport = async () => {
    try {
      const res = await API.get(
        `/reports/customer-product?customer_id=${selectedCustomer}`
      );
      setData(res.data || []);
    } catch (err) {
      console.error(err);
      toast.error("Error fetching report");
    }
  };

  const openViewBOM = async (row) => {
    setSelectedBomProject(row);
    try {
      const items = await getProjectBOM(row.project_id);
      const productBOM = (items || []).filter(
        (i) => Number(i.is_selected) === 1 && i.product_id === row.product_id
      );
      setSelectedBomItems(productBOM);
    } catch (err) {
      console.error("BOM fetch error:", err);
      setSelectedBomItems([]);
      toast.error("Error fetching BOM");
    }
    setViewBomModalOpen(true);
  };

  useEffect(() => {
    fetchCustomers();
  }, []);
  const formatINR = (num) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(num || 0);
};
const grandTotal = selectedBomItems.reduce(
  (sum, item) => sum + item.per_unit_qty * item.quantity * item.item_price,
  0
);
  return (
    <div className="users-container">
      <h2>Customer Product Delivery Report</h2>

      {/* FILTER */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
        <select
          value={selectedCustomer}
          onChange={(e) => setSelectedCustomer(e.target.value)}
          className="search-input"
        >
          <option value="ALL">All Customers</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.customer_name}
            </option>
          ))}
        </select>
        <button onClick={fetchReport}>Show</button>
      </div>

      {/* TABLE */}
      {data.length === 0 ? (
        <p>No data found</p>
      ) : (
        <table className="delivery-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Project</th>
              <th>Product</th>
              <th>Order Qty</th>
              <th>Delivered Qty</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row, idx) => (
              <tr key={idx}>
                <td>{row.customer_name}</td>
                <td>{row.project_title}</td>
                <td style={{ display: "flex", alignItems: "center", gap: "8px" }}>
  {row.product_name} 
  <FaEye
    style={{ cursor: "pointer", color: "#1e90ff" }}
    onClick={() => openViewBOM(row)}
    title="View BOM"
  />
</td>
                <td>{row.order_quantity}</td>
                <td>{Number(row.total_delivered_qty).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* BOM MODAL */}
      {viewBomModalOpen && selectedBomProject && (
        <div
          className="modal-overlay"
          onClick={(e) =>
            e.target.classList.contains("modal-overlay") &&
            setViewBomModalOpen(false)
          }
        >
          <div className="modal-content large-modal">
            <div className="modal-header-actions">
              <button
                className="modal-backarrow-btn"
                onClick={() => setViewBomModalOpen(false)}
              >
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
                {selectedBomItems.length > 0 ? (
                  
                  selectedBomItems.map((item) => (
                    
                    <tr key={item.id}>
                      <td>{item.item_name}</td>
                      <td>{item.per_unit_qty}</td>
                      <td>{item.quantity}</td>
                      <td>{formatINR(item.item_price)}</td>
                      <td>{formatINR(item.per_unit_qty * item.quantity * item.item_price)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" style={{ textAlign: "center" }}>
                      No selected BOM items
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <div
  style={{
    marginTop: "20px",
    padding: "10px",
    borderTop: "2px solid #ddd",
    background: "#f8f9fc",
    borderRadius: "8px",
    textAlign: "right",
    fontWeight: "bold",
    fontSize: "16px"
  }}
>
  Grand Total: {formatINR(grandTotal)}
</div>
          </div>
        </div>
      )}
      <ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
}