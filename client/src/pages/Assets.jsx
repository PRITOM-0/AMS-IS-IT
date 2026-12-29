import React, {
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
  useDeferredValue,
} from "react";
import { Link } from "react-router-dom";
import { Plus, X } from "lucide-react";
import AssetCard from "../components/AssetCard";
import { API_BASE_URL } from "../env";

const INITIAL_FILTERS = {
  assetInfo: "",
  location: [],
  department: [],
  equipment: [],
  surveyStatus: [],
  status: [],
  ageYears: 0,
  invalidDateOnly: false,
};

const ASSET_LIST_STATE_KEY = "ams-assets-list-state";

const getSavedAssetListState = () => {
  try {
    const saved = sessionStorage.getItem(ASSET_LIST_STATE_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
};


// Helper function to calculate asset age in full years
const calculateAssetAgeInYears = (asset) => {
  const dateString = asset.purchaseDate;

  // 1. Treats empty, missing, null, undefined, or non-string values as invalid
  if (!dateString || typeof dateString !== "string" || !dateString.trim()) {
    return null;
  }

  const date = new Date(dateString);

  // 2. Treats non-date text (e.g., "N/A", "TBD", "pending") as invalid
  if (isNaN(date.getTime())) {
    return null;
  }

  const now = new Date();
  let years = now.getFullYear() - date.getFullYear();
  const monthDiff = now.getMonth() - date.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < date.getDate())) {
    years -= 1;
  }

  return years;
};

// ==========================================
// 1. STRATEGY PATTERN: Isolated Filter Logic
// ==========================================
const filterStrategies = {
  matchesAssetInfo: (asset, query) => {
    const q = String(query ?? "")
      .trim()
      .toLowerCase();

    if (!q) return true;

    const searchableFields = [
      asset.assetCode,
      asset.equipment,
      asset.brand,
      asset.model,
      asset.serialNumber,
      asset.macAddress,
      asset.remarks,
      asset.employeeId?.employeeName,
    ];

    return searchableFields.some((field) =>
      String(field ?? "")
        .toLowerCase()
        .includes(q),
    );
  },

  matchesLocation: (asset, locations) =>
    !locations?.length || locations.includes(asset.location),

  matchesDepartment: (asset, departments) =>
    !departments?.length || departments.includes(asset.department),

  matchesEquipment: (asset, equipments) =>
    !equipments?.length || equipments.includes(asset.equipment),

  matchesSurveyStatus: (asset, surveyStatuses) =>
    !surveyStatuses?.length || surveyStatuses.includes(asset.surveyStatus),

  matchesStatus: (asset, statuses) => {
    if (!statuses?.length) return true;
    const assetStatus = asset.status?.trim() || "None";
    return statuses.includes(assetStatus);
  },

  matchesAge: (asset, ageYears, invalidDateOnly) => {
    const assetAge = calculateAssetAgeInYears(asset);

    // Filter exclusively for invalid/missing dates if toggled
    if (invalidDateOnly) {
      return assetAge === null;
    }

    if (!ageYears) return true;

    const targetYears = parseInt(ageYears, 10);
    if (isNaN(targetYears)) return true;

    if (assetAge === null) return false;

    // Returns assets that are at least as old as target years
    return assetAge >= targetYears;
  },
};

