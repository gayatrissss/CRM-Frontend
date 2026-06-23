import { useEffect, useState } from "react";
import API from "../api/api";
import { getProjectBOM } from "../api/api";
import * as XLSX from "xlsx";
import "../styles/Reports.css";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import CustomerProductReport from "../pages/CustomerProductReport";
import { FaArrowLeft,FaFileAlt } from "react-icons/fa";

export default function Reports() {
  const [projects, setProjects] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [projectBomMap, setProjectBomMap] = useState({});
  const [iofModalOpen, setIofModalOpen] = useState(false);
  const [selectedProjectForIOF, setSelectedProjectForIOF] = useState(null);
  const [iofForm, setIofForm] = useState({});
  const [bomItems, setBomItems] = useState([]);
  // ---------------- DEFAULT DATES ----------------
  const today = new Date();
  const firstDayOfYear = new Date(today.getFullYear(), 0, 1);

  const formatForInput = (d) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  const [startDate, setStartDate] = useState(formatForInput(firstDayOfYear));
  const [endDate, setEndDate] = useState(formatForInput(today));
  const [salesperson, setSalesperson] = useState("ALL");

  const [reportType, setReportType] = useState("");
  const [showTable, setShowTable] = useState(false);
  const [selectedCustomer,] = useState("");

  // ---------------- FETCH DATA ----------------
  useEffect(() => {
    const fetchData = async () => {
      const [projRes, custRes, prodRes, delRes] = await Promise.all([
        API.get("/projects"),
        API.get("/customers"),
        API.get("/products"),
        API.get("/project-deliveries"),
      ]);

      setProjects(projRes.data || []);
      setCustomers(custRes.data || []);
      setProducts(prodRes.data || []);
      setDeliveries(delRes.data.data || delRes.data || []);
    };

    fetchData();
  }, []);
useEffect(() => {
  const fetchAllBOM = async () => {
    try {
      const map = {};

      await Promise.all(
        projects.map(async (p) => {
          try {
            const res = await API.get(`/project-bom/${p.id}`);
            const items = res.data?.data || res.data || [];

     const totals = items
  .filter(i => Number(i.is_selected) === 1)
  .reduce(
    (acc, i) => {
      const qty = Number(i.quantity || 0);
      const perUnitQty = Number(i.per_unit_qty || 0);

      const price = Number(i.item_price || 0);
      const cost = Number(i.unit_cost || 0);

      const totalQty = qty * perUnitQty;

      acc.sales += totalQty * price;
      acc.cost += totalQty * cost;

      return acc;
    },
    {
      sales: 0,
      cost: 0,
    }
  );

map[p.id] = totals;
          } catch {
            map[p.id] = 0;
          }
        })
      );

      setProjectBomMap(map);

    } catch (err) {
      console.error("BOM fetch error:", err);
    }
  };

  if (projects.length > 0) {
    fetchAllBOM();
  }
}, [projects]);
  const getCustomer = (id) =>
    customers.find((c) => c.id === id)?.customer_name || "-";

  const getProduct = (id) =>
    products.find((p) => p.id === id)?.product_name || "-";

  const salespersonList = [
    "ALL",
    ...new Set(projects.map((p) => p.salesperson_name).filter(Boolean)),
  ];

  const formatDate = (date) => {
    if (!date) return "-";
    const d = new Date(date);
    if (isNaN(d.getTime())) return "-";
    return `${String(d.getDate()).padStart(2, "0")}/${String(
      d.getMonth() + 1
    ).padStart(2, "0")}/${d.getFullYear()}`;
  };

const openIOFModal = async (project) => {
  setSelectedProjectForIOF(project);
  setIofModalOpen(true);

  try {
    const res = await API.get(`/iof/project/${project.id}`);
    const iofData = res.data?.data || {};

    const items = await getProjectBOM(project.id);

    const selectedItems = items.filter(i => Number(i.is_selected) === 1);
    setBomItems(selectedItems);

    setIofForm({
      iof_no: iofData?.iof_no || "",
      iof_date: formatDate(iofData?.iof_date),
      customer_name: iofData?.customer_name || "",
      address: iofData?.customer_address || "",
      gst_no: iofData?.gst_no || "",
      pan_no: iofData?.pan_no || "",
      contact_person: iofData?.contact_person || "",
      email: iofData?.email || "",
      phone: iofData?.phone || "",
      vendor_code: iofData?.vendor_code || "",
      po_no: iofData?.po_no || "",
      po_date: formatDate(iofData?.po_date),
      remarks: iofData?.remarks || "",

      price_terms: iofData?.price_terms || "",
      fat_details: iofData?.fat_details || "",
      pbg_abg_emd: iofData?.pbg_abg_emd || "",
      packing_forwarding: iofData?.packing_forwarding || "",
      payment_terms: iofData?.payment_terms || "",
      delivery_schedule: formatDate(iofData?.delivery_schedule),
      delivery_address: iofData?.delivery_address || "",
      installation: iofData?.installation || "",
      software: iofData?.software || "",
      special_instruction: iofData?.special_instruction || "",
      certification: iofData?.certification || "",
      project: iofData?.project_name || "",
      expected_qty: iofData?.expected_qty || "",
      expected_period: iofData?.expected_period || "",
      warranty: iofData?.warranty || "",
      end_user: iofData?.end_user || ""
    });

  } catch (err) {
    console.error("IOF fetch error:", err);
    setIofForm({});
    setBomItems([]);
  }
};
 const exportIOFToExcel = () => {
    const wb = XLSX.utils.book_new();
  
    const wsData = [
      ["CHEMITO INFOTECH PVT. LTD."],
      ["Internal Order Form"],
      [],
  
      ["IOF No", iofForm.iof_no, "", "Date", iofForm.iof_date?.split("T")[0]],
      ["Customer Name", iofForm.customer_name],
      ["Address", iofForm.address],
      ["GSTIN", iofForm.gst_no, "PAN", iofForm.pan_no],
      ["PO No", iofForm.po_no, "PO Date", iofForm.po_date?.split("T")[0]],
  
      [],
      ["Terms & Conditions"],
      ["Particular", "Details"],
  
      ["Price Terms", iofForm.price_terms],
      ["Packing Type", iofForm.packing_forwarding],
      ["Payment Terms", iofForm.payment_terms],
      ["Delivery Schedule", iofForm.delivery_schedule],
      ["Delivery Address", iofForm.delivery_address],
      ["Installation", iofForm.installation],
      ["Software", iofForm.software],
      ["Special Instruction", iofForm.special_instruction],
      ["Certification", iofForm.certification],
      ["Project", iofForm.project],
      ["Expected Qty", iofForm.expected_qty],
      ["Warranty", iofForm.warranty],
  
      [],
      ["Order Details"],
      ["Sr No", "Product Description","Per Unit Qty", "Qty", "Rate", "Total"]
    ];
  
    // 🔥 BOM DATA
    bomItems.forEach((item, i) => {
      const qty = Number(item.quantity || 0);
      const rate = Number(item.item_price || 0);
  
      wsData.push([
        i + 1,
        item.item_name,
        item.per_unit_qty,
        qty,
        rate,
        qty * rate
      ]);
    });
  
    // 🔥 GRAND TOTAL
    const total = bomItems.reduce(
      (sum, i) => sum + Number(i.quantity || 0) * Number(i.item_price || 0),
      0
    );
  
    wsData.push([ "", "", "", "Grand Total", total]);
  
    const ws = XLSX.utils.aoa_to_sheet(wsData);
  
    // ✅ COLUMN WIDTH
    ws["!cols"] = [
      { wch: 8 },
      { wch: 40 },
      { wch: 20 },
      { wch: 12 },
      { wch: 10 },
      { wch: 15 },
      { wch: 18 }
    ];
  
    // ✅ MERGE (HEADER + SECTIONS)
    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 6 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 6 } },
      { s: { r: 9, c: 0 }, e: { r: 9, c: 6 } }, // Terms title
      { s: { r: 24, c: 0 }, e: { r: 24, c: 6 } } // Order title
    ];
  
    // ✅ STYLING (MAIN MAGIC 🔥)
    const range = XLSX.utils.decode_range(ws["!ref"]);
  
    for (let R = range.s.r; R <= range.e.r; ++R) {
      for (let C = range.s.c; C <= range.e.c; ++C) {
        const cellRef = XLSX.utils.encode_cell({ r: R, c: C });
        const cell = ws[cellRef];
        if (!cell) continue;
  
        cell.s = {
          border: {
            top: { style: "thin" },
            bottom: { style: "thin" },
            left: { style: "thin" },
            right: { style: "thin" }
          },
          alignment: {
            vertical: "center",
            horizontal: C === 1 ? "left" : "center",
            wrapText: true
          },
          font: {
            sz: 10
          }
        };
  
        // 🔥 HEADER STYLING
        if (R === 0) {
          cell.s.font = { bold: true, sz: 14 };
          cell.s.alignment.horizontal = "center";
        }
  
        if (R === 1) {
          cell.s.font = { bold: true, sz: 12 };
          cell.s.alignment.horizontal = "center";
          cell.s.fill = {
            fgColor: { rgb: "FFFF00" } // yellow like image
          };
        }
  
        // 🔥 SECTION TITLES
        if (R === 9 || R === 24) {
          cell.s.font = { bold: true };
          cell.s.fill = {
            fgColor: { rgb: "DDDDDD" }
          };
          cell.s.alignment.horizontal = "left";
        }
  
        // 🔥 TABLE HEADER
        if (R === 25) {
          cell.s.font = { bold: true };
          cell.s.fill = {
            fgColor: { rgb: "CCCCCC" }
          };
        }
      }
    }
  
    XLSX.utils.book_append_sheet(wb, ws, "IOF");
  
    XLSX.writeFile(wb, `IOF_${selectedProjectForIOF.project_title}.xlsx`);
  };

