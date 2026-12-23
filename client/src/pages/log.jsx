
import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "../env";
import axios from "axios";

const Log = () => {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Fetch Logs
  const fetchLogs = async () => {
    setLoading(true);

    try {
      const res = await axios.get(`${API_BASE_URL}/logs`, {
        withCredentials: true,
      });

      setLogs(res.data);
      setCurrentPage(1);
    } catch (error) {
      console.error(
        "Failed to fetch logs:",
        error.response?.data || error.message
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // Search Filter
  const filteredLogs = logs.filter((log) =>
    `
      ${log.performar || ""}
      ${log.on || ""}
      ${log.action || ""}
      ${log.employeename || ""}
      ${log.assetname || ""}
      ${log.assetcode || ""}
      ${log.username || ""}
      ${log.vendorname || ""}
    `
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Reset page when searching
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  // Pagination Calculations
  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;

  const currentLogs = filteredLogs.slice(startIndex, endIndex);

  return (
    <div className="p-4 space-y-4">

      {/* Search and Refresh */}
      <div className="flex gap-3">
        <input
          type="text"
          placeholder="Search logs..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 border rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500"
        />

        <button
          onClick={fetchLogs}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {/* Logs List */}
      <div className="space-y-1">
        {loading ? (
          <p className="text-center py-3 text-gray-500 text-sm">
            Loading logs...
          </p>
        ) : currentLogs.length === 0 ? (
          <p className="text-center py-3 text-gray-500 text-sm">
            No logs found.
          </p>
        ) : (
          currentLogs.map((log) => (
            <div
              key={log._id}
              className="border border-green-400 rounded-sm bg-green-100 px-3 py-2"
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">

                <span className="font-semibold text-gray-800">
                  {log.performar}
                </span>

                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                    log.action === "CREATE"
                      ? "bg-green-100 text-green-700"
                      : log.action === "UPDATE"
                      ? "bg-blue-100 text-blue-700"
                      : log.action === "DELETE"
                      ? "bg-red-100 text-red-700"
                      : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {log.action}
                </span>

                <span className="text-gray-500">{log.on}</span>

                {log.employeename && (
                  <span className="text-gray-600">
                    <span className="font-medium text-gray-700">Employee:</span>{" "}
                    {log.employeename}
                  </span>
                )}

                {log.assetname && (
                  <span className="text-gray-600">
                    <span className="font-medium text-gray-700">Asset:</span>{" "}
                    {log.assetname}
                  </span>
                )}

                {log.assetcode && (
                  <span className="text-gray-600">
                    <span className="font-medium text-gray-700">Code:</span>{" "}
                    {log.assetcode}
                  </span>
                )}

                {log.username && (
                  <span className="text-gray-600">
                    <span className="font-medium text-gray-700">Username:</span>{" "}
                    {log.username}
                  </span>
                )}

                {log.vendorname && (
                  <span className="text-gray-600">
                    <span className="font-medium text-gray-700">Vendor:</span>{" "}
                    {log.vendorname}
                  </span>
                )}
              {/* change format Day/month/year  */}

                {log.date && (
                  <span className="text-black font-bold ml-auto whitespace-nowrap">
                    

                    {new Date(log.date).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}
                  
                    {" "}
                    {new Date(log.date).toLocaleTimeString("en-US", {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                      hour12: true
                    })}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {!loading && filteredLogs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">

          {/* Record Info */}
          <div className="text-xs text-gray-500">
            Showing {startIndex + 1}–{Math.min(endIndex, filteredLogs.length)} of{" "}
            {filteredLogs.length} logs
          </div>

          {/* Items Per Page */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-gray-500">Rows:</span>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="border rounded px-2 py-1 outline-none"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>

          {/* Page Controls */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="px-2 py-1 text-xs border rounded hover:bg-gray-100 disabled:opacity-40"
            >
              First
            </button>

            <button
              onClick={() => setCurrentPage((prev) => prev - 1)}
              disabled={currentPage === 1}
              className="px-3 py-1 text-xs border rounded hover:bg-gray-100 disabled:opacity-40"
            >
              Prev
            </button>

            <span className="px-2 text-xs font-medium text-gray-700">
              {currentPage} / {totalPages || 1}
            </span>

            <button
              onClick={() => setCurrentPage((prev) => prev + 1)}
              disabled={currentPage >= totalPages}
              className="px-3 py-1 text-xs border rounded hover:bg-gray-100 disabled:opacity-40"
            >
              Next
            </button>

            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage >= totalPages}
              className="px-2 py-1 text-xs border rounded hover:bg-gray-100 disabled:opacity-40"
            >
              Last
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default Log;
