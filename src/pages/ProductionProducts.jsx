import { useEffect, useState } from "react";
import API from "../api/api";
import "../styles/Users.css"; // Use same admin table styles

export default function ProductionProducts({ globalSearch = "" }) {
  const [products, setProducts] = useState([]);
  const [segments, setSegments] = useState([]);
  const [search, setSearch] = useState(""); // Local search input

  useEffect(() => {
    fetchData();
  }, []);

  // ✅ Sync global search into local search box
  useEffect(() => {
    if (globalSearch) {
      setSearch(globalSearch);
    }
  }, [globalSearch]);

  const fetchData = async () => {
    try {
      const [prodRes, segRes] = await Promise.all([
        API.get("/products"),
        API.get("/segments"),
      ]);
      setProducts(prodRes.data);
      setSegments(segRes.data);
    } catch (err) {
      console.error("Error fetching products or segments", err);
    }
  };

  // Helper to get segment name from id
  const getSegmentName = (id) => {
    const seg = segments.find((s) => s.id === id);
    return seg ? seg.segment_name : "-";
  };

  // ✅ Combine local and global search
  const finalSearch = (search || globalSearch).trim().toLowerCase();

  const filteredProducts = products.filter((p) => {
    const id = p.id?.toString().toLowerCase() || "";
    const name = p.product_name?.toLowerCase() || "";
    const code = p.product_code?.toLowerCase() || "";
    const segment = getSegmentName(p.segment_id)?.toLowerCase() || "";
    const unit = p.unit?.toLowerCase() || "";
    const status = p.is_active ? "active" : "inactive";

    return (
      id.includes(finalSearch) ||
      name.includes(finalSearch) ||
      code.includes(finalSearch) ||
      segment.includes(finalSearch) ||
      unit.includes(finalSearch) ||
      status.includes(finalSearch)
    );
  });

  return (
    <div className="users-container">
      <h2>Production Products (View Only)</h2>

      {/* ✅ Local + Global Search Input */}
      <input
        type="text"
        placeholder="Search by id, name, code, segment, unit, status..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="search-input"
      />

      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Product Name</th>
            <th>Product Code</th>
            <th>Segment</th>
            <th>Unit</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {filteredProducts.length > 0 ? (
            filteredProducts.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.product_name}</td>
                <td>{p.product_code || "-"}</td>
                <td>{getSegmentName(p.segment_id)}</td>
                <td>{p.unit}</td>
                <td>{p.is_active ? "Active" : "Inactive"}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="6" style={{ textAlign: "center" }}>
                No products found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}