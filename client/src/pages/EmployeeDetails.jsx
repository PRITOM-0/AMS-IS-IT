import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Edit, Save, RotateCcw, Trash2, User, Hash, Briefcase,
  Building2, MapPin, Layers, Package, History, AlertTriangle, ChevronDown,
} from "lucide-react";
import axios from "axios";
import { API_BASE_URL } from "../env";
import ShiftAssets from "./ShiftAssets";
import ReleaseAllAssets from "./ReleaseAllAssets";

const fields = [
  ["employeeName", "Employee Name", User],
  ["employeeId", "Employee ID", Hash],
  ["designation", "Designation", Briefcase],
  ["company", "Company", Building2],
  ["location", "Location", MapPin],
  ["department", "Department", Layers],
];

const btn =
  "inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-[15px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
const control =
  "w-full rounded-md border border-slate-400 bg-white px-2 py-1 text-[15px] text-slate-800 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-200";
const panel = "overflow-hidden rounded-xl border border-slate-400 bg-white";

function EmployeeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [employee, setEmployee] = useState(null);
  const [formData, setFormData] = useState(null);
  const [assets, setAssets] = useState([]);
  const [lists, setLists] = useState({});
  const [edit, setEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      setLoading(true);

      const [employeeRes, assetsRes, listRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/employees/${id}`, { withCredentials: true }),
        axios.get(`${API_BASE_URL}/assets`, { withCredentials: true }),
        axios.get(`${API_BASE_URL}/list`, { withCredentials: true }),
      ]);

      setEmployee(employeeRes.data);
      setFormData({ ...employeeRes.data });
      setAssets(assetsRes.data || []);

      setLists({
        company: listRes.data?.company || [],
        location: listRes.data?.Location || [],
        department: listRes.data?.department || [],
      });
    } catch (error) {
      console.error("Failed to load employee:", error);
    } finally {
      setLoading(false);
    }
  };

  const getAsset = (assetId) =>
    assets.find((asset) => String(asset._id) === String(assetId));

  const handleChange = (e) =>
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));

  const handleEdit = () => {
    setFormData({ ...employee });
    setEdit(true);
  };

  const handleReset = () => {
    setFormData({ ...employee });
    setEdit(false);
  };

  const handleUpdate = async () => {
    try {
      setSaving(true);

      const data = {
        ...formData,
        employeeName: formData.employeeName?.trim() || "",
        employeeId: formData.employeeId?.trim() || "",
        designation: formData.designation?.trim() || "",
        company: formData.company?.trim() || "",
        location: formData.location?.trim() || "",
        department: formData.department?.trim() || "",
        updatedAt: new Date().toISOString(),

        assetlist: employee.assetlist || [],
        assethistory: employee.assethistory || [],
      };

      const response = await axios.put(
        `${API_BASE_URL}/employees/${id}`,
        data,
        { withCredentials: true }
      );

      setEmployee(response.data);
      setFormData({ ...response.data });
      setEdit(false);
    } catch (error) {
      console.error("Update failed:", error);

      alert(
        error.response?.data?.message ||
          "Failed to update employee. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await axios.delete(`${API_BASE_URL}/employees/${id}`, {
        withCredentials: true
      });

      navigate("/employees", {
        replace: true,
        state: {
          message: "Employee deleted successfully.",
        },
      });
    } catch (error) {
      console.error("Delete failed:", error);

      alert(
        error.response?.data?.message ||
          "Failed to delete employee. Please try again."
      );
    } finally {
      setDeleting(false);
      setShowDelete(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center gap-2 text-[15px] text-slate-500">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        Loading employee...
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-2 text-[15px]">
        <AlertTriangle size={22} className="text-red-500" />
        <h2 className="font-semibold text-slate-800">Employee not found</h2>
        <Link to="/employees" className="text-indigo-600 hover:underline">
          Back to Employees
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-2 text-[15px] text-slate-700 md:p-3">
      <div className="mx-auto max-w-6xl space-y-2.5">
        {/* PROFILE */}
        <section className={panel}>
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-300 p-2.5">
            <button
              onClick={() => navigate(-1)}
              aria-label="Back"
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
            >
              <ArrowLeft size={16} />
            </button>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-cyan-500 text-base font-bold text-white">
              {(employee.employeeName || "E").trim().charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="truncate text-base font-bold text-slate-900">
                {employee.employeeName || "Unnamed Employee"}
                <span className="ml-1.5 rounded bg-indigo-50 px-1 font-mono text-xs text-indigo-600">
                  {employee.employeeId || "N/A"}
                </span>
              </h1>
              <p className="truncate text-xs text-slate-500">
                {employee.designation || "No designation"}
                {" · "}
                {employee.assetlist?.length || 0} assigned
              </p>
            </div>

            <div className="flex flex-wrap gap-1">
              {!edit ? (
                <>
                  <ShiftAssets
                    employee={employee}
                    assets={assets}
                    onShifted={loadData}
                  />
                  <ReleaseAllAssets
                    employee={employee}
                    assets={assets}
                    onReleased={loadData}
                  />
                  <button
                    onClick={handleEdit}
                    className={`${btn} bg-indigo-600 text-white hover:bg-indigo-700`}
                  >
                    <Edit size={12} /> Edit
                  </button>
                  <button
                    onClick={() => setShowDelete(true)}
                    className={`${btn} text-red-600 hover:bg-red-50`}
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleUpdate}
                    disabled={saving}
                    className={`${btn} bg-emerald-600 text-white hover:bg-emerald-700`}
                  >
                    <Save size={12} /> {saving ? "Saving..." : "Save Changes"}
                  </button>
                  <button
                    onClick={handleReset}
                    disabled={saving}
                    className={`${btn} border border-slate-400 hover:bg-slate-100`}
                  >
                    <RotateCcw size={12} /> Cancel
                  </button>
                </>
              )}
            </div>
          </div>

          {edit ? (
            <div className="grid gap-2 p-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {fields.map(([name, label, Icon]) =>
                ["company", "location", "department"].includes(name) ? (
                  <SelectField
                    key={name}
                    name={name}
                    label={label}
                    icon={Icon}
                    value={formData?.[name] || ""}
                    options={lists[name] || []}
                    onChange={handleChange}
                  />
                ) : (
                  <InputField
                    key={name}
                    name={name}
                    label={label}
                    icon={Icon}
                    value={formData?.[name] || ""}
                    onChange={handleChange}
                  />
                )
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-2 p-2.5 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6">
              {fields.map(([name, label, Icon]) => (
                <InfoRow
                  key={name}
                  label={label}
                  value={employee[name]}
                  icon={<Icon size={12} />}
                />
              ))}
            </div>
          )}
        </section>

        {/* ASSIGNED ASSETS */}
        <section className={panel}>
          <SectionTitle
            title="Assigned Assets"
            icon={<Package size={13} />}
            count={employee.assetlist?.length || 0}
          />

          {!employee.assetlist?.length ? (
            <EmptyState text="No assets currently assigned." />
          ) : (
            <div className="grid gap-1.5 p-2 sm:grid-cols-2 lg:grid-cols-3">
              {employee.assetlist.map((assetId) => (
                <AssetCard
                  key={assetId}
                  assetId={assetId}
                  asset={getAsset(assetId)}
                />
              ))}
            </div>
          )}
        </section>

        {/* ASSET HISTORY */}
        <section className={panel}>
          <SectionTitle
            title="Asset History"
            icon={<History size={13} />}
            count={employee.assethistory?.length || 0}
          />

          {!employee.assethistory?.length ? (
            <EmptyState text="No asset history available." />
          ) : (
            <div className="divide-y divide-slate-300">
              {employee.assethistory.map((entry, index) => {
                const asset = getAsset(entry.assetId);

                return (
                  <Link
                    key={`${entry.assetId}-${index}`}
                    to={`/assets/${entry.assetId}`}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2.5 py-1.5 hover:bg-slate-50"
                  >
                    <div className="min-w-0 flex-1 basis-40">
                      <p className="truncate font-semibold text-indigo-600">
                        {asset?.equipment || entry.assetId || "Asset"}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        Asset Code: {asset?.assetCode || "N/A"}
                      </p>
                    </div>

                    <p className="text-xs text-slate-500">
                      Assigned: {entry.assignedDate || "—"}
                      <br />
                      Returned: {entry.returnedDate || "—"}
                    </p>

                    <div className="flex gap-1">
                      <Badge color="yellow">{entry.issue || "Asset"}</Badge>
                      <Badge color={entry.returnedDate ? "gray" : "green"}>
                        {entry.returnedDate ? "Returned" : "In Use"}
                      </Badge>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {showDelete && (
        <DeleteModal
          employee={employee}
          deleting={deleting}
          onCancel={() => !deleting && setShowDelete(false)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

function InfoRow({ label, value, icon }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1 text-xs text-slate-400">
        {icon} {label}
      </p>
      <p className="break-words font-semibold text-slate-800">
        {value || "N/A"}
      </p>
    </div>
  );
}

function InputField({ label, name, value, onChange, icon: Icon }) {
  return (
    <label className="block">
      <span className="mb-0.5 flex items-center gap-1 text-xs text-slate-500">
        <Icon size={11} /> {label}
      </span>
      <input name={name} value={value} onChange={onChange} className={control} />
    </label>
  );
}

function SelectField({ label, name, value, onChange, options = [], icon: Icon }) {
  const availableOptions =
    value && !options.includes(value) ? [value, ...options] : options;

  return (
    <label className="block">
      <span className="mb-0.5 flex items-center gap-1 text-xs text-slate-500">
        <Icon size={11} /> {label}
      </span>
      <div className="relative">
        <select
          name={name}
          value={value}
          onChange={onChange}
          className={`${control} appearance-none pr-7`}
        >
          <option value="">Select {label.toLowerCase()}</option>
          {availableOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDown
          size={12}
          className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
        />
      </div>
    </label>
  );
}

function SectionTitle({ title, icon, count }) {
  return (
    <div className="flex items-center gap-1.5 border-b border-slate-300 bg-slate-50/70 px-2.5 py-1.5">
      <span className="text-indigo-600">{icon}</span>
      <h2 className="text-[15px] font-bold text-slate-800">{title}</h2>
      <span className="rounded-full bg-indigo-100 px-1.5 text-xs font-semibold text-indigo-700">
        {count}
      </span>
    </div>
  );
}

function EmptyState({ text }) {
  return <p className="py-4 text-center text-[15px] text-slate-400">{text}</p>;
}

function AssetCard({ asset, assetId }) {
  return (
    <Link
      to={`/assets/${assetId}`}
      className="group flex min-w-0 items-center gap-2 rounded-lg border border-slate-400 p-2 transition hover:border-indigo-300 hover:bg-indigo-50/40"
    >
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
        <Package size={14} />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold text-slate-800 group-hover:text-indigo-600">
          {asset?.equipment || "Asset"}
        </h3>
        <p className="truncate font-mono text-xs text-indigo-600">
          {asset?.assetCode || assetId}
        </p>
        <p className="truncate text-xs text-slate-500">
          Brand: {asset?.brand || "N/A"} · Model: {asset?.model || "N/A"}
        </p>
      </div>

      <Badge color="green">Assigned</Badge>
    </Link>
  );
}

function Badge({ children, color }) {
  const styles = {
    green: "bg-emerald-100 text-emerald-700",
    yellow: "bg-amber-100 text-amber-800",
    gray: "bg-slate-100 text-slate-600",
  };

  return (
    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold ${styles[color]}`}>
      {children}
    </span>
  );
}