// ==========================================
// 2. CUSTOM HOOK (FACADE PATTERN)
// ==========================================
export const useAssets = () => {
  const [savedListState] = useState(() =>
    getSavedAssetListState()
  );

  const [assets, setAssets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState(() => ({
    ...INITIAL_FILTERS,
    ...(savedListState.filters || {}),
  }));

  const deferredFilters = useDeferredValue(filters);

  const [currentPage, setCurrentPage] = useState(
    () => Math.max(1, Number(savedListState.currentPage) || 1)
  );

  const [itemsPerPage, setItemsPerPage] = useState(
    () => Number(savedListState.itemsPerPage) || 100
  );

  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        setLoading(true);

        const [resAssets, resEmp] = await Promise.all([
          fetch(`${API_BASE_URL}/assets/withemployeeandvendor`, {
            credentials: "include",
          }),
          fetch(`${API_BASE_URL}/employees`, {
            credentials: "include",
          }),
        ]);

        const [assetsData, empData] = await Promise.all([
          resAssets.json(),
          resEmp.json(),
        ]);

        if (isMounted) {
          setAssets(assetsData);

          setEmployees(empData);
        }
      } catch (error) {
        console.error("Failed to fetch assets data:", error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Filter options
  const filterOptions = useMemo(() => {
    const sortAlphabetically = (values) =>
      [...new Set(values)].sort((a, b) =>
        String(a).localeCompare(String(b), undefined, { sensitivity: "base" }),
      );

    const locations = sortAlphabetically(
      assets.map((a) => a.location).filter(Boolean),
    );
    const departments = sortAlphabetically(
      assets.map((a) => a.department).filter(Boolean),
    );
    const equipments = sortAlphabetically(
      assets.map((a) => a.equipment).filter(Boolean),
    );
    const surveyStatuss = sortAlphabetically(
      assets.map((a) => a.surveyStatus).filter(Boolean),
    );
    const statuses = sortAlphabetically([
      ...assets.map((a) => a.status?.trim() || "None"),
    ]);

    return { locations, departments, equipments, surveyStatuss, statuses };
  }, [assets]);

  // Sort assets only when the original asset data changes
  const sortedAssets = useMemo(() => {
    return [...assets].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [assets]);

  // Filter using deferred values for smoother typing
  const filteredAssets = useMemo(() => {
    const activeFilters = deferredFilters;

    return sortedAssets.filter(
      (asset) =>
        filterStrategies.matchesAssetInfo(asset, activeFilters.assetInfo) &&
        filterStrategies.matchesLocation(asset, activeFilters.location) &&
        filterStrategies.matchesDepartment(asset, activeFilters.department) &&
        filterStrategies.matchesEquipment(asset, activeFilters.equipment) &&
        filterStrategies.matchesSurveyStatus(
          asset,
          activeFilters.surveyStatus,
        ) &&
        filterStrategies.matchesStatus(asset, activeFilters.status) &&
        filterStrategies.matchesAge(
          asset,
          activeFilters.ageYears,
          activeFilters.invalidDateOnly,
        ),
    );
  }, [sortedAssets, deferredFilters]);

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredAssets.length / itemsPerPage),
  );

  const paginatedAssets = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;

    return filteredAssets.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAssets, currentPage, itemsPerPage]);

  // Handle filters
  const handleFilterChange = useCallback((key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));

    // Always go back to first page
    setCurrentPage(1);
  }, []);

  // Reset filters
  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setCurrentPage(1);
  }, []);



useEffect(() => {
  try {
    sessionStorage.setItem(
      ASSET_LIST_STATE_KEY,
      JSON.stringify({
        filters,
        currentPage,
        itemsPerPage,
      })
    );
  } catch (error) {
    console.error("Failed to save asset list state:", error);
  }
}, [filters, currentPage, itemsPerPage]);


  return {
    assets: paginatedAssets,
    totalCount: assets.length,
    filteredCount: filteredAssets.length,

    // Pagination
    totalPages,
    currentPage,
    setCurrentPage,
    itemsPerPage,
    setItemsPerPage,

    // Filters
    filters,
    filterOptions,
    handleFilterChange,
    resetFilters,

    loading,
  };
};

// ==========================================
// 3. PRESENTATIONAL SUB-COMPONENTS
// ==========================================

const FILTER_LABELS = {
  location: "Location",
  department: "Department",
  equipment: "Equipment",
  surveyStatus: "Survey Report",
  status: "Status",
};

