// src/pages/ProductionProjects.jsx
import { useEffect, useState,useCallback } from "react";
import API from "../api/api";
import * as XLSX from "xlsx";
import { getProjectBOM } from "../api/api";
//import "../styles/SalesProjects.css"; // Table & buttons styling
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
FaSearch,
FaEye,
FaBoxes,
FaSave,
FaArrowLeft,
FaIndustry,
FaBell,
FaTruck,
FaFileAlt
} from "react-icons/fa";

export default function ProductionProjects({ globalSearch = "" }) {
  const [projects, setProjects] = useState([]);
  const [products, setProducts] = useState([]);
   const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [viewModalOpen, setViewModalOpen] = useState(false);
const [viewProject, setViewProject] = useState(null);
const [activeTab, ] = useState("projects");

  // BOM & Delivery modals
  const [bomModalOpen, setBomModalOpen] = useState(false);
  const [selectedProjectForBOM, setSelectedProjectForBOM] = useState(null);
  const [viewBomItems, setViewBomItems] = useState([]);
const [bomItems, setBomItems] = useState([]);
const [projectTotalQty, setProjectTotalQty] = useState(0);
const [followUpModalOpen, setFollowUpModalOpen] = useState(false);
const [followUps, setFollowUps] = useState([]);
const [iofModalOpen, setIofModalOpen] = useState(false);

const [deliveryModalOpen, setDeliveryModalOpen] = useState(false);
 const [deliveries, setDeliveries] = useState([{ delivery_month: "", delivery_quantity: "", delivery_value: "" }]);

const [selectedProjectForIOF, setSelectedProjectForIOF] = useState(null);
const [selectedProjectForDelivery, setSelectedProjectForDelivery] = useState(null);
const [iofForm, setIofForm] = useState({});
  // BOM SEARCH
const [bomSearch, setBomSearch] = useState("");
const [selectedProjectForFollowUp, setSelectedProjectForFollowUp] = useState(null);
const [maximizedModal, setMaximizedModal] = useState("");
const [historyModalOpen, setHistoryModalOpen] = useState(false);
const [deliveryHistory, setDeliveryHistory] = useState([]);
const [, setSelectedHistoryDelivery] = useState(null);
  // ---------------- Fetch Data -----------------
 const fetchData = useCallback(async () => {
    try {
      const [projRes, custRes, prodRes] = await Promise.all([
        API.get("/projects"),
        API.get("/customers"),
        API.get("/products/with-bom"),
      ]);

      setProjects(projRes.data);
      setCustomers(custRes.data);
      setProducts(prodRes.data.data);
      
    } catch (err) {
      console.error("Error fetching data:", err);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ---------------- Sync Global Search -----------------
  useEffect(() => {
    if (globalSearch) setSearch(globalSearch);
  }, [globalSearch]);

  
const openViewModal = async (project) => {
  setViewProject(project);
  setViewModalOpen(true);

  try {
    const items = await getProjectBOM(project.id);

    const formatted = items.map(item => ({
      ...item,
      quantity: item.quantity ?? project.order_quantity,
      item_price: item.item_price || item.base_price || 0,
      is_selected: item.is_selected || 0
    }));

    setBomItems(formatted);
    setViewBomItems(formatted);
  } catch (err) {
    console.error("BOM fetch error:", err);
    setBomItems([]);
  }
};

const closeViewModal = () => {
  setViewModalOpen(false);
  setViewProject(null);
};

  // ---------------- BOM MODAL ----------------
  const openBOMModal = async (project) => {
  setSelectedProjectForBOM(project);
  setProjectTotalQty(project.order_quantity || 0);

  try {
    const items = await getProjectBOM(project.id);

    const clonedItems = items.map(item => {
  const basePrice = Number(item.base_price || 0);
  const itemPrice = Number(item.item_price || 0);

  return {
  ...item,
  quantity: item.quantity ?? project.order_quantity,
  item_price: itemPrice > 0 ? itemPrice : basePrice,
  // ✅ ADMIN UNIT COST
  unit_cost: Number(item.unit_cost || 0),
  production_cost: Number(item.production_cost || 0),
  is_selected: item.is_selected || 0
};
});

    setBomItems(clonedItems);
  } catch (err) {
    console.error("BOM fetch error:", err);
    setBomItems([]);
  }

  setBomSearch(""); // reset search
  setBomModalOpen(true);
};
const closeBOMModal = () => {
  setSelectedProjectForBOM(null);
  setBomModalOpen(false);
};
const handleSelectAll = (checked) => {
  setBomItems(prev =>
    prev.map(item => ({
      ...item,
      is_selected: checked ? 1 : 0,
      quantity: checked ? (item.quantity || projectTotalQty) : 0
    }))
  );
};
const handleCheckboxChange = (id, checked) => {
  setBomItems(prev =>
    prev.map(item =>
      item.id === id
        ? {
            ...item,
            is_selected: checked ? 1 : 0,
            quantity: checked
              ? (item.quantity || projectTotalQty)
              : 0
          }
        : item
    )
  );
};
const handleItemQuantityChange = (id, value) => {
  const qty = Number(value || 0);
  setBomItems(prev =>
    prev.map(item =>
      item.id === id ? { ...item, quantity: qty } : item
    )
  );
};

const handleSaveBOM = async () => {
  try {
    const payload = bomItems.map(item => ({
      item_id: item.item_id,
      quantity: Number(item.quantity || 0),
      per_unit_qty: Number(item.per_unit_qty || 0),
      item_price: Number(item.item_price || 0),
      production_cost: Number(item.production_cost || 0),
      is_selected: item.is_selected ? 1 : 0
    }));

    await API.post("/project-bom/save", {
  project_id: selectedProjectForBOM.id,
  items: payload
});

// ✅ IMPORTANT: reload BOM in view modal
const updatedItems = await getProjectBOM(selectedProjectForBOM.id);

const formatted = updatedItems.map(item => {
  const basePrice = Number(item.base_price || 0);
  const itemPrice = Number(item.item_price || 0);

  return {
    ...item,

    quantity:
      item.quantity ??
      selectedProjectForBOM.order_quantity,

    // ✅ IMPORTANT
    item_price:
      itemPrice > 0 ? itemPrice : basePrice,

    unit_cost: Number(item.unit_cost || 0),

    is_selected: Number(item.is_selected || 0)
  };
});

setBomItems(formatted); 
setViewBomItems(formatted);// 🔥 direct update


    // ✅ OPTIONAL: agar view modal open hai to usko refresh karo
    if (viewProject && viewProject.id === selectedProjectForBOM.id) {
      setViewBomItems(formatted);
    }

    toast.success("BOM Saved Successfully");

    closeBOMModal(); // close after update

  } catch (err) {
    console.error("Save BOM error:", err);
    toast.error("Failed to save BOM");
  }
};
  // ---------------- Combined Search -----------------
 const finalSearch = (search || globalSearch)
  .trim()
  .toLowerCase();

// ✅ Production visible statuses
const productionStatuses = [
  "BOOKED",
  "UNDER_EXECUTION",
  "PARTIAL_DELIVERED"
];

const filteredProjects = projects.filter((p) => {
  // ✅ Only production projects
  const isProductionProject =
    productionStatuses.includes(
      p.order_booking_status
    );

  if (!isProductionProject) return false;

  const product = products.find(
    pr => pr.id === p.product_id
  );

  return (
    p.project_title
      ?.toLowerCase()
      .includes(finalSearch) ||

    (p.customer_name || "")
      .toLowerCase()
      .includes(finalSearch) ||

    (product?.product_name || "")
      .toLowerCase()
      .includes(finalSearch) ||

    (p.order_booking_status || "")
      .toLowerCase()
      .includes(finalSearch)
  );
});

const openFollowUpModal = async (project) => {
  setSelectedProjectForFollowUp(project);

  try {
    const res = await API.get(`/followups/${project.id}`);
    setFollowUps(res.data.data || []);
  } catch (err) {
    console.error("Follow-up fetch error:", err);
    setFollowUps([]);
  }

  setFollowUpModalOpen(true);
};
const calculateSelectedBOMTotal = () => {
  const total = viewBomItems
    .filter(item => item.is_selected === 1)
    .reduce((sum, item) => {
      const perUnitQty = Number(item.per_unit_qty || 1);
      const qty = Number(item.quantity || 0);
      const itemPrice = Number(item.item_price || 0);

return sum + (perUnitQty * qty * itemPrice);
    }, 0);

  return total.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};
// ✅ Total Selected Items Count
const getSelectedItemCount = () => {
  return bomItems.filter(item => item.is_selected === 1).length;
};

// ✅ Total BOM Value (Selected only)
const getSelectedBOMTotal = () => {
  const total = bomItems
    .filter(item => item.is_selected === 1)
    .reduce((sum, item) => {
      const perUnitQty = Number(item.per_unit_qty || 1);
      const qty = Number(item.quantity || 0);
      const price = Number(item.item_price || 0);

      return sum + (perUnitQty * qty * price);
    }, 0);

  return total.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};
const formatDate = (dateString) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const openIOFModal = async (project) => {
  setSelectedProjectForIOF(project);
  setIofModalOpen(true);

  try {
    const res = await API.get(`/iof/project/${project.id}`);
    const iofData = res.data?.data || {};

    const items = await getProjectBOM(project.id);

    const selectedItems = items.filter(i => Number(i.is_selected) === 1);
    setBomItems(selectedItems);

    setIofForm({
      iof_no: iofData?.iof_no || "",
      iof_date: formatDate(iofData?.iof_date),
      customer_name: iofData?.customer_name || "",
      address: iofData?.customer_address || "",
      gst_no: iofData?.gst_no || "",
      pan_no: iofData?.pan_no || "",
      contact_person: iofData?.contact_person || "",
      email: iofData?.email || "",
      phone: iofData?.phone || "",
      vendor_code: iofData?.vendor_code || "",
      po_no: iofData?.po_no || "",
      po_date: formatDate(iofData?.po_date),
      remarks: iofData?.remarks || "",

      price_terms: iofData?.price_terms || "",
      fat_details: iofData?.fat_details || "",
      pbg_abg_emd: iofData?.pbg_abg_emd || "",
      packing_forwarding: iofData?.packing_forwarding || "",
      payment_terms: iofData?.payment_terms || "",
      delivery_schedule: formatDate(iofData?.delivery_schedule),
      delivery_address: iofData?.delivery_address || "",
      installation: iofData?.installation || "",
      software: iofData?.software || "",
      special_instruction: iofData?.special_instruction || "",
      certification: iofData?.certification || "",
      project: iofData?.project_name || "",
      expected_qty: iofData?.expected_qty || "",
      expected_period: iofData?.expected_period || "",
      warranty: iofData?.warranty || "",
      end_user: iofData?.end_user || ""
    });

  } catch (err) {
    console.error("IOF fetch error:", err);
    setIofForm({});
    setBomItems([]);
  }
};
const formatDateForInput = (date) => {
  if (!date) return "";

  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());

  return d.toISOString().split("T")[0];
};
const openDeliveryModal = async (project) => {
  setSelectedProjectForDelivery(project);

  try {
    const res = await API.get(`/project-deliveries/${project.id}`);
    const items = await getProjectBOM(project.id);

const totalBomValue = items
  .filter(i => i.is_selected === 1)
  .reduce((sum, i) => {
    const perUnitQty = Number(i.per_unit_qty || 1);
    const qty = Number(i.quantity || 0);
    const price = Number(i.item_price || 0);

    return sum + perUnitQty * qty * price;
  }, 0);
  const orderQty = Number(project.order_quantity || 0);

const perUnitValue =
  orderQty > 0 ? totalBomValue / orderQty : 0;
    if (res.data.success && res.data.data.length > 0) {
      setDeliveries(
  res.data.data.map(d => {
    const plannedQty = Number(d.delivery_quantity || 0);
    const deliveredQty = d.is_completed === 1 ? Number(d.delivered_quantity || 0) : 0;

    const plannedValue = plannedQty * perUnitValue;
    const deliveredValue = deliveredQty * perUnitValue;

    const remainingQty = plannedQty - deliveredQty;
    const remainingValue = remainingQty * perUnitValue;

    return {
  // IMPORTANT
  id: d.id,

  delivery_month: d.delivery_month
    ? new Date(d.delivery_month).toISOString().split("T")[0]
    : "",

  // BACKEND FIELDS
production_deadline: formatDateForInput(d.production_deadline),

  production_status: d.production_status || "NOT_STARTED",

  delivery_quantity: plannedQty,
  delivery_value: plannedValue,

  delivered_quantity: deliveredQty,

  // UI FIELDS
  plannedQty,
  deliveredQty,
  plannedValue,
  deliveredValue,
  remainingQty,
  remainingValue
};
  })
);
    } else {
      setDeliveries([{
        delivery_month: "",
        plannedQty: 0,
        deliveredQty: 0,
        plannedValue: 0,
        deliveredValue: 0,
        remainingQty: 0,
        remainingValue: 0
      }]);
    }
  } catch (err) {
    console.error("Failed to fetch deliveries:", err);
    setDeliveries([{
      delivery_month: "",
      plannedQty: 0,
      deliveredQty: 0,
      plannedValue: 0,
      deliveredValue: 0,
      remainingQty: 0,
      remainingValue: 0
    }]);
  }

  setDeliveryModalOpen(true);
};
const openHistoryModal = async (deliveryId) => {
  try {
    setSelectedHistoryDelivery(deliveryId);

    const res = await API.get(
      `/project-deliveries/history/${deliveryId}`
    );

    setDeliveryHistory(res.data.data || []);

    setHistoryModalOpen(true);

  } catch (err) {
    console.error("History fetch error:", err);
    toast.error("Failed to load history");
  }
};

const closeHistoryModal = () => {
  setHistoryModalOpen(false);
  setDeliveryHistory([]);
  setSelectedHistoryDelivery(null);
};
    const closeDeliveryModal = () => {
    setSelectedProjectForDelivery(null);
    setDeliveryModalOpen(false);
  }
const saveDeliverySchedule = async () => {
  try {
    await API.post(
      `/project-deliveries/${selectedProjectForDelivery.id}`,
      {
        deliveries: deliveries.map(d => ({
  id: d.id,
  delivery_month: d.delivery_month,
  production_deadline: d.production_deadline || null,
  production_status: d.production_status || "NOT_STARTED",

  delivery_quantity: d.delivery_quantity,
  delivery_value: d.delivery_value,

  delivered_quantity: d.delivered_quantity || 0
}))
      }
    );

    toast.success("Delivery schedule saved");
  } catch (err) {
    console.error(err);
    toast.error("Failed to save schedule");
  }
};
  const exportIOFToExcel = () => {
    const wb = XLSX.utils.book_new();
  
    const wsData = [
      ["CHEMITO INFOTECH PVT. LTD."],
      ["Internal Order Form"],
      [],
  
      ["IOF No", iofForm.iof_no, "", "Date", iofForm.iof_date?.split("T")[0]],
      ["Customer Name", iofForm.customer_name],
      ["Address", iofForm.address],
      ["GSTIN", iofForm.gst_no, "PAN", iofForm.pan_no],
      ["PO No", iofForm.po_no, "PO Date", iofForm.po_date?.split("T")[0]],
  
      [],
      ["Terms & Conditions"],
      ["Particular", "Details"],
  
      ["Price Terms", iofForm.price_terms],
      ["Packing Type", iofForm.packing_forwarding],
      ["Payment Terms", iofForm.payment_terms],
      ["Delivery Schedule", iofForm.delivery_schedule],
      ["Delivery Address", iofForm.delivery_address],
      ["Installation", iofForm.installation],
      ["Software", iofForm.software],
      ["Special Instruction", iofForm.special_instruction],
      ["Certification", iofForm.certification],
      ["Project", iofForm.project],
      ["Expected Qty", iofForm.expected_qty],
      ["Warranty", iofForm.warranty],
  
      [],
      ["Order Details"],
      ["Sr No", "Product Description","Per Unit Qty", "Qty", "Rate", "Total"]
    ];
  
    // 🔥 BOM DATA
    bomItems.forEach((item, i) => {
      const qty = Number(item.quantity || 0);
      const rate = Number(item.item_price || 0);
  
      wsData.push([
        i + 1,
        item.item_name,
        item.per_unit_qty,
        qty,
        rate,
        qty * rate
      ]);
    });
  
    // 🔥 GRAND TOTAL
    const total = bomItems.reduce(
      (sum, i) => sum + Number(i.quantity || 0) * Number(i.item_price || 0),
      0
    );
  
    wsData.push([ "", "", "", "Grand Total", total]);
  
    const ws = XLSX.utils.aoa_to_sheet(wsData);
  
    // ✅ COLUMN WIDTH
    ws["!cols"] = [
      { wch: 8 },
      { wch: 40 },
      { wch: 20 },
      { wch: 12 },
      { wch: 10 },
      { wch: 15 },
      { wch: 18 }
    ];
  
    // ✅ MERGE (HEADER + SECTIONS)
    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 6 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 6 } },
      { s: { r: 9, c: 0 }, e: { r: 9, c: 6 } }, // Terms title
      { s: { r: 24, c: 0 }, e: { r: 24, c: 6 } } // Order title
    ];
  
    // ✅ STYLING (MAIN MAGIC 🔥)
    const range = XLSX.utils.decode_range(ws["!ref"]);
  
    for (let R = range.s.r; R <= range.e.r; ++R) {
      for (let C = range.s.c; C <= range.e.c; ++C) {
        const cellRef = XLSX.utils.encode_cell({ r: R, c: C });
        const cell = ws[cellRef];
        if (!cell) continue;
  
        cell.s = {
          border: {
            top: { style: "thin" },
            bottom: { style: "thin" },
            left: { style: "thin" },
            right: { style: "thin" }
          },
          alignment: {
            vertical: "center",
            horizontal: C === 1 ? "left" : "center",
            wrapText: true
          },
          font: {
            sz: 10
          }
        };
  
        // 🔥 HEADER STYLING
        if (R === 0) {
          cell.s.font = { bold: true, sz: 14 };
          cell.s.alignment.horizontal = "center";
        }
  
        if (R === 1) {
          cell.s.font = { bold: true, sz: 12 };
          cell.s.alignment.horizontal = "center";
          cell.s.fill = {
            fgColor: { rgb: "FFFF00" } // yellow like image
          };
        }
  
        // 🔥 SECTION TITLES
        if (R === 9 || R === 24) {
          cell.s.font = { bold: true };
          cell.s.fill = {
            fgColor: { rgb: "DDDDDD" }
          };
          cell.s.alignment.horizontal = "left";
        }
  
        // 🔥 TABLE HEADER
        if (R === 25) {
          cell.s.font = { bold: true };
          cell.s.fill = {
            fgColor: { rgb: "CCCCCC" }
          };
        }
      }
    }
  
    XLSX.utils.book_append_sheet(wb, ws, "IOF");
  
    XLSX.writeFile(wb, `IOF_${selectedProjectForIOF.project_title}.xlsx`);
  };

