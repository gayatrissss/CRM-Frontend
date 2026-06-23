import { useEffect, useState, useCallback } from "react";
import API from "../api/api";
import { getProjectBOM } from "../api/api";
import "../styles/SalesProjects.css";
import * as XLSX from "xlsx";

import { useRef } from "react";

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


  // BOM SEARCH + PAGINATION
const [, setAllDeliveries] = useState([]);


const [viewBomItems, setViewBomItems] = useState([]);
const [projectRows, setProjectRows] = useState([
{
  project_title: "",
  customer_id: "",
  product_id: "",
  order_quantity: "",
  per_unit_value: "",
  total_value: "",
  created_by: "",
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
const [iofModalOpen, setIOFModalOpen] = useState(false);
const [selectedProjectForIOF, setSelectedProjectForIOF] = useState(null);
const [isSubmitting, setIsSubmitting] = useState(false);
const [approvalLoading, setApprovalLoading] = useState(false);
const [documentModalOpen, setDocumentModalOpen] = useState(false);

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
// Open Follow-up modal from View modal
const openFollowUpModal = async (project) => {
  setSelectedProjectForFollowUp(project);

  try {
    const res = await API.get(`/followups/${project.id}`);
    setFollowUps(res.data.data || []);
  } catch (err) {
    console.error("Follow-up fetch error:", err);
    setFollowUps([]);
  }

  // always fresh form
  setFollowUpForm({
    order_booking_status: "",
    temperature: "",
    follow_up_date: "",
    next_followup_date: "",
    remark: ""
  });

  setFollowUpModalOpen(true);
};

const statusTemperatureMap = {
  BIDDING: 0,
  LEAD: 10,
  SUBMITTED: 25,
  ALLOTTED_TO_CUSTOMER: 50,
  UNDER_NEGOTIATION: 75,
  BOOKED: 100,
  UNDER_EXECUTION: 100,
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
      order_booking_status: "LEAD",
      temperature: "",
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
  

  const clonedItems = await loadBOMItems(project);
  setBomItems(clonedItems);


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
      created_by: proj.created_by || "",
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
      created_by: "",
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
        created_by: row.created_by,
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
        created_by: "",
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


  // ================= SEARCH =================
  const finalSearch = search ? search : globalSearch;
  const searchValue = (finalSearch || "").trim().toLowerCase();

  const filteredProjects = projects.filter((p) => {
    const customer = customers.find((c) => Number(c.id) === Number(p.customer_id));
    const product = products.find((pr) => Number(pr.id) === Number(p.product_id));
    return (
      p.project_title?.toLowerCase().includes(searchValue) ||
      customer?.customer_name?.toLowerCase().includes(searchValue) ||
      product?.product_name?.toLowerCase().includes(searchValue) ||
      p.order_booking_status?.toLowerCase().includes(searchValue)
    );
  });

const openIOFModal = async (project) => {
  if (Number(project.temperature) !== 100) {
    toast.info("IOF can only be created when Temperature is 100 and project is BOOKED.");
    return;
  }

  setSelectedProjectForIOF(project);
  setIOFModalOpen(true);

  try {
    const res = await API.get(`/iof/project/${project.id}`);
    console.log("IOF API:", res.data);

    const iofData = res.data?.data || {};

    // 🔥 BOM FETCH (IMPORTANT)
    const items = await getProjectBOM(project.id);

    // Filter selected items and attach product_code + hsn_code
    const selectedItems = items
      .filter(item => Number(item.is_selected) === 1)
      .map(item => ({
        ...item,
        product_code: item.product_code || "", // from products table
        hsn_code: item.hsn_code || "",         // from items_master
      }));
    setBomItems(selectedItems); // 🔥 ONLY SELECTED

    // 🔹 Normalize FAT Required to "YES" or "NO"
    const fatRequiredNormalized =
      iofData?.fat_required === "YES" || iofData?.fat_required === true
        ? "YES"
        : "NO";

    setIofForm({
      iof_no: iofData?.iof_no || "",
      department_to: iofData?.department_to || "",
      vendor_code: iofData?.vendor_code || "",
      iof_date: formatDateForInput(iofData?.iof_date),
po_date: formatDateForInput(iofData?.po_date),
      po_no: iofData?.po_no || "",
      remarks: iofData?.remarks || "",

      // ✅ CUSTOMER
      customer_name: iofData?.customer_name || "",
      pan_no: iofData?.pan_no || "",
      gst_no: iofData?.gst_no || "",
      address: iofData?.customer_address || "",
      contact_person: iofData?.contact_person || "",
      email: iofData?.email || "",
      phone: iofData?.phone || "",

      // ✅ TERMS
      price_terms: iofData?.price_terms || "",
      tax_info: iofData?.tax_info || "",
      packing_forwarding: iofData?.packing_forwarding || "",
      payment_terms: iofData?.payment_terms || "",

      // ✅ DELIVERY
      delivery_schedule: formatDateForInput(iofData?.delivery_schedule),
      delivery_address: iofData?.delivery_address || "",

      // ✅ EXTRA
      installation: iofData?.installation || "",
      software: iofData?.software || "",
      special_instruction: iofData?.special_instruction || "",
      certification: iofData?.certification || "",

      project: iofData?.project_name || "",
      expected_qty: iofData?.expected_qty || "",
      warranty: iofData?.warranty || "",

      // 🔹 FAT
      fat_required: fatRequiredNormalized,
      fat_details: fatRequiredNormalized === "YES" ? iofData?.fat_details || "" : "",

      // 🔹 Bank Guarantee / PBG/ABG/EMD
      pbg_abg_emd: iofData?.pbg_abg_emd || "",

      end_user: iofData?.end_user || "",
      expected_period: iofData?.expected_period || "",
      approval_status: iofData?.approval_status || "PENDING_APPROVAL",
      rejection_reason: iofData?.rejection_reason || "",
    });

  } catch (err) {
    console.error("IOF fetch error:", err);

    setIofForm({
      iof_no: project.iof_no || "",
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
      fat_required: "NO",
      fat_details: "",
      pbg_abg_emd: "",
      approval_status: "PENDING_APPROVAL",
      rejection_reason: "",
    });
  }
};
const handleIOFChange = (e) => {
  const { name, value } = e.target;
  setIofForm(prev => ({ ...prev, [name]: value }));
};

const handleSaveIOF = async () => {
  if (!selectedProjectForIOF?.id) return;

  try {
    const payload = {
      project_id: selectedProjectForIOF.id,
      customer_id: selectedProjectForIOF.customer_id,

      // 🔹 BASIC
      iof_no: iofForm.iof_no || null,
      iof_date: iofForm.iof_date || null,
      department_to: iofForm.department_to || null,
      vendor_code: iofForm.vendor_code || null,

      // 🔹 PO
      po_no: iofForm.po_no || null,
      po_date: iofForm.po_date || null,

      // 🔹 CUSTOMER
      customer_name: iofForm.customer_name || null,
      customer_address: iofForm.address || null,
      gst_no: iofForm.gst_no || null,
      pan_no: iofForm.pan_no || null,
      contact_person: iofForm.contact_person || null,
      email: iofForm.email || null,
      phone: iofForm.phone || null,

      // 🔹 OTHER
      remarks: iofForm.remarks || null,

      // 🔥 TERMS (DB MATCHED NAMES)
      price_terms: iofForm.price_terms || null,
      tax_info: iofForm.gst_terms || null,
      packing_forwarding: iofForm.packing_forwarding || null,
      payment_terms: iofForm.payment_terms || null,
      delivery_schedule: iofForm.delivery_schedule || null,
      delivery_address: iofForm.delivery_address || null,
      installation: iofForm.installation || null,
      software: iofForm.software || null,
      special_instruction: iofForm.special_instruction || null,
      certification: iofForm.certification || null,
      project_name: iofForm.project || null,
      expected_qty: iofForm.expected_qty || null,
      warranty: iofForm.warranty || null,
      fat_required: iofForm.fat_required || "NO",
fat_details: iofForm.fat_details || null,
pbg_abg_emd: iofForm.pbg_abg_emd || null,
end_user: iofForm.end_user || null,
expected_period: iofForm.expected_period || null,
approval_status: iofForm.approval_status || "PENDING_APPROVAL",
rejection_reason: iofForm.rejection_reason || "",
      // 🔥 BOM ITEMS (IMPORTANT)
      bom_items: bomItems.map(item => ({
    item_id: item.item_id,                 // from BOM
    product_id: selectedProjectForIOF.product_id, // from project
    item_name: item.item_name,
    quantity: Number(item.quantity || 0),
    item_price: Number(item.item_price || 0)
  }))
    };

    console.log("SENDING:", payload);

    await API.post(`/iof`, payload);

    fetchData();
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
    const payload = {
      project_id: selectedProjectForIOF.id,
      customer_id: selectedProjectForIOF.customer_id,

      iof_no: iofForm.iof_no || null,
      iof_date: iofForm.iof_date || null,
      department_to: iofForm.department_to || null,
      vendor_code: iofForm.vendor_code || null,

      po_no: iofForm.po_no || null,
      po_date: iofForm.po_date || null,

      customer_name: iofForm.customer_name || null,
      customer_address: iofForm.address || null,
      gst_no: iofForm.gst_no || null,
      pan_no: iofForm.pan_no || null,
      contact_person: iofForm.contact_person || null,
      email: iofForm.email || null,
      phone: iofForm.phone || null,

      remarks: iofForm.remarks || null,

      price_terms: iofForm.price_terms || null,
      tax_info: iofForm.gst_terms || null,
      packing_forwarding: iofForm.packing_forwarding || null,
      payment_terms: iofForm.payment_terms || null,
      delivery_schedule: iofForm.delivery_schedule || null,
      delivery_address: iofForm.delivery_address || null,
      installation: iofForm.installation || null,
      software: iofForm.software || null,
      special_instruction: iofForm.special_instruction || null,
      certification: iofForm.certification || null,
      project_name: iofForm.project || null,
      expected_qty: iofForm.expected_qty || null,
      warranty: iofForm.warranty || null,
      fat_required: iofForm.fat_required || "NO",
fat_details: iofForm.fat_details || null,
pbg_abg_emd: iofForm.pbg_abg_emd || null,
end_user: iofForm.end_user || null,
expected_period: iofForm.expected_period || null,


      // 🔥 BOM ALSO SEND (important for email)
      bom_items: bomItems.map(item => ({
        item_name: item.item_name,
        quantity: Number(item.quantity || 0),
        item_price: Number(item.item_price || 0)
      }))
    };

    // ✅ SAVE
    await API.post(`/iof`, payload);

    // ✅ SEND EMAIL
    await API.post(`/iof/send-email/${selectedProjectForIOF.id}`);

    toast.success("IOF Email Sent Successfully ✅");

  } catch (err) {
    console.error("Email error:", err);
    toast.error("Failed to send email ❌");
  }
};
const handleApproveIOF = async () => {
  try {

    setApprovalLoading(true);

    await API.post(
      `/iof/approve/${selectedProjectForIOF.id}`
    );

    toast.success("IOF Approved ✅");

    setIofForm(prev => ({
      ...prev,
      approval_status: "APPROVED"
    }));

    fetchData();

  } catch (err) {

    console.error(err);

    toast.error("Approval failed ❌");

  } finally {

    setApprovalLoading(false);

  }
};
const handleRejectIOF = async () => {

  try {

    if (!iofForm.rejection_reason?.trim()) {

      toast.error("Please enter rejection reason");

      return;
    }

    await API.post(
      `/iof/reject/${selectedProjectForIOF.id}`,
      {
        reason: iofForm.rejection_reason
      }
    );

    toast.success("IOF rejected successfully");

    fetchData();

    openIOFModal(selectedProjectForIOF);

  } catch (err) {

    console.error(err);

    toast.error("Reject failed ❌");
  }
};
const closeFollowUpModal = () => {
  setFollowUpModalOpen(false);
  setSelectedProjectForFollowUp(null);

  refreshViewProject(); // 🔥 ADD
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
})); // ✅ API call AFTER validation 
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



const handleSaveBOM = async () => {
  try {
    const payload = bomItems.map(item => ({
      item_id: item.item_id,
      quantity: Number(item.quantity || 0),
      item_price: Number(item.item_price || 0),
      unit_cost: Number(item.unit_cost || 0),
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
const getInitials = (name = "") => {
  return name
    .split(" ")
    .map(word => word[0])
    .join("")
    .toUpperCase();
};
const user = JSON.parse(localStorage.getItem("user"));
const canAddFollowUp =
  user?.role === "ADMIN" ||
  selectedProjectForFollowUp?.salesperson_id === user?.id;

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

 <BOMModal
  bomModalOpen={bomModalOpen}
  selectedProjectForBOM={selectedProjectForBOM}
  bomItems={bomItems}
  setBomItems={setBomItems}
  closeBOMModal={closeBOMModal}
  handleSaveBOM={handleSaveBOM}
/>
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
          disabled={d.is_completed === 1}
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
          disabled={d.is_completed === 1}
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
  <div className="project-row tableheader">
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
{/* ================= IOF MODAL ================= */}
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
      <div
  style={{
    marginBottom: "15px",
    padding: "10px",
    borderRadius: "8px",
    background:
      iofForm.approval_status === "APPROVED"
        ? "#d4edda"
        : iofForm.approval_status === "REJECTED"
        ? "#f8d7da"
        : "#fff3cd",
    color:
      iofForm.approval_status === "APPROVED"
        ? "#155724"
        : iofForm.approval_status === "REJECTED"
        ? "#721c24"
        : "#856404",
    fontWeight: "bold",
    textAlign: "center"
  }}
>
  Status: {iofForm.approval_status || "PENDING_APPROVAL"}
</div>
{iofForm.approval_status === "REJECTED" && (
  <div
    style={{
      marginTop: "15px",
      padding: "10px",
      background: "#ffe5e5",
      border: "1px solid red",
      borderRadius: "6px",
      color: "#b00000"
    }}
  >
    <b>Rejection Reason:</b>

    <div style={{ marginTop: "5px" }}>
      {iofForm.rejection_reason || "No reason provided"}
    </div>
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

  {/* 🔥 GRAND TOTAL */}
  <tfoot>
  <tr>
    <td colSpan="5" style={{ textAlign: "right" }}>
      <b>Grand Total</b>
    </td>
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
{iofForm.approval_status !== "APPROVED" && (
  <div style={{ marginTop: "20px" }}>

    <textarea
  placeholder="Enter rejection reason"
  value={iofForm.rejection_reason || ""}
  onChange={(e) =>
    setIofForm({
      ...iofForm,
      rejection_reason: e.target.value
    })
  }
  style={{
    width: "100%",
    minHeight: "80px",
    padding: "10px"
  }}
/>

  </div>
)}
     <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
  <button className="save-btn" onClick={handleSaveIOF}>
    <FaSave /> Save
  </button>

  <button
    className="send-btn"
    onClick={handleSendIOFEmail}
    style={{ background: "#28a745", color: "#fff" }}
  >
    📧 Send Email
  </button>
       <button
  className="save-btn"
  onClick={exportIOFToExcel}
  style={{ background: "#007bff", color: "#fff" }}
>
  📊 Export Excel
</button>
{iofForm.approval_status !== "APPROVED" && (
  <button
    onClick={handleApproveIOF}
    disabled={approvalLoading}
    style={{
      background: "#28a745",
      color: "#fff"
    }}
  >
    ✅ Approve
  </button>
)}

{iofForm.approval_status !== "REJECTED" && (
  <button
    onClick={handleRejectIOF}
    disabled={approvalLoading}
    style={{
      background: "#dc3545",
      color: "#fff"
    }}
  >
    ❌ Reject
  </button>
)}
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
<span>Created By</span>
<strong>
  {viewProject.salesperson_name || "-"}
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
      {!isLocked && canAddFollowUp && (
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
  value={followUpForm.order_booking_status || "LEAD"}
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
                {index === 0 ? "Latest" : `V${deliveryHistory.length - index}`}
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
 /* ====================== BOM MODAL ====================== */
function BOMModal({
  bomModalOpen,
  selectedProjectForBOM,
  bomItems,
  setBomItems,
  closeBOMModal,
  handleSaveBOM
}) {
  const [bomSearch, setBomSearch] = useState("");
  const [otherModalOpen, setOtherModalOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
const totals = bomItems.reduce(
  (acc, item) => {
    if (Number(item.is_selected) !== 1) return acc;

    const qty = Number(item.quantity || 0);
    const perUnit = Number(item.per_unit_qty || 0);
    const price = Number(item.item_price || 0);
    const cost = Number(item.unit_cost || 0);

    const totalQty = qty * perUnit;

    acc.totalQty += totalQty; // 🔥 ADD THIS
    acc.totalSales += totalQty * price;
    acc.totalCost += totalQty * cost;
    acc.totalSelected += 1;

    return acc;
  },
  { totalQty: 0, totalSales: 0, totalCost: 0, totalSelected: 0 }
);

  const totalSales = totals.totalSales;
  const totalCost = Math.max(0, totals.totalCost);
  const margin = totalSales - totalCost;
  const marginPercent =
    totalSales > 0 ? ((margin / totalSales) * 100).toFixed(2) : 0;

  const selectedItems = bomItems.filter(item => Number(item.is_selected) === 1)
    .filter(item =>
      (item.item_name || "").toLowerCase().includes(bomSearch.toLowerCase())
    );

  const handleUnitCostChange = (item_id, value) => {
    setBomItems(prev =>
      prev.map(item =>
        item.item_id === item_id
          ? { ...item, unit_cost: Number(value) }
          : item
      )
    );
  };
  const handlePerUnitQtyChange = (item_id, value) => {
  const qty = Number(value || 0);

  setBomItems(prev =>
    prev.map(item =>
      item.item_id === item_id
        ? { ...item, per_unit_qty: qty }
        : item
    )
  );
};
  const formatINR = (num) => {
  const n = Math.round(Number(num)); // 🔥 remove decimals
  if (isNaN(n)) return "0";
  return n.toLocaleString("en-IN");
};
const handleToggleSelect = (item_id) => {
  setBomItems(prev =>
    prev.map(item =>
      item.item_id === item_id
        ? {
            ...item,
            is_selected: item.is_selected === 1 ? 0 : 1 // 🔥 toggle
          }
        : item
    )
  );
};

  if (!bomModalOpen || !selectedProjectForBOM) return null;

  return (
    <>
      <div className="modal-overlay" style={{ zIndex: 1250 }}>
       <div
  className={`modal-content large-modal 
  ${isMaximized ? "maximized-modal" : ""}`}
>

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
<div style={{
  display: "flex",
  gap: "20px",
  marginBottom: "10px",
  fontWeight: "bold"
}}>
  <div>
    Selected: {totals.totalSelected} / {bomItems.length}
  </div>

<div>
 Total Qty: {selectedProjectForBOM?.order_quantity || 0}
</div>
</div>
          <div className="search-box">
            <FaSearch />
            <input
              placeholder="Search..."
              value={bomSearch}
              onChange={(e) => setBomSearch(e.target.value)}
            />
          </div>

          <table className="bom-table">
            <thead>
              <tr>
                <th>Select</th>
                <th>Item</th>
                <th>Per Unit</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
                <th>Cost</th>
                <th>Margin</th>
                <th>%</th>
              </tr>
            </thead>

            <tbody>
              {selectedItems.map(item => {
                const qty = Number(item.quantity || 0);
                const perUnit = Number(item.per_unit_qty ?? 1);
                const price = Number(item.item_price || 0);
                const cost = Number(item.unit_cost || 0);

              const total = qty * perUnit * price;
              const costTotal = qty * perUnit * cost;
              const margin = total - costTotal;

                // ✅ NEW
                const isLoss = costTotal > total;
                const percent =
                  total > 0 ? ((margin / total) * 100).toFixed(2) : 0;
                  

                return (
                  <tr 
                  key={item.id}>
                    <td>
 <input
  type="checkbox"
  checked={Number(item.is_selected) === 1}
  onChange={() => handleToggleSelect(item.item_id)}
  onClick={(e) => e.stopPropagation()}  // 🔥 ye zaroori hai
/>
</td>
                    <td
  onClick={() => handleToggleSelect(item.item_id)}
  style={{ cursor: "pointer" }}
>
  {item.item_name}
</td>
                    <td>
  <input
    type="number"
    value={item.per_unit_qty ?? 1}
    min="0"
    onChange={(e) =>
      handlePerUnitQtyChange(item.item_id, e.target.value)
    }
    style={{ width: "70px" }}
  />
</td>
                    <td>{qty}</td>
                    <td>₹{formatINR(price)}</td>
                    <td>₹{formatINR(total)}</td>
                    <td>
                      <input
                        value={cost}
                        onChange={(e) =>
                          handleUnitCostChange(item.item_id, e.target.value)
                        }
                      />
                    </td>
                    <td style={{ color: isLoss ? "#ef4444" : "#22c55e", fontWeight: "600" }}>
  ₹{formatINR(margin)}
</td>
                    <td style={{ color: isLoss ? "#ef4444" : "#22c55e" }}>
  {percent}%
  {isLoss && (
  <div style={{ color: "#ef4444", fontSize: "12px" }}>
    Loss
  </div>
)}
</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="bom-summary">
            <div>Total: ₹{formatINR(totalSales)}</div>
            <div>Cost: ₹{formatINR(totalCost)}</div>
            <div
  style={{
    color: totalCost > totalSales ? "#ef4444" : "#22c55e",
    fontWeight: "bold"
  }}
>
  Margin: ₹{formatINR(margin)}
  {totalCost > totalSales && " ⚠️ Loss"}
</div>
            <div>%: {marginPercent}</div>
          </div>

         
        </div>
      </div>

      {otherModalOpen && (
        <OtherItemsModal
          bomItems={bomItems}
          setBomItems={setBomItems}
          closeModal={() => setOtherModalOpen(false)}
          selectedProjectForBOM={selectedProjectForBOM}
        />
      )}
    </>
  );
}
function OtherItemsModal({ bomItems, setBomItems, closeModal, selectedProjectForBOM ,handleSaveBOM}) {
  const [search, setSearch] = useState("");
  const [selectedForAdd, setSelectedForAdd] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  // 🔥 ONLY UNSELECTED ITEMS
  const items = bomItems
    .filter(i => i.is_selected === 0)
    .filter(i =>
      (i.item_name || "").toLowerCase().includes(search.toLowerCase())
    );
  const toggleSelect = (id) => {
    setSelectedForAdd(prev =>
      prev.includes(id)
        ? prev.filter(i => i !== id)
        : [...prev, id]
    );
  };
const toggleSelectAll = () => {
  if (selectAll) {
    setSelectedForAdd([]);
  } else {
    setSelectedForAdd(items.map(i => i.item_id));
  }
  setSelectAll(!selectAll);
};
useEffect(() => {
  setSelectAll(selectedForAdd.length === items.length && items.length > 0);
}, [selectedForAdd, items]);
  const handleAdd = () => {
  setBomItems(prev =>
    prev.map(item => {
      if (selectedForAdd.includes(item.item_id)) {
        return {
          ...item,
          is_selected: 1,

          // 🔥 MAIN FIX
         quantity:
  item.quantity || selectedProjectForBOM?.order_quantity || 0,

per_unit_qty:
  item.per_unit_qty || 1,

item_price:
  item.item_price || item.base_price || 0,

          unit_cost: Number(item.unit_cost || 0)
        };
      }
      return item;
    })
  );

  closeModal();
};

const handleFieldChange = (item_id, field, value) => {
  setBomItems(prev =>
    prev.map(item =>
      item.item_id === item_id
        ? {
            ...item,
            [field]: Number(value)
          }
        : item
    )
  );
};

  return (
   <div
  className="modal-overlay"
  style={{ zIndex: 1400 }}
  onClick={(e) => {
    if (e.target.classList.contains("modal-overlay")) {
      closeModal();
    }
  }}
>
      <div
  className={`modal-content large-modal`}
>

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
      onClick={closeModal}
    >
      <FaArrowLeft />
    </button>

    {/* SAVE */}
    <button
      className="modal-save-btn"
      onClick={handleAdd}
    >
      <FaSave />
    </button>

  </div>

 
</div>

        <h3>Add Other BOM Items</h3>

        {/* SEARCH */}
        <div className="search-box">
          <FaSearch />
          <input
            placeholder="Search item..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {/* TABLE SAME AS BOM */}
        <table className="bom-table">
          <thead >
            <tr>
              <input
      type="checkbox"
      checked={selectAll}
      onChange={toggleSelectAll}
    />
              <th>Item</th>
              <th>Per Unit Qty</th>
              <th>Item Qty</th>
              <th>Item Price</th>
            </tr>
          </thead>

          <tbody>
            {items.map(item => {
              const isSelected = selectedForAdd.includes(item.item_id);

const qty = isSelected
  ? Number(item.quantity || selectedProjectForBOM?.order_quantity || 0)
  : "";

/*const perUnit = isSelected
  ? Number(item.per_unit_qty || 1)
  : "";*/

const price = isSelected
  ? Number(item.item_price || item.base_price || 0)
  : "";

              return (
                <tr
 style={{
  cursor: "pointer",
  background: selectedForAdd.includes(item.item_id)
  ? "rgba(59, 130, 246, 0.15)"   // soft blue
  : "transparent", // normal dark but readable

  color: "#e2e8f0",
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
    value={item.per_unit_qty ?? 1}
    disabled={!isSelected}
    onChange={(e) =>
      handleFieldChange(item.item_id, "per_unit_qty", e.target.value)
    }
    style={{
      width: "70px",
      background: isSelected ? "#fff" : "#eee",
      cursor: isSelected ? "text" : "not-allowed"
    }}
  />
</td>
<td>{qty || 0}</td>
<td>{price ? `₹${price.toLocaleString("en-IN")}` : 0}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        
      </div>
    </div>
  );
}