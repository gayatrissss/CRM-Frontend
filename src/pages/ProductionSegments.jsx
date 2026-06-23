import { useEffect, useState } from "react";
import API from "../api/api";
import "../styles/Users.css"; // Admin table style

export default function ProductionSegments({ globalSearch = "" }) {
  const [segments, setSegments] = useState([]);
  const [search, setSearch] = useState(""); // local search

  useEffect(() => {
    fetchSegments();
  }, []);

  // ✅ Sync dashboard global search into local search
  useEffect(() => {
    if (globalSearch) {
      setSearch(globalSearch);
    }
  }, [globalSearch]);

  const fetchSegments = async () => {
    try {
      const res = await API.get("/segments");
      setSegments(res.data);
    } catch (err) {
      console.error("Error fetching segments", err);
    }
  };

  // ✅ Combine local + global search
  const finalSearch = (search || globalSearch).trim().toLowerCase();

  const filteredSegments = segments.filter((s) => {
    const id = s.id?.toString().toLowerCase() || "";
    const name = s.segment_name?.toLowerCase() || "";
    const status = s.is_active ? "active" : "inactive";

    return (
      id.includes(finalSearch) ||
      name.includes(finalSearch) ||
      status.includes(finalSearch)
    );
  });

  return (
    <div className="users-container">
      <h2>Production Segments (View Only)</h2>

      {/* ✅ Local + Global Search Input */}
      <input
        type="text"
        placeholder="Search by id, name, status..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="search-input"
      />

      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Segment Name</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {filteredSegments.length > 0 ? (
            filteredSegments.map((s) => (
              <tr key={s.id}>
                <td>{s.id}</td>
                <td>{s.segment_name}</td>
                <td>{s.is_active ? "Active" : "Inactive"}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="3" style={{ textAlign: "center" }}>
                No segments found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}