const leadReports = projects
  .filter((p) => {

    const validStatuses = ["LEAD", "BIDDING"];

if (!validStatuses.includes(p.order_booking_status)) {
  return false;
}

    const enquiryDate = p.order_month
      ? new Date(p.order_month)
      : null;

    let start = startDate
      ? new Date(startDate)
      : null;

    let end = endDate
      ? new Date(endDate)
      : null;

    if (start)
      start.setHours(0,0,0,0);

    if (end)
      end.setHours(23,59,59,999);

    const matchSales =
      salesperson === "ALL" ||
      p.salesperson_name === salesperson;

    const matchStart =
      !start ||
      (enquiryDate && enquiryDate >= start);

    const matchEnd =
      !end ||
      (enquiryDate && enquiryDate <= end);

    return (
      matchSales &&
      matchStart &&
      matchEnd
    );
  })
  .map((p) => {

    const bom = projectBomMap[p.id] || {};

    const sales = Number(bom.sales || 0);
    const cost = Number(bom.cost || 0);

    const margin = sales - cost;

    const expectedPercent =
      sales > 0
        ? ((margin / sales) * 100).toFixed(2)
        : 0;

    return {
      ...p,
      expectedValue: sales,
      expectedMargin: margin,
      expectedPercent,
    };
  });
