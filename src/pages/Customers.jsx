import { useEffect, useState } from "react";
import API from "../api/api";
import "../styles/Users.css";
import * as XLSX from "xlsx";
import { 
  FaEdit, 
  FaTrash, 
  FaPlus, 
  FaFileExcel, 
  FaSearch,
  FaUsers
} from "react-icons/fa";

export default function Customers({ globalSearch =""}) {
  const [customers, setCustomers] = useState([]);
  const [segments, setSegments] = useState([]);
   // eslint-disable-next-line no-unused-vars
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
const [form, setForm] = useState({
  customer_name: "",
  segment_id: "",
  contact_person: "",
  phone: "",
  email: "",
  address: "",
  gst_no: "",
  website: "",
  plant_location: "",
  industry_type: "",
  pan_no: ""   // ✅ ADD THIS
});

  const [editingId, setEditingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const mobileRegex = /^[6-9]\d{9}$/;

  // ------------------------
  // Fetch Customers & Segments
  // ------------------------
  const fetchData = async () => {
    try {
      setLoading(true);
      const [custRes, segRes] = await Promise.all([
        API.get("/customers"),
        API.get("/segments"),
      ]);
      setCustomers(custRes.data);
      setSegments(segRes.data);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ------------------------
  // Handle form input change
  // ------------------------
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const openModal = (customer = null) => {
    setError("");

    if (customer) {
  setEditingId(customer.id);
setForm({
  customer_name: customer.customer_name,
  segment_id: customer.segment_id,
  contact_person: customer.contact_person || "",
  phone: customer.phone || "",
  email: customer.email || "",
  address: customer.address || "",
  gst_no: customer.gst_no || "",
  website: customer.website || "",
  plant_location: customer.plant_location || "",
  industry_type: customer.industry_type || "",
  pan_no: customer.pan_no || ""   // ✅ ADD THIS
});
}
else {
      setEditingId(null);
      setForm({
  customer_name: "",
  segment_id: "",
  contact_person: "",
  phone: "",
  email: "",
  address: "",
  gst_no: "",
  website: "",
  plant_location: "",
  industry_type: "",
  pan_no: ""
});
    }
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
  };

  // ------------------------
  // Submit form (Create/Edit)
  // ------------------------
  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.customer_name || !form.segment_id) {
      setError("Customer Name and Segment are required");
      return;
    }

    if (!form.phone) {
      setError("Mobile number is required");
      return;
    }

    if (!mobileRegex.test(form.phone)) {
      setError("Invalid mobile number. Must be 10 digits and start with 6-9.");
      return;
    }
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

if (form.pan_no && !panRegex.test(form.pan_no)) {
  setError("Invalid PAN number format");
  return;
}
    try {
      if (editingId) {
        await API.put(`/customers/${editingId}`, form);
      } else {
        await API.post("/customers/create", form);
      }

      fetchData();
      closeModal();

    } catch (err) {
  console.log("FULL ERROR =>", err.response?.data);
  setError(
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    "Failed to save customer"
  );
}
  };

  // ------------------------
  // Delete customer
  // ------------------------
  const deleteCustomer = async (id) => {
    if (!window.confirm("Are you sure you want to delete this customer?")) return;
    try {
      await API.delete(`/customers/${id}`);
      fetchData();
    } catch (err) {
      console.error(err);
      setError("Failed to delete customer");
    }
  };
  const finalSearch = search ? search : globalSearch;
const filteredCustomers = customers.filter((c) =>
  c.customer_name?.toLowerCase().includes(finalSearch.toLowerCase()) ||
  c.contact_person?.toLowerCase().includes(finalSearch.toLowerCase()) ||
  c.phone?.includes(finalSearch) ||
  c.email?.toLowerCase().includes(finalSearch.toLowerCase())
);

// ================= EXPORT CUSTOMERS =================
const exportCustomersExcel = () => {
  if (filteredCustomers.length === 0) {
    alert("No customers available to export");
    return;
  }

  const dataToExport = filteredCustomers.map(c => ({
  ID: c.id,
  Name: c.customer_name,
  Segment: segments[c.segment_id] || "-",
  Contact_Person: c.contact_person || "-",
  Phone: c.phone || "-",
  Email: c.email || "-",
  Address: c.address || "-",
  GST_No: c.gst_no || "-",
  PAN_No: c.pan_no || "-",
  Website: c.website ? { f: `HYPERLINK("${c.website.startsWith("http") ? c.website : `https://${c.website}`}","${c.website}")` } : "-",
  Plant_Location: c.plant_location || "-",
Industry_Type: c.industry_type || "-",
  Active: c.is_active ? "Yes" : "No"
}));
  const workbook = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet([]);

  // Company Header
  XLSX.utils.sheet_add_aoa(ws, [["Chemito Infotech Pvt Ltd"]], { origin: "A1" });
  XLSX.utils.sheet_add_aoa(ws, [["Customers Report"]], { origin: "A2" });
  XLSX.utils.sheet_add_json(ws, dataToExport, { origin: "A4" });

  // Auto column width
  const keys = Object.keys(dataToExport[0] || {});
  ws["!cols"] = keys.map(key => ({
    wch: Math.max(
      key.length,
      ...dataToExport.map(row => row[key]?.toString().length || 10)
    ) + 2
  }));

  XLSX.utils.book_append_sheet(workbook, ws, "Customers");

  const today = new Date().toISOString().split("T")[0];

  XLSX.writeFile(workbook, `Customers_Report_${today}.xlsx`);
};


  return (
    <div className={`users-container ${modalOpen ? "modal-open" : ""}`}>
      <h2><FaUsers /> My Customers</h2>
      <button className="create-btn" onClick={() => openModal()}>
  <FaPlus /> Create Customer
</button>
      <button onClick={exportCustomersExcel} className="btn-export">
  <FaFileExcel /> Export Excel
</button>

      {error && <p className="error-text">{error}</p>}
      <div className="search-box">
  <FaSearch className="search-icon"/>
  <input
    type="text"
    placeholder="Search customers..."
    className="search-input"
    value={search}
    onChange={(e) => setSearch(e.target.value)}
  />
</div>
      {/* CUSTOMERS TABLE */}
      <table>
       <thead>
  <tr>
    <th>Name</th>
    <th>Segment</th>
    <th>Contact Person</th>
    <th>Phone</th>
    <th>Email</th>
    <th>Address</th>
    <th>GST No</th>              {/* new */}
    <th>Website</th>             {/* new */}
   <th>Plant Location</th>
<th>Industry Type</th>      {/* new */}
    <th>Actions</th>
  </tr>
</thead>
        <tbody>
  {filteredCustomers.map((c) => {
    const segment = segments.find((s) => s.id === c.segment_id);
    return (
      <tr key={c.id}>
        <td>{c.customer_name}</td>
        <td>{segment ? segment.segment_name : "N/A"}</td>
        <td>{c.contact_person}</td>
        <td>{c.phone}</td>
        <td>{c.email}</td>
        <td>{c.address}</td>
        <td>{c.gst_no || "-"}</td>                 {/* new */}
       <td>
  {c.website ? (
    <a
      href={c.website.startsWith("http") ? c.website : `https://${c.website}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      {c.website}
    </a>
  ) : (
    "-"
  )}
</td>              {/* new */}
        <td>{c.plant_location || "-"}</td>
<td>{c.industry_type || "-"}</td> {/* new */}
        <td>
          <button className="edit-btn" onClick={() => openModal(c)} title="Edit">
  <FaEdit />
</button>

<button className="delete-btn" onClick={() => deleteCustomer(c.id)} title="Delete">
  <FaTrash />
</button>
        </td>
      </tr>
    );
  })}
</tbody>
      </table>

      {/* MODAL */}
      {modalOpen && (
        <div className="customer-modal-overlay">
          <div className="customer-modal-content">
            <h3>{editingId ? "Edit Customer" : "Create Customer"}</h3>

            {error && <p className="error-text">{error}</p>}

            <form onSubmit={submit}>
              <input
                name="customer_name"
                placeholder="Customer Name"
                value={form.customer_name}
                onChange={handleChange}
                required
              />

              <select
                name="segment_id"
                value={form.segment_id}
                onChange={handleChange}
                required
              >
                <option value="">Select Segment</option>
                {segments.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.segment_name}
                  </option>
                ))}
              </select>

              <input
                name="contact_person"
                placeholder="Contact Person"
                value={form.contact_person}
                onChange={handleChange}
              />

              <input
                name="phone"
                placeholder="Mobile"
                maxLength="10"
                value={form.phone}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "");
                  setForm({ ...form, phone: value });
                }}
              />

              <input
                type="email"
                name="email"
                placeholder="Email"
                value={form.email}
                onChange={handleChange}
              />
              <input
  name="gst_no"
  placeholder="GST Number"
  value={form.gst_no}
  onChange={handleChange}
/>
<input
  name="pan_no"
  placeholder="PAN Number"
  value={form.pan_no}
  onChange={(e) => {
    setForm({ ...form, pan_no: e.target.value.toUpperCase() });
  }}
/>
<input
  name="website"
  placeholder="Website"
  value={form.website}
  onChange={handleChange}
/>

<input
  name="plant_location"
  placeholder="Plant Location"
  value={form.plant_location}
  onChange={handleChange}
/>

<input
  name="industry_type"
  placeholder="Industry Type"
  value={form.industry_type}
  onChange={handleChange}
/>
              <input
                name="address"
                placeholder="Address"
                value={form.address}
                onChange={handleChange}
              />

              <div className="customer-modal-buttons">
                <button type="submit">
  <FaPlus /> {editingId ? "Update" : "Create"}
</button>
                <button type="button" className="customer-cancel-btn" onClick={closeModal}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