const SearchableMultiSelect = ({
  label,
  options,
  value,
  onChange,
  placeholder,
  open,
  onToggle,
}) => {
  const [search, setSearch] = useState("");
  const selectedValues = Array.isArray(value) ? value : [];
  const visibleOptions = options.filter((option) =>
    String(option).toLowerCase().includes(search.trim().toLowerCase()),
  );

  const toggleOption = (option) => {
    onChange(
      selectedValues.includes(option)
        ? selectedValues.filter((item) => item !== option)
        : [...selectedValues, option],
    );
  };

  return (
    <div className="relative">
      <label className="text-xs font-semibold text-gray-600 block mb-1">
        {label}
      </label>
      <button
        type="button"
        onClick={onToggle}
        className="w-full min-h-[38px] border border-gray-300 rounded-lg px-3 py-2 text-sm text-left bg-white flex items-center justify-between gap-2 outline-none focus:ring-2 focus:ring-indigo-400"
      >
        <span className="truncate">
          {selectedValues.length
            ? `${selectedValues.length} selected`
            : placeholder}
        </span>
        <span className="text-gray-500">{open ? "▴" : "▾"}</span>
      </button>

      {open && (
        <div className="absolute z-[99] bg-gray-200 border border-gray-900 shadow-lg rounded-md">
          <div className="p-2 border-b border-gray-100">
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${label.toLowerCase()}...`}
              className="w-full rounded-md border border-gray-300 px-2.5 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-300"
              autoFocus
            />
            <div className="flex justify-between gap-2 mt-2">
              <button
                type="button"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                onClick={() => onChange([...options])}
              >
                Select all
              </button>
              <button
                type="button"
                className="text-xs font-semibold text-gray-500 hover:text-red-600"
                onClick={() => onChange([])}
              >
                Clear
              </button>
            </div>
          </div>
          <div className="max-h-56 overflow-y-auto p-1">
            {visibleOptions.length ? (
              visibleOptions.map((option) => (
                <label
                  key={option}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm text-gray-700 hover:bg-indigo-50"
                >
                  <input
                    type="checkbox"
                    checked={selectedValues.includes(option)}
                    onChange={() => toggleOption(option)}
                    className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="break-words">{option}</span>
                </label>
              ))
            ) : (
              <p className="px-3 py-4 text-center text-xs text-gray-400">
                No matching options
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const ActiveFilterBadges = ({ filters, onFilterChange }) => {
  const activeEntries = Object.entries(filters).filter(
    ([key, value]) =>
      key !== "ageYears" &&
      key !== "invalidDateOnly" &&
      (Array.isArray(value) ? value.length > 0 : Boolean(value)),
  );
  const hasAgeFilter = Boolean(filters.ageYears);
  const hasInvalidDateFilter = Boolean(filters.invalidDateOnly);

  if (!activeEntries.length && !hasAgeFilter && !hasInvalidDateFilter)
    return null;

  return (
    <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-indigo-200/60">
      <span className="text-xs font-semibold text-slate-500">
        Active Filters:
      </span>
      {hasAgeFilter && !hasInvalidDateFilter && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
          <strong>Min Age:</strong> {filters.ageYears}+ yrs
          <button
            onClick={() => onFilterChange("ageYears", "")}
            className="ml-1 hover:text-indigo-900"
          >
            <X size={12} />
          </button>
        </span>
      )}
      {hasInvalidDateFilter && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
          <strong>Date Status:</strong> Invalid / Missing Date
          <button
            onClick={() => onFilterChange("invalidDateOnly", false)}
            className="ml-1 hover:text-rose-900"
          >
            <X size={12} />
          </button>
        </span>
      )}
      {activeEntries.map(([key, value]) => {
        const values = Array.isArray(value) ? value : [value];
        return values.map((item) => (
          <span
            key={`${key}-${item}`}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200"
          >
            <strong>{FILTER_LABELS[key] || key}:</strong> {item}
            <button
              onClick={() =>
                onFilterChange(
                  key,
                  Array.isArray(value)
                    ? value.filter((selected) => selected !== item)
                    : "",
                )
              }
              className="hover:text-indigo-900"
              aria-label={`Remove ${item} filter`}
            >
              <X size={12} />
            </button>
          </span>
        ));
      })}
    </div>
  );
};

const AssetFilterBar = ({
  filters,
  filterOptions,
  onFilterChange,
  onReset,
}) => {
  const [openDropdown, setOpenDropdown] = useState(null);
  const filterBarRef = useRef(null);

  const toggleDropdown = (name) => {
    setOpenDropdown((previous) => (previous === name ? null : name));
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        filterBarRef.current &&
        !filterBarRef.current.contains(event.target)
      ) {
        setOpenDropdown(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div ref={filterBarRef} className="mb-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 items-end">
        <div className="lg:col-span-2">
          <label className="text-xs font-semibold text-gray-600 block mb-1">
            Search <b>Asset-Code</b>, <b>Employee Name</b>, <b>Remarks</b>, Brand, etc.
          </label>
          <input
            type="text"
            placeholder="Type here"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
            value={filters.assetInfo}
            onChange={(e) => onFilterChange("assetInfo", e.target.value)}
          />
        </div>

        <SearchableMultiSelect
          label="Equipment"
          options={filterOptions.equipments}
          value={filters.equipment}
          onChange={(value) => onFilterChange("equipment", value)}
          placeholder="All Equipment"
          open={openDropdown === "equipment"}
          onToggle={() => toggleDropdown("equipment")}
        />

        <SearchableMultiSelect
          label="Location"
          options={filterOptions.locations}
          value={filters.location}
          onChange={(value) => onFilterChange("location", value)}
          placeholder="All Locations"
          open={openDropdown === "location"}
          onToggle={() => toggleDropdown("location")}
        />

        <SearchableMultiSelect
          label="Department"
          options={filterOptions.departments}
          value={filters.department}
          onChange={(value) => onFilterChange("department", value)}
          placeholder="All Departments"
          open={openDropdown === "department"}
          onToggle={() => toggleDropdown("department")}
        />

        <div>
          <label className="text-xs font-semibold text-gray-600 block mb-1">
            Min Age (Years)
          </label>
          <div className="relative flex items-center">
            <input
              type="number"
              min="0"
              placeholder="Years"
              disabled={filters.invalidDateOnly}
              className="w-full border border-gray-300 rounded-lg pl-3 pr-20 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400 bg-white disabled:bg-gray-100 disabled:text-gray-400"
              value={filters.ageYears}
              onChange={(e) => onFilterChange("ageYears", e.target.value)}
            />
            <label
              className={`absolute right-1 px-2 py-1 rounded text-[10px] font-semibold cursor-pointer select-none transition ${
                filters.invalidDateOnly
                  ? "bg-rose-100 text-rose-700 border border-rose-300"
                  : "bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-300"
              }`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={filters.invalidDateOnly}
                onChange={(e) =>
                  onFilterChange("invalidDateOnly", e.target.checked)
                }
              />
              Invalid Date
            </label>
          </div>
        </div>

        <SearchableMultiSelect
          label="Survey Report"
          options={filterOptions.surveyStatuss}
          value={filters.surveyStatus}
          onChange={(value) => onFilterChange("surveyStatus", value)}
          placeholder="All Surveys"
          open={openDropdown === "surveyStatus"}
          onToggle={() => toggleDropdown("surveyStatus")}
        />

        <SearchableMultiSelect
          label="Status"
          options={filterOptions.statuses}
          value={filters.status}
          onChange={(value) => onFilterChange("status", value)}
          placeholder="All Statuses"
          open={openDropdown === "status"}
          onToggle={() => toggleDropdown("status")}
        />

        <div>
          <button
            onClick={onReset}
            className="w-full h-[38px] text-xs font-bold text-red-700 border border-red-700 rounded-lg hover:bg-red-300 transition"
          >
            Reset
          </button>
        </div>
      </div>

      <ActiveFilterBadges filters={filters} onFilterChange={onFilterChange} />
    </div>
  );
};

const AssetGrid = ({ assets, loading }) => {
  if (loading) {
    return <p className="p-6 text-center text-gray-500">Loading assets...</p>;
  }

  if (assets.length === 0) {
    return (
      <p className="p-6 text-center text-gray-500">
        No assets found matching your criteria.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
      {assets.map((asset) => (
        <AssetCard key={asset._id} asset={asset} />
      ))}
    </div>
  );
};

const Pagination = ({
  totalPages,
  currentPage,
  onPageChange,
  itemsPerPage,
  onItemsPerPageChange,
}) => {
  if (totalPages <= 1 && !itemsPerPage) return null;

  // Show a limited number of page buttons
  const getVisiblePages = () => {
    const maxVisible = 5;
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  };

  const visiblePages = getVisiblePages();

  const buttonBase =
    "flex items-center justify-center min-w-9 h-9 px-3 rounded-lg border text-sm font-semibold transition-all duration-200";

  const normalButton = `${buttonBase} bg-white text-slate-600 border-slate-300 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-400 hover:shadow-sm active:scale-95`;

  const disabledButton = `${buttonBase} bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed`;

  return (
    <div className="flex flex-col lg:flex-row items-center justify-between gap-4 my-4 px-4 py-4 bg-white border border-indigo-200 rounded-xl shadow-sm">
      {/* Items Per Page */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold text-slate-600">Show</span>

        <select
          value={itemsPerPage}
          onChange={(e) => {
            onItemsPerPageChange(Number(e.target.value));
            onPageChange(1);
          }}
          className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 cursor-pointer"
        >
          <option value={10}>10</option>
          <option value={50}>50</option>
          <option value={100}>100</option>
          <option value={150}>150</option>
          <option value={200}>200</option>
          <option value={500}>500</option>
        </select>

        <span className="text-sm text-slate-500">per page</span>
      </div>

      {/* Page Navigation */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {/* First */}
          <button
            type="button"
            onClick={() => onPageChange(1)}
            disabled={currentPage === 1}
            title="First page"
            aria-label="First page"
            className={currentPage === 1 ? disabledButton : normalButton}
          >
            «
          </button>

          {/* Previous */}
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            title="Previous page"
            aria-label="Previous page"
            className={currentPage === 1 ? disabledButton : normalButton}
          >
            ‹
          </button>

          {/* Leading ellipsis */}
          {visiblePages[0] > 1 && (
            <span className="px-1 text-slate-400">...</span>
          )}

          {/* Page Numbers */}
          {visiblePages.map((pageNumber) => (
            <button
              key={pageNumber}
              type="button"
              onClick={() => onPageChange(pageNumber)}
              aria-label={`Page ${pageNumber}`}
              aria-current={currentPage === pageNumber ? "page" : undefined}
              className={
                currentPage === pageNumber
                  ? `${buttonBase} bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-200 scale-105`
                  : normalButton
              }
            >
              {pageNumber}
            </button>
          ))}

          {/* Trailing ellipsis */}
          {visiblePages[visiblePages.length - 1] < totalPages && (
            <span className="px-1 text-slate-400">...</span>
          )}

          {/* Next */}
          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            title="Next page"
            aria-label="Next page"
            className={
              currentPage === totalPages ? disabledButton : normalButton
            }
          >
            ›
          </button>

          {/* Last */}
          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            disabled={currentPage === totalPages}
            title="Last page"
            aria-label="Last page"
            className={
              currentPage === totalPages ? disabledButton : normalButton
            }
          >
            »
          </button>
        </div>
      )}

      {/* Current Page Info */}
      <div className="text-sm text-slate-500">
        Page <span className="font-bold text-indigo-600">{currentPage}</span> of{" "}
        <span className="font-bold text-slate-700">{totalPages}</span>
      </div>
    </div>
  );
};

// ==========================================
// 4. MAIN CONTAINER COMPONENT
// ==========================================
const Assets = () => {
  const {
    assets,
    totalCount,
    filteredCount,
    totalPages,
    currentPage,
    setCurrentPage,
    itemsPerPage,
    setItemsPerPage,
    filters,
    filterOptions,
    handleFilterChange,
    resetFilters,
    loading,
  } = useAssets();

  return (
    <div className="p-6">
      <div className="relative z-10 border border-indigo-200 text-indigo-700 bg-gradient-to-br from-indigo-100 via-white to-violet-100 p-6 shadow-[0_20px_45px_-20px_rgba(79,70,229,0.45)] backdrop-blur-sm rounded-xl mb-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                Asset Management
              </h1>
              {!loading && (
                <div className="mt-2 flex items-center gap-2">
                  <span className="bg-indigo-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                    {filteredCount} Shown
                  </span>
                  <span className="bg-slate-200 text-slate-700 text-xs font-medium px-2.5 py-1 rounded-full">
                    {totalCount} Total
                  </span>
                </div>
              )}
            </div>
            <p className="mt-2 text-sm text-slate-500">
              Real-time status of company hardware, inventory, and staff access.
            </p>
          </div>

          <Link
            to="/assets/addAsset"
            className="flex items-center space-x-3 rounded-2xl border border-emerald-400 bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-90 transition"
          >
            <Plus size={18} /> Add Asset
          </Link>
        </div>

        <AssetFilterBar
          filters={filters}
          filterOptions={filterOptions}
          onFilterChange={handleFilterChange}
          onReset={resetFilters}
        />
      </div>
      <Pagination
        totalPages={totalPages}
        currentPage={currentPage}
        onPageChange={setCurrentPage}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={setItemsPerPage}
      />

      <AssetGrid assets={assets} loading={loading} />
    </div>
  );
};

export default Assets;