const bookingReports = projects
  .filter((p) => {
    if (
      p.order_booking_status !== "BOOKED" ||
      p.temperature < 100
    )
      return false;

    const orderDate = p.order_month
      ? new Date(p.order_month)
      : null;

    let start = startDate
      ? new Date(startDate)
      : null;

    let end = endDate
      ? new Date(endDate)
      : null;

    if (start && !end) {
      end = new Date(start);
      end.setHours(23, 59, 59, 999);
    }

    if (start)
      start.setHours(0, 0, 0, 0);

    if (end)
      end.setHours(23, 59, 59, 999);

    const matchSales =
      salesperson === "ALL" ||
      p.salesperson_name === salesperson;

    const matchStart =
      !start ||
      (orderDate && orderDate >= start);

    const matchEnd =
      !end ||
      (orderDate && orderDate <= end);

    return (
      matchSales &&
      matchStart &&
      matchEnd
    );
  })
  .map((p) => {

  const bom = projectBomMap[p.id] || {};

  const sales = Number(bom.sales || 0);

  const cost = Number(bom.cost || 0);

  const margin = sales - cost;

  const adminMarginPercent =
    sales > 0
      ? ((margin / sales) * 100).toFixed(2)
      : 0;

  return {
    ...p,
    totalSales: sales,
    totalCost: cost,
    totalMargin: margin,
    adminMarginPercent,
  };
});

