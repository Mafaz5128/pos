import React, { useState, useEffect } from "react";
import api from "../api/axios";

export default function InvoiceHistory({ onViewInvoice }) {
  const [invoiceHistory, setInvoiceHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInvoiceHistory();
  }, []);

  const fetchInvoiceHistory = async () => {
    try {
      const res = await api.get("/sales/history");
      setInvoiceHistory(res.data.data.data); // Extraction from paginated response
    } catch (err) {
      console.log("Failed to fetch invoice history", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <p className="p-2">Loading invoice history...</p>;
  if (invoiceHistory.length === 0) return <p className="p-2">No invoices yet.</p>;

  return (
    <div className="max-h-80 overflow-y-auto border rounded bg-white p-2 shadow mt-2">
      {invoiceHistory.map((inv) => (
        <div
          key={inv.inv_id}
          className="flex justify-between text-sm border-b py-1 px-2 hover:bg-gray-50 rounded cursor-pointer"
          onClick={() => onViewInvoice(inv.inv_id)}
        >
          <span>{inv.inv_number}</span>
          <span>Rs. {inv.inv_total}</span>
          <span>{new Date(inv.created_at).toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}
