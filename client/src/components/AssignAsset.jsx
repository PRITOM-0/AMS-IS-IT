
import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  PackagePlus,
  Loader2,
  Search,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { MdPerson4 } from "react-icons/md";
import { API_BASE_URL } from "../env";

const AssignAsset = ({ asset, onAssigned }) => {
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [assets, setAssets] = useState([]);
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [error, setError] = useState("");

  const assetAlreadyAssigned = Boolean(
    String(asset?.employeeId || "").trim()
  );

  // Fetch employees and assets when the modal opens.
  useEffect(() => {
    if (!showModal) return;

    let cancelled = false;

    const fetchData = async () => {
      setFetching(true);
      setError("");

      try {
        const [employeeRes, assetRes] = await Promise.all([
          fetch(`${API_BASE_URL}/employees`, {
            credentials: "include",
          }),
          fetch(`${API_BASE_URL}/assets`, {
            credentials: "include",
          }),
        ]);

        if (!employeeRes.ok || !assetRes.ok) {
          throw new Error(
            "Failed to load employees or asset information."
          );
        }

        const [employeeData, assetData] = await Promise.all([
          employeeRes.json(),
          assetRes.json(),
        ]);

        if (!cancelled) {
          setEmployees(
            Array.isArray(employeeData) ? employeeData : []
          );
          setAssets(Array.isArray(assetData) ? assetData : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Failed to load information."
          );
        }
      } finally {
        if (!cancelled) {
          setFetching(false);
        }
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [showModal]);

  // Find assets currently assigned to an employee.
  const getEmployeeAssets = (employee) => {
    const employeeAssetIds = Array.isArray(employee?.assetlist)
      ? employee.assetlist.map((id) => String(id))
      : [];

    return assets.filter((item) => {
      if (String(item._id) === String(asset?._id)) {
        return false;
      }

      const listedInEmployee = employeeAssetIds.includes(
        String(item._id)
      );

      const assignedToEmployee =
        String(item.employeeId || "") ===
          String(employee?._id) ||
        String(item.employeeId || "") ===
          String(employee?.employeeId || "");

      return listedInEmployee || assignedToEmployee;
    });
  };

  // Search employees.
  const filteredEmployees = useMemo(() => {
    const query = employeeSearch.trim().toLowerCase();

    if (!query) return employees;

    return employees.filter((employee) => {
      const searchable = [
        employee.employeeName,
        employee.name,
        employee.employeeId,
        employee.designation,
        employee.company,
        employee.location,
        employee.department,
        employee.email,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [employees, employeeSearch]);

  const handleOpenModal = () => {
    setError("");
    setEmployeeSearch("");
    setSelectedEmployee(null);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    if (loading) return;

    setShowModal(false);
    setError("");
    setEmployeeSearch("");
    setSelectedEmployee(null);
  };

  // Assign asset to the selected employee.
  const handleAssign = async () => {
    if (!asset?._id) {
      setError("Asset information is missing.");
      return;
    }

    if (assetAlreadyAssigned) {
      setError("This asset is already assigned to an employee.");
      return;
    }

    if (!selectedEmployee?._id) {
      setError("Please select an employee.");
      return;
    }

    setLoading(true);
    setError("");


   const alrt = window.confirm("Do you want to continue?");

    if (!alrt) {
        setLoading(false);
  return;
    }
    try {
      const now = new Date().toISOString();

      const currentAssetList = Array.isArray(
        selectedEmployee.assetlist
      )
        ? selectedEmployee.assetlist
        : [];

      const updatedAsset = {
        ...asset,
        employeeId: selectedEmployee._id,
        receivedDate: now,
        status: "Active",
        updatedAt: now,
      };

      const updatedEmployee = {
        ...selectedEmployee,
        assetlist: [
          ...new Set([
            ...currentAssetList.map((id) => String(id)),
            String(asset._id),
          ]),
        ],
        updatedAt: now,
      };

      const [assetRes, employeeRes] = await Promise.all([
        fetch(`${API_BASE_URL}/assets/${asset._id}`, {
          method: "PUT",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(updatedAsset),
        }),

        fetch(
          `${API_BASE_URL}/employees/${selectedEmployee._id}`,
          {
            method: "PUT",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(updatedEmployee),
          }
        ),
      ]);

      if (!assetRes.ok) {
        const message = await assetRes.text();
        throw new Error(
          message || "Failed to assign the asset."
        );
      }

      if (!employeeRes.ok) {
        const message = await employeeRes.text();
        throw new Error(
          message ||
            "The asset was updated, but the employee record could not be updated."
        );
      }

      const [savedAsset, savedEmployee] = await Promise.all([
        assetRes.json(),
        employeeRes.json(),
      ]);

      setShowModal(false);
      setEmployeeSearch("");
      setSelectedEmployee(null);

      if (onAssigned) {
        onAssigned({
          asset: savedAsset,
          employee: savedEmployee,
        });
      }
    } catch (err) {
      console.error("Assign asset error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to assign asset."
      );
    } finally {
      setLoading(false);
    }
  };

  const selectedName =
    selectedEmployee?.employeeName ||
    selectedEmployee?.name ||
    "Unnamed Employee";

  return (
    <>
      {/* Assign Button */}
      <button
        type="button"
        onClick={handleOpenModal}
        disabled={!asset?._id || assetAlreadyAssigned}
        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <PackagePlus size={14} />
        {assetAlreadyAssigned ? "Already Assigned" : "Assign Asset"}
      </button>

      {/* Assignment Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-sm"
          onClick={handleCloseModal}
        >
          <div
            className="flex h-[540px] max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white text-xs leading-snug text-slate-700 shadow-2xl ring-1 ring-slate-900/10"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 pt-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Assign Asset
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Select an employee to assign this asset.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                disabled={loading}
                aria-label="Close"
                className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X size={16} />
              </button>
            </div>

            {/* Asset to Employee Summary */}
            <div className="mx-3 mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
                <p className="text-[10px] text-slate-500">
                  Asset
                </p>
                <p className="truncate font-mono text-xs font-bold text-indigo-600">
                  {asset?.assetCode || asset?.name || "Unknown Asset"}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {[
                    asset?.equipment,
                    asset?.brand,
                    asset?.model,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Asset details"}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  Status: {asset?.status || "Instock"}
                </p>
              </div>

              <span
                className={
                  selectedEmployee
                    ? "text-base font-bold text-indigo-600"
                    : "text-base text-slate-300"
                }
              >
                &rarr;
              </span>

              <div
                className={`min-w-0 rounded-lg border px-2.5 py-2 ${
                  selectedEmployee
                    ? "border-indigo-300 bg-indigo-50"
                    : "border-dashed border-slate-300 bg-white"
                }`}
              >
                <p className="text-[10px] text-slate-500">
                  Employee
                </p>
                <p
                  className={`truncate text-xs font-bold ${
                    selectedEmployee
                      ? "text-slate-900"
                      : "text-slate-400"
                  }`}
                >
                  {selectedEmployee
                    ? selectedName
                    : "Choose employee"}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {selectedEmployee
                    ? [
                        selectedEmployee.employeeId ||
                          "No employee ID",
                        selectedEmployee.department,
                      ]
                        .filter(Boolean)
                        .join(" · ")
                    : "Select from the list below"}
                </p>
              </div>
            </div>

            {/* Search */}
            <div className="relative mx-3 mt-3">
              <Search
                size={15}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                aria-label="Search Employee"
                value={employeeSearch}
                onChange={(e) => {
                  setEmployeeSearch(e.target.value);
                  setSelectedEmployee(null);
                  setError("");
                }}
                placeholder="Search name, ID, department, company..."
                disabled={fetching || loading}
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-8 pr-16 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
              />

              {!fetching && (
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-slate-500">
                  {filteredEmployees.length} found
                </span>
              )}
            </div>

            {/* Employee List */}
            <div className="mt-3 min-h-0 flex-1 overflow-y-auto border-t border-slate-200 p-2">
              {fetching ? (
                <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500">
                  <Loader2 size={15} className="animate-spin" />
                  Loading employees...
                </div>
              ) : filteredEmployees.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-500">
                  No employees found. Try another name or employee ID.
                </p>
              ) : (
                <div className="space-y-1">
                  {filteredEmployees.map((employee) => {
                    const isSelected =
                      String(selectedEmployee?._id) ===
                      String(employee._id);

                    const assignedAssets = employee.assetlist;

                    const name =
                      employee.employeeName ||
                      employee.name ||
                      "Unnamed Employee";

                    return (
                      <button
                        key={employee._id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedEmployee(employee);
                          setError("");
                        }}
                        disabled={loading}
                        className={`flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition ${
                          isSelected
                            ? "border-indigo-300 bg-indigo-50 ring-1 ring-inset ring-indigo-200"
                            : "border-transparent hover:border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        {/* Employee Icon */}
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            isSelected
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {isSelected ? (
                            
                            <CheckCircle2  size={16} />
                          ) : (
                            <MdPerson4 size={16} />
                          )}
                        </span>

                        {/* Employee Information */}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-semibold text-slate-900">
                            {name}
                            <span className="ml-1 text-[11px] font-normal text-slate-500">
                              {employee.employeeId || "N/A"}
                            </span>
                          </span>

                          <span className="mt-0.5 block truncate text-[11px] leading-4 text-slate-500">
                            {[
                              employee.designation,
                              employee.department,
                              employee.company,
                              employee.location,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "No additional details"}
                          </span>
                        </span>

                        {/* Assigned Asset Count */}
                        <span className="flex shrink-0 justify-end">
                          <span className="rounded-full border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600">
                            {assignedAssets.length}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Error */}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 border-t border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                <AlertTriangle
                  size={14}
                  className="mt-0.5 shrink-0"
                />
                <span className="break-words">{error}</span>
              </div>
            )}

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2.5">
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={loading}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleAssign}
                disabled={loading || fetching || !selectedEmployee}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                {loading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Assigning...
                  </>
                ) : (
                  <>
                    <PackagePlus size={14} />
                    Confirm Assignment
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AssignAsset;
