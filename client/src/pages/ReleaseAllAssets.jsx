import React, { useState } from "react";
import { PackageCheck, X } from "lucide-react";
import axios from "axios";
import { API_BASE_URL } from "../env";

const config = { withCredentials: true };
const btn =
  "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-50";

function ReleaseAllAssets({ employee, assets, onReleased }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const ids = (employee.assetlist || []).map(String);
  const releasing = assets.filter((a) => ids.includes(String(a._id)));

  const openModal = () => {
    setNote("");
    setError("");
    setOpen(true);
  };

  const close = () => {
    if (busy) return;
    setOpen(false);
    // Reload after a failed attempt, so the page shows the saved data.
    if (error) onReleased();
  };

  const handleRelease = async () => {
    if (!note.trim()) return;
    setBusy(true);
    setError("");

    const now = new Date().toISOString();
    const releasedIds = releasing.map((a) => String(a._id));

    try {
      // 1. Return each asset to stock and save the old user.
      for (const asset of releasing) {
        const owner = String(asset.employeeId?._id || asset.employeeId || "");

        // Skip assets already released, or now held by someone else.
        if (!owner && asset.status === "Instock") continue;
        if (
          owner &&
          owner !== String(employee._id) &&
          owner !== String(employee.employeeId)
        )
          continue;

        await axios.put(
          `${API_BASE_URL}/assets/${asset._id}`,
          {
            ...asset,
            status: "Instock",
            employeeId: "",
            receivedDate: "",
            updatedAt: now,
            oldUsers: [
              ...(Array.isArray(asset.oldUsers) ? asset.oldUsers : []),
              {
                employeeName: employee.employeeName || "",
                employeeId: employee.employeeId || "",
                receivedDate: asset.receivedDate || "",
                releaseDate: now.slice(0, 10),
                releaseNote: note.trim(),
              },
            ],
          },
          config
        );
      }

      // 2. Update the employee last, so a retry still works.
      const history = [...(employee.assethistory || [])];
      releasedIds.forEach((assetId) => {
        const i = history.findIndex(
          (h) => String(h.assetId) === assetId && !h.returnedDate
        );
        if (i >= 0) history[i] = { ...history[i], returnedDate: now };
        else history.push({ assetId, issue: "Released", returnedDate: now });
      });

      await axios.put(
        `${API_BASE_URL}/employees/${employee._id}`,
        {
          ...employee,
          assetlist: ids.filter((id) => !releasedIds.includes(id)),
          assethistory: history,
          updatedAt: now,
        },
        config
      );

      setOpen(false);
      onReleased();
    } catch (err) {
      console.error("Release all failed:", err);
      setError(
        err.response?.data?.message ||
          "Release did not finish. Some records may have changed. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        disabled={!releasing.length}
        className={`${btn} border border-amber-500 text-amber-700 hover:bg-amber-50`}
      >
        <PackageCheck size={14} /> Release All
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
                  Release {releasing.length}{" "}
                  {releasing.length === 1 ? "asset" : "assets"}
                </h2>
                <p className="truncate text-xs text-slate-500">
                  From {employee.employeeName || "Unnamed Employee"} to stock
                </p>
              </div>
              <button type="button" onClick={close} disabled={busy} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <ul className="min-h-0 flex-1 divide-y divide-slate-300 overflow-y-auto">
              {releasing.map((a) => (
                <li key={a._id} className="flex justify-between gap-2 px-3 py-1.5">
                  <span className="truncate font-semibold">{a.equipment || "Asset"}</span>
                  <span className="shrink-0 font-mono text-xs text-indigo-600">
                    {a.assetCode || "N/A"}
                  </span>
                </li>
              ))}
            </ul>

            <div className="border-t border-slate-300 p-3">
              <label className="block text-xs font-semibold">
                Release Note <span className="text-red-500">*</span>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  disabled={busy}
                  placeholder="e.g. Employee left company"
                  className="mt-1 w-full rounded-md border border-slate-400 px-2 py-1 text-[15px] font-normal outline-none focus:border-amber-500"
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
                onClick={handleRelease}
                disabled={busy || !note.trim()}
                className={`${btn} border border-amber-500 bg-amber-50 text-amber-700 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {busy ? "Releasing..." : "Confirm Release"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ReleaseAllAssets;
