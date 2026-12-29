
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import EmployeeCard from "../components/EmployeeCard";
import {
  Plus,
  Search,
  MapPin,
  RotateCcw,
  Users,
  Building2,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  SlidersHorizontal,
  X,
  RefreshCw,
} from "lucide-react";
import axios from "axios";
import { API_BASE_URL } from "../env";

const STORAGE_KEY = "ams-employees-list-state";

const DEFAULT_FILTERS = {
  search: "",
  searchLocation: "",
  searchCompany: "",
  searchDepartment: "",
};

const getSavedState = () => {
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
};

const getText = (value) => String(value ?? "").trim();

function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [savedState] = useState(() => getSavedState());

  const [search, setSearch] = useState(
    () => savedState.search ?? DEFAULT_FILTERS.search
  );
  const [searchLocation, setSearchLocation] = useState(
    () => savedState.searchLocation ?? DEFAULT_FILTERS.searchLocation
  );
  const [searchCompany, setSearchCompany] = useState(
    () => savedState.searchCompany ?? DEFAULT_FILTERS.searchCompany
  );
  const [searchDepartment, setSearchDepartment] = useState(
    () => savedState.searchDepartment ?? DEFAULT_FILTERS.searchDepartment
  );

  const [currentPage, setCurrentPage] = useState(() =>
    Math.max(1, Number(savedState.currentPage) || 1)
  );

  const [itemsPerPage, setItemsPerPage] = useState(() => {
    const size = Number(savedState.itemsPerPage);
    return [10, 25, 50, 100].includes(size) ? size : 25;
  });

  const [showFilters, setShowFilters] = useState(true);

  // Fetch employees
  const fetchEmployees = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API_BASE_URL}/employees`,
        { withCredentials: true }
      );

      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.employees || [];

      setEmployees(data);
    } catch (err) {
      console.error("Failed to fetch employees:", err);
      setError(
        err.response?.data?.message ||
          "Failed to load employees. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  // Save filters and pagination when navigating away and returning
  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          search,
          searchLocation,
          searchCompany,
          searchDepartment,
          currentPage,
          itemsPerPage,
        })
      );
    } catch (err) {
      console.error("Failed to save employee list state:", err);
    }
  }, [
    search,
    searchLocation,
    searchCompany,
    searchDepartment,
    currentPage,
    itemsPerPage,
  ]);

  // Unique filter options
  const locations = useMemo(
    () =>
      [...new Set(
        employees
          .map((emp) => getText(emp.location))
          .filter(Boolean)
      )].sort((a, b) => a.localeCompare(b)),
    [employees]
  );

  const companies = useMemo(
    () =>
      [...new Set(
        employees
          .map((emp) => getText(emp.company))
          .filter(Boolean)
      )].sort((a, b) => a.localeCompare(b)),
    [employees]
  );

  const departments = useMemo(
    () =>
      [...new Set(
        employees
          .map((emp) => getText(emp.department))
          .filter(Boolean)
      )].sort((a, b) => a.localeCompare(b)),
    [employees]
  );

  // Sort newest employees first
  const sortedEmployees = useMemo(
    () =>
      [...employees].sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime() || 0;
        const dateB = new Date(b.createdAt || 0).getTime() || 0;
        return dateB - dateA;
      }),
    [employees]
  );

  // Search and filter the complete employee list BEFORE pagination
  const filteredEmployees = useMemo(() => {
    const searchText = search.trim().toLowerCase();
    const locationFilter = searchLocation.toLowerCase();
    const companyFilter = searchCompany.toLowerCase();
    const departmentFilter = searchDepartment.toLowerCase();

    return sortedEmployees.filter((emp) => {
      const searchableValues = [
        emp.employeeName,
        emp.employeeId,
        emp.designation,
        emp.email,
        emp.phone,
        emp.mobile,
        emp.company,
        emp.location,
        emp.department,
      ]
        .map((value) => getText(value).toLowerCase())
        .join(" ");

      const matchesSearch =
        !searchText || searchableValues.includes(searchText);

      const matchesLocation =
        !locationFilter ||
        getText(emp.location).toLowerCase() === locationFilter;

      const matchesCompany =
        !companyFilter ||
        getText(emp.company).toLowerCase() === companyFilter;

      const matchesDepartment =
        !departmentFilter ||
        getText(emp.department).toLowerCase() === departmentFilter;

      return (
        matchesSearch &&
        matchesLocation &&
        matchesCompany &&
        matchesDepartment
      );
    });
  }, [
    sortedEmployees,
    search,
    searchLocation,
    searchCompany,
    searchDepartment,
  ]);

  // Pagination calculations
  const totalEmployees = filteredEmployees.length;
  const totalPages = Math.max(
    1,
    Math.ceil(totalEmployees / itemsPerPage)
  );

  const safePage = Math.min(currentPage, totalPages);

  // Keep page number valid if employee data changes
  useEffect(() => {
    if (currentPage !== safePage) {
      setCurrentPage(safePage);
    }
  }, [currentPage, safePage]);

  const startIndex =
    totalEmployees === 0 ? 0 : (safePage - 1) * itemsPerPage;

  const endIndex = Math.min(
    startIndex + itemsPerPage,
    totalEmployees
  );

  const paginatedEmployees = useMemo(
    () => filteredEmployees.slice(startIndex, endIndex),
    [filteredEmployees, startIndex, endIndex]
  );

  const hasActiveFilters = Boolean(
    search.trim() ||
      searchLocation ||
      searchCompany ||
      searchDepartment
  );

  const handleReset = () => {
    setSearch("");
    setSearchLocation("");
    setSearchCompany("");
    setSearchDepartment("");
    setCurrentPage(1);
  };

  const handlePageSizeChange = (event) => {
    setItemsPerPage(Number(event.target.value));
    setCurrentPage(1);
  };

  const handleRefresh = () => {
    fetchEmployees();
  };

  const filterSelectClass =
    "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 pl-10 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50";

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">

        {/* Page heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-200">
              <Users className="h-6 w-6" />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
                Employee Management
              </p>

              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Employees
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                View, search, and manage employee information.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>

            <Link
              to="/employees/add"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Employee
            </Link>
          </div>
        </div>

        

        {/* Search and filters */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5 text-indigo-600" />
              <h2 className="font-bold text-slate-800">
                Search & Filters
              </h2>

              {hasActiveFilters && (
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                  Active
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-500">
                {totalEmployees} result{totalEmployees !== 1 ? "s" : ""}
              </span>

              <button
                type="button"
                onClick={() => setShowFilters((value) => !value)}
                className="text-sm font-semibold text-indigo-600 hover:text-indigo-800"
              >
                {showFilters ? "Hide filters" : "Show filters"}
              </button>
            </div>
          </div>

          {showFilters && (
            <div className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                {/* Search */}
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                    Search employees
                  </label>

                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                    <input
                      type="text"
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        setCurrentPage(1);
                      }}
                      placeholder="Name, ID, email, designation..."
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                    />
                  </div>
                </div>

                {/* Location */}
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                    Location
                  </label>

                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                    <select
                      value={searchLocation}
                      onChange={(event) => {
                        setSearchLocation(event.target.value);
                        setCurrentPage(1);
                      }}
                      className={filterSelectClass}
                    >
                      <option value="">All Locations</option>
                      {locations.map((location) => (
                        <option key={location} value={location}>
                          {location}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Company */}
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                    Company
                  </label>

                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                    <select
                      value={searchCompany}
                      onChange={(event) => {
                        setSearchCompany(event.target.value);
                        setCurrentPage(1);
                      }}
                      className={filterSelectClass}
                    >
                      <option value="">All Companies</option>
                      {companies.map((company) => (
                        <option key={company} value={company}>
                          {company}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Department */}
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                    Department
                  </label>

                  <div className="relative">
                    <BriefcaseBusiness className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                    <select
                      value={searchDepartment}
                      onChange={(event) => {
                        setSearchDepartment(event.target.value);
                        setCurrentPage(1);
                      }}
                      className={filterSelectClass}
                    >
                      <option value="">All Departments</option>
                      {departments.map((department) => (
                        <option key={department} value={department}>
                          {department}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500">
                  Search matches employee name, ID, designation, email,
                  phone, company, location, and department.
                </p>

                <button
                  type="button"
                  onClick={handleReset}
                  disabled={!hasActiveFilters}
                  className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset filters
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Error state */}
        {error && (
          <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
            <p>{error}</p>
            <button
              type="button"
              onClick={handleRefresh}
              className="font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Employee table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-slate-800">
                Employee Directory
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Showing {startIndex + (totalEmployees ? 1 : 0)}–{endIndex} of{" "}
                {totalEmployees} employees
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="employee-page-size"
                className="text-sm text-slate-500"
              >
                Rows per page
              </label>

              <select
                id="employee-page-size"
                value={itemsPerPage}
                onChange={handlePageSizeChange}
                className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm font-semibold text-slate-700 outline-none focus:border-indigo-400"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-72 flex-col items-center justify-center gap-3">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
              <p className="text-sm text-slate-500">
                Loading employees...
              </p>
            </div>
          ) : totalEmployees === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
              <div className="mb-4 rounded-2xl bg-slate-100 p-4 text-slate-400">
                <Users className="h-8 w-8" />
              </div>

              <h3 className="font-bold text-slate-800">
                No employees found
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Try another search or clear the filters.
              </p>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] border-collapse text-left">
                  <thead className="bg-slate-50">
                    <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wide text-slate-500">
                      <th className="px-5 py-4">Employee</th>
                      <th className="px-5 py-4">Designation</th>
                      <th className="px-5 py-4">Company</th>
                      <th className="px-5 py-4">Location</th>
                      <th className="px-5 py-4">Department</th>
                      <th className="px-5 py-4 text-right">Assets</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {paginatedEmployees.map((emp) => (
                      <EmployeeCard
                        key={emp._id || emp.employeeId}
                        employee={emp}
                      />
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex flex-col gap-4 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500">
                  Page{" "}
                  <span className="font-bold text-slate-800">
                    {safePage}
                  </span>{" "}
                  of{" "}
                  <span className="font-bold text-slate-800">
                    {totalPages}
                  </span>
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    title="First page"
                    onClick={() => setCurrentPage(1)}
                    disabled={safePage === 1}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    title="Previous page"
                    onClick={() =>
                      setCurrentPage((page) => Math.max(1, page - 1))
                    }
                    disabled={safePage === 1}
                    className="flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>

                  {Array.from(
                    { length: totalPages },
                    (_, index) => index + 1
                  )
                    .filter(
                      (page) =>
                        page === 1 ||
                        page === totalPages ||
                        Math.abs(page - safePage) <= 1
                    )
                    .reduce((result, page, index, pages) => {
                      if (index > 0 && page - pages[index - 1] > 1) {
                        result.push("ellipsis-" + page);
                      }
                      result.push(page);
                      return result;
                    }, [])
                    .map((page) =>
                      typeof page === "string" ? (
                        <span
                          key={page}
                          className="px-1 text-slate-400"
                        >
                          ...
                        </span>
                      ) : (
                        <button
                          key={page}
                          type="button"
                          onClick={() => setCurrentPage(page)}
                          aria-current={
                            safePage === page ? "page" : undefined
                          }
                          className={`h-9 min-w-9 rounded-lg px-3 text-sm font-semibold transition ${
                            safePage === page
                              ? "bg-indigo-600 text-white shadow-sm"
                              : "border border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {page}
                        </button>
                      )
                    )}

                  <button
                    type="button"
                    title="Next page"
                    onClick={() =>
                      setCurrentPage((page) =>
                        Math.min(totalPages, page + 1)
                      )
                    }
                    disabled={safePage === totalPages}
                    className="flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    title="Last page"
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={safePage === totalPages}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        <div className="flex items-center justify-center gap-2 pb-2 text-xs text-slate-400">
          <Users className="h-3.5 w-3.5" />
          Employee Management System
        </div>
      </div>
    </div>
  );
}

export default Employees;
