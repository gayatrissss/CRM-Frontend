import { useEffect, useState, useCallback } from "react";
import API from "../api/api";
import { getProjectBOM } from "../api/api";
import "../styles/SalesProjects.css";
import * as XLSX from "xlsx-js-style";
import { useRef } from "react";
import { saveAs } from "file-saver";

import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
FaSearch,
FaPlus,
FaEye,
FaBoxes,
FaTruck,
FaFileAlt,
FaBell,
FaSave,
FaArrowLeft,
FaTrash,
FaProjectDiagram,
} from "react-icons/fa";

export default function SalesProjects({ globalSearch = "" }) {
  const [projects, setProjects] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [viewProject, setViewProject] = useState(null);
const [viewModalOpen, setViewModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [otherModalOpen, setOtherModalOpen] = useState(false);
const [, setOtherItems] = useState([]);
  // BOM SEARCH + PAGINATION
const [bomSearch, setBomSearch] = useState("");
const [, setAllDeliveries] = useState([]);
const [selectedForAdd, setSelectedForAdd] = useState([]);

const [viewBomItems, setViewBomItems] = useState([]);
const [projectRows, setProjectRows] = useState([
{
  project_title: "",
  customer_id: "",
  product_id: "",
  order_quantity: "",
  per_unit_value: "",
  total_value: "",
  order_month: "",
  temperature: "",
  project_remark: "",
  order_no: "",
  order_date: "",
  address: ""
}
]);
const [iofForm, setIofForm] = useState({
  price_terms: "",
  gst_terms: "",
  packing_forwarding: "",
  payment_terms: "",
  delivery_schedule: "",
  delivery_address: "",
  installation: "",
  software: "",
  special_instruction: "",
  certification: "",
  project: "",
  expected_qty: "",
  expected_period: "",   // ✅ add this
  warranty: "",
  approval_status: "",
  rejection_reason: "",
  // 🔥 NEW
  fat_required: "NO",
  fat_details: "",
  pbg_abg_emd: "",
  end_user: ""
});
//const isOrderBooked = Number(form.temperature) >= 100;
  const [editingId, setEditingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  

  // ✅ BOM STATES
  const [bomModalOpen, setBomModalOpen] = useState(false);
  const [selectedProjectForBOM, setSelectedProjectForBOM] = useState(null);
  const [bomItems, setBomItems] = useState([]);
  const [projectTotalQty, setProjectTotalQty] = useState(0);

  // ✅ DELIVERY STATES
  const [deliveryModalOpen, setDeliveryModalOpen] = useState(false);
  const [selectedProjectForDelivery, setSelectedProjectForDelivery] = useState(null);
  const [deliveries, setDeliveries] = useState([
    { delivery_month: "", delivery_quantity: "", delivery_value: "" },
  ]);
const [historyModalOpen, setHistoryModalOpen] = useState(false);
const [deliveryHistory, setDeliveryHistory] = useState([]);
// Add state for Follow-up modal
const [followUpModalOpen, setFollowUpModalOpen] = useState(false);
const [followUpForm, setFollowUpForm] = useState({
  order_booking_status: "",
  temperature: 0,
  follow_up_date: "",
  next_follow_up_date: "",
  remark: ""
});
const [followUps, setFollowUps] = useState([]);
const [selectedProjectForFollowUp, setSelectedProjectForFollowUp] = useState(null);
const isLocked =
  followUps.length > 0 &&
  followUps[0]?.temperature === 100;
const [projectFilter, setProjectFilter] = useState("ALL");

const [selectedMonth, setSelectedMonth] = useState("");

const [selectedQuarter, setSelectedQuarter] = useState("");
const [iofModalOpen, setIOFModalOpen] = useState(false);
const [selectedProjectForIOF, setSelectedProjectForIOF] = useState(null);
const [isSubmitting, setIsSubmitting] = useState(false);
const [documentModalOpen, setDocumentModalOpen] = useState(false);
const [isMaximized, setIsMaximized] = useState(false);
const [selectedFiles, setSelectedFiles] = useState({
  boq: null,
  po: null,
  iof: null,
  quotation: null,
});
const lastClickRef = useRef(0)

useEffect(() => {
  if (viewProject?.id) {
    loadBOMItems(viewProject).then(setViewBomItems);
  }
}, [viewProject]);

const statusTemperatureMap = {
  BIDDING: 0,
  LEAD: 10,
  SUBMITTED: 25,
  ALLOTTED_TO_CUSTOMER: 50,
  UNDER_NEGOTIATION: 75,
  BOOKED: 100,
  UNDER_EXECUTION: 100,
};
// Open Follow-up modal from View modal
const openFollowUpModal = async (project) => {
  setSelectedProjectForFollowUp(project);

  try {
    const res = await API.get(`/followups/${project.id}`);
    const data = res.data.data || [];

    setFollowUps(data);

    // Last follow-up status
    const lastFollowUp = data.length > 0
      ? data[data.length - 1]
      : null;

    const lastStatus = lastFollowUp?.order_booking_status || "LEAD";

    setFollowUpForm({
      order_booking_status: lastStatus,
      temperature: statusTemperatureMap[lastStatus],
      follow_up_date: "",
      next_followup_date: "",
      remark: ""
    });

  } catch (err) {
    console.error("Follow-up fetch error:", err);
    setFollowUps([]);

    setFollowUpForm({
      order_booking_status: "LEAD",
      temperature: statusTemperatureMap["LEAD"],
      follow_up_date: "",
      next_followup_date: "",
      remark: ""
    });
  }

  setFollowUpModalOpen(true);
};



const handleFollowUpChange = (e) => {
  const { name, value } = e.target;

  if (name === "order_booking_status") {
    setFollowUpForm(prev => ({
      ...prev,
      order_booking_status: value,
      temperature: statusTemperatureMap[value]
    }));
    return;
  }

  setFollowUpForm(prev => ({
    ...prev,
    [name]: value
  }));
};
// Save Follow-up
const saveFollowUp = async () => {
  if (!selectedProjectForFollowUp?.id) return;

  if (Number(selectedProjectForFollowUp.temperature) === 100) {
    toast.info("Follow-up closed (Temperature = 100)");
    return;
  }

  try {
    await API.post("/followups", {
  project_id: selectedProjectForFollowUp.id,
  order_booking_status: followUpForm.order_booking_status,
  temperature: Number(followUpForm.temperature),
  follow_up_date: followUpForm.follow_up_date,
  next_followup_date: followUpForm.next_followup_date,
  remark: followUpForm.remark
});

    toast.success("Follow-up added ✅");

    // 🔁 reload history
    const res = await API.get(`/followups/${selectedProjectForFollowUp.id}`);
    setFollowUps(res.data.data);

    // reset form
    setFollowUpForm({
  order_booking_status: followUpForm.order_booking_status,
  temperature: followUpForm.temperature,
  follow_up_date: "",
  next_followup_date: "",
  remark: ""
});

    // 🔥 refresh project list (temp update ke liye)
    fetchData();

  } catch (err) {
    console.error("Follow-up save error:", err);
    toast.error("Error saving follow-up ❌");
  }
};

useEffect(() => {
  if (projectRows.product_id) {
    const selectedProduct = products.find(
      (p) => Number(p.id) === Number(projectRows.product_id)
    );

    if (selectedProduct) {
      setProjectRows(prev => ({
        ...prev,
        per_unit_value: Number(selectedProduct.unit_price || 0),
        total_value:
          Number(prev.order_quantity || 0) *
          Number(selectedProduct.unit_price || 0)
      }));
    }
  }
}, [products, projectRows.product_id]);
  // ---------------- FETCH DATA ----------------
const fetchData = useCallback(async () => {
  try {

    const [projRes, custRes, prodRes] = await Promise.all([
      API.get("/projects"),
      API.get("/customers"),
      API.get("/products/with-bom"),
    ]);

    const projectsData = projRes.data;
    const customersData = custRes.data;
    const productsData = prodRes.data.data;

    console.log("Projects:", projRes.data);
    console.log("Customers:", custRes.data);
    console.log("Products:", prodRes.data);

    setProjects(projectsData);
    setCustomers(customersData);
    setProducts(productsData);

    const deliveryResponses = await Promise.all(
      (projectsData || []).map(p =>
        API.get(`/project-deliveries/${p.id}`)
      )
    );

    const mergedDeliveries = deliveryResponses.flatMap((res, i) => {
      const project = projectsData[i];
      const rows = res.data?.data || [];
      return rows.map(d => ({ ...d, project_id: project.id }));
    });

    setAllDeliveries(mergedDeliveries);

  } catch (err) {
    console.error("Error fetching data:", err);
  }
}, []);
useEffect(() => {
  fetchData();
}, [fetchData]);
const loadBOMItems = async (project) => {
  try {
    const items = await getProjectBOM(project.id);

    return items.map(item => {
      const basePrice = Number(item.base_price || 0);
      const itemPrice = Number(item.item_price || 0);

      return {
        ...item,
        customer_part_no: item.customer_part_no || "", // 🔥 NEW
        quantity: item.quantity ?? project.order_quantity,
        item_price: itemPrice > 0 ? itemPrice : basePrice,
        is_selected: item.is_selected || 0
      };
    });

  } catch (err) {
    console.error("BOM fetch error:", err);
    return [];
  }
};
const openBOMModal = async (project) => {
  setSelectedProjectForBOM(project);
  setProjectTotalQty(project.order_quantity || 0);

  const clonedItems = await loadBOMItems(project);
  setBomItems(clonedItems);

  setBomSearch("");
  setBomModalOpen(true);
};
const closeBOMModal = () => {
  setSelectedProjectForBOM(null);
  setBomItems([]);
  setBomModalOpen(false);

  refreshViewProject();
};

const openDeliveryModal = async (project) => {
  if (project.order_booking_status !== "BOOKED" && project.order_booking_status !== "PARTIAL_DELIVERED") {
    toast.info("Delivery can only be planned when project is BOOKED or PARTIAL DELIVERED.");
    return;
  }

  setSelectedProjectForDelivery(project);

  try {
    const res = await API.get(`/project-deliveries/${project.id}`);
    const existingDeliveries = res.data?.data || [];

 const mapped = existingDeliveries.map(d => ({
  id: d.id,
  delivery_month: d.delivery_month || "",
  production_deadline: formatDateForInput(d.production_deadline),
  production_status: d.production_status || "NOT_STARTED",
  delivery_quantity: d.delivery_quantity || 0,
  delivered_quantity: d.delivered_quantity || 0,
  delivery_value: d.delivery_value || 0,
  delivered_value: d.delivered_value || 0,
  status: d.status || "PENDING",
  priority: d.priority || "MEDIUM",
  is_completed: d.is_completed || 0,
  rescheduled_from: d.rescheduled_from
    ? Number(d.rescheduled_from)
    : null
}));

    setDeliveries(mapped); // just set the fetched deliveries

  } catch (err) {
    console.error("Error fetching deliveries:", err);
    setDeliveries([{
      delivery_month: "",
      production_deadline: "",
      production_status: "NOT_STARTED",
      delivery_quantity: 0,
      delivered_quantity: 0,
      delivery_value: 0,
      delivered_value: 0,
      is_completed: 0
    }]);
  }

  setDeliveryModalOpen(true);
};
  const closeDeliveryModal = () => {
    setSelectedProjectForDelivery(null);
    setDeliveryModalOpen(false);

    refreshViewProject();
  };


  const openModal = (proj = null) => {

  if (proj) {
    setEditingId(proj.id);

    setProjectRows([{
      project_title: proj.project_title || "",
      customer_id: proj.customer_id || "",
      product_id: proj.product_id || "",
      order_quantity: proj.order_quantity || "",
      per_unit_value: proj.per_unit_value || "",
      total_value: proj.total_value || "",

      order_month: proj.order_month
        ? proj.order_month.slice(0, 10)
        : "",

      status: proj.status || "PENDING",
      is_order_confirmed: proj.is_order_confirmed || "NO",
      remarks: proj.remarks || "",
      project_remark: proj.project_remark || "",

      address: proj.address || "",
      order_no: proj.order_no || "",

      order_date: proj.order_date
        ? proj.order_date.slice(0, 10)
        : "",

      temperature: proj.temperature || 0,
      order_booking_status: proj.order_booking_status || "LEAD",
    }]);

  } else {

    setEditingId(null);

    setProjectRows([{
      project_title: "",
      customer_id: "",
      product_id: "",
      order_quantity: "",
      per_unit_value: "",
      total_value: "",
      order_month: "",
      status: "PENDING",
      is_order_confirmed: "NO",
      remarks: "",
      project_remark: "",
      address: "",
      order_no: "",
      order_date: "",
      temperature: 0,
      order_booking_status: "LEAD",
    }]);
  }

  setModalOpen(true);
};

const closeModal = () => setModalOpen(false);

const submit = async (e) => {
  e.preventDefault();

  try {
    for (const row of projectRows) {

      // ⛔ Skip empty row
      if (!row.project_title) continue;

      // 🔴 Temperature आधारित validation
      if (Number(row.temperature) >= 100) {
        if (!row.order_no?.trim()) {
          toast.info("Order Number required (Temp ≥ 100)");
          return;
        }
        if (!row.order_date) {
          toast.info("Order Date required (Temp ≥ 100)");
          return;
        }
        if (!row.address?.trim()) {
          toast.info("Address required (Temp ≥ 100)");
          return;
        }
      }

      // 🔴 Quantity & Price validation
      const quantity = parseFloat(row.order_quantity);
      const unitPrice = parseFloat(row.per_unit_value);

      if (!unitPrice || unitPrice <= 0) {
        toast.info(`Invalid unit price in "${row.project_title}"`);
        return;
      }

      if (!quantity || quantity <= 0) {
        toast.info(`Invalid quantity in "${row.project_title}"`);
        return;
      }

      // ✅ Payload
      const payload = {
        project_title: row.project_title,
        customer_id: Number(row.customer_id),
        product_id: Number(row.product_id),
        order_quantity: quantity,
        per_unit_value: unitPrice,
        total_value: Number(row.total_value || quantity * unitPrice),
        order_month: row.order_month,
        temperature: Number(row.temperature),
        order_booking_status: row.order_booking_status,
        remarks: row.remarks,
        project_remark: row.project_remark,
        order_no: row.order_no,
        order_date: row.order_date,
        address: row.address
      };

      // 🚀 API CALL
      if (editingId) {
        await API.put(`/projects/${editingId}`, payload);
      } else {
        await API.post("/projects/create", payload);
      }
    }

    toast.success("Projects saved successfully");

    // 🔄 reset
    setProjectRows([
      {
        project_title: "",
        customer_id: "",
        product_id: "",
        order_quantity: "",
        per_unit_value: "",
        total_value: "",
        order_month: "",
        temperature: "",
        project_remark: "",
        order_no: "",
        order_date: "",
        address: ""
      }
    ]);

    fetchData();
    closeModal();

  } catch (err) {
    console.error("Backend error:", err.response?.data);
    toast.error("Failed to save projects");
  }
};
const deleteProject = async (id) => {
  const project = projects.find(p => p.id === id);

  if (!project) return;

  if (project.order_booking_status !== "LEAD") {
    toast.info("Only LEAD projects can be deleted.");
    return;
  }

  if (!window.confirm("Are you sure you want to delete this project?")) return;

  try {
    await API.delete(`/projects/${id}`);
    fetchData();
  } catch (err) {
    console.error("Delete error:", err.response?.data || err.message);
  }
};
const openViewModal = (project) => {
  setViewProject({
    ...project,
    remarks: project.remarks || ""
  });
  setViewModalOpen(true);
};

const closeViewModal = () => {
  setViewModalOpen(false);
  setViewProject(null);
};
const loadOtherItems = async () => {
  try {
    const res = await API.get("/items"); // tumhara master API

    const formatted = res.data.map(item => ({
      ...item,
      quantity: 1,
      per_unit_qty: 1,
      item_price: Number(item.base_price || 0),
      is_selected: 0
    }));

    setOtherItems(formatted);
  } catch (err) {
    console.error(err);
  }
};
useEffect(() => {
  if (otherModalOpen) {
    loadOtherItems();
  }
}, [otherModalOpen]);

const toggleSelect = (id) => {
  setSelectedForAdd(prev =>
    prev.includes(id)
      ? prev.filter(i => i !== id)
      : [...prev, id]
  );

  // 🔥 AUTO SET QTY
  setBomItems(prev =>
    prev.map(item =>
      item.item_id === id
        ? {
            ...item,
            quantity:
              Number(item.quantity) > 0
                ? item.quantity
                : projectTotalQty, // 🔥 YAHI MAGIC
          }
        : item
    )
  );
};
const handleAddOtherItems = () => {
  setBomItems(prev =>
    prev.map(item =>
      selectedForAdd.includes(item.item_id)
        ? {
            ...item,
            is_selected: 1,
            quantity: Number(item.quantity || 1),
            per_unit_qty: Number(item.per_unit_qty || 1),
            item_price: Number(item.item_price || 0)
          }
        : item
    )
  );

  setSelectedForAdd([]);
  setOtherModalOpen(false);
};
const allIds = bomItems
  .filter(item => Number(item.is_selected) !== 1)
  .map(item => item.item_id);

const isAllSelected =
  selectedForAdd.length === allIds.length && allIds.length > 0;

const toggleSelectAll = (e) => {
  const checked = e.target.checked;

  if (checked) {
    setSelectedForAdd(bomItems.map(i => i.item_id));

    setBomItems(prev =>
      prev.map(item => ({
        ...item,
        quantity:
          Number(item.quantity) > 0
            ? item.quantity
            : projectTotalQty
      }))
    );
  } else {
    setSelectedForAdd([]);
  }
};
  // ================= SEARCH =================
  //const finalSearch = search ? search : globalSearch;
  //const searchValue = (finalSearch || "").trim().toLowerCase();

  const filteredProjects = projects.filter((p) => {

  // SEARCH
  const matchesSearch =
    p.project_title
      ?.toLowerCase()
      .includes(search.toLowerCase());

  if (!matchesSearch) return false;

  // ALL
  if (projectFilter === "ALL") return true;

  if (!p.order_month) return false;

  const projectDate = new Date(p.order_month);

  const month = projectDate.getMonth();

  // MONTHLY
  if (projectFilter === "MONTHLY") {

    if (selectedMonth === "") return true;

    return month === Number(selectedMonth);
  }

  // QUARTERLY
  if (projectFilter === "QUARTERLY") {

    if (!selectedQuarter) return true;

    // Q1 = Apr-Jun
    if (selectedQuarter === "Q1") {
      return [3, 4, 5].includes(month);
    }

    // Q2 = Jul-Sep
    if (selectedQuarter === "Q2") {
      return [6, 7, 8].includes(month);
    }

    // Q3 = Oct-Dec
    if (selectedQuarter === "Q3") {
      return [9, 10, 11].includes(month);
    }

    // Q4 = Jan-Mar
    if (selectedQuarter === "Q4") {
      return [0, 1, 2].includes(month);
    }
  }

  return true;
});

// ================= IOF MODAL =================
 const openIOFModal = async (project) => {
  // ❌ Only allow if temperature is 100 and no delivery plan
  if (Number(project.temperature) !== 100) {
    toast.info("IOF can only be created when Temperature is 100 and project is BOOKED.");
    return;
  }

  if (project.delivery_schedule) {
    toast.info("IOF cannot be created because a delivery plan already exists for this project.");
    return;
  }

  setSelectedProjectForIOF(project);

  try {
    // 🔹 Fetch existing IOF
    const res = await API.get(`/iof/project/${project.id}`);
    const iofData = res.data?.data;

    // 🔹 Normalize FAT
    const fatRequiredNormalized = iofData?.fat_required === "YES" || iofData?.fat_required === true
      ? "YES"
      : "NO";

    // 🔹 Populate IOF form
    setIofForm(iofData
      ? {
          iof_no: iofData.iof_no || "",
          department_to: iofData.department_to || "",
          vendor_code: iofData.vendor_code || "",
          iof_date: formatDateForInput(iofData.iof_date),
          po_date: formatDateForInput(iofData.po_date),
          po_no: iofData.po_no || "",
          remarks: iofData.remarks || "",
          customer_name: iofData.customer_name || project.customer_name || "",
          pan_no: iofData.pan_no || project.pan_no || "",
          gst_no: iofData.gst_no || project.gst_no || "",
          address: iofData.customer_address || project.address || "",
          contact_person: iofData.contact_person || project.contact_person || "",
          email: iofData.email || project.email || "",
          phone: iofData.phone || project.phone || "",
          price_terms: iofData.price_terms || "",
          tax_info: iofData.tax_info || "",
          packing_forwarding: iofData.packing_forwarding || "",
          payment_terms: iofData.payment_terms || "",
          delivery_schedule: formatDateForInput(iofData.delivery_schedule),
          delivery_address: iofData.delivery_address || "",
          installation: iofData.installation || "",
          software: iofData.software || "",
          special_instruction: iofData.special_instruction || "",
          certification: iofData.certification || "",
          project: iofData.project_name || project.project_title || "",
          expected_qty: iofData.expected_qty || "",
          expected_period: iofData.expected_period || "",
          warranty: iofData.warranty || "",
          fat_required: fatRequiredNormalized,
          fat_details: fatRequiredNormalized === "YES" ? iofData.fat_details || "" : "",
          pbg_abg_emd: iofData.pbg_abg_emd || "",
          end_user: iofData.end_user || "",
          approval_status: iofData.approval_status || "DRAFT",
rejection_reason: iofData.rejection_reason || "",
        }
      : {
          // Empty defaults if no IOF exists
          iof_no: "",
          department_to: "",
          vendor_code: "",
          iof_date: "",
          po_date: "",
          po_no: "",
          remarks: "",
          customer_name: project.customer_name || "",
          pan_no: project.pan_no || "",
          gst_no: project.gst_no || "",
          address: project.address || "",
          contact_person: project.contact_person || "",
          email: project.email || "",
          phone: project.phone || "",
          price_terms: "",
          tax_info: "",
          packing_forwarding: "",
          payment_terms: "",
          delivery_schedule: "",
          delivery_address: "",
          installation: "",
          software: "",
          special_instruction: "",
          certification: "",
          project: project.project_title || "",
          expected_qty: "",
          expected_period: "",
          warranty: "",
          fat_required: "NO",
          fat_details: "",
          pbg_abg_emd: "",
          end_user: "",
          approval_status: "DRAFT",
rejection_reason: "",
        }
    );

    // 🔹 Fetch BOM items
    const items = await getProjectBOM(project.id);
    const selectedItems = items
      .filter(item => Number(item.is_selected) === 1)
      .map(item => ({
        ...item,
        product_code: item.product_code || "",
        hsn_code: item.hsn_code || "",
      }));
    setBomItems(selectedItems);

    // 🔹 Open modal
    setIOFModalOpen(true);

  } catch (err) {
    console.error("IOF fetch error:", err);
    toast.error("Error fetching IOF data.");
    // Open empty form as fallback
    setIofForm({
      iof_no: "",
      department_to: "",
      vendor_code: "",
      iof_date: "",
      po_date: "",
      po_no: "",
      remarks: "",
      customer_name: project.customer_name || "",
      pan_no: project.pan_no || "",
      gst_no: project.gst_no || "",
      address: project.address || "",
      contact_person: project.contact_person || "",
      email: project.email || "",
      phone: project.phone || "",
      price_terms: "",
      tax_info: "",
      packing_forwarding: "",
      payment_terms: "",
      delivery_schedule: "",
      delivery_address: "",
      installation: "",
      software: "",
      special_instruction: "",
      certification: "",
      project: project.project_title || "",
      expected_qty: "",
      expected_period: "",
      warranty: "",
      fat_required: "NO",
      fat_details: "",
      pbg_abg_emd: "",
      end_user: "",
      approval_status: "DRAFT",
      rejection_reason: "",
    });
    setBomItems([]);
    setIOFModalOpen(true);
  }
};
const closeFollowUpModal = () => {
  setFollowUpModalOpen(false);
  setSelectedProjectForFollowUp(null);

  refreshViewProject(); // 🔥 ADD
};
const handleIOFChange = (e) => {
  const { name, value } = e.target;
  setIofForm(prev => ({ ...prev, [name]: value }));
};
const buildIOFPayload = (iofForm, project, bomItems) => {
  return {
    project_id: project.id,
    customer_id: project.customer_id,

    // 🔹 BASIC
    iof_no: iofForm.iof_no || undefined,
    iof_date: iofForm.iof_date || undefined,
    department_to: iofForm.department_to || undefined,
    vendor_code: iofForm.vendor_code || undefined,

    // 🔹 PO
    po_no: iofForm.po_no || undefined,
    po_date: iofForm.po_date || undefined,

    // 🔹 CUSTOMER (ONLY IF EXISTS)
    ...(iofForm.customer_name && { customer_name: iofForm.customer_name }),
    ...(iofForm.address && { customer_address: iofForm.address }),
    ...(iofForm.gst_no && { gst_no: iofForm.gst_no }),
    ...(iofForm.pan_no && { pan_no: iofForm.pan_no }),
    ...(iofForm.contact_person && { contact_person: iofForm.contact_person }),
    ...(iofForm.email && { email: iofForm.email }),
    ...(iofForm.phone && { phone: iofForm.phone }),

    // 🔹 OTHER
    ...(iofForm.remarks && { remarks: iofForm.remarks }),

    // 🔹 TERMS
    ...(iofForm.price_terms && { price_terms: iofForm.price_terms }),
    ...(iofForm.tax_info && { tax_info: iofForm.tax_info }), // ✅ fixed
    ...(iofForm.packing_forwarding && { packing_forwarding: iofForm.packing_forwarding }),
    ...(iofForm.payment_terms && { payment_terms: iofForm.payment_terms }),

    // 🔹 DELIVERY
    ...(iofForm.delivery_schedule && { delivery_schedule: iofForm.delivery_schedule }),
    ...(iofForm.delivery_address && { delivery_address: iofForm.delivery_address }),

    // 🔹 EXTRA
    ...(iofForm.installation && { installation: iofForm.installation }),
    ...(iofForm.software && { software: iofForm.software }),
    ...(iofForm.special_instruction && { special_instruction: iofForm.special_instruction }),
    ...(iofForm.certification && { certification: iofForm.certification }),

    ...(iofForm.project && { project_name: iofForm.project }),
    ...(iofForm.expected_qty && { expected_qty: iofForm.expected_qty }),
    ...(iofForm.warranty && { warranty: iofForm.warranty }),

    // 🔹 FAT
    fat_required: iofForm.fat_required || "NO",
    ...(iofForm.fat_required === "YES" && {
      fat_details: iofForm.fat_details
    }),

    // 🔹 OTHER IMPORTANT
    ...(iofForm.pbg_abg_emd && { pbg_abg_emd: iofForm.pbg_abg_emd }),
    ...(iofForm.end_user && { end_user: iofForm.end_user }),
    ...(iofForm.expected_period && { expected_period: iofForm.expected_period }),

    // 🔥 BOM
    bom_items: bomItems.map(item => ({
      item_id: item.item_id,
      product_id: project.product_id,
      item_name: item.item_name,
      quantity: Number(item.quantity || 0),
      item_price: Number(item.item_price || 0)
    }))
  };
};
const handleSaveIOF = async () => {
  if (!selectedProjectForIOF?.id) return;

  try {
    const payload = buildIOFPayload(iofForm, selectedProjectForIOF, bomItems);

    console.log("SENDING:", payload);

    await API.post(`/iof`, payload);

    fetchData();
    await refreshViewProject();
    setIOFModalOpen(false);

    toast.success("IOF saved successfully ✅");

  } catch (err) {
    console.error("IOF Save Error:", err);
    toast.error("Error saving IOF ❌");
  }
};
const handleSendIOFEmail = async () => {
  if (!selectedProjectForIOF?.id) return;

  try {
    const payload = buildIOFPayload(iofForm, selectedProjectForIOF, bomItems);

    await API.post(`/iof`, payload);
    await API.post(`/iof/send-email/${selectedProjectForIOF.id}`);

    toast.success("IOF Email Sent Successfully ✅");

  } catch (err) {
    console.error("Email error:", err);
    toast.error("Failed to send email ❌");
  }
};
const handleDeliveryChange = (index, field, value) => {

  const updated = [...deliveries];
  updated[index][field] = value;

  const unitPrice = Number(selectedProjectForDelivery?.per_unit_value || 0);

  if (field === "delivery_quantity") {
    const qty = Number(value || 0);
    updated[index].delivery_value = qty * unitPrice;
  }

  setDeliveries(updated);
};

const addDeliveryRow = () => {
  const unitPrice = Number(selectedProjectForDelivery?.per_unit_value || 0);
  const totalQty = Number(selectedProjectForDelivery?.order_quantity || 0);

  // ✅ Only consider parent deliveries (rescheduled_from === null)
  const parentDeliveries = deliveries.filter(d => !d.rescheduled_from);

  const totalPlanned = parentDeliveries.reduce(
    (sum, d) => sum + Number(d.delivery_quantity || 0),
    0
  );

  // ✅ Calculate remaining quantity correctly
  const remaining = totalQty - totalPlanned;

  if (remaining <= 0) {
    toast.info("No remaining quantity to plan");
    return;
  }

  // 🔥 SAFE DATE LOGIC
  let defaultDate = "";

  // find last parent row with a valid delivery_month
  const lastValidRow = [...parentDeliveries].reverse().find(d => d.delivery_month);

  if (lastValidRow) {
    const d = new Date(lastValidRow.delivery_month);
    if (!isNaN(d)) {
      d.setMonth(d.getMonth() + 1); // next month
      defaultDate = d.toISOString().split("T")[0];
    }
  }

  // fallback to order_date
  if (!defaultDate) {
    defaultDate = selectedProjectForDelivery?.order_date
      ? new Date(selectedProjectForDelivery.order_date).toISOString().split("T")[0]
      : "";
  }

 const newRow = {
  delivery_month: defaultDate,
  delivery_quantity: remaining,
  delivered_quantity: 0,
  delivery_value: remaining * unitPrice,
  delivered_value: 0,
  is_completed: 0,
  priority: "MEDIUM",
  rescheduled_from: null
};

  console.log("New Row Date:", defaultDate); // debug

  setDeliveries(prev => [...prev, newRow]);
};
const removeDeliveryRow = async (index) => {
  const row = deliveries[index];

  if (!row) return;

  if (row.is_completed === 1 || Number(row.delivered_quantity) > 0) {
    toast.info("Cannot delete completed or partially delivered row");
    return;
  }

  try {
    if (row.id) {
      // Call backend delete
      await API.delete(`/project-deliveries/delete/${row.id}`);
    }

    const updated = deliveries.filter((_, i) => i !== index);

    setDeliveries(updated);
  } catch (err) {
    console.error("Delete error:", err.response?.data || err.message);
    toast.error(err.response?.data?.message || "Failed to delete delivery");
  }
};
const submitDeliveries = async (e) => 
  {
   e.preventDefault(); 
   const now = Date.now(); 
   if (now - lastClickRef.current < 1000) 
    return; 
  lastClickRef.current = now; 
  if (isSubmitting) { 
    toast.info("Saving already in progress..."); 
    return; 
  } 
  const orderDate = new Date(selectedProjectForDelivery.order_date); // ✅ 1. Validate date 
  for (let d of deliveries) { 
    if (new Date(d.delivery_month) < orderDate) { 
      toast.info("Delivery date cannot be before Order Date"); 
      return; 
    } 
  } // ✅ 2. Validate fields 
  if (!deliveries.length || deliveries.some(d => !d.delivery_month)) {
     toast.info("Please fill all delivery fields"); 
     return; 
    } 
    if (deliveries.some(d => Number(d.delivery_quantity || 0) <= 0)) { 
      toast.info("Enter valid planned quantity"); 
      return; 
    } 
    if (!selectedProjectForDelivery?.id) { 
      toast.info("Project not selected"); 
      return; 
    } // ✅ 3. Validate total BEFORE API 
    // Only count rows that are not rescheduled from another row
const totalPlanned = deliveries
  .filter(d => !d.rescheduled_from)
  .reduce((sum, d) => sum + Number(d.delivery_quantity || 0), 0);

const orderQty = Number(selectedProjectForDelivery.order_quantity || 0);

if (totalPlanned > orderQty) {
  toast.error("Planned quantity cannot exceed order quantity");
  return;
}
      setIsSubmitting(true); 
      try { 
        const payload = deliveries.map(d => ({
  id: d.id,
  delivery_month: d.delivery_month,
  delivery_quantity: Number(d.delivery_quantity),
  delivered_quantity: Number(d.delivered_quantity || 0),
  delivery_value:
    Number(d.delivery_quantity) *
    Number(selectedProjectForDelivery.per_unit_value || 0),
  delivered_value:
    Number(d.delivered_quantity || 0) *
    Number(selectedProjectForDelivery.per_unit_value || 0),
  priority: d.priority || "MEDIUM",
  rescheduled_from: d.rescheduled_from
    ? Number(d.rescheduled_from)
    : null
}));
 // ✅ API call AFTER validation 
          await API.post( `/project-deliveries/${selectedProjectForDelivery.id}`, { deliveries: payload } ); // ---- DELIVERY CALC ---- 
          const finalRows = deliveries.filter(d => { 
            const hasChild = deliveries.some
            (x => x.rescheduled_from === d.id); 
            return !hasChild; }
          ); 
          const totalDelivered = finalRows.reduce( 
            (sum, d) => sum + Number(d.delivered_quantity || 0), 
            0 ); let projectStatus = "BOOKED"; 
            if (totalDelivered > 0 && totalDelivered < orderQty) { 
              projectStatus = "PARTIAL_DELIVERED"; } 
              if (totalDelivered >= orderQty) { 
                projectStatus = "DELIVERED"; 
              } 
              await API.put(`/projects/${selectedProjectForDelivery.id}`, { status: projectStatus }); // ---- UPDATE ROWS ---- 
              const finalDeliveries = deliveries.map(d => { 
                const children = deliveries.filter( 
                  x => x.rescheduled_from === d.id ); 
                  let deliveredQty = Number(d.delivered_quantity || 0); 
                  if (children.length > 0) { deliveredQty = children.reduce( 
                    (sum, c) => sum + Number(c.delivered_quantity || 0), 
                    0 ); 
                  } 
                  let status = "PENDING"; 
                  if (deliveredQty > 0 && deliveredQty < Number(d.delivery_quantity)) { 
                    status = "PARTIAL_DELIVERED"; 
                  } 
                  else if (deliveredQty >= Number(d.delivery_quantity)) { 
                    status = "DELIVERED"; 
                  } 
                  return { 
                    ...d, 
                    delivered_quantity: deliveredQty, 
                    status, 
                    is_completed: status === "DELIVERED" ? 1 : 0 
                  }; 
                }); 
                setDeliveries(finalDeliveries); 
                fetchData(); 
                closeDeliveryModal(); 
                toast.success("Deliveries planned successfully!"); 
              } 
              catch (err) { 
                console.error("Error planning delivery:", err.response?.data || err.message); 
                toast.error( err.response?.data?.message || "Error planning delivery" ); 
              } 
              finally { 
                setIsSubmitting(false); // ✅ always unlock 
            } 
          };
const openHistoryModal = async (deliveryId) => {

  try {

    const res = await API.get(
      `/project-deliveries/history/${deliveryId}`
    );

    setDeliveryHistory(res.data.data || []);

    setHistoryModalOpen(true);

  } catch (err) {

    console.error(err);

    toast.error("Failed to fetch history");

  }
};
const totalPlanned = deliveries
  .filter(d => !d.rescheduled_from) // ignore rescheduled rows
  .reduce((sum, d) => sum + Number(d.delivery_quantity || 0), 0);

const remainingQty =
  Number(selectedProjectForDelivery?.order_quantity || 0) - totalPlanned;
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
const handleItemPriceChange = (id, value) => {
  const price = Number(value || 0);
  setBomItems(prev =>
    prev.map(item =>
      item.id === id ? { ...item, item_price: price } : item
    )
  );
};
const handlePerUnitQtyChange = (id, value) => {
  const qty = Number(value || 0);
  setBomItems(prev =>
    prev.map(item =>
      item.id === id ? { ...item, per_unit_qty: qty } : item
    )
  );
};
const handleSaveBOM = async () => {
  try {
    const payload = bomItems.map(item => ({
      item_id: item.item_id,
      quantity: Number(item.quantity || 0),
      item_price: Number(item.item_price || 0),
     per_unit_qty: item.per_unit_qty !== undefined && item.per_unit_qty !== null ? Number(item.per_unit_qty) : 1, // ✅ yahan
      is_selected: item.is_selected ? 1 : 0,
      customer_part_no: item.customer_part_no || ""
    }));

    // Save to backend
    await API.post("/project-bom/save", {
      project_id: selectedProjectForBOM.id,
      items: payload
    });

    toast.success("BOM Saved Successfully");

    // 🔹 Fetch latest BOM items from backend
  const updatedItems = await loadBOMItems(selectedProjectForBOM);
setBomItems(updatedItems); // refresh modal
fetchData(); // refresh parent view

    // 🔹 Optionally close modal
    closeBOMModal(); // comment this line if you want modal open after save
  } catch (err) {
    console.error("Save BOM error:", err);
    toast.error("Failed to save BOM");
  }
};
useEffect(() => {

  if (Number(projectRows.temperature) < 100) {
    setProjectRows(prev => ({
      ...prev,
      order_no: "",
      order_date: "",
      address: ""
    }));
  }

}, [projectRows.temperature]);

const rescheduleDelivery = (index) => {
  const row = deliveries[index];
  if (!row) return;

  if (Number(row.delivered_quantity) === 0) {
    toast.info("Only partially delivered rows can be rescheduled");
    return;
  }

  const unitPrice = Number(selectedProjectForDelivery?.per_unit_value || 0);

  const remainingQty =
    Number(row.delivery_quantity || 0) - Number(row.delivered_quantity || 0);

  if (remainingQty <= 0) {
    toast.info("No remaining quantity to reschedule");
    return;
  }

  const updatedDeliveries = [...deliveries];

  updatedDeliveries[index] = {
    ...row,
    is_rescheduled: true
  };

  const newRow = {
    delivery_month: "",
    delivery_quantity: remainingQty,
    delivered_quantity: 0,
    delivery_value: remainingQty * unitPrice,
    delivered_value: 0,
    is_completed: 0,
    rescheduled_from: row.id,
  };

  setDeliveries([...updatedDeliveries, newRow]);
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
    ["Sr No", "Product Description", "Qty", "Rate", "Total"]
  ];

  // 🔥 BOM DATA
  bomItems.forEach((item, i) => {
    const qty = Number(item.quantity || 0);
    const rate = Number(item.item_price || 0);

    wsData.push([
      i + 1,
      item.item_name,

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
const formatDateForInput = (dateString) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const totalBOMCost = (viewBomItems || []).reduce((sum, item) => {
  if (item.is_selected !== 1) return sum;

  const perUnitQty = Number(item.per_unit_qty || 1);
  const qty = Number(item.quantity || 0);
  const price = Number(item.item_price || 0);

  return sum + perUnitQty * qty * price;
}, 0);

const handleCustomerPartNoChange = (id, value) => {
  setBomItems(prev =>
    prev.map(item =>
      item.id === id
        ? { ...item, customer_part_no: value }
        : item
    )
  );
};

const refreshViewProject = async () => {
  if (!viewProject?.id) return;

  try {
    const res = await API.get(`/projects`);
    const updatedProject = res.data.find(p => p.id === viewProject.id);

    if (updatedProject) {
      setViewProject(updatedProject);
    }

    // 🔥 BOM refresh
    const items = await loadBOMItems(viewProject);
    setViewBomItems(items);

  } catch (err) {
    console.error("Refresh error:", err);
  }
};

const handleProjectRowChange = (index, e) => {
  const { name, value } = e.target;

  const updatedRows = [...projectRows];
  let row = { ...updatedRows[index], [name]: value };
  // 🔥 Temperature select → auto Order Booking Status
if (name === "temperature") {
  const temp = Number(value);

  const matchedStatus =
    Object.keys(statusTemperatureMap).find(
      (status) => statusTemperatureMap[status] === temp
    ) || "LEAD";

  row.order_booking_status = matchedStatus;
}

  // 🔹 Sync with IOF form if needed
  setIofForm(prev => ({
    ...prev,
    [name]: value
  }));

  // 🔥 Product select → auto unit price
  if (name === "product_id") {
    const selectedProduct = products.find(
      (p) => Number(p.id) === Number(value)
    );

    if (selectedProduct) {
      row.per_unit_value = Number(selectedProduct.unit_price || 0);
    }
  }

  // 🔥 Auto total calculation
  const qty = Number(row.order_quantity || 0);
  const price = Number(row.per_unit_value || 0);
  row.total_value = qty * price;

  updatedRows[index] = row;
  setProjectRows(updatedRows);
};

const addProjectRow = () => {
  setProjectRows(prev => [
    ...prev,
  {
  project_title: "",
  customer_id: "",
  product_id: "",
  order_quantity: "",
  order_month: "",
  temperature: 10,
  order_booking_status: "LEAD",
  project_remark: ""
}
  ]);
};

const removeProjectRow = (index) => {
  setProjectRows(prev => prev.filter((_, i) => i !== index));
};
// ================= UPLOAD DOCUMENTS =================
const handleUploadDocuments = async () => {
  try {

    const formData = new FormData();

    if (selectedFiles.purchase_order_file) {
      formData.append(
        "purchase_order_file",
        selectedFiles.purchase_order_file
      );
    }

    if (selectedFiles.quotation_file) {
      formData.append(
        "quotation_file",
        selectedFiles.quotation_file
      );
    }

    if (selectedFiles.iof_file) {
      formData.append(
        "iof_file",
        selectedFiles.iof_file
      );
    }
    if (selectedFiles.costing_file) {
  formData.append(
    "costing_file",
    selectedFiles.costing_file
  );
}
    const res = await API.post(
      `/projects/upload-documents/${viewProject.id}`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    // 🔥 UPDATE VIEW PROJECT
    setViewProject((prev) => ({
      ...prev,
      purchase_order_file:
        res.data.project.purchase_order_file,

      quotation_file:
        res.data.project.quotation_file,

      iof_file:
        res.data.project.iof_file,

      costing_file:
        res.data.project.costing_file,
    }));

    toast.success("Documents Uploaded");

  } catch (err) {
    console.error(err);
    toast.error("Upload Failed");
  }
};
// ================= DELETE DOCUMENT =================
const handleDeleteDocument = async (fieldName) => {
  try {

    await API.delete(
      `/projects/delete-document/${viewProject.id}/${fieldName}`
    );

    setViewProject((prev) => ({
      ...prev,
      [fieldName]: null,
    }));

    toast.success("Document Deleted");

  } catch (err) {
    console.error(err);
    toast.error("Delete Failed");
  }
};
// ================= OPEN DOCUMENT MODAL =================
const openDocumentModal = (project) => {
  setViewProject(project);
  setDocumentModalOpen(true);
};
const exportProjectsToExcel = () => {

  const excelData = filteredProjects.map((p) => {

    const customer = customers.find(
      c => c.id === p.customer_id
    );

    const product = products.find(
      pr => pr.id === p.product_id
    );

    return {
      "Project No": p.project_no,
      "Project Title": p.project_title,
      "Customer": customer?.customer_name || "-",
      "Product": product?.product_name || "-",
      "Quantity": p.order_quantity,
      "Date": p.order_month
        ? new Date(p.order_month).toLocaleDateString("en-CA")
        : "-",
      "Booking Status": p.order_booking_status,
      "Temperature": p.temperature,
    };
  });

  const worksheet =
    XLSX.utils.json_to_sheet(excelData);

  const workbook =
    XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    "Projects"
  );

  const excelBuffer = XLSX.write(workbook, {
    bookType: "xlsx",
    type: "array",
  });

  const data = new Blob(
    [excelBuffer],
    {
      type:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }
  );

  saveAs(data, "Projects.xlsx");
}; 

return (
    <div className={`sales-project-container ${modalOpen ? "modal-open" : ""}`}>
    <h2>
<FaProjectDiagram style={{marginRight:"8px"}}/>
My Projects
</h2>

      <div className="top-bar">
       <button className="create-btn" onClick={() => openModal()}>
<FaPlus /> Create Project
</button>
        <div className="search-box">
<FaSearch className="search-icon"/>

<input
type="text"
placeholder="Search..."
value={search}
onChange={(e)=>setSearch(e.target.value)}
className="search-input"
/>
</div>
<div style={{ display: "flex", gap: "10px" }}>

  {/* TYPE */}
  <select
    value={projectFilter}
    onChange={(e) => {
      setProjectFilter(e.target.value);
      setSelectedMonth("");
      setSelectedQuarter("");
    }}
    className="filter-select"
  >
    <option value="ALL">All</option>
    <option value="MONTHLY">Monthly</option>
    <option value="QUARTERLY">Quarterly</option>
  </select>

  {/* MONTH SELECT */}
  {projectFilter === "MONTHLY" && (
    <select
      value={selectedMonth}
      onChange={(e) => setSelectedMonth(e.target.value)}
      className="filter-select"
    >
      <option value="">Select Month</option>

      <option value="0">January</option>
      <option value="1">February</option>
      <option value="2">March</option>
      <option value="3">April</option>
      <option value="4">May</option>
      <option value="5">June</option>
      <option value="6">July</option>
      <option value="7">August</option>
      <option value="8">September</option>
      <option value="9">October</option>
      <option value="10">November</option>
      <option value="11">December</option>
    </select>
  )}

  {/* QUARTER SELECT */}
  {projectFilter === "QUARTERLY" && (
    <select
      value={selectedQuarter}
      onChange={(e) => setSelectedQuarter(e.target.value)}
      className="filter-select"
    >
      <option value="">Select Quarter</option>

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

</div>
<button
  className="save-btn"
  onClick={exportProjectsToExcel}
>
  📊 Export Excel
</button>
      </div>

    <table className="sales-table">
  <thead>
<tr>
<th>Title</th>
<th>Customer</th>
<th>Product</th>
<th>Quantity</th>
<th>Enquiry Date</th>
<th>Booking Status</th>
<th>Temp</th>
<th>View</th>
<th>Actions</th>
</tr>
</thead>
  <tbody>
{filteredProjects.map((p) => {

const customer = customers.find(c => c.id === p.customer_id);
const product = products.find(pr => pr.id === p.product_id);

return (
<tr key={p.id}>

<td>{p.project_title}</td>

<td>{customer?.customer_name || "-"}</td>

<td>{product?.product_name || "-"}</td>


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
<td className="action-buttons">

{["BIDDING", "LEAD", "SUBMITTED"].includes(
  p.order_booking_status
) && (
  <button
    className="delete-btn"
    onClick={() => deleteProject(p.id)}
  >
    <FaTrash />
  </button>
)}

</td>

</tr>
);
})}
</tbody>
</table>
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
  className={`modal-content large-modal 
  ${isMaximized ? "maximized-modal" : ""}`}
>

      {/* Header */}
     <div className="modal-header-actions">

  {/* LEFT */}
  <div
    style={{
      display: "flex",
      gap: "10px",
      alignItems: "center"
    }}
  >

    {/* SAVE */}
    <button
      className="modal-save-btn"
      onClick={handleSaveBOM}
    >
      <FaSave />
    </button>

    {/* ADD OTHER ITEMS */}
    <button
      className="add-other"
      onClick={() => setOtherModalOpen(true)}
    >
      + Add Other Items
    </button>

  </div>

  {/* RIGHT */}
  <div
    style={{
      display: "flex",
      gap: "8px",
      marginLeft: "auto"
    }}
  >

    {/* MAXIMIZE */}
    <button
      className="window-action-btn"
      onClick={() =>
        setIsMaximized(!isMaximized)
      }
    >
      ⛶
    </button>

    {/* CLOSE */}
    <button
      className="window-close-btn"
      onClick={closeBOMModal}
    >
      ✕
    </button>

  </div>

</div>
      
      <h3>BOM - {selectedProjectForBOM.project_title}</h3>

      <div style={{ marginBottom: "10px" }}>
        <strong>Project Total Quantity:</strong> {projectTotalQty}
      </div>
      {/* Selected BOM Count */}
<div style={{ marginBottom: "10px", fontWeight: "bold" }}>
  Selected Items:{" "}
  {bomItems.filter((item) => item.is_selected === 1).length} /{" "}
  {bomItems.length}
</div>
      {/* Search */}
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

      {/* Select All Logic */}
      {(() => {
        const isAllSelected =
          bomItems.length > 0 &&
          bomItems.every((item) => item.is_selected === 1);

        const isSomeSelected = bomItems.some(
          (item) => item.is_selected === 1
        );

        return (
          <table className="bom-table">
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={(el) => {
                      if (el)
                        el.indeterminate =
                          !isAllSelected && isSomeSelected;
                    }}
                    onChange={(e) =>
                      handleSelectAll(e.target.checked)
                    }
                  />
                </th>
                <th>Item</th>
                <th>Customer Part No.</th>
                <th>Item Per Quantity</th>
                <th>Item Quantity</th>
                <th>Item Price</th>
                <th>Total Price</th>
              </tr>
            </thead>

            <tbody>
              {bomItems
  .filter(
    (item) =>
      Number(item.is_selected) === 1 && // 🔥 ONLY SELECTED
      (item.item_name || "")
        .toLowerCase()
        .includes(bomSearch.toLowerCase())
  )
  .map((item) => {
                  const perUnitQty = Number(item.per_unit_qty ?? 1);
                  const qty =
                    item.quantity !== null &&
                    item.quantity !== undefined
                      ? Number(item.quantity)
                      : Number(projectTotalQty || 0);

                  const price = Number(item.item_price || 0);

                  const totalRaw = perUnitQty * qty * price;

                  const totalFormatted = totalRaw.toLocaleString(
                    "en-IN",
                    {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                      style: "currency",
                      currency: "INR",
                    }
                  );

                  return (
                    <tr
                      key={item.id}
                      onClick={() =>
                        handleCheckboxChange(
                          item.id,
                          item.is_selected !== 1
                        )
                      }
                      style={{
                        cursor: "pointer",
                        backgroundColor:
                          item.is_selected === 1
                            ? "#e6f7ff"
                            : "white",
                      }}
                    >
                      {/* Checkbox */}
                      <td>
                        <input
                          type="checkbox"
                          checked={item.is_selected === 1}
                          onChange={(e) =>
                            handleCheckboxChange(
                              item.id,
                              e.target.checked
                            )
                          }
                          onClick={(e) => e.stopPropagation()}
                        />
                      </td>

                      <td>{item.item_name}</td>
                      <td>
  <input
    type="text"
    value={item.customer_part_no || ""}
    disabled={item.is_selected !== 1}
    onClick={(e) => e.stopPropagation()}
    onChange={(e) =>
      handleCustomerPartNoChange(item.id, e.target.value)
    }
    style={{
      backgroundColor:
        item.is_selected !== 1 ? "#f5f5f5" : "white",
      cursor:
        item.is_selected !== 1 ? "not-allowed" : "pointer",
    }}
  />
</td>
                     <td>
  <input
    type="number"
    value={item.per_unit_qty ?? 1}
    disabled={item.is_selected !== 1}
    onClick={(e) => e.stopPropagation()}
    onChange={(e) =>
      handlePerUnitQtyChange(item.id, e.target.value)
    }
    style={{
      backgroundColor: item.is_selected !== 1 ? "#f5f5f5" : "white",
      cursor: item.is_selected !== 1 ? "not-allowed" : "pointer",
    }}
  />
</td>

                      {/* Quantity */}
                      <td>
                        <input
                          type="text"
                          value={qty}
                          disabled={item.is_selected !== 1}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            handleItemQuantityChange(
                              item.id,
                              e.target.value
                            )
                          }
                          style={{
                            backgroundColor:
                              item.is_selected !== 1
                                ? "#f5f5f5"
                                : "white",
                            cursor:
                              item.is_selected !== 1
                                ? "not-allowed"
                                : "pointer",
                          }}
                        />
                      </td>

                      {/* Price */}
                      <td>
                        <input
                          type="text"
                          value={price}
                          disabled={item.is_selected !== 1}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            handleItemPriceChange(
                              item.id,
                              e.target.value
                            )
                          }
                          style={{
                            backgroundColor:
                              item.is_selected !== 1
                                ? "#f5f5f5"
                                : "white",
                            cursor:
                              item.is_selected !== 1
                                ? "not-allowed"
                                : "pointer",
                          }}
                        />
                      </td>

                      <td>{totalFormatted}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        );
      })()}

      {/* Total Cost */}
      <div style={{ marginTop: "15px", fontWeight: "bold" }}>
        Total BOM Cost: ₹{" "}
        {bomItems
          .reduce((sum, item) => {
            if (item.is_selected !== 1) return sum;

            const perUnitQty = Number(item.per_unit_qty || 1);
            const qty = Number(item.quantity || 0);
            const price = Number(item.item_price || 0);

            return sum + perUnitQty * qty * price;
          }, 0)
          .toLocaleString("en-IN")}
      </div>

      {/* Footer */}
      <div
        style={{
          marginTop: "15px",
          display: "flex",
          justifyContent: "center",
          gap: "10px",
        }}
      >
        <button className="cancel-btn" onClick={handleSaveBOM}>
          <FaSave /> Save
        </button>
      </div>
    </div>
  </div>
)}
{otherModalOpen && (
  <div className="modal-overlay" style={{ zIndex: 1300 }}>
  <div
  className={"modal-content large-modal"}>

  {/* HEADER */}
  <div className="modal-header-actions">

  {/* LEFT */}
  <div
    style={{
      display: "flex",
      gap: "10px",
      alignItems: "center"
    }}
  >

    {/* BACK */}
    <button
      className="modal-backarrow-btn"
      onClick={() => setOtherModalOpen(false)}
    >
      <FaArrowLeft />
    </button>

    {/* SAVE */}
    <button
      className="modal-save-btn"
      onClick={handleAddOtherItems}
    >
      <FaSave />
    </button>

  </div>

</div>

  <h3>Add Other Items</h3>

      <table className="bom-table">
        <thead>
          <tr>
            <th>
<input
    type="checkbox"
    checked={isAllSelected}
    onChange={toggleSelectAll}
  />
</th>
            <th>Item</th>
            <th>Per Unit Qty</th>
            <th>Qty</th>
            <th>Price</th>
            <th>Total</th>
          </tr>
        </thead>

        <tbody>
        {bomItems
  .filter(item => Number(item.is_selected) !== 1)
  .map(item => {
            const isSelected = selectedForAdd.includes(item.item_id)
            const perUnitQty = isSelected ? Number(item.per_unit_qty || 1) : 0;
            const qty = isSelected
  ? Number(item.quantity || projectTotalQty || 0)
  : 0;
            const price = isSelected ? Number(item.item_price || 0) : 0;

            const total = isSelected
  ? perUnitQty * qty * price
  : 0;

            return (
              <tr
  key={item.item_id}
  style={{
    cursor: "pointer",
    background: selectedForAdd.includes(item.item_id)
  ? "rgba(59, 130, 246, 0.15)"   // soft blue
  : "transparent",
    transition: "0.2s"
  }}
  onMouseEnter={(e) => {
  if (!selectedForAdd.includes(item.item_id)) {
    e.currentTarget.style.background = "rgba(148, 163, 184, 0.08)";
  }
}}
  onMouseLeave={(e) => {
    if (!selectedForAdd.includes(item.item_id)) {
      e.currentTarget.style.background = "transparent";
    }
  }}
>
                <td>
                  <input
  type="checkbox"
  checked={selectedForAdd.includes(item.item_id)}
  onChange={() => toggleSelect(item.item_id)}
  onClick={(e) => e.stopPropagation()}
/>
                </td>

                <td
  onClick={() => toggleSelect(item.item_id)}
  style={{ cursor: "pointer" }}
>
  {item.item_name}
</td>
                <td>
                  <input
  type="number"
  value={isSelected ? (item.per_unit_qty || 1) : 0}
  disabled={!isSelected}
  onChange={(e) => {
    const val = e.target.value;
    setBomItems(prev =>
      prev.map(i =>
        i.id === item.id
          ? { ...i, per_unit_qty: val }
          : i
      )
    );
  }}
/>
                </td>

                <td>
                  <input
  type="number"
  value={isSelected ? (item.quantity || projectTotalQty) : 0}
  disabled={!isSelected}
  onClick={(e) => e.stopPropagation()}
  onChange={(e) => {
    const val = e.target.value;
    setBomItems(prev =>
      prev.map(i =>
        i.item_id === item.item_id
          ? { ...i, quantity: val }
          : i
      )
    );
  }}
/>
                </td>

                <td>
                 <input
  type="number"
  value={isSelected ? (item.item_price || 0) : 0}
  disabled={!isSelected}
  onChange={(e) => {
    const val = e.target.value;
    setBomItems(prev =>
      prev.map(i =>
        i.id === item.id
          ? { ...i, item_price: val }
          : i
      )
    );
  }}
/>
                </td>

                <td>₹ {total}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

       <div style={{ marginTop: "15px", textAlign: "center" }}>
          <button style={{
  background: "linear-gradient(135deg, #22c55e, #16a34a)",
  color: "#fff",
  border: "none",
  padding: "10px 18px",
  borderRadius: "10px",
  cursor: "pointer",
  fontWeight: "600",
  boxShadow: "0 4px 12px rgba(34,197,94,0.3)",
  transition: "0.2s"
}}
onMouseEnter={(e) => {
  e.currentTarget.style.transform = "scale(1.05)";
}}

onMouseLeave={(e) => {
  e.currentTarget.style.transform = "scale(1)";
}} onClick={handleAddOtherItems}>
          Add Selected Items
        </button>
      </div>
    </div>
  </div>
)}

{/* ================= DELIVERY MODAL ================= */}
{deliveryModalOpen && selectedProjectForDelivery && (
  <div
    className="delivery-modal-overlay"
    onClick={(e) => {
      if (e.target.classList.contains("delivery-modal-overlay")) {
        closeDeliveryModal();
      }
    }}
  >
    <div className="delivery-modal-content">
      <div className="modal-header-actions">
        <button className="modal-back-btn" onClick={closeDeliveryModal}>
      <FaArrowLeft />
  </button>
  </div>
      <h3>
        Delivery Schedule<br />
        {selectedProjectForDelivery.project_title} -{" "}
        {customers.find(c => c.id === selectedProjectForDelivery.customer_id)?.customer_name}
      </h3>
      <p>
  Remaining Qty: <strong>{remainingQty}</strong>
</p>

      <form onSubmit={submitDeliveries}>
        

<table className="delivery-table">

<thead>
<tr>
  <th>#</th>
  <th>Delivery Month</th>
  <th>Planned Qty</th>
  <th>Delivered Qty</th>
  <th>Status</th>
  <th>Priority</th>
  <th>Production Deadline</th>
  <th>Production Status</th>
  <th>Info</th>
  <th>Actions</th>
</tr>
</thead>

<tbody>
{Array.isArray(deliveries) ? deliveries.map((d, index) => {

   const computedStatus = (() => {
    const delivered = Number(d.delivered_quantity || 0);
    const planned = Number(d.delivery_quantity || 0);

    if (delivered >= planned && planned > 0) return "DELIVERED";
    if (delivered > 0) return "PARTIAL_DELIVERED";
    return "PENDING";
  })();

  // Safely get the rescheduled row number
  let rescheduledRow = "";
  if (d.rescheduled_from != null) {
    const parentIndex = deliveries.findIndex(
      x => x.id === d.rescheduled_from
    );
    rescheduledRow = parentIndex >= 0 ? parentIndex + 1 : "-";
  }

  return (
    <tr key={index}>
      <td>{index + 1}</td>

      <td>
        <input
          type="date"
          value={d.delivery_month || ""}
          onChange={(e) => handleDeliveryChange(index, "delivery_month", e.target.value)}
          disabled={computedStatus === "DELIVERED"}
         min={
  selectedProjectForDelivery?.order_date
    ? new Date(selectedProjectForDelivery.order_date)
        .toISOString()
        .split("T")[0]
    : ""
}
        />
      </td>

      <td>
        <input
          type="text"
          value={d.delivery_quantity || 0}
          onChange={(e) => handleDeliveryChange(index, "delivery_quantity", e.target.value)}
          disabled={computedStatus === "DELIVERED"}
        />
      </td>

      <td>{!d.rescheduled_from ? d.delivered_quantity || 0 : ""}</td>

      <td>
  {computedStatus === "DELIVERED" && <span className="status delivered">Delivered</span>}
  {computedStatus === "PARTIAL_DELIVERED" && <span className="status partial">Partial</span>}
  {computedStatus === "PENDING" && <span className="status pending">Pending</span>}
</td>
<td>
  <select
    value={d.priority || "MEDIUM"}
    onChange={(e) =>
      handleDeliveryChange(index, "priority", e.target.value)
    }
    disabled={d.is_completed === 1}
  >
    <option value="HIGH">High</option>
    <option value="MEDIUM">Medium</option>
    <option value="LOW">Low</option>
  </select>
</td>
<td>{d.production_deadline ? new Date(d.production_deadline).toLocaleDateString("en-GB") : "-"}</td>
<td>
  <span
    style={{
      padding: "4px 8px",
      borderRadius: "6px",
      color: "#fff",
      background:
        d.production_status === "READY"
          ? "green"
          : d.production_status === "DELAYED"
          ? "red"
          : d.production_status === "IN_PROGRESS"
          ? "orange"
          : "gray"
    }}
  >
    {d.production_status || "NOT_STARTED"}
  </span>
</td>
      <td>{d.rescheduled_from && <span className="reschedule-tag">↺ From Row {rescheduledRow}</span>}</td>

      <td>
        {d.is_completed === 1 && (
          <button type="button" className="reschedule-btn" onClick={() => rescheduleDelivery(index)}>Reschedule</button>
        )}
        {d.is_completed !== 1 && Number(d.delivered_quantity || 0) === 0 && (
          <button type="button" className="remove-row" onClick={() => removeDeliveryRow(index)}>
            <FaTrash />
          </button>
        )}
        <button
  type="button"
  className="history-btn"
  onClick={() => openHistoryModal(d.id)}
>
  History
</button>
      </td>
    </tr>
  );
}) : null}
</tbody>

</table>
        <button
  type="button"
  className="add-row"
  onClick={() => addDeliveryRow()}
  disabled={
  deliveries.reduce((sum,d)=>sum+Number(d.delivery_quantity||0),0) >=
  Number(selectedProjectForDelivery?.order_quantity || 0)
}
>
  + Add Row
</button>

        <div className="delivery-modal-buttons">
          <button 
          type="submit"
          disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." : "Save Deliveries"}</button>
          <button onClick={closeDeliveryModal}> Close</button>
        </div>
      </form>
    </div>
  </div>
)}
      {/* ================= PROJECT MODAL ================= */}

{modalOpen && (
  <div className="project-modal-overlay">
    <div className="project-modal-content">
      <div className="modal-header-actions">
        <button className="modal-back-btn" onClick={closeModal}>
      <FaArrowLeft />
  </button>
  </div>
      <h3>{editingId ? "Edit" : "Create"} Project</h3>

      <form onSubmit={submit} className="project-form">
<div className="multi-project-container">

  {/* 🔹 LABEL ROW */}
  <div className="project-row header">
    <div>Project No</div>
    <div>Project Title</div>
    <div>Customer</div>
    <div>Product</div>
    <div>Quantity</div>
    <div>Date</div>
    <div>Temperature</div>
    <div>Remark</div>
    <div>Action</div>
  </div>

  {/* 🔹 INPUT ROWS */}
  {projectRows.map((row, index) => (
    <div className="project-row" key={index}>

      <input value="Auto Generated" readOnly />

      <input
        name="project_title"
        value={row.project_title}
        onChange={(e) => handleProjectRowChange(index, e)}
      />

      <select
        name="customer_id"
        value={row.customer_id}
        onChange={(e) => handleProjectRowChange(index, e)}
      >
        <option value="">Select</option>
        {customers.map(c => (
          <option key={c.id} value={c.id}>
            {c.customer_name}
          </option>
        ))}
      </select>

      <select
        name="product_id"
        value={row.product_id}
        onChange={(e) => handleProjectRowChange(index, e)}
      >
        <option value="">Select</option>
        {products.map(p => (
          <option key={p.id} value={p.id}>
            {p.product_name}
          </option>
        ))}
      </select>

      <input
        name="order_quantity"
        value={row.order_quantity}
        onChange={(e) => handleProjectRowChange(index, e)}
      />

      <input
        type="date"
        name="order_month"
        value={row.order_month}
        onChange={(e) => handleProjectRowChange(index, e)}
      />

      <select
  name="temperature"
  value={row.temperature}
  onChange={(e) => handleProjectRowChange(index, e)}
>
  <option value={0}>0</option>
  <option value={10}>10</option>
  <option value={25}>25</option>
  <option value={50}>50</option>
  <option value={75}>75</option>
  <option value={100}>100</option>
</select>

      <input
        name="project_remark"
        value={row.project_remark}
        onChange={(e) => handleProjectRowChange(index, e)}
      />

      <button type="button" onClick={() => removeProjectRow(index)}>
        ❌
      </button>

    </div>
  ))}

</div>
        <div className="project-modal-buttons">
        <button type="button" onClick={addProjectRow}>
  <FaPlus /> Add Row
</button>
          <button type="submit">
            {editingId ? "Update" : "Create"}
          </button>
            <button onClick={closeModal}> Close</button>
        </div>

      </form>
    </div>
  </div>
)}
{iofModalOpen && selectedProjectForIOF && (
  <div className="modal-overlay" style={{ zIndex: 1250 }}>
    <div className="modal-content small-modal">
      <div className="modal-header-actions">
      <button
        className="modal-back-btn"
        onClick={() => setIOFModalOpen(false)}
      >
          <FaArrowLeft />
      </button>
      <button className="modal-save-btn" onClick={handleSaveIOF}>
    <FaSave />
  </button>
      </div>
      <h3>IOF: {selectedProjectForIOF.project_title}</h3>
      <div style={{
  marginBottom: "15px",
  display: "flex",
  gap: "10px",
  alignItems: "center"
}}>
  <b>Status:</b>

  <span
    style={{
      padding: "5px 12px",
      borderRadius: "20px",
      color: "#fff",
      background:
        iofForm.approval_status === "APPROVED"
          ? "green"
          : iofForm.approval_status === "REJECTED"
          ? "red"
          : iofForm.approval_status === "PENDING_APPROVAL"
          ? "orange"
          : "gray"
    }}
  >
    {iofForm.approval_status}
  </span>
</div>
{iofForm.approval_status === "REJECTED" &&
  iofForm.rejection_reason && (
    <div
      style={{
        background: "#ffe5e5",
        padding: "10px",
        borderRadius: "6px",
        marginBottom: "15px",
        color: "#b00020"
      }}
    >
      <b>Rejected Reason:</b> {iofForm.rejection_reason}
    </div>
)}
 
      <table className="iof-table">
        <tbody>
          <tr>
            <td><b>IOF No</b></td>
            <td>
              <input
  name="iof_no"
  value={iofForm.iof_no || "Auto Generate"}
  readOnly
  style={{ background: "#f3f3f3" }}
/>
            </td>
            <td><b>Date</b></td>
            <td>
             <input
  type="date"
  name="iof_date"
  value={iofForm.iof_date?.split("T")[0] || ""}
  onChange={handleIOFChange}
/>
            </td>
          </tr>

          <tr>
            <td><b>From</b></td>
            <td>{selectedProjectForIOF.salesperson_name}</td>
            <td><b>To</b></td>
            <td>
              <input
                name="department_to"
                value={iofForm.department_to || ""}
                onChange={handleIOFChange}
              />
            </td>
          </tr>

          <tr>
            <td><b>Customer Name</b></td>
            <td colSpan="3">
              <input
                name="customer_name"
                value={iofForm.customer_name || ""}
                onChange={handleIOFChange}
              />
            </td>
          </tr>

          <tr>
            <td><b>Address</b></td>
            <td colSpan="3">
              <textarea
                name="address"
                value={iofForm.address || ""}
                onChange={handleIOFChange}
              />
            </td>
          </tr>

          <tr>
            <td><b>GSTIN</b></td>
            <td>
              <input
                name="gst_no"
                value={iofForm.gst_no || ""}
                onChange={handleIOFChange}
              />
            </td>
            <td><b>PAN No</b></td>
            <td>
              <input
                name="pan_no"
                value={iofForm.pan_no || ""}
                onChange={handleIOFChange}
              />
            </td>
          </tr>

          <tr>
            <td><b>Contact Person</b></td>
            <td>
              <input
                name="contact_person"
                value={iofForm.contact_person || ""}
                onChange={handleIOFChange}
              />
            </td>
            <td><b>Email</b></td>
            <td>
              <input
                name="email"
                value={iofForm.email || ""}
                onChange={handleIOFChange}
              />
            </td>
          </tr>

          <tr>
            <td><b>Phone</b></td>
            <td>
              <input
                name="phone"
                value={iofForm.phone || ""}
                onChange={handleIOFChange}
              />
            </td>
            <td><b>Vendor Code</b></td>
            <td>
              <input
                name="vendor_code"
                value={iofForm.vendor_code || ""}
                onChange={handleIOFChange}
              />
            </td>
          </tr>

          <tr>
            <td><b>Customer PO No</b></td>
            <td>
              <input
  type="text"
  name="po_no"  // 🔥 EXACT SAME NAME
  value={iofForm.po_no || ""}
  onChange={handleIOFChange}
/>
            </td>
            <td><b>PO Date</b></td>
            <td>
<input
  type="date"
  name="po_date"
  value={iofForm.po_date?.split("T")[0] || ""}
  onChange={handleIOFChange}
/>
            </td>
          </tr>

          <tr>
            <td><b>Remarks</b></td>
            <td colSpan="3">
              <textarea
                name="remarks"
                value={iofForm.remarks || ""}
                onChange={handleIOFChange}
              />
            </td>
          </tr>

        </tbody>
      </table>
      {/* ================= TERMS & CONDITIONS ================= */}
<h4 style={{ marginTop: "20px" }}>Terms & Conditions</h4>

<table className="iof-table">
  <tbody>

    <tr>
      <td><b>Price Terms</b></td>
      <td>
        <input
          name="price_terms"
          value={iofForm.price_terms || ""}
          onChange={handleIOFChange}
        />
      </td>
    </tr>

   <tr>
  <td><b>FAT Required</b></td>
  <td>
    <select
      name="fat_required"
      value={iofForm.fat_required || "NO"}
      onChange={handleIOFChange}
    >
      <option value="NO">NO</option>
      <option value="YES">YES</option>
    </select>
  </td>
</tr>

{iofForm.fat_required === "YES" && (
<tr>
  <td><b>FAT Details</b></td>
  <td>
    <textarea
      name="fat_details"
      value={iofForm.fat_details}
      onChange={handleIOFChange}
    />
  </td>
</tr>
)}

<tr>
  <td><b>PBG / ABG / EMD</b></td>
  <td>
    <input
      name="pbg_abg_emd"
      value={iofForm.pbg_abg_emd || ""}
      onChange={handleIOFChange}
    />
  </td>
</tr>

    <tr>
      <td><b>Packing Type</b></td>
      <td>
        <input
          name="packing_forwarding"
          value={iofForm.packing_forwarding || ""}
          onChange={handleIOFChange}
        />
      </td>
    </tr>

    <tr>
      <td><b>Payment Terms</b></td>
      <td>
        <input
          name="payment_terms"
          value={iofForm.payment_terms || ""}
          onChange={handleIOFChange}
        />
      </td>
    </tr>

    <tr>
      <td><b>Delivery Schedule</b></td>
      <td>
        <input
          type="date"
          name="delivery_schedule"
          value={iofForm.delivery_schedule || ""}
          onChange={handleIOFChange}
        />
      </td>
    </tr>

    <tr>
      <td><b>Delivery Address</b></td>
      <td>
        <textarea
          name="delivery_address"
          value={iofForm.delivery_address || ""}
          onChange={handleIOFChange}
        />
      </td>
    </tr>

    <tr>
      <td><b>Installation & Commissioning</b></td>
      <td>
        <textarea
          name="installation"
          value={iofForm.installation || ""}
          onChange={handleIOFChange}
        />
      </td>
    </tr>

    <tr>
      <td><b>Software Version</b></td>
      <td>
        <input
          name="software"
          value={iofForm.software || ""}
          onChange={handleIOFChange}
        />
      </td>
    </tr>

    <tr>
      <td><b>Special Instruction</b></td>
      <td>
        <textarea
          name="special_instruction"
          value={iofForm.special_instruction || ""}
          onChange={handleIOFChange}
        />
      </td>
    </tr>

    <tr>
      <td><b>Certification</b></td>
      <td>
        <input
          name="certification"
          value={iofForm.certification || ""}
          onChange={handleIOFChange}
        />
      </td>
    </tr>
    <tr>
  <td><b>End User</b></td>
  <td>
    <input
      name="end_user"
      value={iofForm.end_user}
      onChange={handleIOFChange}
    />
  </td>
</tr>
    <tr>
      <td><b>Project</b></td>
      <td>
        <input
          name="project"
          value={iofForm.project || ""}
          onChange={handleIOFChange}
        />
      </td>
    </tr>

    <tr>
      <td><b>Expected Qty</b></td>
      <td>
        <input
          type="number"
          name="expected_qty"
          value={iofForm.expected_qty || ""}
          onChange={handleIOFChange}
        />
      </td>
    </tr>
    <tr>
  <td><b>Expected Time Period</b></td>
  <td>
    <input
      name="expected_period"
      value={iofForm.expected_period}
      onChange={handleIOFChange}
    />
  </td>
</tr>
    <tr>
      <td><b>Warranty</b></td>
      <td>
        <input
          name="warranty"
          value={iofForm.warranty || ""}
          onChange={handleIOFChange}
        />
      </td>
    </tr>

  </tbody>
</table>


{/* ================= ORDER DETAILS (BOM) ================= */}
<h4 style={{ marginTop: "20px" }}>Order Details</h4> 
<table className="iof-order-table"> 
  <thead>
     <tr>
       <th>Sr No</th>
       <th>Product Description</th>
       <th>Per Unit Qty</th>
        <th>Qty</th> <th>Rate</th> 
        <th>Total</th> </tr> 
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
           
           <td>
  {price.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR"
  })}
</td>

<td>
  {total.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR"
  })}
</td>
            </tr> ); }) : ( 
              <tr> 
                <td colSpan="5" style={{ textAlign: "center" }}> No selected BOM items </td> 
                </tr> )} 
                </tbody> 
                {/* 🔥 GRAND TOTAL */}
                 <tfoot> <tr> 
                  <td colSpan="5" style={{ textAlign: "right" }}>
                     <b>Grand Total</b> </td>
                      <td>
  <b>
    {bomItems
      .reduce(
        (sum, i) =>
          sum +
          Number(i.per_unit_qty || 0) * Number(i.quantity || 0) * Number(i.item_price || 0),
        0
      )
      .toLocaleString("en-IN", {
        style: "currency",
        currency: "INR"
      })}
  </b>
</td>
                            </tr> 
                            </tfoot> 
                            </table>

     <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
  <button className="save-btn" onClick={handleSaveIOF}>
    <FaSave /> Save
  </button>

 {iofForm.approval_status !== "PENDING_APPROVAL" &&
 iofForm.approval_status !== "APPROVED" && (
  <button
    className="send-btn"
    onClick={handleSendIOFEmail}
    style={{ background: "#28a745", color: "#fff" }}
  >
    📧 Send For Approval
  </button>
)}
       <button
  className="save-btn"
  onClick={exportIOFToExcel}
  style={{ background: "#007bff", color: "#fff" }}
>
  📊 Export Excel
</button>
</div>
    </div>
  </div>
)}
    {viewModalOpen && viewProject && (
  <div
    className="modal-overlay"
    onClick={(e)=>{
      if(e.target.classList.contains("modal-overlay")){
        closeViewModal();
      }
    }}
  >
    <div className="modal-content project-details-modal">
      <div className="modal-header-actions">
      <button className="modal-back-btn" onClick={closeViewModal}>
          <FaArrowLeft />
      </button>
      </div>
      <h3>Project Details</h3>

      {/* 🔥 NEW WRAPPER */}
      <div className="view-modal-body">

        {/* LEFT SIDE */}
        <div className="details-section">
          <h4>Project Info</h4>

          <div className="details-grid">

            <span>Project No</span>
            <strong>{viewProject.project_no}</strong>

            <span>Title</span>
            <strong>{viewProject.project_title}</strong>

            <span>Customer</span>
            <strong>
              {customers.find(c=>c.id===viewProject.customer_id)?.customer_name || "-"}
            </strong>

            <span>Product</span>
            <strong>
              {products.find(p=>p.id===viewProject.product_id)?.product_name || "-"}
            </strong>

            <span>Enquiry Date</span>
            <strong>
              {viewProject.order_month
                ? new Date(viewProject.order_month).toLocaleDateString("en-CA")
                : "-"}
            </strong>

            <span>Order Quantity</span>
            <strong>{viewProject.order_quantity}</strong>

            <span>Temperature</span>
            <strong>{viewProject.temperature || 0}</strong>

            <span>Booking Status</span>
            <strong>{viewProject.order_booking_status}</strong>

            <span>Created</span>
<strong>
  {viewProject.created_at
    ? viewProject.created_at.slice(0,10)
    : "-"}
</strong>

{/* 🔥 NEW FIELD */}
<span>Total BOM Cost</span>
<strong>
  {totalBOMCost > 0 
    ? `₹ ${totalBOMCost.toLocaleString("en-IN")}` 
    : "No BOM added"}
</strong>

          </div>
        </div>

        {/* RIGHT SIDE (moved here) */}
        <div className="details-section remarks-side">
          <h4>Remarks</h4>

          <p className="remarks-box">
            {viewProject.project_remark || "No remarks added"}
          </p>
        </div>

      </div>

      {/* BUTTONS SAME */}
      <div className="project-action-buttons">

        <button
          className="bom-btn"
          onClick={() => openBOMModal(viewProject)}
        >
          <FaBoxes/> View BOM
        </button>
        <button
          className="followup-btn"
          onClick={() => { openFollowUpModal(viewProject) }}
        >
          <FaBell /> Follow-up
        </button>
         {(
  Number(viewProject?.temperature) >= 100
) && (
  <button
    className="save-btn"
    onClick={() => openDocumentModal(viewProject)}
    style={{ background: "#6f42c1", color: "#fff" }}
  >
    📎 Upload Documents
  </button>
)}
        <button
  className="iof-btn"
  onClick={() => {
    if (Number(viewProject.temperature) !== 100) {
      toast.info("IOF can only be created when Temperature is 100 and project is BOOKED.");
      return;
    }

    if (viewProject.has_delivery_plan) {
      toast.warning("IOF cannot be created after delivery planning is done.");
      return;
    }

    openIOFModal(viewProject);
  }}
>
  <FaFileAlt /> IOF
</button>

        <button
          className="delivery-btn"
          onClick={() => openDeliveryModal(viewProject)}
        >
          <FaTruck /> Plan Delivery
        </button>

      </div>

    </div>
  </div>
)}

{followUpModalOpen && selectedProjectForFollowUp && (
  <div
    className="modal-overlay"
    onClick={(e) => {
      if (e.target.classList.contains("modal-overlay")) setFollowUpModalOpen(false);
    }}
  >
    <div className="modal-content medium-modal">
      <div className="modal-header-actions">
      <button
        className="modal-back-btn"
        onClick={closeFollowUpModal}
      >
          <FaArrowLeft />
      </button>
      </div>
      <h3>Follow-up Details - {selectedProjectForFollowUp.project_title}
      </h3>

      {/* -------------------- FOLLOW-UP HISTORY TABLE -------------------- */}
{followUps.length > 0 ? (
  <table className="followup-history-table">
    <thead>
      <tr>
        <th>Sr No</th>
        <th>Date</th>
        <th>Temperature</th>
        <th>Remark</th>
      </tr>
    </thead>
    <tbody>
      {followUps.map((f, idx) => (
        <tr key={f.id || idx}>
          <td>{idx + 1}</td>
          <td>{f.follow_up_date ? new Date(f.follow_up_date).toLocaleDateString("en-CA") : "-"}</td>
          <td>{f.temperature || 0}</td>
          <td>{f.remark || "-"}</td>
        </tr>
      ))}
    </tbody>
  </table>
) : (
  <p>No follow-ups yet.</p>
)}
{/* -------------------- NEW FOLLOW-UP FORM -------------------- */}
      {!isLocked && (
        <div className="new-followup-form">
          <h4>New Follow-up</h4>

          <div className="form-row">
            <div className="form-group">
              <label>Date</label>
              <input
                type="date"
                name="follow_up_date"
                value={followUpForm.follow_up_date || ""}
                onChange={handleFollowUpChange}
              />
              <label>Next Follow-up Date</label>
              <input
  type="date"
  name="next_followup_date"
  value={followUpForm.next_followup_date}
  onChange={handleFollowUpChange}
/>
            </div>

           <div className="form-group">
  <label>Status</label>

  <select
  name="order_booking_status"
  value={followUpForm.order_booking_status}
  onChange={handleFollowUpChange}
>
  <option value="BIDDING">BIDDING</option>
  <option value="LEAD">LEAD</option>
  <option value="SUBMITTED">SUBMITTED</option>
  <option value="ALLOTTED_TO_CUSTOMER">
    ALLOTTED TO CUSTOMER
  </option>
  <option value="UNDER_NEGOTIATION">
    UNDER NEGOTIATION
  </option>
  <option value="BOOKED">BOOKED</option>
  <option value="UNDER_EXECUTION">
    UNDER EXECUTION
  </option>
</select>

  {/* Auto temp display */}
  <input
    type="number"
    value={followUpForm.temperature || ""}
    readOnly
    placeholder="Temperature"
  />
</div>
          </div>

          <div className="form-group">
            <label>Remark</label>
            <textarea
              name="remark"
              value={followUpForm.remark || ""}
              onChange={handleFollowUpChange}
              rows={3}
            />
          </div>

          <div className="form-buttons">
            <button type="button" className="followup-btn" onClick={saveFollowUp}>
              <FaPlus /> Add 
            </button>
          </div>
        </div>
      )}

      {isLocked && <p className="locked-msg">Follow-up closed (Temperature = 100)</p>}
    </div>
  </div>
)}
{/* ================= DOCUMENT MODAL ================= */}
{documentModalOpen && viewProject && (
  <div
    className="modal-overlay"
    onClick={(e) => {
      if (e.target.classList.contains("modal-overlay")) {
        setDocumentModalOpen(false);
      }
    }}
  >
    <div className="modal-content small-modal">

      {/* HEADER */}
      <div className="modal-header-actions">
        <button
          className="modal-back-btn"
          onClick={() => setDocumentModalOpen(false)}
        >
          <FaArrowLeft />
        </button>
      </div>

      <h3>Upload Documents</h3>

      {/* ================= UPLOAD TABLE ================= */}
      <table className="iof-table">
        <tbody>

          {/* PURCHASE ORDER */}
          <tr>
            <td><b>Purchase Order</b></td>
            <td>
              <input
                type="file"
                onChange={(e) =>
                  setSelectedFiles((prev) => ({
                    ...prev,
                    purchase_order_file: e.target.files[0],
                  }))
                }
              />
            </td>
          </tr>

          {/* IOF */}
          <tr>
            <td><b>IOF File</b></td>
            <td>
              <input
                type="file"
                onChange={(e) =>
                  setSelectedFiles((prev) => ({
                    ...prev,
                    iof_file: e.target.files[0],
                  }))
                }
              />
            </td>
          </tr>

          {/* QUOTATION */}
          <tr>
            <td><b>Offer / Quotation</b></td>
            <td>
              <input
                type="file"
                onChange={(e) =>
                  setSelectedFiles((prev) => ({
                    ...prev,
                    quotation_file: e.target.files[0],
                  }))
                }
              />
            </td>
          </tr>
          {/* PROJECT COSTING */}
<tr>
  <td><b>Project Costing</b></td>
  <td>
    <input
      type="file"
      onChange={(e) =>
        setSelectedFiles((prev) => ({
          ...prev,
          costing_file: e.target.files[0],
        }))
      }
    />
  </td>
</tr>

        </tbody>
      </table>

      {/* ================= UPLOAD BUTTON ================= */}
      <div style={{ textAlign: "center", marginTop: "20px" }}>
        <button
          className="save-btn"
          onClick={handleUploadDocuments}
        >
          Upload
        </button>
      </div>

      {/* ================= UPLOADED FILES ================= */}
      <div style={{ marginTop: "35px" }}>
        <h3>Uploaded Documents</h3>

        {/* PURCHASE ORDER */}
        <div className="uploaded-doc-row">
          <span>Purchase Order</span>

          {viewProject?.purchase_order_file ? (
            <div
              style={{
                display: "flex",
                gap: "10px",
                alignItems: "center",
              }}
            >
              <a
                href={`${process.env.REACT_APP_API_URL}/uploads/${viewProject.purchase_order_file}`}
                target="_blank"
                rel="noreferrer"
              >
                View File
              </a>

              <button
                className="delete-btn"
                onClick={() =>
                  handleDeleteDocument("purchase_order_file")
                }
              >
                Delete
              </button>
            </div>
          ) : (
            <span>No File</span>
          )}
        </div>

        {/* QUOTATION */}
        <div className="uploaded-doc-row">
          <span>Quotation</span>

          {viewProject?.quotation_file ? (
            <div
              style={{
                display: "flex",
                gap: "10px",
                alignItems: "center",
              }}
            >
              <a
                href={`${process.env.REACT_APP_API_URL}/uploads/${viewProject.quotation_file}`}
                target="_blank"
                rel="noreferrer"
              >
                View File
              </a>

              <button
                className="delete-btn"
                onClick={() =>
                  handleDeleteDocument("quotation_file")
                }
              >
                Delete
              </button>
            </div>
          ) : (
            <span>No File</span>
          )}
        </div>

        {/* IOF */}
        <div className="uploaded-doc-row">
          <span>IOF</span>

          {viewProject?.iof_file ? (
            <div
              style={{
                display: "flex",
                gap: "10px",
                alignItems: "center",
              }}
            >
              <a
                href={`${process.env.REACT_APP_API_URL}/uploads/${viewProject.iof_file}`}
                target="_blank"
                rel="noreferrer"
              >
                View File
              </a>

              <button
                className="delete-btn"
                onClick={() =>
                  handleDeleteDocument("iof_file")
                }
              >
                Delete
              </button>
            </div>
          ) : (
            <span>No File</span>
          )}
        </div>
        {/* COSTING FILE */}
<div className="uploaded-doc-row">
  <span>Project Costing</span>

  {viewProject?.costing_file ? (
    <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
      <a
        href={`${process.env.REACT_APP_API_URL}/uploads/${viewProject.costing_file}`}
        target="_blank"
        rel="noreferrer"
      >
        View File
      </a>

      <button
        className="delete-btn"
        onClick={() => handleDeleteDocument("costing_file")}
      >
        Delete
      </button>
    </div>
  ) : (
    <span>No File</span>
  )}
</div>

      </div>
    </div>
  </div>
)}
{historyModalOpen && (
  <div
    className="delivery-modal-overlay"
    onClick={() => setHistoryModalOpen(false)}
  >
    <div
      className="delivery-modal-content"
      onClick={(e) => e.stopPropagation()}
    >

      <h3>Delivery History</h3>

      <table className="delivery-table">

        <thead>
          <tr>
            <th>Version</th>
            <th>Delivery Date</th>
            <th>Planned Qty</th>
            <th>Delivered Qty</th>
            <th>Status</th>
            <th>Edited At</th>
          </tr>
        </thead>

        <tbody>

          {deliveryHistory.map((h, index) => (

            <tr key={h.id}>

              <td>
                {h.is_latest === 1 ? "Current" : "Old"}
              </td>

              <td>
                {h.delivery_month
                  ? new Date(h.delivery_month)
                      .toLocaleDateString("en-GB")
                  : "-"}
              </td>

              <td>{h.delivery_quantity}</td>

              <td>{h.delivered_quantity}</td>

              <td>{h.status}</td>

              <td>
                {h.edited_at
                  ? new Date(h.edited_at)
                      .toLocaleString("en-GB")
                  : "-"}
              </td>

            </tr>

          ))}

        </tbody>

      </table>

      <div className="delivery-modal-buttons">
        <button onClick={() => setHistoryModalOpen(false)}>
          Close
        </button>
      </div>

    </div>
  </div>
)}
<ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
}