// 🔥 TOTAL SALES (Selected BOM)
const getTotalBOMSales = () => {
  return bomItems
    .filter(item => item.is_selected === 1)
    .reduce((sum, item) => {
      const perUnitQty = Number(item.per_unit_qty || 1);
      const qty = Number(item.quantity || 0);
      const price = Number(item.item_price || 0);

      return sum + perUnitQty * qty * price;
    }, 0);
};

// 🔥 TOTAL COST (Production Cost based)
const getTotalBOMCost = () => {
  return bomItems
    .filter(item => item.is_selected === 1)
    .reduce((sum, item) => {
      const perUnitQty = Number(item.per_unit_qty || 1);
      const qty = Number(item.quantity || 0);
      const cost = Number(item.production_cost || 0);

      return sum + perUnitQty * qty * cost;
    }, 0);
};

// 🔥 NET PROFIT %
const getNetProfitPercent = () => {
  const sales = getTotalBOMSales();
  const cost = getTotalBOMCost();

  if (sales === 0) return 0;

  const profit = sales - cost;
  return ((profit / sales) * 100).toFixed(2);
};
const toggleMaximize = (modalName) => {
  setMaximizedModal(prev =>
    prev === modalName ? "" : modalName
  );
};
const getInitials = (name = "") => {
  return name
    .split(" ")
    .map(word => word[0])
    .join("")
    .toUpperCase();
};

 return (
  <div className="dashboard-layout">

    <div className="dashboard-content">
      {activeTab === "projects" && 
      (<div >
        
    <h2>
<FaIndustry style={{ marginRight: "8px" }} />
Production Projects
</h2>
<div className="search-box">

<FaSearch className="search-icon" />

<input
type="text"
placeholder="Search by title, customer, product, status..."
value={search}
onChange={(e) => setSearch(e.target.value)}
className="search-input"
/>

</div>

      <table className="sales-table">
  <thead>
<tr>
<th>Title</th>
<th>Customer</th>
<th>Product</th>
<th>Salesperson</th>
<th>Quantity</th>
<th>Enquiry Date</th>
<th>Booking Status</th>
<th>Temp</th>
<th>View</th>
</tr>
</thead>
  <tbody>
{filteredProjects.map((p) => {

const product = products.find(pr => pr.id === p.product_id);

return (
<tr key={p.id}>

<td>{p.project_title}</td>

<td>{p.customer_name || "-"}</td>

<td>{product?.product_name || "-"}</td>
<td>
  <div className="salesperson-avatar">
    {getInitials(p.salesperson_name)}
  </div>
</td>

<td>{p.order_quantity}</td>

<td>
{p.order_month
  ? new Date(p.order_month).toLocaleDateString("en-CA")
  : "-"}
</td>

<td>{p.order_booking_status || "LEAD"}</td>

<td>{p.temperature || 0}</td>

<td>
<button
className="view-btn"
onClick={() => openViewModal(p)}
>
<FaEye/> View
</button>
</td>

</tr>
);
})}
</tbody>
</table>

 {/* ---------------- VIEW MODAL ---------------- */}
      {viewModalOpen && viewProject && (
        <div className="modal-overlay" onClick={(e) => e.target.classList.contains("modal-overlay") && closeViewModal()}>
          <div className="modal-content project-details-modal">
            <div className="modal-header-actions">
              <button className="modal-back-btn" onClick={closeViewModal}>
    <FaArrowLeft />
  </button>
  </div>
  <div className="project-details-body">
            <h3>Project Details</h3>

            <div className="details-grid">
              <span>Project No</span>
              <strong>{viewProject.project_no}</strong>

              <span>Title</span>
              <strong>{viewProject.project_title}</strong>

              <span>Customer</span>
              <strong>{viewProject.customer_name || "-"}</strong>

              <span>Product</span>
              <strong>{products.find((p) => p.id === viewProject.product_id)?.product_name || "-"}</strong>

              <span>Enquiry Date</span>
              <strong>{viewProject.order_month ? new Date(viewProject.order_month).toLocaleDateString("en-CA") : "-"}</strong>

              <span>Order Quantity</span>
              <strong>{viewProject.order_quantity}</strong>

              <span>Temperature</span>
              <strong>{viewProject.temperature || 0}</strong>

              <span>Booking Status</span>
              <strong>{viewProject.order_booking_status}</strong>

              <span>Created</span>
<strong>{viewProject.created_at?.slice(0, 10) || "-"}</strong>

<span>Created By</span>
<strong>{viewProject.salesperson_name || "-"}</strong>

<span>Total BOM Value</span>
<strong>
  ₹ {calculateSelectedBOMTotal()}
</strong>
            </div>
            <div className="details-section">
<h4>Remarks</h4>

<p className="remarks-box">
{viewProject.project_remark || "No remarks added"}
</p>

</div>
             {/* ✅ ALWAYS FIXED AT BOTTOM */}
  <div className="project-action-buttons">
    <button  className="prod-bom-btn" onClick={() => openBOMModal(viewProject)}>
      <FaBoxes /> View BOM
    </button>

    <button  className="prod-followup-btn" onClick={() => openFollowUpModal(viewProject)}>
      <FaBell /> Follow-up
    </button>
    <button  className="prod-iof-btn" onClick={() => openIOFModal(viewProject)}>
      <FaFileAlt /> IOF
    </button>

<button  className="prod-delivery-btn" onClick={() => openDeliveryModal(viewProject)}>
  <FaTruck /> Planned Delivery
</button>
  </div>
</div>
            
          </div>
        </div>
      )}
          </div>
      )}
       {/* -------------------- BOM Modal -------------------- */}
      {bomModalOpen && selectedProjectForBOM && (
        <div
          className="modal-overlay"
          style={{ zIndex: 1250 }}
          onClick={(e) => {
            if (e.target.classList.contains("modal-overlay")) closeBOMModal();
          }}
        >
          <div
  className={`modal-content large-modal ${
    maximizedModal === "bom" ? "maximized-modal" : ""
  }`}
>
             <div className="modal-header-actions">

  <button className="modal-backarrow-btn" onClick={closeBOMModal}>
    <FaArrowLeft />
  </button>

  <button className="modal-save-btn" onClick={handleSaveBOM}>
    <FaSave />
  </button>
  
<button
  className="modal-max-btn"
  onClick={() => toggleMaximize("bom")}
>
  {maximizedModal === "bom" ? "🗗" : "🗖"}
</button>
</div>
            <h3>BOM - {selectedProjectForBOM.project_title}</h3>
            <div style={{
  display: "flex",
  justifyContent: "space-between",
  marginBottom: "10px",
  padding: "10px",
  background: "#f5f5f5",
  borderRadius: "6px"
}}>
  <div>
    <strong>Selected Items:</strong> {getSelectedItemCount()}
  </div>

  <div>
    <strong style={{ color: "#2e7d32", fontSize: "16px" }}>
  ₹ {getSelectedBOMTotal()}
</strong>
  </div>
</div>
            <div style={{ marginBottom: "10px" }}>
              <strong>Project Total Quantity:</strong> {projectTotalQty}
            </div>
      
            <div className="search-box">
              <FaSearch />
              <input
                type="text"
                placeholder="Search item..."
                value={bomSearch}
                onChange={(e) => setBomSearch(e.target.value)}
                className="search-input"
                style={{ marginBottom: "10px", width: "100%" }}
              />
            </div>
      
            <table className="bom-table">
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      checked={bomItems.length > 0 && bomItems.every(item => item.is_selected === 1)}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                    />
                  </th>
                  <th>Item</th>
                  <th>Item Per Quantity</th>
                  <th>Item Quantity</th>
                  <th>Bidding Cost</th>
                  <th>Production Cost</th>
<th>Total Cost</th>
<th>variation</th>
<th>%</th>
                </tr>
              </thead>
             <tbody>
        {bomItems
  .filter(item => item.is_selected === 1)
  .filter(item => (item.item_name || "").toLowerCase().includes(bomSearch.toLowerCase()))
          .map((item) => {
            const perUnitQty = Number(item.per_unit_qty || 0);
            const itemQty = Number(item.quantity || 0);
            const itemPrice = Number(item.item_price || 0);
            const totalCost = (perUnitQty * itemQty * (item.production_cost || 0))
  .toLocaleString("en-IN", {
    style: "currency",
    currency: "INR"
  });
            const sales = perUnitQty * itemQty * itemPrice;
const cost = perUnitQty * itemQty * (item.production_cost || 0);

const margin = sales - cost;
const percent = sales > 0 ? ((margin / sales) * 100).toFixed(2) : 0;

const isLoss = cost > sales;
      
            return (
             <tr
  key={item.id}
  onClick={(e) => {
    // input pe click ho to row toggle na ho
    if (e.target.tagName === "INPUT") return;

    handleCheckboxChange(item.id, item.is_selected !== 1);
  }}
  style={{
    cursor: "pointer",
    backgroundColor: item.is_selected === 1 ? "#e6f7ff" : "white"
  }}
>
                <td>
                 <input
  type="checkbox"
  checked={item.is_selected === 1}
  onChange={(e) => handleCheckboxChange(item.id, e.target.checked)}
  onClick={(e) => e.stopPropagation()}
/>
                </td>
                <td>{item.item_name}</td>
                <td>{item.per_unit_qty}</td>
                 <td>
                         <input
        type="text"
        min="0"
        value={item.quantity ?? projectTotalQty}
        disabled={item.is_selected !== 1}   // 🔥 key change
        onChange={(e) => handleItemQuantityChange(item.id, e.target.value)}
        style={{
        backgroundColor: item.is_selected !== 1 ? "#f5f5f5" : "white",
        cursor: item.is_selected !== 1 ? "not-allowed" : "pointer"
      }}
      />
                        </td>
                          <td>{item.unit_cost}</td>
                        {/* Item Price */}
                        <td>
  <input
    type="number"
    min="0"
    value={item.production_cost ?? 0}
    disabled={item.is_selected !== 1}
    onChange={(e) =>
      setBomItems(prev =>
        prev.map(it =>
          it.id === item.id
            ? { ...it, production_cost: Number(e.target.value) }
            : it
        )
      )
    }
/>
</td>
      
                <td>{totalCost}</td>
                <td style={{ color: isLoss ? "#ef4444" : "#22c55e" }}>
  ₹{margin.toLocaleString("en-IN")}
</td>
<td style={{ color: isLoss ? "#ef4444" : "#22c55e" }}>
  {percent}%
  {isLoss && <div style={{ fontSize: "12px", color: "#ef4444" }}>Loss</div>}
</td>
              </tr>
            );
          })}
      </tbody>
            </table>
            <div style={{
  display: "flex",
  justifyContent: "space-between",
  gap: "10px",
  margin: "10px 0",
  padding: "12px",
  background: "#f4f6f8",
  borderRadius: "8px"
}}>

  {/* TOTAL SALES */}
  <div>
    <div style={{ fontSize: "12px", color: "#555" }}>Total Sales</div>
    <div style={{ fontSize: "16px", fontWeight: "bold" }}>
      ₹ {getTotalBOMSales().toLocaleString("en-IN")}
    </div>
  </div>

  {/* TOTAL COST */}
  <div>
    <div style={{ fontSize: "12px", color: "#555" }}>Total Cost</div>
    <div style={{ fontSize: "16px", fontWeight: "bold", color: "#d97706" }}>
      ₹ {getTotalBOMCost().toLocaleString("en-IN")}
    </div>
  </div>
  {/* TOTAL MARGIN ₹ */}
<div>
  <div style={{ fontSize: "12px", color: "#555" }}>
    Total Margin
  </div>

  <div
    style={{
      fontSize: "16px",
      fontWeight: "bold",
      color:
        getTotalBOMSales() - getTotalBOMCost() < 0
          ? "red"
          : "green"
    }}
  >
    ₹{" "}
    {(getTotalBOMSales() - getTotalBOMCost()).toLocaleString(
      "en-IN"
    )}
  </div>
</div>
  {/* NET PROFIT */}
  <div>
    <div style={{ fontSize: "12px", color: "#555" }}>Net Profit %</div>
    <div style={{
      fontSize: "16px",
      fontWeight: "bold",
      color: getNetProfitPercent() < 0 ? "red" : "green"
    }}>
      {getNetProfitPercent()}%
    </div>
  </div>

</div>
            <div style={{ marginTop: "15px", display: "flex", justifyContent: "center", gap: "10px" }}>
              <button className="modal-save-btn" onClick={handleSaveBOM}>
                <FaSave />
              </button>
            </div>
          </div>
        </div>
      )}
     {/* ================= FOLLOW-UP MODAL ================= */}
{followUpModalOpen && selectedProjectForFollowUp && (
  <div className="modal-overlay" style={{ zIndex: 1200 }}>
    <div className="modal-content small-modal">
      <div className="modal-header-actions">
        <button
    className="modal-back-btn"
    onClick={() => setFollowUpModalOpen(false)}
  >
      <FaArrowLeft />
  </button>
  </div>
      <h3>Follow-up: {selectedProjectForFollowUp.project_title}</h3>

      {/* Fetch Sales follow-up data here */}
      <table border="1" width="100%" cellPadding="8">
        <thead>
          <tr>
            <th>Date</th>
            <th>Temperature</th>
            <th>Remark</th>
          </tr>
        </thead>
        <tbody>
  {followUps.length > 0 ? (
    followUps.map((f) => (
      <tr key={f.id}>
        <td>
          {f.follow_up_date
            ? new Date(f.follow_up_date).toLocaleDateString("en-CA")
            : "-"}
        </td>
        <td>{f.temperature}</td>
        <td>{f.remark}</td>
      </tr>
    ))
  ) : (
    <tr>
      <td colSpan="3" style={{ textAlign: "center" }}>
        No follow-ups yet
      </td>
    </tr>
  )}
</tbody>
      </table>

    </div>
  </div>
)}
{/* ================= IOF MODAL (VIEW ONLY) ================= */}
{iofModalOpen && selectedProjectForIOF && (
  <div className="modal-overlay" style={{ zIndex: 1250 }}>
    <div className="modal-content small-modal">

      {/* HEADER */}
      <div className="modal-header-actions">
        <button
          className="modal-back-btn"
          onClick={() => setIofModalOpen(false)}
        >
          <FaArrowLeft />
        </button>
      </div>

      <h3>IOF: {selectedProjectForIOF.project_title}</h3>

      {/* ================= BASIC ================= */}
      <table className="iof-table">
        <tbody>
          <tr>
            <td><b>IOF No</b></td>
            <td>
              <input value={iofForm.iof_no || ""} readOnly />
            </td>
            <td><b>Date</b></td>
            <td>
              <input
                type="date"
                value={iofForm.iof_date?.split("T")[0] || ""}
                readOnly
              />
            </td>
          </tr>

          <tr>
            <td><b>From</b></td>
            <td>{selectedProjectForIOF.salesperson_name}</td>
          </tr>

          <tr>
            <td><b>Customer Name</b></td>
            <td colSpan="3">
              <input value={iofForm.customer_name || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Address</b></td>
            <td colSpan="3">
              <textarea value={iofForm.address || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>GSTIN</b></td>
            <td>
              <input value={iofForm.gst_no || ""} readOnly />
            </td>
            <td><b>PAN No</b></td>
            <td>
              <input value={iofForm.pan_no || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Contact Person</b></td>
            <td>
              <input value={iofForm.contact_person || ""} readOnly />
            </td>
            <td><b>Email</b></td>
            <td>
              <input value={iofForm.email || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Phone</b></td>
            <td>
              <input value={iofForm.phone || ""} readOnly />
            </td>
            <td><b>Vendor Code</b></td>
            <td>
              <input value={iofForm.vendor_code || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Customer PO No</b></td>
            <td>
              <input value={iofForm.po_no || ""} readOnly />
            </td>
            <td><b>PO Date</b></td>
            <td>
              <input
                type="date"
                value={iofForm.po_date?.split("T")[0] || ""}
                readOnly
              />
            </td>
          </tr>

          <tr>
            <td><b>Remarks</b></td>
            <td colSpan="3">
              <textarea value={iofForm.remarks || ""} readOnly />
            </td>
          </tr>
        </tbody>
      </table>

      {/* ================= TERMS ================= */}
      <h4 style={{ marginTop: "20px" }}>Terms & Conditions</h4>

      <table className="iof-table">
        <tbody>

          <tr>
            <td><b>Price Terms</b></td>
            <td>
              <input value={iofForm.price_terms || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>FAT Required</b></td>
            <td>
              <select value={iofForm.fat_required || "NO"} disabled>
                <option value="NO">NO</option>
                <option value="YES">YES</option>
              </select>
            </td>
          </tr>

          {iofForm.fat_required === "YES" && (
            <tr>
              <td><b>FAT Details</b></td>
              <td>
                <textarea value={iofForm.fat_details || ""} readOnly />
              </td>
            </tr>
          )}

          <tr>
            <td><b>PBG / ABG / EMD</b></td>
            <td>
              <input value={iofForm.pbg_abg_emd || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Packing Type</b></td>
            <td>
              <input value={iofForm.packing_forwarding || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Payment Terms</b></td>
            <td>
              <input value={iofForm.payment_terms || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Delivery Schedule</b></td>
            <td>
              <input
                type="date"
                value={iofForm.delivery_schedule || ""}
                readOnly
              />
            </td>
          </tr>

          <tr>
            <td><b>Delivery Address</b></td>
            <td>
              <textarea value={iofForm.delivery_address || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Installation & Commissioning</b></td>
            <td>
              <textarea value={iofForm.installation || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Software Version</b></td>
            <td>
              <input value={iofForm.software || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Special Instruction</b></td>
            <td>
              <textarea value={iofForm.special_instruction || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Certification</b></td>
            <td>
              <input value={iofForm.certification || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>End User</b></td>
            <td>
              <input value={iofForm.end_user || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Project</b></td>
            <td>
              <input value={iofForm.project || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Expected Qty</b></td>
            <td>
              <input value={iofForm.expected_qty || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Expected Time Period</b></td>
            <td>
              <input value={iofForm.expected_period || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Warranty</b></td>
            <td>
              <input value={iofForm.warranty || ""} readOnly />
            </td>
          </tr>

        </tbody>
      </table>

      {/* ================= BOM ================= */}
      <h4 style={{ marginTop: "20px" }}>Order Details</h4>

      <table className="iof-order-table">
        <thead>
          <tr>
            <th>Sr No</th>
            <th>Product Description</th>
            <th>Per Unit Qty</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Total</th>
          </tr>
        </thead>

        <tbody>
          {bomItems.length > 0 ? bomItems.map((item, index) => {
            const perUnitQty = Number(item.per_unit_qty || 1);
            const qty = Number(item.quantity || 0);
            const price = Number(item.item_price || 0);
            const total = qty * perUnitQty * price;

            return (
              <tr key={item.id}>
                <td>{index + 1}</td>
                <td>{item.item_name}</td>
                <td>{perUnitQty}</td>
                <td>{qty}</td>
                <td>₹{price.toLocaleString("en-IN")}</td>
                <td>₹{total.toLocaleString("en-IN")}</td>
              </tr>
            );
          }) : (
            <tr>
              <td colSpan="5" style={{ textAlign: "center" }}>
                No selected BOM items
              </td>
            </tr>
          )}
        </tbody>

        <tfoot>
          <tr>
            <td colSpan="5" style={{ textAlign: "right" }}>
              <b>Grand Total</b>
            </td>
            <td>
              <b>
                ₹{bomItems
                  .reduce(
                    (sum, i) =>
                      sum +
                      Number(i.per_unit_qty || 0) *
                        Number(i.quantity || 0) *
                        Number(i.item_price || 0),
                    0
                  )
                  .toLocaleString("en-IN")}
              </b>
            </td>
          </tr>
        </tfoot>
      </table>
       <button
  className="save-btn"
  onClick={exportIOFToExcel}
  style={{ background: "#007bff", color: "#fff" }}
>
  📊 Export Excel
</button>
    </div>
  </div>
)}
{deliveryModalOpen && selectedProjectForDelivery && (
  <div className="modal-overlay"
       onClick={(e) => {
         if (e.target.classList.contains("modal-overlay")) {
           closeDeliveryModal();
         }
       }}>
    <div className="modal-content large-modal">
      <div className="modal-header-actions">
        <button className="modal-backarrow-btn"  onClick={closeDeliveryModal}>
    <FaArrowLeft />
  </button>
  <button onClick={saveDeliverySchedule} className="modal-save-btn">
  <FaSave />
</button>
  </div>
      <h3>
        <FaTruck />Delivery Schedule  
        <br/>
        {selectedProjectForDelivery.project_title} - 
        {customers.find(c => c.id === selectedProjectForDelivery.customer_id)?.customer_name}
      </h3>

      <table className="delivery-table">
        <thead>
          <tr>
            <th>Month</th>
            <th>Production Deadline</th>
            <th>Production Status</th>
            <th>Delay</th>
            <th>Planned Qty</th>
            <th>Delivered Qty</th>
            <th>Remaining Qty</th>
            <th>Planned Value</th>
            <th>Delivered Value</th>
            <th>Remaining Value</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {deliveries.map((d, index) => (
            <tr key={index}>
              <td>
  {d.delivery_month
    ? new Date(d.delivery_month).toLocaleDateString("en-GB")
    : "-"}
</td>
<td>
  {d.production_deadline
    ? d.production_deadline.split("T")[0].split("-").reverse().join("/")
    : "-"}
</td>

<td>
  <select
    value={d.production_status || "NOT_STARTED"}
    onChange={(e) => {
      const value = e.target.value;

      setDeliveries(prev =>
        prev.map((row, i) =>
          i === index
            ? { ...row, production_status: value }
            : row
        )
      );
    }}
  >
    <option value="NOT_STARTED">NOT_STARTED</option>
    <option value="IN_PROGRESS">IN_PROGRESS</option>
    <option value="READY">READY</option>
    <option value="DELAYED">DELAYED</option>
  </select>
</td>

<td>
  <input
  type="date"
  value={d.production_deadline || ""}
  onChange={(e) => {
    const value = e.target.value;

    setDeliveries(prev =>
      prev.map((row, i) =>
        i === index
          ? { ...row, production_deadline: value }
          : row
      )
    );
  }}
/>
</td>
              <td>{d.plannedQty}</td>
              <td>{d.deliveredQty}</td>
              <td>{d.remainingQty}</td>
              <td>{Number(d.plannedValue).toLocaleString("en-IN", {
  style: "currency",
  currency: "INR"
})}</td>
              <td>{Number(d.deliveredValue).toLocaleString("en-IN", {
  style: "currency",
  currency: "INR"
})}</td>
              <td>{Number(d.remainingValue).toLocaleString("en-IN", {
  style: "currency",
  currency: "INR"
})}</td>
<td>
  <button
    className="history-btn"
    onClick={() => openHistoryModal(d.id)}
  >
    <FaFileAlt /> History
  </button>
</td>
            </tr>
          ))}
        </tbody>
      </table>

    </div>
  </div>
)}
    
    </div>
    {historyModalOpen && (
  <div
    className="modal-overlay"
    onClick={(e) =>
      e.target.classList.contains("modal-overlay") &&
      closeHistoryModal()
    }
  >
    <div className="modal-content">
      <div className="modal-header-actions">
        <button
          className="modal-back-btn"
          onClick={closeHistoryModal}
        >
          <FaArrowLeft />
        </button>
      </div>

      <h3>Delivery History</h3>

      <table className="sales-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Planned Qty</th>
            <th>Delivered Qty</th>
            <th>Status</th>
            <th>Invoice</th>
            <th>Edited At</th>
          </tr>
        </thead>

        <tbody>
          {deliveryHistory.length > 0 ? (
            deliveryHistory.map((h) => (
              <tr key={h.id}>
                <td>
                  {h.delivery_month
                    ? new Date(h.delivery_month)
                        .toLocaleDateString("en-CA")
                    : "-"}
                </td>

                <td>{h.delivery_quantity || 0}</td>

                <td>{h.delivered_quantity || 0}</td>

                <td>{h.status || "-"}</td>

                <td>{h.invoice_no || "-"}</td>

                <td>
                  {h.edited_at
                    ? new Date(h.edited_at)
                        .toLocaleString()
                    : "-"}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="6">
                No history found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
)}
    <ToastContainer position="top-right" autoClose={3000} />
  </div>
  
);

}