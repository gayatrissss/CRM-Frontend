// src/pages/Products.jsx
import { useEffect, useState, useCallback } from "react";
import { useMemo } from "react";
import {
  getProducts,
  createProduct,
  deleteProduct,
  updateProduct,
  getSegments,
  createItem,
  createOrUpdateBOM,
  getItemsByProduct,
  getBOMByProduct,
  updateItem,
  deleteItem
} from "../api/api";
import "../styles/Products.css";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { 
  FaEdit, 
  FaTrash, 
  FaPlus, 
  FaFileExcel, 
  FaSearch, 
  FaChevronDown, 
  FaChevronUp,
  FaBoxes
} from "react-icons/fa";

export default function Products({ globalSearch = "" }) {
  const [products, setProducts] = useState([]);
  const [segments, setSegments] = useState([]);
  const [items, setItems] = useState([]);
  const [expandedProductId, setExpandedProductId] = useState(null);

  const [productName, setProductName] = useState("");
  const [productCode, setProductCode] = useState("");
  const [unit, setUnit] = useState("");
  const [selectedSegment, setSelectedSegment] = useState("");
  const [showProductModal, setShowProductModal] = useState(false);
  const [editProductId, setEditProductId] = useState(null);

  //eslint-disable-next-line
  const [showItemModal, setShowItemModal] = useState(false);
  //eslint-disable-next-line
  const [editBomId, setEditBomId] = useState(null);
  const [showItemBomModal, setShowItemBomModal] = useState(false);
  const [bomItems, setBomItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [bomLoaded, setBomLoaded] = useState(false);
const [itemRows, setItemRows] = useState([
  {
    item_name: "",
    hsn_code: "",
    chemito_code: "",
    quantity: "",
    cost: "",
    price: ""
  }
]);
  const [search, setSearch] = useState("");
  // Pagination & Search for BOM
  const [bomSearch, setBomSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [editItemId, setEditItemId] = useState(null);
  const itemsPerPage = 10;

  const handlePageChange = (page) => {
    if (page < 1 || page > Math.ceil(items.length / itemsPerPage)) return;
    setCurrentPage(page);
  };

  // ---------------- Fetch Products & Segments ----------------
  const fetchProducts = useCallback(async () => {
    try {
      const res = await getProducts();
      const productsList = res.data || [];
      setProducts(productsList);

      await fetchAllBOMData(productsList);

    } catch {
      toast.error("Failed to fetch products");
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchSegments();
  }, [fetchProducts]);

  const fetchSegments = async () => {
    try {
      const res = await getSegments();
      setSegments(res.data || []);
      setSelectedSegment(res.data[0]?.id || "");
    } catch {
      toast.error("Failed to fetch segments");
    }
  };

  const handleExpandProduct = async (product) => {
  if (expandedProductId === product.id) {
    setExpandedProductId(null);
    return;
  }

  setExpandedProductId(product.id);

  try {
    const itemsRes = await getItemsByProduct(product.id);
    const productItems = itemsRes.data?.data || [];

    const bomRes = await getBOMByProduct(product.id);
    const productBOM = Array.isArray(bomRes) ? bomRes : bomRes?.data || [];

    // Merge with existing items/BOMs
    setItems(prevItems => {
      const filteredPrev = prevItems.filter(i => i.product_id !== product.id);
      return [...filteredPrev, ...productItems];
    });

    setBomItems(prevBOM => {
      const filteredPrev = prevBOM.filter(b => {
        const item = items.find(i => i.id === b.item_id);
        return item?.product_id !== product.id;
      });
      return [...filteredPrev, ...productBOM];
    });

  } catch (err) {
    console.error("Error fetching items/BOM:", err);
  }
};

  // ---------------- Product CRUD ----------------
  const handleAddOrUpdateProduct = async () => {
    if (!productName || !selectedSegment)
      return toast.info("Enter name and select segment");
    try {
      setLoading(true);
      if (editProductId) {
        await updateProduct(editProductId, {
          product_name: productName,
          product_code: productCode,
          unit,
          segment_id: selectedSegment,
        });
        setEditProductId(null);
      } else {
        await createProduct({
          product_name: productName,
          product_code: productCode,
          unit,
          segment_id: selectedSegment,
        });
      }
      setProductName("");
      setProductCode("");
      setUnit("");
      setShowProductModal(false);
      fetchProducts();
    } catch {
      toast.error("Product operation failed");
    } finally {
      setLoading(false);
    }
  };

  const handleEditProduct = (p) => {
    setProductName(p.product_name);
    setProductCode(p.product_code || "");
    setUnit(p.unit || "");
    setSelectedSegment(p.segment_id);
    setEditProductId(p.id);
    setShowProductModal(true);
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try {
      await deleteProduct(id);
      fetchProducts();
    } catch {
      toast.error("Failed to delete product");
    }
  };

  // ---------------- Filter ----------------
  const activeSearch = (search || globalSearch).trim().toLowerCase();
  const filteredProducts = products.filter(
    (p) => !activeSearch || p.product_name.toLowerCase().includes(activeSearch)
  );

  // ---------------- Export Products to Excel ----------------
  const handleExportExcel = () => {
    if (products.length === 0) {
      toast.info("No products available to export");
      return;
    }

    const formattedData = products.map((p) => ({
      ID: p.id,
      Name: p.product_name,
      Code: p.product_code || "",
      Unit: p.unit || "",
      Segment: p.segment_name || "",
    }));

    const worksheet = XLSX.utils.json_to_sheet(formattedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Products");

    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

    const data = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    saveAs(data, "Products_List.xlsx");
  };

const handleAddOrUpdateItemBOM = async () => {
  try {
    setLoading(true);

    // ================= EDIT =================
    if (editItemId) {
      const row = itemRows[0];

      await updateItem(editItemId, {
        item_name: row.item_name,
        hsn_code: row.hsn_code,
        chemito_code: row.chemito_code,
        base_price: row.price,
        cost: row.cost
      });

      await createOrUpdateBOM({
        product_id: expandedProductId,
        items: [
          {
            item_id: editItemId,
            quantity: Number(row.quantity) || 0
          }
        ]
      });

      toast.success("Item updated");

      setEditItemId(null);

      await fetchProducts();

      setShowItemBomModal(false);

      return;
    }

    // ================= ADD =================
    let bomPayload = [];

    for (const row of itemRows) {
      if (!row.item_name) continue;

      const alreadyExists = items.some(
        i =>
          i.product_id === expandedProductId &&
          i.item_name.toLowerCase() === row.item_name.toLowerCase()
      );

      if (alreadyExists) {
        toast.warning(`"${row.item_name}" already exists`);
        continue;
      }

      const newItem = await createItem({
        item_name: row.item_name,
        hsn_code: row.hsn_code,
        chemito_code: row.chemito_code,
        base_price: row.price,
        cost: row.cost,
        product_id: expandedProductId
      });

      const itemId =
        newItem?.data?.data?.id ||
        newItem?.data?.id ||
        newItem?.id;

      if (!itemId) continue;

      bomPayload.push({
        item_id: itemId,
        quantity: Number(row.quantity) || 0
      });
    }

    if (bomPayload.length === 0) {
      toast.error("All items are duplicate or invalid");
      return;
    }

    await createOrUpdateBOM({
      product_id: expandedProductId,
      items: bomPayload
    });

    await fetchProducts();

    setItemRows([
      {
        item_name: "",
        hsn_code: "",
        chemito_code: "",
        quantity: "",
        cost: "",
        price: ""
      }
    ]);

    setShowItemBomModal(false);

  } catch (err) {
    console.error(err);
    toast.error("Save failed");
  } finally {
    setLoading(false);
  }
};

const handleEditItem = (item) => {
  setEditItemId(item.id);
  setItemRows([
    {
      item_name: item.item_name || "",
      hsn_code: item.hsn_code || "",
      chemito_code: item.chemito_code || "",
      quantity: item.quantity || "",
      cost: item.cost || "",
      price: item.base_price || ""
    }
  ]);

  setShowItemBomModal(true);
};
  // ---------------- Fetch All BOM Data ----------------
  const fetchAllBOMData = async (productsList) => {
    try {
      setBomLoaded(false);
      let allItems = [];
      let allBOM = [];

      for (const p of productsList) {
        const itemsRes = await getItemsByProduct(p.id);
        const bomRes = await getBOMByProduct(p.id);

        const productItems = itemsRes.data?.data || [];
        const productBOM = Array.isArray(bomRes) ? bomRes : bomRes?.data || [];

        allItems = [...allItems, ...productItems];
        allBOM = [...allBOM, ...productBOM];
      }

      setItems(allItems);
      setBomItems(allBOM);
      setBomLoaded(true);
    } catch (err) {
      console.error("Error fetching BOM data:", err);
    }
  };
  // ---------------- Delete Item + BOM ----------------
  const handleDeleteItemBOM = async (itemId) => {
    if (!window.confirm("Delete this item and its BOM?")) return;
    try {
      setLoading(true);
      await deleteItem(itemId);
      setItems(prev => prev.filter(i => i.id !== itemId));
      setBomItems(prev => prev.filter(b => b.item_id !== itemId));
    } catch (err) {
      console.error("Delete Error:", err);
      toast.error("Failed to delete item/BOM");
    } finally {
      setLoading(false);
    }
  };
const handleAddRow = () => {
  setItemRows(prev => [
    ...prev,
    {
      item_name: "",
      hsn_code: "",
      chemito_code: "",
      quantity: "",
      cost: "",
      price: ""
    }
  ]);
};

const handleRemoveRow = (index) => {
  setItemRows(prev => prev.filter((_, i) => i !== index));
};

const handleRowChange = (index, field, value) => {
  const updated = [...itemRows];
  updated[index][field] = value;
  setItemRows(updated);
};

const isDuplicate = (row, index) => {
  return itemRows.some((r, i) =>
    i !== index &&
    r.item_name.trim().toLowerCase() === row.item_name.trim().toLowerCase()
  );
};
const handleExcelUpload = (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = (evt) => {
    try {
      const data = new Uint8Array(evt.target.result);

      const workbook = XLSX.read(data, { type: "array" });

      const sheet = workbook.Sheets[workbook.SheetNames[0]];

      // raw rows
      const rows = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        defval: "",
      });

      /*
        Expected format:

        Row 1 -> BOQ MSRTC
        Row 2 -> Headers
        Row 3 onwards -> Data
      */

      const formattedRows = rows
        .slice(2) // skip title + header row
        .filter((row) => row[1]) // item name exists
        .map((row) => ({
          item_name: String(row[1] || "").trim(),

          // BOQ per bus
          quantity: Number(row[2] || 0),

          // optional fields blank
          hsn_code: "",
          chemito_code: "",
          cost: "",
          price: "",
        }));

      if (formattedRows.length === 0) {
        toast.error("No valid items found in Excel");
        return;
      }

      setItemRows(formattedRows);

      toast.success(
        `${formattedRows.length} items imported successfully`
      );

    } catch (err) {
      console.error(err);
      toast.error("Excel import failed");
    }
  };

  reader.readAsArrayBuffer(file);
};
  // ---------------- Calculate Unit Price ----------------
  const productsWithUnitPrice = useMemo(() => {
    return products.map(product => {
      const bomForProduct = bomItems.filter(b => {
        const item = items.find(i => i.id === b.item_id);
        return item?.product_id === product.id;
      });

      const unitPrice = bomForProduct.reduce((total, b) => {
        const item = items.find(i => i.id === b.item_id);
        const quantity = Number(b.quantity) || 0;
        const cost = Number(item?.base_price || 0);
        return total + quantity * cost;
      }, 0);

      return { ...product, unit_price: unitPrice };
    });
  }, [products, items, bomItems]);
const existingItemsCount = items.filter(
  item => item.product_id === expandedProductId
).length;
const resetItemModal = () => {
  setEditItemId(null);

  setItemRows([
    {
      item_name: "",
      hsn_code: "",
      chemito_code: "",
      quantity: "",
      cost: "",
      price: ""
    }
  ]);

  setShowItemBomModal(false);
};
  return (
    <div className={`users-container ${showProductModal || showItemModal ? "modal-open" : ""}`}>
      <h3><FaBoxes /> Products</h3>

      <div className="search-box">
        <FaSearch className="search-icon"/>
        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
      </div>

      <div className="top-buttons">
        <button className="create-btn" onClick={() => setShowProductModal(true)}>
          <FaPlus /> Add Product
        </button>

        <button className="create-btn" onClick={handleExportExcel}>
          <FaFileExcel /> Export to Excel
        </button>
      </div>

      {/* Product Table */}
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Code</th>
            <th>Segment</th>
            <th>Unit Price</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredProducts.map(p => {
            const productWithPrice = productsWithUnitPrice.find(pu => pu.id === p.id) || p;
            return (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.product_name}</td>
                <td>{p.product_code}</td>
                <td>{p.segment_name}</td>
                <td>{bomLoaded ? (productWithPrice.unit_price?.toFixed(2) || 0) : "Loading..."}</td>
                <td>
                  <button className="edit-btn" onClick={() => handleEditProduct(p)} title="Edit"><FaEdit /></button>
                  <button className="delete-btn" onClick={() => handleDeleteProduct(p.id)} title="Delete"><FaTrash /></button>
                  <button className="expand-btn" onClick={() => handleExpandProduct(p)}>
                    {expandedProductId === p.id ? <><FaChevronUp /> Hide BOM</> : <><FaChevronDown /> Show BOM</>}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* ===== Product Modal ===== */}
      {showProductModal && (
        <div className="modal-overlay" onClick={() => setShowProductModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h4>{editProductId ? "Edit Product" : "Add Product"}</h4>
            <input placeholder="Name" value={productName} onChange={(e) => setProductName(e.target.value)} />
            <input placeholder="Code" value={productCode} onChange={(e) => setProductCode(e.target.value)} />
            <select value={selectedSegment} onChange={(e) => setSelectedSegment(e.target.value)}>
              {segments.map((s) => <option key={s.id} value={s.id}>{s.segment_name}</option>)}
            </select>
            <div className="modal-buttons">
              <button type="button" onClick={handleAddOrUpdateProduct}><FaPlus /> {editProductId ? "Update" : "Add"}</button>
              <button type="button" onClick={() => setShowProductModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Expanded BOM Table ===== */}
      {expandedProductId && (
        <div className="centered-modal-overlay" onClick={() => setExpandedProductId(null)}>
          <div className="centered-modal-content" onClick={(e) => e.stopPropagation()}>
            <h4>Items & BOM for Product {expandedProductId}</h4>

            <button onClick={() => {
              setEditBomId(null);
              setItemRows([
  {
    item_name: "",
    hsn_code: "",
    chemito_code: "",
    quantity: "",
    cost: "",
    price: ""
  }
]);
              setShowItemBomModal(true);
            }}><FaPlus /> Add Item/BOM</button>

            <div className="search-box">
              <FaSearch className="search-icon"/>
              <input
                type="text"
                placeholder="Search by item name, HSN or Chemito Code..."
                value={bomSearch}
                onChange={(e) => { setBomSearch(e.target.value); setCurrentPage(1); }}
                className="search-input"
                style={{ margin: "10px 0", width: "100%", padding: "5px" }}
              />
            </div>

            {(() => {
              const filteredBomItems = items
                .filter(item => item.product_id === expandedProductId)
                .map(item => {
                  const bom = bomItems.find(b => b.item_id === item.id);
                  return {
                    ...item,
                    quantity: bom ? bom.quantity : "",
                    bom_item_id: bom ? bom.bom_item_id : null,
                    chemito_code: item.chemito_code || "",
                    price: item.price || ""
                  };
                })
                .filter(item =>
                  (item.item_name || "").toLowerCase().includes((bomSearch || "").toLowerCase()) ||
                  (item.hsn_code || "").toLowerCase().includes((bomSearch || "").toLowerCase()) ||
                  (item.chemito_code || "").toLowerCase().includes((bomSearch || "").toLowerCase())
                );

              const indexOfLastItem = currentPage * itemsPerPage;
              const indexOfFirstItem = indexOfLastItem - itemsPerPage;
              const paginatedItems = filteredBomItems.slice(indexOfFirstItem, indexOfLastItem);
              const totalPages = Math.ceil(filteredBomItems.length / itemsPerPage);

              return (
                <>
                  <table>
                    <thead>
                      <tr>
                        <th>Sr No</th>
                        <th>Item Name</th>
                        <th>HSN</th>
                        <th>Chemito Code</th> {/* New */}
                        <th>Quantity per Unit</th>
                        <th>Price</th>  
                        <th>Cost</th>      {/* New */}
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedItems.length > 0 ? (
                       paginatedItems.map((i, index) => (
                            <tr key={i.id}>
                            <td>{indexOfFirstItem + index + 1}</td>
                            <td>{i.item_name}</td>
                            <td>{i.hsn_code}</td>
                            <td>{i.chemito_code}</td>
                            <td>{i.quantity}</td>
                            <td>{i.base_price}</td>
                            <td>{i.cost}</td>
                            <td>
  <button
    className="edit-btn"
    onClick={() => handleEditItem(i)}
    title="Edit"
  >
    <FaEdit />
  </button>

  <button
    onClick={() => handleDeleteItemBOM(i.id)}
    title="Delete"
  >
    <FaTrash />
  </button>
</td>
                          </tr>
                        ))
                      ) : (
                        <tr><td colSpan={8}>No items found</td></tr>
                      )}
                    </tbody>
                  </table>

                  {totalPages > 1 && (
                    <div className="pagination" style={{ marginTop: "10px" }}>
                      <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1}>◀ Prev</button>
                      <span style={{ margin: "0 10px" }}>{currentPage} / {totalPages}</span>
                      <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages}>Next ▶</button>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* ===== Add/Edit Item/BOM Modal ===== */}
      {showItemBomModal && (
  <div className="modal-overlay" onClick={resetItemModal}>
    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
      <h4>
  {editItemId ? "Edit Item/BOM" : "Add Item/BOM"}
</h4>

      {/* Excel Upload */}
      <input type="file" accept=".xlsx, .xls" onChange={handleExcelUpload} />

      {/* Dynamic Rows */}
      {itemRows.map((row, index) => (
       <div
  key={index}
  style={{
    display: "flex",
    gap: "10px",
    marginBottom: "10px",
    alignItems: "center",
    background: isDuplicate(row, index) ? "#ffe6e6" : "transparent"
  }}
>

  {/* Sr No */}
  <div
    style={{
      minWidth: "50px",
      fontWeight: "bold",
      textAlign: "center"
    }}
  >
    {existingItemsCount + index + 1}
  </div>
          <input
            placeholder="Item Name"
            value={row.item_name}
            onChange={(e) => handleRowChange(index, "item_name", e.target.value)}
          />

          <input
            placeholder="HSN"
            value={row.hsn_code}
            onChange={(e) => handleRowChange(index, "hsn_code", e.target.value)}
          />

          <input
            placeholder="Chemito Code"
            value={row.chemito_code}
            onChange={(e) => handleRowChange(index, "chemito_code", e.target.value)}
          />

          <input
            type="number"
            placeholder="Qty"
            value={row.quantity}
            onChange={(e) => handleRowChange(index, "quantity", e.target.value)}
          />

          <input
            type="number"
            placeholder="Cost"
            value={row.cost}
            onChange={(e) => handleRowChange(index, "cost", e.target.value)}
          />

          <input
            type="number"
            placeholder="Price"
            value={row.price}
            onChange={(e) => handleRowChange(index, "price", e.target.value)}
          />

          <button onClick={() => handleRemoveRow(index)}>❌</button>

          {isDuplicate(row, index) && (
            <span style={{ color: "red" }}>Duplicate</span>
          )}
        </div>
      ))}

      <button onClick={handleAddRow}>
        <FaPlus /> Add Row
      </button>

      <div className="modal-buttons">
        <button onClick={handleAddOrUpdateItemBOM}>
          {loading ? "Saving..." : "Save All"}
        </button>
        <button onClick={resetItemModal}>Cancel</button>
      </div>
    </div>
  </div>
)}
      <ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
}