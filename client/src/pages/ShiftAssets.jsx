import React, { useState } from "react";
import { ArrowRightLeft, X } from "lucide-react";
import axios from "axios";
import { API_BASE_URL } from "../env";

const config = { withCredentials: true };
const nameOf = (e) => e?.employeeName || "Unnamed Employee";

function ShiftAssets({ employee, assets, onShifted }) {
  const [open, setOpen] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [target, setTarget] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");
  const [failed, setFailed] = useState(false);

  const ids = (employee.assetlist || []).map(String);
  const moving = assets.filter((a) => ids.includes(String(a._id)));

  const openModal = async () => {
    setOpen(true);
    setSearch("");
    setTarget(null);
    setNote("");
    setError("");
    setFetching(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/employees`, config);
      setEmployees(Array.isArray(res.data) ? res.data : []);
    } catch {
      setError("Failed to load employees.");
    } finally {
      setFetching(false);
    }
  };

  const close = () => {
    if (busy) return;
    setOpen(false);
    // Reload if a shift stopped halfway, so the page shows the saved data.
    if (failed) {
      setFailed(false);
      onShifted();
    }
  };

  const handleShift = async () => {
    if (!target || !note.trim()) return;
    setBusy(true);
    setError("");

    const now = new Date().toISOString();
    const movedIds = moving.map((a) => String(a._id));
    const isOpen = (h, id) => String(h.assetId) === id && !h.returnedDate;

    try {
      // 1. Point every asset to the new employee.
      for (const asset of moving) {
        // Skip assets already moved by an earlier, unfinished attempt.
        const owner = asset.employeeId?._id || asset.employeeId;
        if (String(owner) === String(target._id)) continue;

        const oldUser = {
          employeeName: employee.employeeName || "",
          employeeId: employee.employeeId || "",
          receivedDate: asset.receivedDate || "",
          releaseDate: now.slice(0, 10),
          releaseNote: note.trim(),
        };

        await axios.put(
          `${API_BASE_URL}/assets/${asset._id}`,
          {
            ...asset,
            employeeId: target._id,
            receivedDate: now,
            status: "Active",
            oldUsers: [
              ...(Array.isArray(asset.oldUsers) ? asset.oldUsers : []),
              oldUser,
            ],
            updatedAt: now,
          },
          config
        );
      }

      // 2. Add the assets and history to the new employee.
      const targetHistory = [...(target.assethistory || [])];
      movedIds.forEach((assetId) => {
        if (!targetHistory.some((h) => isOpen(h, assetId))) {
          targetHistory.push({ assetId, issue: "Shifted", assignedDate: now });
        }
      });

      await axios.put(
        `${API_BASE_URL}/employees/${target._id}`,
        {
          ...target,
          assetlist: [
            ...new Set([...(target.assetlist || []).map(String), ...movedIds]),
          ],
          assethistory: targetHistory,
          updatedAt: now,
        },
        config
      );

      // 3. Remove them from the current employee last, so a retry still works.
      const history = [...(employee.assethistory || [])];
      movedIds.forEach((assetId) => {
        const i = history.findIndex((h) => isOpen(h, assetId));
        if (i >= 0) history[i] = { ...history[i], returnedDate: now };
        else history.push({ assetId, issue: "Shifted", returnedDate: now });
      });

      await axios.put(
        `${API_BASE_URL}/employees/${employee._id}`,
        {
          ...employee,
          assetlist: ids.filter((id) => !movedIds.includes(id)),
          assethistory: history,
          updatedAt: now,
        },
        config
      );

      setOpen(false);
      setFailed(false);
      onShifted();
    } catch (err) {
      console.error("Shift failed:", err);
      setFailed(true);
      setError(
        err.response?.data?.message ||
          "Shift did not finish. Some records may have changed. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  const query = search.trim().toLowerCase();
  const list = employees.filter(
    (e) =>
      String(e._id) !== String(employee._id) &&
      [e.employeeName, e.employeeId, e.department, e.designation, e.company]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query)
  );

  const btn =
    "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        disabled={!moving.length}
        className={`${btn} border border-indigo-400 text-indigo-700 hover:bg-indigo-50`}
      >
        <ArrowRightLeft size={14} /> Shift Assets
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3"
          onClick={close}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-xl border border-slate-400 bg-white text-[15px] text-slate-700 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-2 border-b border-slate-300 p-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-slate-900">
                  Shift {moving.length} {moving.length === 1 ? "asset" : "assets"}
                </h2>
                <p className="truncate text-xs text-slate-500">
                  {nameOf(employee)} &rarr;{" "}
                  <strong className="text-indigo-700">
                    {target ? nameOf(target) : "Select employee"}
                  </strong>
                </p>
                <p className="mt-1 max-h-12 overflow-y-auto text-xs text-slate-500">
                  {moving.map((a) => a.assetCode || a.equipment).join(", ")}
                </p>
              </div>
              <button type="button" onClick={close} disabled={busy} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <div className="border-b border-slate-300 p-2">
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setTarget(null);
                }}
                placeholder="Search name, ID, department..."
                aria-label="Search employee"
                className="w-full rounded-md border border-slate-400 px-2 py-1 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="min-h-0 flex-1 divide-y divide-slate-300 overflow-y-auto">
              {fetching || !list.length ? (
                <p className="py-6 text-center text-slate-400">
                  {fetching ? "Loading employees..." : "No employees found."}
                </p>
              ) : (
                list.map((e) => (
                  <button
                    key={e._id}
                    type="button"
                    disabled={busy}
                    onClick={() => setTarget(e)}
                    aria-pressed={target?._id === e._id}
                    className={`block w-full px-3 py-1.5 text-left ${
                      target?._id === e._id ? "bg-indigo-100" : "hover:bg-slate-50"
                    }`}
                  >
                    <span className="block truncate font-semibold text-slate-900">
                      {nameOf(e)}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {[e.employeeId, e.designation, e.department]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="border-t border-slate-300 p-2">
              <label className="block text-xs font-semibold text-slate-700">
                Release Note <span className="text-red-500">*</span>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  disabled={busy}
                  placeholder="e.g. Role changed / Employee left company"
                  className="mt-1 w-full rounded-md border border-slate-400 px-2 py-1 text-[15px] font-normal outline-none focus:border-indigo-500"
                />
              </label>
            </div>

            {error && (
              <p role="alert" className="border-t border-red-300 bg-red-50 px-3 py-2 text-red-700">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-300 p-2">
              <button
                type="button"
                onClick={close}
                disabled={busy}
                className={`${btn} border border-slate-400 hover:bg-slate-100`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleShift}
                disabled={busy || !target || !note.trim()}
                className={`${btn} bg-indigo-600 text-white hover:bg-indigo-700`}
              >
                {busy ? "Shifting..." : "Confirm Shift"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ShiftAssets;