// ---------------- REVENUE REPORT ----------------
const revenueReports = (() => {
  const map = {};

  // Step 1: group deliveries by project
  const projectDeliveries = deliveries.reduce((acc, d) => {
  // sirf invoice wale hi include karo
  if (!d.invoice_no || d.invoice_no.trim() === "") return acc;

  if (!acc[d.project_id]) acc[d.project_id] = [];
  acc[d.project_id].push(d);

  return acc;
}, {});

  for (const projectId in projectDeliveries) {
    const project = projects.find(p => p.id === Number(projectId));
    if (!project) continue;
    if (salesperson !== "ALL" && project.salesperson_name !== salesperson) continue;

    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;

    const deliveriesList = projectDeliveries[projectId].filter(d => {
      const invoiceDate = d.invoice_date ? new Date(d.invoice_date) : null;
      if ((start && (!invoiceDate || invoiceDate < start)) || (end && (!invoiceDate || invoiceDate > end))) return false;
      return true;
    });

    if (!map[projectId]) {
      map[projectId] = {
        project_title: project.project_title,
        customer_name: getCustomer(project.customer_id),
        salesperson_name: project.salesperson_name || "-",
        product_name: getProduct(project.product_id),

        delivered_qty_parts: [],
        delivered_value: 0,
        invoices: [],
        invoice_dates: [],
      };
    }

    const bom = projectBomMap[project.id] || {};

const totalSales = Number(bom.sales || 0);

const orderQty = Number(project.order_quantity || 0);

const perUnit =
  orderQty > 0
    ? totalSales / orderQty
    : 0;

    // Step 2: calculate delivered qty correctly
deliveriesList.forEach(d => {

  let finalDeliveredQty = Number(d.delivered_quantity || 0);

  // ✅ ONLY parent case
  if (!d.rescheduled_from) {
   const childDelivered = deliveriesList  // ✅
      .filter(cd => cd.rescheduled_from === d.id)
      .reduce((sum, c) => sum + Number(c.delivered_quantity || 0), 0);

    finalDeliveredQty -= childDelivered;
  }

  // ❌ negative avoid
  if (finalDeliveredQty < 0) finalDeliveredQty = 0;

  map[projectId].delivered_qty_parts.push(finalDeliveredQty);
  map[projectId].delivered_value += finalDeliveredQty * perUnit;

  map[projectId].invoices.push(d.invoice_no);
  map[projectId].invoice_dates.push(formatDate(d.invoice_date));
});
  }

 return Object.values(map)
  .map(r => ({
    ...r,
    delivered_quantity: r.delivered_qty_parts.join("+"),
    delivered_value: Number(r.delivered_value.toFixed(2)),
    invoices: [...new Set(r.invoices)],
    invoice_dates: [...new Set(r.invoice_dates)],
  }))
  .filter(r => r.delivered_value > 0); // ✅ only valid rows
})();