function DeleteModal({ employee, deleting, onCancel, onConfirm }) {
  const assetCount = employee.assetlist?.length || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-sm">
      <div className="w-full max-w-xs rounded-xl bg-white p-3 text-[15px] shadow-2xl">
        <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
          <AlertTriangle size={15} className="text-red-600" />
          Delete Employee?
        </h2>

        <p className="mt-1.5 text-slate-500">
          Are you sure you want to permanently delete{" "}
          <strong className="text-slate-800">
            {employee.employeeName || "this employee"}
          </strong>
          ? This action cannot be undone.
        </p>

        {assetCount > 0 && (
          <p className="mt-2 rounded-lg bg-amber-50 p-2 text-[15px] text-amber-800">
            This employee currently has <strong>{assetCount}</strong> assigned{" "}
            {assetCount === 1 ? "asset" : "assets"}. Their{" "}
            <code>employeeId</code> will be cleared from those assets before
            deletion.
          </p>
        )}

        <div className="mt-3 flex justify-end gap-1.5">
          <button
            onClick={onCancel}
            disabled={deleting}
            className={`${btn} border border-slate-400 hover:bg-slate-100`}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className={`${btn} bg-red-600 text-white hover:bg-red-700`}
          >
            <Trash2 size={12} /> {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default EmployeeDetails;