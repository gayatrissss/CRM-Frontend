import { useEffect, useState } from "react";
import { getSegments, createSegment, deleteSegment, updateSegment } from "../api/api";
import "../styles/Users.css";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { FaEdit, FaTrash, FaPlus, FaFileExcel, FaSearch } from "react-icons/fa";

export default function Segments({ globalSearch = "" }) {
  const [segments, setSegments] = useState([]);
  const [segmentName, setSegmentName] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState(""); // internal search

  // ---------------- Fetch Segments ----------------
  const fetchSegments = async () => {
    try { 
      const res = await getSegments(); 
      setSegments(res.data); 
    } catch { 
      alert("Failed to fetch segments"); 
    }
  };

  useEffect(() => { fetchSegments(); }, []);

  // ---------------- Sync globalSearch ----------------
  useEffect(() => {
  if (!search) {
    setSearch(globalSearch);
  }
}, [globalSearch, search]);
  // ---------------- Add / Update Segment ----------------
  const handleAddOrUpdate = async () => {
    if (!segmentName.trim()) return alert("Segment name required");
    try {
      setLoading(true);
      if (editId) {
        await updateSegment(editId, { segment_name: segmentName });
        setEditId(null);
      } else {
        await createSegment({ segment_name: segmentName });
      }
      setSegmentName("");
      setShowModal(false);
      fetchSegments();
    } catch {
      alert("Operation failed");
    } finally { setLoading(false); }
  };

  // ---------------- Edit Segment ----------------
  const handleEdit = (segment) => {
    setSegmentName(segment.segment_name);
    setEditId(segment.id);
    setShowModal(true);
  };

  // ---------------- Delete Segment ----------------
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this segment?")) return;
    try { await deleteSegment(id); fetchSegments(); } 
    catch { alert("Failed to delete segment"); }
  };

  // ---------------- Filtered Segments ----------------
  const activeSearch = (search || "").toLowerCase();
  const filteredSegments = segments.filter(s =>
    !activeSearch || s.segment_name.toLowerCase().includes(activeSearch)
  );

  // ---------------- Export to Excel ----------------
const handleExportExcel = () => {
  if (segments.length === 0) {
    alert("No segments available to export");
    return;
  }

  const formattedData = segments.map((s) => ({
    ID: s.id,
    "Segment Name": s.segment_name
  }));

  const worksheet = XLSX.utils.json_to_sheet(formattedData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Segments");

  const excelBuffer = XLSX.write(workbook, {
    bookType: "xlsx",
    type: "array"
  });

  const data = new Blob([excelBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });

  saveAs(data, "Segments_List.xlsx");
};

  return (
    <div className={`users-container ${showModal ? "modal-open" : ""}`}>
      <h3>Segments</h3>

     <div className="search-box">
  <FaSearch className="search-icon" />
  <input
    type="text"
    placeholder="Search segments..."
    value={search}
    onChange={e => setSearch(e.target.value)}
    className="search-input"
  />
</div>
     <div className="top-buttons">
  <button className="create-btn" onClick={() => setShowModal(true)}>
  <FaPlus /> Add Segment
</button>

  <button className="create-btn" onClick={handleExportExcel}>
  <FaFileExcel /> Export to Excel
</button>
</div>
      <table>
        <thead>
          <tr><th>ID</th><th>Name</th><th>Action</th></tr>
        </thead>
        <tbody>
          {filteredSegments.map(s => (
            <tr key={s.id}>
              <td>{s.id}</td>
              <td>{s.segment_name}</td>
              <td>
               <button className="edit-btn" onClick={() => handleEdit(s)} title="Edit">
  <FaEdit />
</button>
                <button className="delete-btn" onClick={() => handleDelete(s.id)} title="Delete">
  <FaTrash />
</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Modal */}
      {showModal && (
        <div className="segments-modal-overlay" onClick={() => { setShowModal(false); setEditId(null); }}>
          <div className="segments-modal-content" onClick={e => e.stopPropagation()}>
            <h4>{editId ? "Edit Segment" : "Add Segment"}</h4>
            <input
              placeholder="Segment Name"
              value={segmentName}
              onChange={e => setSegmentName(e.target.value)}
            />
            <div className="segments-modal-buttons">
             <button onClick={handleAddOrUpdate} disabled={loading}>
  <FaPlus /> {loading ? "Saving..." : editId ? "Update" : "Add Segment"}
</button>
              <button className="segments-cancel-btn" onClick={() => { setShowModal(false); setEditId(null); }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}