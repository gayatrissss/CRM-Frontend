import { useEffect, useState } from "react";
import { getCustomers, getSegments } from "../api/api";
import "../styles/Users.css"; // same CSS
import { FaSearch, FaUsers, FaCheckCircle, FaTimesCircle } from "react-icons/fa";

export default function Customers({ globalSearch = "" }) {
  const [customers, setCustomers] = useState([]);
  const [segments, setSegments] = useState({}); // map segment_id => segment_name
  const [search, setSearch] = useState(""); // internal search

  // ---------------- Fetch Segments ----------------
  const fetchSegments = async () => {
    try {
      const res = await getSegments();
      const segMap = {};
      res.data.forEach(s => { segMap[s.id] = s.segment_name; });
      setSegments(segMap);
    } catch {
      alert("Failed to fetch segments");
    }
  };

  // ---------------- Fetch Customers ----------------
  const fetchCustomers = async () => {
    try {
      const res = await getCustomers();
      setCustomers(res.data);
    } catch {
      alert("Failed to fetch customers");
    }
  };

  useEffect(() => {
    fetchSegments();
    fetchCustomers();
  }, []);

  // ---------------- Sync globalSearch ----------------
  useEffect(() => {
  if (!search && globalSearch) {
    setSearch(globalSearch);
  }
}, [globalSearch, search]);

  // ---------------- Filtered Customers ----------------
  const finalSearch = (search || globalSearch).trim().toLowerCase();

  const filteredCustomers = customers.filter(c => {
  const name = c.customer_name?.toLowerCase() || "";
  const segment = segments[c.segment_id]?.toLowerCase() || "";
  const contact = c.contact_person?.toLowerCase() || "";
  const phone = c.phone?.toLowerCase() || "";
  const email = c.email?.toLowerCase() || "";
  const address = c.address?.toLowerCase() || "";
  const plantLocation = c.plant_location?.toLowerCase() || "";
  const industryType = c.industry_type?.toLowerCase() || "";
  const active = c.is_active ? "yes" : "no";

  return !finalSearch || 
    name.includes(finalSearch) ||
    segment.includes(finalSearch) ||
    contact.includes(finalSearch) ||
    phone.includes(finalSearch) ||
    email.includes(finalSearch) ||
    address.includes(finalSearch) ||
    plantLocation.includes(finalSearch) ||
    industryType.includes(finalSearch) ||
    active.includes(finalSearch);
});
  
  return (
    <div className="users-container">
      <div className="header-row">
<h3>
  <FaUsers style={{ marginRight: "8px" }} />
  Customers (View Only)
</h3>
  
</div>

      {/* Internal Search Input */}
     <div className="search-box">
  <FaSearch className="search-icon" />

  <input
    type="text"
    placeholder="Search customers by name, segment, contact, phone, email, address..."
    value={search}
    onChange={e => setSearch(e.target.value)}
    className="search-input"
  />
</div>

      <div className="table-wrapper">
        <table>
         <thead>
  <tr>
    <th>ID</th>
    <th>Name</th>
    <th>Segment</th>
    <th>Contact Person</th>
    <th>Phone</th>
    <th>Email</th>
    <th>Address</th>
    <th>GST No</th>
    <th>Website</th>
    <th>Plant Location</th>
    <th>Industry Type</th>
    <th>Active</th>
  </tr>
</thead>
<tbody>
  {filteredCustomers.map(c => (
    <tr key={c.id}>
      <td>{c.id}</td>
      <td>{c.customer_name}</td>
      <td>{segments[c.segment_id] || "-"}</td>
      <td>{c.contact_person || "-"}</td>
      <td>{c.phone || "-"}</td>
      <td>{c.email || "-"}</td>
      <td>{c.address || "-"}</td>
      <td>{c.gst_no || "-"}</td>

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
      </td>

      <td>{c.plant_location || "-"}</td>
      <td>{c.industry_type || "-"}</td>
      <td>
  {c.is_active ? (
    <span style={{ color: "green", display: "flex", alignItems: "center", gap: "5px" }}>
      <FaCheckCircle /> Yes
    </span>
  ) : (
    <span style={{ color: "red", display: "flex", alignItems: "center", gap: "5px" }}>
      <FaTimesCircle /> No
    </span>
  )}
</td>
    </tr>
  ))}
</tbody>
        </table>
      </div>
    </div>
  );
}