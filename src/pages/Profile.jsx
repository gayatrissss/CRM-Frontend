// src/pages/Profile.jsx
import { useEffect, useRef, useState } from "react";
import API from "../api/api";
import { ToastContainer, toast } from "react-toastify";
import "../styles/profile.css";

export default function Profile({ user, setUser }) {
  const fileRef = useRef();

  const [editMode, setEditMode] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);

  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [form, setForm] = useState({
    username: "",
    email: "",
    mobile: "",
    password: ""
  });

  /* =========================
     LOAD USER PROFILE
  ========================= */
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await API.get("/users/profile");
        const data = res.data;

        setUser(data);

        setForm({
          username: data.username || "",
          email: data.email || "",
          mobile: data.mobile || "",
          password: ""
        });

        const BASE_URL = window.location.origin;

        setAvatarPreview(
          data.avatarUrl || (data.avatar ? `${BASE_URL}/api/uploads/${data.avatar}` : null)
        );
      } catch (err) {
        console.error("Fetch profile error:", err);
        toast.error("Failed to load profile");
      }
    };

    fetchProfile();
  }, [setUser]);

  /* =========================
     AVATAR HANDLERS
  ========================= */
  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setAvatarFile(file);

    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = () => {
    setAvatarPreview(null);
    setAvatarFile(null);
  };

  /* =========================
     INPUT CHANGE
  ========================= */
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  /* =========================
     SAVE PROFILE
  ========================= */
  const handleSave = async () => {
    try {
      const payload = {
        username: form.username,
        email: form.email || null,
        mobile: form.mobile
      };

      await API.put("/users/profile", payload);

      // ✅ PASSWORD CHANGE WITH OTP
      if (newPassword) {
        if (!form.email?.trim()) {
          toast.error("Email required for OTP");
          return;
        }

        try {
          await API.post("/users/send-otp", { email: form.email });
          toast.success("OTP sent to your email");
          setShowOtpModal(true);
          return; // stop execution until OTP verified
        } catch (err) {
          console.error("OTP send error:", err.response?.data || err.message);
          toast.error(err.response?.data?.message || "Failed to send OTP");
          return;
        }
      }

      // ✅ AVATAR UPLOAD
      if (avatarFile) {
        const formData = new FormData();
        formData.append("avatar", avatarFile);

        const res = await API.put("/users/avatar", formData);

        payload.avatar = res.data.avatar;
        payload.avatarUrl = `${res.data.avatarUrl}?t=${Date.now()}`;
        setAvatarPreview(payload.avatarUrl);
      }

      // ✅ REMOVE AVATAR
      if (!avatarPreview && !avatarFile && user.avatar) {
        await API.delete("/users/avatar");
        payload.avatar = null;
        payload.avatarUrl = null;
      }

      setUser(prev => {
        const updated = { ...prev, ...payload };
        localStorage.setItem("user", JSON.stringify(updated));
        return updated;
      });

      window.dispatchEvent(new Event("userUpdated"));

      toast.success("Profile updated successfully");
      setEditMode(false);
      setAvatarFile(null);
    } catch (err) {
      console.error("Profile update error:", err);
      toast.error(err.response?.data?.message || "Update failed");
    }
  };

  /* =========================
     CANCEL EDIT
  ========================= */
  const handleCancel = () => {
    setForm({
      username: user.username,
      email: user.email,
      mobile: user.mobile,
      password: ""
    });

    const BASE_URL = window.location.origin;

    setAvatarPreview(
      user.avatarUrl || (user.avatar ? `${BASE_URL}/api/uploads/${user.avatar}` : null)
    );
    setAvatarFile(null);
    setEditMode(false);
  };

  /* =========================
     VERIFY OTP
  ========================= */
  const handleVerifyOtp = async () => {
    if (!otp.trim() || !newPassword.trim()) {
      toast.error("OTP and new password are required");
      return;
    }

    try {
      await API.post("/users/verify-otp", {  email: user.email, otp, newPassword });

      setShowOtpModal(false);
      setOtp("");
      setNewPassword("");

      toast.success("Password changed successfully", {
        autoClose: 2000,
        onClose: () => {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          window.location.href = "/login";
        }
      });
    } catch (err) {
      console.error("OTP verify error:", err.response?.data || err.message);
      toast.error(err.response?.data?.message || "Invalid OTP");
    }
  };

  /* =========================
     AVATAR PLACEHOLDER INITIALS
  ========================= */
  const initials = user?.username
    ?.split(" ")
    .map(n => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="employee-profile-page">
      <div className="profile-card">

        {/* AVATAR */}
        <div
          className={`profile-avatar ${editMode ? "editable" : ""}`}
          onClick={() => editMode && fileRef.current.click()}
        >
          {avatarPreview ? (
            <img src={avatarPreview} key={avatarPreview} alt="avatar" />
          ) : (
            <div className="avatar-initials">{initials}</div>
          )}
          {editMode && <div className="avatar-overlay">Upload</div>}
        </div>

        {editMode && avatarPreview && (
          <button className="remove-avatar-btn" onClick={handleRemoveAvatar}>
            Remove Photo
          </button>
        )}

        <input
          type="file"
          ref={fileRef}
          hidden
          accept="image/*"
          onChange={handleAvatarChange}
        />

        <h2>My Profile</h2>

        {/* FIELDS */}
        {["username", "email", "mobile"].map(field => (
          <div key={field} className="profile-field">
            <label>{field.toUpperCase()}</label>
            <input
              name={field}
              value={form[field]}
              readOnly={!editMode}
              onChange={handleChange}
              className={editMode ? "editable-input" : "readonly-input"}
            />
          </div>
        ))}

        {/* PASSWORD */}
        <div className="profile-field">
          <label>PASSWORD</label>
          <input
            type="password"
            placeholder="Enter new password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            readOnly={!editMode}
          />
        </div>

        {/* ACTIONS */}
        <div className="profile-actions">
          {!editMode ? (
            <button onClick={() => setEditMode(true)}>Edit Profile</button>
          ) : (
            <>
              <button onClick={handleSave}>Save</button>
              <button onClick={handleCancel} className="cancel-btn">Cancel</button>
            </>
          )}
        </div>

        <ToastContainer position="top-right" autoClose={3000} />

        {showOtpModal && (
          <div className="otp-modal">
            <div className="otp-box">
              <h3>Enter OTP</h3>

              <input
                type="text"
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />

              <button onClick={handleVerifyOtp}>Verify & Change Password</button>
              <button onClick={() => setShowOtpModal(false)}>Cancel</button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}