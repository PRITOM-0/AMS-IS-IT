import React, { useState, useEffect } from "react";
import axios from "axios";
import { API_BASE_URL } from "../env";
import ItemCard from "../components/ItemCard";
import { Plus, Search, RefreshCw } from "lucide-react";
import { Filter, RotateCcw } from "lucide-react";
import { ShoppingCart, X, MapPin } from "lucide-react";

function Inventory() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [releaseCart, setReleaseCart] = useState([]);
  const [releaseLocation, setReleaseLocation] = useState("");
  const [releasing, setReleasing] = useState(false);
  const [showReleaseCart, setShowReleaseCart] = useState(false);

  const initialForm = {
    name: "",
    serial: "",
    brand: "",
    status: "stock",
    location: "Corporate",
    warranty: "",
    remarks: "",
    quantity: 1,
  };

  const [form, setForm] = useState(initialForm);

  const initialFilters = {
    name: "",
    brand: "",
    location: "",
    status: "stock",
    createdFrom: "",
    createdTo: "",
  };

  const [filters, setFilters] = useState(initialFilters);

  useEffect(() => {
    fetchItems();
  }, []);

  // Fetch inventory
  const fetchItems = async () => {
    setLoading(true);

    try {
      const response = await axios.get(`${API_BASE_URL}/items`, {
        withCredentials: true,
      });

      setItems(response.data || []);
    } catch (error) {
      console.error("Failed to fetch inventory:", error);
      alert("Failed to load inventory.");
    } finally {
      setLoading(false);
    }
  };

  // Get unique existing names and brands
  const existingNames = [
    ...new Set(items.map((item) => item.name).filter(Boolean)),
  ];

  const existingBrands = [
    ...new Set(items.map((item) => item.brand).filter(Boolean)),
  ];

  const existingLocations = [
    ...new Set(items.map((item) => item.location).filter(Boolean)),
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Increment trailing numeric serial number
  const generateSerial = (serial, index) => {
    const match = serial.match(/^(.*?)(\d+)$/);

    if (!match) {
      if (index === 0) return serial;
    }

    const prefix = match[1];
    const number = match[2];
    const startNumber = Number(number);

    const nextNumber = String(startNumber + index).padStart(number.length, "0");

    return `${prefix}${nextNumber}`;
  };

  // Save multiple inventory items
  const handleSubmit = async (e) => {
    e.preventDefault();

    const quantity = Number(form.quantity);

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 500) {
      alert("Quantity must be between 1 and 500.");
      return;
    }

    try {
      setSaving(true);

      const createdItems = [];

      for (let i = 0; i < Number(form.quantity); i++) {
        const itemData = {
          name: form.name,
          serial:
            form.serial === "" || form.serial == null
              ? ""
              : String(Number(form.serial) + i),
          brand: form.brand,
          status: form.status,
          location: form.location,
          warranty: form.warranty,
          remarks: form.remarks,
        };

        const response = await axios.post(`${API_BASE_URL}/items`, itemData, {
          withCredentials: true,
        });

        createdItems.push(response.data);
      }

      setItems((previousItems) => [
        ...createdItems.reverse(),
        ...previousItems,
      ]);

      setForm(initialForm);
      setShowForm(false);

      alert(`${createdItems.length} item(s) added successfully!`);
    } catch (error) {
      console.error("Failed to add items:", error);

      alert(
        error.response?.data?.message ||
          error.message ||
          "Failed to add inventory items.",
      );

      // Refresh because some requests may have succeeded
      fetchItems();
    } finally {
      setSaving(false);
      fetchItems();
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;

    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const clearFilters = () => {
    setFilters(initialFilters);
  };

  const activeFilterCount = Object.values(filters).filter(
    (value) => value !== "",
  ).length;

  const filteredItems = items
    .filter((item) => {
      const matchesName = item.name
        ?.toLowerCase()
        .includes(filters.name.trim().toLowerCase());

      const matchesBrand = item.brand
        ?.toLowerCase()
        .includes(filters.brand.trim().toLowerCase());

      const matchesLocation =
        !filters.location || item.location === filters.location;

      const matchesStatus =
        !filters.status || item.status?.toLowerCase() === filters.status;

      const itemDate = new Date(item.create_at);
      const validItemDate = !Number.isNaN(itemDate.getTime());
      const matchesCreatedFrom =
        !filters.createdFrom ||
        (validItemDate &&
          itemDate >= new Date(`${filters.createdFrom}T00:00:00`));
      const matchesCreatedTo =
        !filters.createdTo ||
        (validItemDate &&
          itemDate <= new Date(`${filters.createdTo}T23:59:59.999`));

      return (
        matchesName &&
        matchesBrand &&
        matchesLocation &&
        matchesStatus &&
        matchesCreatedFrom &&
        matchesCreatedTo
      );
    })
    .sort((a, b) => new Date(b.create_at || 0) - new Date(a.create_at || 0));

  const addToReleaseCart = (item) => {
    if (item.status?.toLowerCase() !== "stock") {
      alert("Only items currently in stock can be added.");
      return;
    }

    setReleaseCart((previous) => {
      if (previous.some((cartItem) => cartItem._id === item._id)) {
        return previous;
      }

      return [...previous, item];
    });
  };

  const removeFromReleaseCart = (itemId) => {
    setReleaseCart((previous) =>
      previous.filter((item) => item._id !== itemId),
    );
  };

  const handleReleaseAll = async () => {
    console.log(
      "Releasing items:",
      releaseCart.map((item) => item._id),
    );
    if (releaseCart.length === 0) {
      alert("Please add at least one item to the release cart.");
      return;
    }

    if (!releaseLocation.trim()) {
      alert("Please enter the release location.");
      return;
    }

    if (
      !window.confirm(
        `Release ${releaseCart.length} item(s) to "${releaseLocation.trim()}"?`,
      )
    ) {
      return;
    }

    setReleasing(true);

    try {
      await axios.post(
        `${API_BASE_URL}/items/bulk-release`,
        {
          itemIds: releaseCart.map((item) => item._id),
          location: releaseLocation.trim(),
        },
        { withCredentials: true },
      );

      setReleaseCart([]);
      setReleaseLocation("");
      setShowReleaseCart(false);

      await fetchItems();
      alert("Items released successfully!");
    } catch (error) {
      console.error("Failed to release items:", error);
      alert(error.response?.data?.message || "Failed to release items.");

      await fetchItems();
    } finally {
      setReleasing(false);
    }
  };

  return (
    <div className="min-h-screen space-y-2 bg-gray-50 p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">IT Inventory</h1>
          <p className="text-sm text-gray-500">
            Manage and track inventory items.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowReleaseCart((previous) => !previous)}
            className="relative flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700"
          >
            <ShoppingCart size={18} />
            Release Cart
            {releaseCart.length > 0 && (
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-emerald-700">
                {releaseCart.length}
              </span>
            )}
          </button>
          <button
            onClick={fetchItems}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 hover:bg-gray-100 disabled:opacity-50"
          >
            <RefreshCw size={17} />
            {loading ? "Loading..." : "Refresh"}
          </button>

          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700"
          >
            <Plus size={18} />
            Add Item
          </button>
        </div>
      </div>
      {showReleaseCart && (
        <div className="space-y-4 rounded-xl border border-emerald-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-800">Release Cart</h2>
              <p className="text-sm text-gray-500">
                {releaseCart.length} item(s) selected
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowReleaseCart(false)}
              className="rounded-md p-2 text-gray-500 hover:bg-gray-100"
              aria-label="Close release cart"
            >
              <X size={18} />
            </button>
          </div>

          {releaseCart.length === 0 ? (
            <p className="rounded-lg bg-gray-50 p-6 text-center text-sm text-gray-500">
              Your cart is empty. Click Release on an in-stock item to add it.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto rounded-lg border border-gray-500">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-3 py-3">Item</th>
                      <th className="px-3 py-3">Brand</th>
                      <th className="px-3 py-3">Serial</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3 text-right">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {releaseCart.map((item) => (
                      <tr key={item._id}>
                        <td className="px-3 py-3 font-medium text-gray-800">
                          {item.name}
                        </td>
                        <td className="px-3 py-3">{item.brand || "-"}</td>
                        <td className="px-3 py-3">{item.serial || "-"}</td>
                        <td className="px-3 py-3">
                          <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-700">
                            Stock
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => removeFromReleaseCart(item._id)}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            <X size={14} />
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    <MapPin size={15} className="mr-1 inline" />
                    Release Location
                  </label>
                  <input
                    type="text"
                    value={releaseLocation}
                    onChange={(e) => setReleaseLocation(e.target.value)}
                    placeholder="e.g. Dhaka Office - IT Department"
                    required
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleReleaseAll}
                  disabled={releasing || releaseCart.length === 0}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShoppingCart size={17} />
                  {releasing
                    ? "Releasing..."
                    : `Release All (${releaseCart.length})`}
                </button>
              </div>

              <p className="text-xs text-gray-500">
                The release date is recorded automatically when you confirm.
                Items remain unchanged until then.
              </p>
            </>
          )}
        </div>
      )}

      {/* Multi-property filters */}
      <div className="space-y-1 rounded-xl border border-gray-500 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-indigo-600" />

            <h2 className="font-semibold text-gray-800">Filter Inventory</h2>

            {activeFilterCount > 0 && (
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                {activeFilterCount} active
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={clearFilters}
            disabled={activeFilterCount === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-500 px-3 py-2 text-xs font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw size={14} />
            Clear All
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {/* Name */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-600">
              Item Name
            </label>
            <input
              type="text"
              name="name"
              value={filters.name}
              onChange={handleFilterChange}
              placeholder="Search name..."
              className="w-full rounded-md border border-gray-500 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50"
            />
          </div>

          {/* Brand */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-600">Brand</label>
            <input
              type="text"
              name="brand"
              value={filters.brand}
              onChange={handleFilterChange}
              placeholder="Search brand..."
              className="w-full rounded-md border border-gray-500 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50"
            />
          </div>

          {/* Location */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-600">Location</label>
            <select
              name="location"
              value={filters.location}
              onChange={handleFilterChange}
              className="w-full rounded-md border border-gray-500 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50"
            >
              <option value="">All Locations</option>
              {existingLocations.map((location) => (
                <option key={location} value={location}>
                  {location}
                </option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-600">Status</label>
            <select
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              className="w-full rounded-md border border-gray-500 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50"
            >
              <option value="">All Statuses</option>
              <option value="stock">In Stock</option>
              <option value="release">Released</option>
            </select>
          </div>

          {/* Creation date range */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-600">
              Created From
            </label>
            <input
              type="date"
              name="createdFrom"
              value={filters.createdFrom}
              onChange={handleFilterChange}
              className="w-full rounded-md border border-gray-500 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-600">
              Created To
            </label>
            <input
              type="date"
              name="createdTo"
              value={filters.createdTo}
              onChange={handleFilterChange}
              className="w-full rounded-md border border-gray-500 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-50"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
          <p className="text-xs text-gray-500">
            Showing{" "}
            <span className="font-semibold text-gray-800">
              {filteredItems.length}
            </span>{" "}
            of {items.length} items
          </p>

          {activeFilterCount > 0 && (
            <p className="text-xs text-indigo-600">
              Filters apply together automatically
            </p>
          )}
        </div>
      </div>

      {/* Add Item Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-xl border border-gray-500 bg-white p-4 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div>
              <h2 className="text-base font-semibold text-gray-800">
                Add Inventory Item
              </h2>
              <p className="text-xs text-gray-400">Enter item details below</p>
            </div>
            <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-600">
              New Item
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {/* Equipment Name */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-600">
                Equipment Name
              </label>
              <input
                list="equipmentNames"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Select or type name"
                required
                autoComplete="off"
                className="w-full rounded-md border border-gray-500 bg-gray-50 px-3 py-2 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-50"
              />

              <datalist id="equipmentNames">
                {existingNames.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>

            {/* Serial */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-600">
                Starting Serial Number
              </label>
              <input
                name="serial"
                value={form.serial}
                onChange={handleChange}
                placeholder="e.g. 234"
                className="w-full rounded-md border border-gray-500 bg-gray-50 px-3 py-2 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-50"
              />
            </div>

            {/* Brand */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-600">Brand</label>
              <input
                list="existingBrands"
                name="brand"
                value={form.brand}
                onChange={handleChange}
                placeholder="Select or type brand"
                autoComplete="off"
                className="w-full rounded-md border border-gray-500 bg-gray-50 px-3 py-2 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-50"
              />

              <datalist id="existingBrands">
                {existingBrands.map((brand) => (
                  <option key={brand} value={brand} />
                ))}
              </datalist>
            </div>

            {/* Quantity */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-600">
                Quantity
              </label>
              <input
                type="number"
                name="quantity"
                min="1"
                max="500"
                step="1"
                value={form.quantity}
                onChange={handleChange}
                required
                className="w-full rounded-md border border-gray-500 bg-gray-50 px-3 py-2 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-50"
              />
            </div>

            {/* Status */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-600">
                Status
              </label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                required
                className="w-full rounded-md border border-gray-500 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:bg-white"
              >
                <option value="stock">Stock</option>
                <option value="release">Release</option>
              </select>
            </div>

            {/* Location */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-600">
                Location
              </label>
              <input
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="Location"
                required
                className="w-full rounded-md border border-gray-500 bg-gray-50 px-3 py-2 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-50"
              />
            </div>

            {/* Warranty */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-600">
                Warranty (1 y\m format)
              </label>
              <input
                type="text"
                name="warranty"
                value={form.warranty}
                onChange={handleChange}
                placeholder="Warranty (years/months)"
                className="w-full rounded-md border border-gray-500 bg-gray-50 px-3 py-2 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-50"
              />
            </div>

            {/* Remarks */}
            <div className="col-span-2 space-y-1 md:col-span-3 xl:col-span-4">
              <label className="text-xs font-medium text-gray-600">
                Remarks{" "}
                <span className="font-normal text-gray-400">(Optional)</span>
              </label>
              <textarea
                name="remarks"
                value={form.remarks}
                onChange={handleChange}
                placeholder="Add any additional information..."
                rows={1}
                className="w-full resize-none rounded-md border border-gray-500 bg-gray-50 px-3 py-2 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-50"
              />
            </div>
          </div>

          {/* Serial Preview */}
          {form.serial && Number(form.quantity) > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-xs">
              <div>
                <span className="font-semibold text-indigo-700">
                  Serial Preview:
                </span>
                <span className="ml-2 text-indigo-600">
                  {form.serial ? (
                    <>
                      {form.serial} ---{" "}
                      {Number(form.serial) + Number(form.quantity) - 1}
                    </>
                  ) : (
                    <span className="text-red-600">
                      Serial must end with a number for multiple items.
                    </span>
                  )}
                </span>
              </div>

              <span className="font-medium text-indigo-700">
                {form.quantity} item(s)
              </span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between border-t border-gray-100 pt-3">
            <p className="text-xs text-gray-400">
              {form.quantity} item(s) will be created
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                disabled={saving}
                className="rounded-md border border-gray-500 px-4 py-2 text-xs font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-indigo-600 px-5 py-2 text-xs font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : `Save ${form.quantity} Item(s)`}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Inventory List */}
      <p className="text-xl text-green-900 text-center text-3xl font-bold ">
        Showing {filteredItems.length} of {items.length} items
      </p>

      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {filteredItems.map((item) => (
            <ItemCard
              key={item._id}
              item={item}
              onItemsChanged={fetchItems}
              onAddToReleaseCart={addToReleaseCart}
              isInReleaseCart={releaseCart.some(
                (cartItem) => cartItem._id === item._id,
              )}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border bg-white p-12 text-center">
          <p className="font-semibold text-gray-700">
            {loading ? "Loading inventory..." : "No items found"}
          </p>

          {!loading && activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-3 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Clear Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default Inventory;
