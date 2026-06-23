import { useEffect, useState } from "react";
import { getUsers, createUser, updateUser, deleteUser } from "../api/api";
import "../styles/Users.css";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { FaEdit, FaTrash, FaPlus, FaFileExcel, FaSearch } from "react-icons/fa";

export default function Users({ globalSearch = "" }) {
  const [users, setUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    username: "",
    email: "",
    mobile: "",
    user_type: ""
  });
  const [loading, setLoading] = useState(false);
  const [editUserId, setEditUserId] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const mobileRegex = /^[6-9]\d{9}$/;

  // ---------------- Fetch Users ----------------
  const fetchUsers = async () => {
    try {
      const res = await getUsers();
      setUsers(res.data);
    } catch {
      alert("Failed to fetch users");
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  // ---------------- Reset local search when globalSearch changes ----------------
  useEffect(() => {
  if (!search) {
    setSearch(globalSearch);
  }
}, [globalSearch, search]);

  // ---------------- Add / Update User ----------------
  const handleAddOrUpdate = async () => {
    setError("");

    if (!form.username || !form.mobile || !form.user_type) {
      setError("Name, Mobile and User Type are required");
      return;
    }

    if (!mobileRegex.test(form.mobile)) {
      setError("Invalid mobile number. Must be 10 digits and start with 6-9.");
      return;
    }

    try {
      setLoading(true);

      if (editUserId) {
        await updateUser(editUserId, form);
      } else {
        await createUser(form);
      }

      setForm({ username: "", email: "", mobile: "", user_type: "" });
      setEditUserId(null);
      setShowModal(false);
      fetchUsers();

    } catch (err) {
      setError(err?.response?.data?.message || "Operation failed");
    } finally {
      setLoading(false);
    }
  };

  // ---------------- Edit User ----------------
  const handleEdit = (user) => {
    setForm({
      username: user.username,
      email: user.email || "",
      mobile: user.mobile,
      user_type: user.user_type
    });
    setEditUserId(user.id);
    setShowModal(true);
  };

  // ---------------- Delete User ----------------
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this user?")) return;
    try {
      await deleteUser(id);
      fetchUsers();
    } catch {
      alert("Failed to delete user");
    }
  };

  // ---------------- Filtered Users ----------------
  const activeSearch = (search || "").toLowerCase();
  const filteredUsers = users.filter((u) => {
    if (!activeSearch) return true;
    return (
      u.username?.toLowerCase().includes(activeSearch) ||
      u.email?.toLowerCase().includes(activeSearch) ||
      u.mobile?.includes(activeSearch) ||
      u.user_type?.toLowerCase().includes(activeSearch)
    );
  });
  // ---------------- Export to Excel ----------------
const handleExportExcel = () => {
  if (users.length === 0) {
    alert("No users available to export");
    return;
  }

  const formattedData = users.map((u) => ({
    ID: u.id,
    Name: u.username,
    Email: u.email,
    Mobile: u.mobile,
    "User Type": u.user_type
  }));

  const worksheet = XLSX.utils.json_to_sheet(formattedData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Users");

  const excelBuffer = XLSX.write(workbook, {
    bookType: "xlsx",
    type: "array"
  });

  const data = new Blob([excelBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });

  saveAs(data, "Users_List.xlsx");
};

  return (
    <div className={`users-container ${showModal ? "modal-open" : ""}`}>
      <h3>Users</h3>

      <button
        className="create-btn"
        onClick={() => {
          setForm({ username: "", email: "", mobile: "", user_type: "" });
          setEditUserId(null);
          setShowModal(true);
        }}
      >
      <FaPlus /> Create User
      </button>
      <button className="export-btn" onClick={handleExportExcel}>
  <FaFileExcel /> Export to Excel
</button>

      {/* ---------------- Search Input ---------------- */}
      <div className="search-box">
  <FaSearch className="search-icon"/>
  <input
    type="text"
    placeholder="Search users..."
    className="search-input"
    value={search}
    onChange={(e) => setSearch(e.target.value)}
  />
</div>
      {/* ---------------- Users Table ---------------- */}
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Mobile</th>
            <th>User Type</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {filteredUsers.map(u => (
            <tr key={u.id}>
              <td>{u.id}</td>
              <td>{u.username}</td>
              <td>{u.email}</td>
              <td>{u.mobile}</td>
              <td>{u.user_type === "CEO" ? "Admin" : u.user_type === "SALESPERSON" ? "SALES" : u.user_type}</td>
              <td>
                <button className="edit-btn" onClick={() => handleEdit(u)} title="Edit">
  <FaEdit />
</button>

<button className="delete-btn" onClick={() => handleDelete(u.id)} title="Delete">
  <FaTrash />
</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* ---------------- Modal ---------------- */}
      {showModal && (
        <div
          className="users-modal-overlay"
          onClick={() => {
            setShowModal(false);
            setEditUserId(null);
          }}
        >
          <div className="users-modal-content" onClick={e => e.stopPropagation()}>
            <h4>{editUserId ? "Edit User" : "Create User"}</h4>

            {error && <p className="error-text">{error}</p>}

            <input
              placeholder="Name"
              value={form.username}
              onChange={e => setForm({ ...form, username: e.target.value })}
            />

            <input
              placeholder="Email"
              type="email"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
            />

            <input
              placeholder="Mobile"
              maxLength="10"
              value={form.mobile}
              onChange={e => {
                const value = e.target.value.replace(/\D/g, "");
                setForm({ ...form, mobile: value });
              }}
            />

            <select
              value={form.user_type}
              onChange={e => setForm({ ...form, user_type: e.target.value })}
            >
              <option value="">Select User Type</option>
              <option value="SALESPERSON">SALES</option>
              <option value="PRODUCTION_MANAGER">PRODUCTION_MANAGER</option>
              <option value="CEO">Admin</option>
            </select>

            <div className=" users-modal-buttons">
              <button onClick={handleAddOrUpdate} disabled={loading}>
                  <FaPlus />{loading ? "Saving..." : editUserId ? "Update" : "Add User"}
              </button>
              <button
                className="users-cancel-btn"
                onClick={() => {
                  setShowModal(false);
                  setEditUserId(null);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}