// ---------------- EXPORT ----------------
const exportExcel = async () => {
  const wb = XLSX.utils.book_new();

  // ======================================================
  // BOOKING REPORT
  // ======================================================
  if (reportType === "BOOKING") {
    const bookingData = bookingReports.map((p) => {
      const total = Number(p.totalSales || 0);

      return {
        Title: p.project_title,
        Customer: getCustomer(p.customer_id),
        Salesperson: p.salesperson_name,
        Product: getProduct(p.product_id),
        Quantity: p.order_quantity,
        TotalValue: total,
        "Expected %":
  Number(p.adminMarginPercent || 0),
        EnquiryDate: formatDate(p.order_month),
        OrderNo: p.order_no,
        OrderDate: formatDate(p.order_date),
      };
    });

    // total row
    bookingData.push({
      Title: "TOTAL",
      Customer: "",
      Salesperson: "",
      Product: "",
      Quantity: bookingTotalQty,
      TotalValue: bookingTotalValue,
      "Expected %":
  `${bookingAverageMarginPercent}%`,
      EnquiryDate: "",
      OrderNo: "",
      OrderDate: "",
    });

    const ws = XLSX.utils.json_to_sheet([]);

    // title row
    XLSX.utils.sheet_add_aoa(
      ws,
      [["BOOKING REPORT"]],
      { origin: "A1" }
    );

    // data
    XLSX.utils.sheet_add_json(
      ws,
      bookingData,
      {
        origin: "A3",
        skipHeader: false,
      }
    );

    ws["!cols"] = [
      { wch: 30 },
      { wch: 25 },
      { wch: 20 },
      { wch: 25 },
      { wch: 12 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
    ];

    XLSX.utils.book_append_sheet(
      wb,
      ws,
      "Booking Report"
    );
  }

  // ======================================================
  // REVENUE REPORT
  // ======================================================
  if (reportType === "REVENUE") {
    const revenueData = revenueReports.map((d) => ({
      Project: d.project_title,
      Customer: d.customer_name,
      Salesperson: d.salesperson_name,
      Product: d.product_name,
      DeliveredQty: d.delivered_quantity,
      DeliveredValue: d.delivered_value,
      InvoiceNos: d.invoices.join(", "),
      InvoiceDates: d.invoice_dates.join(", "),
    }));

    revenueData.push({
      Project: "TOTAL",
      Customer: "",
      Salesperson: "",
      Product: "",
      DeliveredQty: revenueTotalQty,
      DeliveredValue: revenueTotalValue,
      InvoiceNos: "",
      InvoiceDates: "",
    });

    const ws = XLSX.utils.json_to_sheet([]);

    XLSX.utils.sheet_add_aoa(
      ws,
      [["REVENUE REPORT"]],
      { origin: "A1" }
    );

    XLSX.utils.sheet_add_json(
      ws,
      revenueData,
      {
        origin: "A3",
        skipHeader: false,
      }
    );

    ws["!cols"] = [
      { wch: 30 },
      { wch: 25 },
      { wch: 20 },
      { wch: 25 },
      { wch: 15 },
      { wch: 18 },
      { wch: 30 },
      { wch: 25 },
    ];

    XLSX.utils.book_append_sheet(
      wb,
      ws,
      "Revenue Report"
    );
  }

// ======================================================
// CUSTOMER PRODUCT REPORT
// ======================================================
if (reportType === "CUSTOMER_PRODUCT") {

  let customerReportData = [];

  try {
    const res = await API.get(
      `/reports/customer-product?customer_id=${selectedCustomer}`
    );

    customerReportData = res.data || [];

  } catch (err) {
    console.error(err);
    toast.error("Error exporting customer product report");
    return;
  }

  const excelData = customerReportData.map((row) => ({
    Customer: row.customer_name,
    Project: row.project_title,
    Product: row.product_name,
    OrderQty: row.order_quantity,
    DeliveredQty: Number(row.total_delivered_qty).toFixed(2),
  }));

  // totals
  const totalOrderQty = customerReportData.reduce(
    (sum, row) => sum + Number(row.order_quantity || 0),
    0
  );

  const totalDeliveredQty = customerReportData.reduce(
    (sum, row) => sum + Number(row.total_delivered_qty || 0),
    0
  );

  // total row
  excelData.push({
    Customer: "TOTAL",
    Project: "",
    Product: "",
    OrderQty: totalOrderQty,
    DeliveredQty: totalDeliveredQty.toFixed(2),
  });

  const ws = XLSX.utils.json_to_sheet([]);

  // report title
  XLSX.utils.sheet_add_aoa(
    ws,
    [["CUSTOMER PRODUCT DELIVERY REPORT"]],
    { origin: "A1" }
  );

  // filter info
  XLSX.utils.sheet_add_aoa(
    ws,
    [[
      `Customer: ${
        selectedCustomer === "ALL"
          ? "All Customers"
          : customers.find(
              (c) => String(c.id) === String(selectedCustomer)
            )?.customer_name || ""
      }`
    ]],
    { origin: "A2" }
  );

  // table data
  XLSX.utils.sheet_add_json(
    ws,
    excelData,
    {
      origin: "A4",
      skipHeader: false,
    }
  );

  // column widths
  ws["!cols"] = [
    { wch: 30 },
    { wch: 35 },
    { wch: 30 },
    { wch: 15 },
    { wch: 18 },
  ];

  XLSX.utils.book_append_sheet(
    wb,
    ws,
    "Customer Product"
  );
}

  // ======================================================
  // DOWNLOAD
  // ======================================================
  XLSX.writeFile(wb, `${reportType}_Report.xlsx`);
};
// ---------------- TOTALS ----------------
const bookingTotalQty = bookingReports.reduce(
  (sum, p) => sum + Number(p.order_quantity || 0),
  0
);

const bookingTotalValue = bookingReports.reduce(
  (sum, p) => sum + Number(p.totalSales || 0),
  0
);

const revenueTotalQty = revenueReports.reduce((sum, d) => {
  const qty = String(d.delivered_quantity || "")
    .split("+")
    .reduce((a, b) => a + Number(b || 0), 0);

  return sum + qty;
}, 0);

const revenueTotalValue = revenueReports.reduce(
  (sum, d) => sum + Number(d.delivered_value || 0),
  0
);
const bookingAverageMarginPercent =
  bookingReports.length
    ? (
        bookingReports.reduce(
          (sum, p) =>
            sum +
            Number(
              p.adminMarginPercent || 0
            ),
          0
        ) / bookingReports.length
      ).toFixed(2)
    : 0;
const iofReports = projects
  .filter((p) => {

    // only IOF generated
    if (!p.iof_no || p.iof_no.trim() === "") {
  return false;
}

    const iofDate = p.order_date
      ? new Date(p.order_date)
      : null;

    let start = startDate
      ? new Date(startDate)
      : null;

    let end = endDate
      ? new Date(endDate)
      : null;

    if (start)
      start.setHours(0,0,0,0);

    if (end)
      end.setHours(23,59,59,999);

    const matchSales =
      salesperson === "ALL" ||
      p.salesperson_name === salesperson;

    const matchStart =
      !start ||
      (iofDate && iofDate >= start);

    const matchEnd =
      !end ||
      (iofDate && iofDate <= end);

    return (
      matchSales &&
      matchStart &&
      matchEnd
    );
  })
  .map((p) => {

    const bom = projectBomMap[p.id] || {};

    const sales = Number(bom.sales || 0);
    const cost = Number(bom.cost || 0);

    const margin = sales - cost;

    const expectedPercent =
      sales > 0
        ? ((margin / sales) * 100).toFixed(2)
        : 0;

    return {
      ...p,
      totalSales: sales,
      totalCost: cost,
      totalMargin: margin,
      expectedPercent,
    };
  });

  return (
    <div className="reports-container">
      <h2>Reports</h2>

      <div className="report-filters">
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />

        <select value={salesperson} onChange={(e) => setSalesperson(e.target.value)}>
          {salespersonList.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>

        <select value={reportType} onChange={(e) => setReportType(e.target.value)}>
          <option value="">Select Report</option>
          <option value="LEAD">Lead Report</option>
          <option value="BOOKING">Booking Report</option>
          <option value="REVENUE">Revenue Report</option>
          <option value="IOF">IOF Report</option>
          <option value="CUSTOMER_PRODUCT">Customer Product Report</option>
        </select>

        <button
          onClick={() => {
            if (!reportType) {
              toast.info("Please select a report type");
              return;
            }
            setShowTable(true);
          }}
        >
          Show Table
        </button>

        {showTable && <button onClick={exportExcel}>Export Excel</button>}
      </div>

      {/* BOOKING */}
      {showTable && reportType === "BOOKING" && (
        <>
          <h3>Booking Report</h3>
          <table className="sales-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Customer</th>
                <th>Salesperson</th>
                <th>Product</th>
                <th>Qty</th>
                <th>Total</th>
                <th>Expected %</th>
                <th>Enquiry Date</th>
                <th>Order No</th>
                <th>Order Date</th>
              </tr>
            </thead>
            <tbody>
              {bookingReports.map((p) => {

                return (
                  <tr key={p.id}>
                    <td>{p.project_title}</td>
                    <td>{getCustomer(p.customer_id)}</td>
                    <td>{p.salesperson_name}</td>
                    <td>{getProduct(p.product_id)}</td>
                    <td>{p.order_quantity}</td>
                   <td>
  {Number(p.totalSales || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR"
  })}
</td>
<td
  style={{
    color:
      Number(p.adminMarginPercent || 0) < 0
        ? "#ef4444"
        : "#16a34a",
    fontWeight: "600"
  }}
>
  {Number(p.adminMarginPercent || 0)}%
</td>
                    <td>{formatDate(p.order_month)}</td>
                    <td>{p.order_no}</td>
                    <td>{formatDate(p.order_date)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
  <tr className="report-total-row">
    <td colSpan="4"><strong>Total</strong></td>

    <td>
      <strong>{bookingTotalQty}</strong>
    </td>

    <td>
      <strong>
        {bookingTotalValue.toLocaleString("en-IN", {
          style: "currency",
          currency: "INR",
        })}
      </strong>
    </td>

    <td>
  <strong>
    {bookingAverageMarginPercent}%
  </strong>
</td>

<td colSpan="2"></td>
  </tr>
</tfoot>
          </table>
        </>
      )}
{showTable && reportType === "LEAD" && (
  <>
    <h3>Lead Report</h3>

    <table className="sales-table">
      <thead>
        <tr>
          <th>Title</th>
          <th>Customer</th>
          <th>Salesperson</th>
          <th>Product</th>
          <th>Temperature</th>
          <th>Expected Value</th>
          <th>Expected %</th>
          <th>Enquiry Date</th>
        </tr>
      </thead>

      <tbody>
        {leadReports.map((p) => (
          <tr key={p.id}>
            <td>{p.project_title}</td>

            <td>
              {getCustomer(p.customer_id)}
            </td>

            <td>{p.salesperson_name}</td>

            <td>
              {getProduct(p.product_id)}
            </td>

            <td>{p.temperature}</td>

            <td>
              {Number(
                p.expectedValue || 0
              ).toLocaleString("en-IN", {
                style: "currency",
                currency: "INR"
              })}
            </td>

            <td
              style={{
                color:
                  Number(p.expectedPercent || 0) < 0
                    ? "#ef4444"
                    : "#16a34a",
                fontWeight: "600"
              }}
            >
              {p.expectedPercent}%
            </td>

            <td>
              {formatDate(p.order_month)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </>
)}
      {/* REVENUE */}
      {showTable && reportType === "REVENUE" && (
        <>
          <h3>Revenue Report</h3>
          <table className="sales-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Customer</th>
                <th>Salesperson</th>
                <th>Product</th>
                <th>Delivered Qty</th>
                <th>Delivered Value</th>
                <th>Invoices</th>
                <th>Invoice Dates</th>
              </tr>
            </thead>
            <tbody>
              {revenueReports.map((d, idx) => (
                <tr key={idx}>
                  <td>{d.project_title}</td>
                  <td>{d.customer_name}</td>
                  <td>{d.salesperson_name}</td>
                  <td>{d.product_name}</td>
                  <td>{d.delivered_quantity}</td>
                  <td>
                    {d.delivered_value.toLocaleString("en-IN", {
                      style: "currency",
                      currency: "INR",
                    })}
                  </td>
                  <td>{d.invoices.join(", ")}</td>
                  <td>{d.invoice_dates.join(", ")}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
  <tr className="report-total-row">
    <td colSpan="4"><strong>Total</strong></td>

    <td>
      <strong>{revenueTotalQty}</strong>
    </td>

    <td>
      <strong>
        {revenueTotalValue.toLocaleString("en-IN", {
          style: "currency",
          currency: "INR",
        })}
      </strong>
    </td>

    <td colSpan="2"></td>
  </tr>
</tfoot>
          </table>
        </>
      )}
      {showTable && reportType === "IOF" && (
  <>
    <h3>IOF Report</h3>

    <table className="sales-table">
      <thead>
        <tr>
          <th>IOF No</th>
          <th>Project</th>
          <th>Customer</th>
          <th>Salesperson</th>
          <th>Product</th>
          <th>Qty</th>
          <th>Total</th>
          <th>Expected %</th>
          <th>Action</th>
        </tr>
      </thead>

      <tbody>
        {iofReports.map((p) => (
          <tr key={p.id}>
            <td>{p.iof_no}</td>

            <td>{p.project_title}</td>

            <td>
              {getCustomer(p.customer_id)}
            </td>

            <td>{p.salesperson_name}</td>

            <td>
              {getProduct(p.product_id)}
            </td>

            <td>{p.order_quantity}</td>

            <td>
              {Number(
                p.totalSales || 0
              ).toLocaleString("en-IN", {
                style: "currency",
                currency: "INR"
              })}
            </td>

            <td
              style={{
                color:
                  Number(p.expectedPercent || 0) < 0
                    ? "#ef4444"
                    : "#16a34a",
                fontWeight: "600"
              }}
            >
              {p.expectedPercent}%
            </td>

            <td>
              <button
                className="btn btn-sm btn-outline-primary"
                onClick={() => {
                  setSelectedProjectForIOF(p);
                  openIOFModal(p);
                }}
              >
                <FaFileAlt />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </>
)}
      {/* CUSTOMER PRODUCT REPORT */}
{showTable && reportType === "CUSTOMER_PRODUCT" && (
  <CustomerProductReport
    projects={projects}
    deliveries={deliveries}
    customers={customers}
    products={products}
    selectedCustomer={selectedCustomer}
    projectBomMap={projectBomMap}
  />
)}
{/* ================= IOF MODAL (VIEW ONLY) ================= */}
{iofModalOpen && selectedProjectForIOF && (
  <div className="modal-overlay" style={{ zIndex: 1250 }}>
    <div className="modal-content small-modal">

      {/* HEADER */}
      <div className="modal-header-actions">
        <button
          className="modal-back-btn"
          onClick={() => setIofModalOpen(false)}
        >
          <FaArrowLeft />
        </button>
      </div>

      <h3>IOF: {selectedProjectForIOF.project_title}</h3>

      {/* ================= BASIC ================= */}
      <table className="iof-table">
        <tbody>
          <tr>
            <td><b>IOF No</b></td>
            <td>
              <input value={iofForm.iof_no || ""} readOnly />
            </td>
            <td><b>Date</b></td>
            <td>
              <input
                type="date"
                value={iofForm.iof_date?.split("T")[0] || ""}
                readOnly
              />
            </td>
          </tr>

          <tr>
            <td><b>From</b></td>
            <td>{selectedProjectForIOF.salesperson_name}</td>
          </tr>

          <tr>
            <td><b>Customer Name</b></td>
            <td colSpan="3">
              <input value={iofForm.customer_name || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Address</b></td>
            <td colSpan="3">
              <textarea value={iofForm.address || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>GSTIN</b></td>
            <td>
              <input value={iofForm.gst_no || ""} readOnly />
            </td>
            <td><b>PAN No</b></td>
            <td>
              <input value={iofForm.pan_no || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Contact Person</b></td>
            <td>
              <input value={iofForm.contact_person || ""} readOnly />
            </td>
            <td><b>Email</b></td>
            <td>
              <input value={iofForm.email || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Phone</b></td>
            <td>
              <input value={iofForm.phone || ""} readOnly />
            </td>
            <td><b>Vendor Code</b></td>
            <td>
              <input value={iofForm.vendor_code || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Customer PO No</b></td>
            <td>
              <input value={iofForm.po_no || ""} readOnly />
            </td>
            <td><b>PO Date</b></td>
            <td>
              <input
                type="date"
                value={iofForm.po_date?.split("T")[0] || ""}
                readOnly
              />
            </td>
          </tr>

          <tr>
            <td><b>Remarks</b></td>
            <td colSpan="3">
              <textarea value={iofForm.remarks || ""} readOnly />
            </td>
          </tr>
        </tbody>
      </table>

      {/* ================= TERMS ================= */}
      <h4 style={{ marginTop: "20px" }}>Terms & Conditions</h4>

      <table className="iof-table">
        <tbody>

          <tr>
            <td><b>Price Terms</b></td>
            <td>
              <input value={iofForm.price_terms || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>FAT Required</b></td>
            <td>
              <select value={iofForm.fat_required || "NO"} disabled>
                <option value="NO">NO</option>
                <option value="YES">YES</option>
              </select>
            </td>
          </tr>

          {iofForm.fat_required === "YES" && (
            <tr>
              <td><b>FAT Details</b></td>
              <td>
                <textarea value={iofForm.fat_details || ""} readOnly />
              </td>
            </tr>
          )}

          <tr>
            <td><b>PBG / ABG / EMD</b></td>
            <td>
              <input value={iofForm.pbg_abg_emd || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Packing Type</b></td>
            <td>
              <input value={iofForm.packing_forwarding || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Payment Terms</b></td>
            <td>
              <input value={iofForm.payment_terms || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Delivery Schedule</b></td>
            <td>
              <input
                type="date"
                value={iofForm.delivery_schedule || ""}
                readOnly
              />
            </td>
          </tr>

          <tr>
            <td><b>Delivery Address</b></td>
            <td>
              <textarea value={iofForm.delivery_address || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Installation & Commissioning</b></td>
            <td>
              <textarea value={iofForm.installation || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Software Version</b></td>
            <td>
              <input value={iofForm.software || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Special Instruction</b></td>
            <td>
              <textarea value={iofForm.special_instruction || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Certification</b></td>
            <td>
              <input value={iofForm.certification || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>End User</b></td>
            <td>
              <input value={iofForm.end_user || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Project</b></td>
            <td>
              <input value={iofForm.project || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Expected Qty</b></td>
            <td>
              <input value={iofForm.expected_qty || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Expected Time Period</b></td>
            <td>
              <input value={iofForm.expected_period || ""} readOnly />
            </td>
          </tr>

          <tr>
            <td><b>Warranty</b></td>
            <td>
              <input value={iofForm.warranty || ""} readOnly />
            </td>
          </tr>

        </tbody>
      </table>

      {/* ================= BOM ================= */}
      <h4 style={{ marginTop: "20px" }}>Order Details</h4>

      <table className="iof-order-table">
        <thead>
          <tr>
            <th>Sr No</th>
            <th>Product Description</th>
            <th>Per Unit Qty</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Total</th>
          </tr>
        </thead>

        <tbody>
          {bomItems.length > 0 ? bomItems.map((item, index) => {
            const perUnitQty = Number(item.per_unit_qty || 1);
            const qty = Number(item.quantity || 0);
            const price = Number(item.item_price || 0);
            const total = qty * perUnitQty * price;

            return (
              <tr key={item.id}>
                <td>{index + 1}</td>
                <td>{item.item_name}</td>
                <td>{perUnitQty}</td>
                <td>{qty}</td>
                <td>₹{price.toLocaleString("en-IN")}</td>
                <td>₹{total.toLocaleString("en-IN")}</td>
              </tr>
            );
          }) : (
            <tr>
              <td colSpan="5" style={{ textAlign: "center" }}>
                No selected BOM items
              </td>
            </tr>
          )}
        </tbody>

        <tfoot>
          <tr>
            <td colSpan="5" style={{ textAlign: "right" }}>
              <b>Grand Total</b>
            </td>
            <td>
              <b>
                ₹{bomItems
                  .reduce(
                    (sum, i) =>
                      sum +
                      Number(i.per_unit_qty || 0) *
                        Number(i.quantity || 0) *
                        Number(i.item_price || 0),
                    0
                  )
                  .toLocaleString("en-IN")}
              </b>
            </td>
          </tr>
        </tfoot>
      </table>
       <button
  className="save-btn"
  onClick={exportIOFToExcel}
  style={{ background: "#007bff", color: "#fff" }}
>
  📊 Export Excel
</button>
    </div>
  </div>
)}

      <ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
}