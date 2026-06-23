import { useEffect, useState } from "react";
import API from "../api/api";
import "../styles/Users.css";
import { FaSearch } from "react-icons/fa";

export default function Segments({ globalSearch = "" }) {
  const [segments, setSegments] = useState([]);
  const [search, setSearch] = useState("");

  // Fetch segments
  const fetchSegments = async () => {
    try {
      const res = await API.get("/segments");
      setSegments(res.data);
    } catch {
      alert("Failed to fetch segments");
    }
  };

  useEffect(() => {
    fetchSegments();
  }, []);

  // 🔎 Filtered Segments
  const finalSearch = search ? search : globalSearch;
  const filteredSegments = segments.filter((s) =>
    s.segment_name?.toLowerCase().includes(finalSearch.toLowerCase()) ||
    s.id?.toString().includes(finalSearch)
  );

  return (
    <div className="users-container">
      <h3>Segments</h3>

      {/* 🔎 Search Input */}
      <div className="search-box">
        <FaSearch/>
      <input
        type="text"
        placeholder="Search by ID or Segment Name..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="search-input"
      />
</div>
      {/* Segments Table */}
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Segment Name</th>
          </tr>
        </thead>
        <tbody>
          {filteredSegments.map((s) => (
            <tr key={s.id}>
              <td>{s.id}</td>
              <td>{s.segment_name}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}