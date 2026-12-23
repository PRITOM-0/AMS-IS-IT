// ItemCard.jsx

import React, { useState } from "react";
import axios from "axios";
import {
  Send,
  Trash2,
  Pencil,
  Package,
  Hash,
  MapPin,
  CalendarDays,
  ShieldCheck,
  MessageSquareText,
  X,
  Save,
} from "lucide-react";
import { ShoppingCart } from "lucide-react";
import { API_BASE_URL } from "../env";

function ItemCard({
  item,
  onItemsChanged,
  onAddToReleaseCart,
  isInReleaseCart = false,
}) {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: item.name || "",
    brand: item.brand || "",
    serial: item.serial || "",
    location: item.location || "Corporate",
    warranty: item.warranty ?? "",
    status: item.status || "stock",
    remarks: item.remarks || "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const isStock = item.status?.toLowerCase() === "stock";

  const formatDate = (date) => {
    if (!date || Number.isNaN(new Date(date).getTime())) return "—";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const expiry = (() => {
  if (!item.create_at || !item.warranty) return null;

  const match = String(item.warranty).match(/^(\d+)(y|m)$/i);
  if (!match) return null;

  const date = new Date(item.create_at);
  if (Number.isNaN(date.getTime())) return null;

  const value = Number(match[1]);
  if (match[2].toLowerCase() === "y") {
    date.setFullYear(date.getFullYear() + value);
  } else {
    date.setMonth(date.getMonth() + value);
  }

  return date;
})();

  const handleEditOpen = () => {
    setFormData({
      name: item.name || "",
      brand: item.brand || "",
      serial: item.serial || "",
      location: item.location || "Corporate",
      warranty: item.warranty ?? "",
      status: item.status || "stock",
      remarks: item.remarks || "",
    });

    setMessage("");
    setIsEditOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await axios.put(
        `${API_BASE_URL}/items/${item._id}`,
        {
          ...formData,
          name: formData.name.trim(),
          brand: formData.brand.trim(),
          serial: formData.serial.trim(),
          location: formData.location.trim(),
          warranty: formData.warranty.trim(),
          remarks: formData.remarks.trim(),
        },
        { withCredentials: true },
      );

      setIsEditOpen(false);
      await onItemsChanged?.();

      // Optional fallback if the parent does not supply a refresh callback.
      if (!onItemsChanged) {
        window.location.reload();
      }
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to update item.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Delete "${item.name}" (${item.serial})? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");

    try {
      await axios.delete(`${API_BASE_URL}/items/${item._id}`, {
        withCredentials: true,
      });

      await onItemsChanged?.();

      if (!onItemsChanged) {
        window.location.reload();
      }
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to delete item.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <article className="overflow-hidden rounded-lg border border-slate-400 bg-white transition hover:border-indigo-300 hover:shadow-md">
        <div
          className={`h-1 ${isStock ? "bg-emerald-500" : "bg-indigo-500"}`}
        />

        <div className="p-3">
          <div className="flex items-start justify-between">
            <div className="flex min-w-0 w-[70%] flex-1 items-start gap-2">
              <div className="min-w-0">
                <h3 className="whitespace-normal break-words text-lg font-bold leading-5 text-slate-900 flex">
                  <span className="mr-1">
                    <Package
                      size={18}
                      className="mt-0.5 shrink-0 text-slate-500"
                    />
                  </span>
                  {item.name || "Unnamed Item"}
                </h3>

                <p className="mt-1 whitespace-normal break-words text-xs font-medium text-indigo-600">
                  Brand: {item.brand || "No brand"}
                </p>
                <div className="text-left">
                  <p className="break-all text-xs font-bold text-slate-800">
                    Serial Number: {item.serial || "—"}
                  </p>
                </div>
                
               
                  <p className="mt-1 text-xs font-semibold text-slate-600">
                    <CalendarDays size={12} className="mr-1 inline" />
                    Added: {formatDate(item.create_at)}
                  </p>
                
                {item.status?.toLowerCase() === "release" && (
                  <p className="mt-1 text-xs font-semibold text-slate-600">
                    <CalendarDays size={12} className="mr-1 inline" />
                    Released: {formatDate(item.release_date)}
                  </p>
                )}

                <p className="mt-1 text-xs font-semibold text-amber-700">
                  <CalendarDays size={12} className="mr-1 inline" />
                  Expires in ({item.warranty}): {expiry ? formatDate(expiry) : "—"}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-600">
                  <MapPin size={12} className="mr-1 inline" />
                  Location: {item.location || "—"}
                </p>
                
              </div>
            </div>

            <div className="flex shrink-0 w-[30%] flex-col items-end gap-2">
              <span
                className={`inline-flex rounded-md px-2 py-1 text-xs font-bold ${
                  isStock
                    ? "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300"
                    : "bg-indigo-100 text-indigo-800 ring-1 ring-indigo-300"
                }`}
              >
                {isStock ? "In Stock" : "Released"}
              </span>
              <div className="mt-1 flex items-center gap-1.5">
                {item.status?.toLowerCase() === "stock" && (
                  <button
                    type="button"
                    onClick={() => onAddToReleaseCart?.(item)}
                    disabled={isInReleaseCart}
                    className="flex items-center justify-center gap-1 rounded-md bg-green-600 px-2 py-1 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-400"
                  >
                    <ShoppingCart size={15} />
                    {isInReleaseCart ? "Added" : "Release"}
                  </button>
                )}
              </div>

              <div className="mt-1 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleEditOpen}
                  disabled={loading}
                  className="flex items-center justify-center rounded-md bg-blue-100 p-1.5 text-blue-700 transition hover:bg-blue-200 disabled:opacity-50"
                  title="Edit item"
                >
                  <Pencil size={15} />
                </button>

                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={loading}
                  className="flex items-center justify-center rounded-md bg-red-100 p-1.5 text-red-600 transition hover:bg-red-200 disabled:opacity-50"
                  title="Delete item"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </div>

          {item.remarks && (
            <div className="mt-3">
            <p className="flex items-start gap-1 text-xs font-semibold text-slate-600">
              <MessageSquareText size={13} className="mt-0.5 shrink-0" />
              <span className="min-w-0 whitespace-normal break-words [overflow-wrap:anywhere]">
                Remarks:
                <br />
                {item.remarks?.trim() || "---"}
              </span>
            </p>
          </div>
          )}

          {message && (
            <p role="alert" className="mt-2 text-xs font-medium text-red-600">
              {message}
            </p>
          )}
        </div>
      </article>

      {/* Edit Modal */}
      {isEditOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !loading) {
              setIsEditOpen(false);
            }
          }}
        >
          <form
            onSubmit={handleUpdate}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Edit Item
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Update inventory item information
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                disabled={loading}
                className="rounded-md p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close edit modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              {[
                { name: "name", label: "Item Name", required: true },
                { name: "brand", label: "Brand", required: false },
                { name: "serial", label: "Serial Number", required: false },
                { name: "location", label: "Location", required: true },
                {
                  name: "warranty",
                  label: "Warranty (y/m)",
                  type: "text",
                  required: false,
                },
              ].map((field) => (
                <label key={field.name} className="block">
                  <span className="mb-1 block text-xs font-medium text-slate-600">
                    {field.label}
                  </span>
                  <input
                    name={field.name}
                    type={field.type || "text"}
                    min={field.type === "number" ? 0 : undefined}
                    step={field.type === "number" ? "any" : undefined}
                    value={formData[field.name]}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </label>
              ))}

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-600">
                  Status
                </span>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="stock">In Stock</option>
                  <option value="release">Released</option>
                </select>
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-slate-600">
                  Remarks
                </span>
                <textarea
                  name="remarks"
                  rows={3}
                  value={formData.remarks}
                  onChange={handleChange}
                  className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </label>

              {message && (
                <p role="alert" className="text-sm text-red-600 sm:col-span-2">
                  {message}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t px-5 py-4">
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                disabled={loading}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Save size={15} />
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export default ItemCard;
