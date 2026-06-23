// src/api/api.js
import axios from "axios";

// ------------------------
// Axios Instance
// ------------------------
const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL,
});

// Automatically attach JWT token if exists
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ------------------------
// AUTH
// ------------------------
export const login = (email, password) => API.post("/auth/login", { email, password });
export const signup = (data) => API.post("/auth/signup", data);
export const setPassword = (email, password) => API.post("/auth/set-password", { email, password });
export const forgotPassword = (data) => {
  return API.post("/auth/forgot-password", data);
};

export const resetPassword = (token, newPassword) => {
  return API.post(`/auth/reset-password/${token}`, {
    newPassword
  });
};

// ------------------------
// USERS (CEO: Full Access)
// ------------------------
export const getUsers = () => API.get("/users/all");
export const getUserById = (id) => API.get(`/users/${id}`);
export const createUser = (data) => API.post("/users/create", data);
export const updateUser = (id, data) => API.put(`/users/${id}`, data);
export const deleteUser = (id) => API.delete(`/users/${id}`);

// ------------------------
// SEGMENTS (CEO: Full Access)
// ------------------------
export const getSegments = () => API.get("/segments");
export const getSegmentById = (id) => API.get(`/segments/${id}`);
export const createSegment = (data) => API.post("/segments/create", data);
export const updateSegment = (id, data) => API.put(`/segments/${id}`, data);
export const deleteSegment = (id) => API.delete(`/segments/${id}`);

// ------------------------
// PRODUCTS (CEO: Full Access)
// ------------------------
export const getProducts = () => API.get("/products");
export const getProductById = (id) => API.get(`/products/${id}`);
export const createProduct = (data) => API.post("/products/create", data);
export const updateProduct = (id, data) => API.put(`/products/${id}`, data);
export const deleteProduct = (id) => API.delete(`/products/${id}`);

// ------------------------
// PRODUCT BOM (OLD - If Using productBOM Routes)
// ------------------------
export const getProductBOM = () => API.get("/productBOM");
export const getProductBOMById = (id) => API.get(`/productBOM/${id}`);
export const createProductBOM = (data) => API.post("/productBOM", data);
export const updateProductBOM = (id, data) => API.put(`/productBOM/${id}`, data);
export const deleteProductBOM = (id) => API.delete(`/productBOM/${id}`);

// -------------------- ITEMS APIs --------------------
export const getItemsByProduct = (product_id) =>
  API.get(`/items?product_id=${product_id}`);

export const createItem = (data) =>
  API.post("/items", data);

export const updateItem = (id, data) =>
  API.put(`/items/${id}`, data);

export const deleteItem = (id) =>
  API.delete(`/items/${id}`);
// ------------------------
// CUSTOMERS (CEO: View All)
// ------------------------
export const getCustomers = () => API.get("/customers");

export const createCustomer = (data) =>
  API.post("/customers/create", data);

export const deleteCustomer = (id) =>
  API.delete(`/customers/${id}`);

export const updateCustomer = (id, data) =>
  API.put(`/customers/${id}`, data);

// ------------------------
// PROJECTS
// ------------------------

// 🔹 Get all projects (Role based)
export const getProjects = () =>
  API.get("/projects");

// 🔹 Get single project (with deliveries + BOM)
export const getProjectById = (id) =>
  API.get(`/projects/${id}`);

// 🔹 Create project
export const createProject = (data) =>
  API.post("/projects/create", data);

// 🔹 Update project
export const updateProject = (id, data) =>
  API.put(`/projects/${id}`, data);

// 🔹 Update project status (Production / CEO)
export const updateProjectStatus = (id, status) =>
  API.put(`/projects/status/${id}`, { status });

// 🔹 Delete project (Soft delete)
export const deleteProject = (id) =>
  API.delete(`/projects/${id}`);

// ================= PROJECT DELIVERIES =================

// Get all deliveries for a project
export const getDeliveriesByProject = (projectId) => {
  return API.get(`/project-deliveries/${projectId}`);
};

// Create a new delivery schedule for a project
export const createProjectDelivery = (payload) => {
  return API.post("/project-deliveries/create", payload);
};

// 🔹 Mark delivery as completed (Production Manager)
export const markDeliveryComplete = (deliveryId) => {
  return API.put(`/project-deliveries/complete/${deliveryId}`);
};
// ------------------------
// REPORTS (CEO: Full Access)
// ------------------------

// Summary delivery report for a month
export const getDeliveryReport = (month, year) =>
  API.get(`/ceo/delivery-report?month=${month}&year=${year}`);

// Full delivery report (all projects) for a month
export const getFullDeliveryReport = (month, year) =>
  API.get(`/ceo/delivery-report/full?month=${month}&year=${year}`);

// ======================================================
// ✅ BOM APIs (Product Based - No Revision)
// ======================================================

// ================= BOM APIs (Product Based - Single BOM per product) =================

// 🔹 Create OR Update BOM
export const createOrUpdateBOM = async (data) => {
  await API.post("/bom", data);   // MUST be active

  if (data.product_id) {
    return await getBOMByProduct(data.product_id);
  }

  return [];
};

// 🔹 Get BOM by Product
export const getBOMByProduct = async (productId) => {
  const res = await API.get(`/bom/project/${productId}`);
  return res.data?.data || [];
};

// 🔹 Update Per Unit Quantity (Inline Edit)
export const updatePerUnitQuantity = async (bomItemId, quantity) => {
  const res = await API.put(`/bom/item/${bomItemId}`, { quantity: Number(quantity) });
  return res.data;
};

// 🔹 Delete Single BOM Item
export const deleteBOMItem = async (bomItemId) => {
  const res = await API.delete(`/bom/item/${bomItemId}`);
  return res.data;
};



// ======================================================
// ✅ PROJECT BOM APIs (Project Specific - Safe Editing)
// ======================================================

// 🔹 Get Project BOM (Auto copy from product_bom if not exists)
export const getProjectBOM = async (projectId) => {
  const res = await API.get(`/project-bom/${projectId}`);
  return res.data?.data || [];
};

export const updateProjectBOMItem = async (itemId, quantity) => {
  const res = await API.put(`/project-bom/item/${itemId}`, {
    quantity: Number(quantity),
  });
  return res.data;
};
// ------------------------
// IOF APIs
// ------------------------

// Get all IOFs
export const getIOFs = () => API.get("/iof");

// Get single IOF by ID
export const getIOFById = (id) => API.get(`/iof/${id}`);

// Create new IOF
export const createIOF = (data) => API.post("/iof", data);

// Update existing IOF
export const updateIOF = (id, data) => API.put(`/iof/${id}`, data);

// Delete IOF
export const deleteIOF = (id) => API.delete(`/iof/${id}`);
// ------------------------
// REPORTS (CEO: Full Access)
// ------------------------
export const getReports = () => API.get("/reports");


export default API;