import { Badge, Button, Input, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tabs, TabsList, TabsTrigger } from "@/components/ui";
import {
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  RotateCw,
  Search,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";

export interface DynamicTableViewProps {
  data: Record<string, any>[];
  loading?: boolean;
  onRefresh?: () => void;
  title?: string;
  subtitle?: string;
  tabKeyCandidates?: string[];
  hideEmptyColumns?: boolean;
}

/**
 * Format any raw key (snake_case, camelCase, UPPER_CASE) into human-readable Title Case
 */
export const formatColumnHeader = (key: string, activeTab?: string): string => {
  if (!key) return "";
  const lowerKey = key.toLowerCase();

  if (lowerKey === "dscription") return "Item Name";
  if (lowerKey === "qtyraised") return "Raised Qty";
  if (lowerKey === "qtypicked") return "Picked Qty";
  if (lowerKey === "itemcode") return "Item Code";
  if (lowerKey === "docdate") return "Date";
  if (lowerKey === "cottonbox") return "Carton / Box";
  if (lowerKey === "docnum") {
    if (activeTab && /picklist/i.test(activeTab)) {
      return "Picklist No.";
    }
    return "Doc Number";
  }

  // Strip common SAP/system prefixes like U_
  const cleanKey = key.startsWith("U_") ? key.substring(2) : key;
  return cleanKey
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
};

/**
 * Identify if a column represents an identifier, code, number, or barcode that shouldn't be formatted with commas
 */
export const isIdentifierCol = (key?: string): boolean => {
  if (!key) return false;
  const cleanKey = key.trim().toLowerCase().replace(/[\s_-]+/g, "");
  return (
    cleanKey.includes("docnum") ||
    cleanKey.includes("docentry") ||
    cleanKey.includes("baseentry") ||
    cleanKey.includes("linenum") ||
    cleanKey.includes("docno") ||
    cleanKey.includes("whscode") ||
    cleanKey.includes("warehousecode") ||
    cleanKey.includes("itemcode") ||
    cleanKey.includes("cardcode") ||
    cleanKey.includes("batchnum") ||
    cleanKey.includes("serialnum") ||
    cleanKey.includes("orderno") ||
    cleanKey.includes("pono") ||
    cleanKey.includes("grnno") ||
    cleanKey.includes("ginno") ||
    cleanKey.includes("picklistno") ||
    cleanKey === "id" ||
    cleanKey === "year" ||
    cleanKey.includes("fiscalyear") ||
    cleanKey.includes("barcode") ||
    /id|code|num|no|entry|year|sequence|barcode/i.test(key)
  );
};

/**
 * Determine the group/tab identifier for a row based on common naming conventions
 */
export const getRowTabType = (row: Record<string, any>, candidates?: string[]): string => {
  if (!row || typeof row !== "object") return "All Records";

  // 1. Check user-provided candidates first
  if (candidates && candidates.length > 0) {
    for (const k of candidates) {
      if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== "") {
        return String(row[k]).trim();
      }
    }
  }

  // 2. Case-insensitive lookup for common category/status fields
  const commonKeys = [
    "type",
    "status",
    "doctype",
    "doc_type",
    "category",
    "operation",
    "stage",
    "state",
  ];

  const rowKeys = Object.keys(row);
  for (const candidate of commonKeys) {
    const matchedKey = rowKeys.find((k) => k.toLowerCase() === candidate);
    if (matchedKey && row[matchedKey] !== undefined && row[matchedKey] !== null) {
      const val = String(row[matchedKey]).trim();
      if (val) return val;
    }
  }

  return "All Records";
};

export const DynamicTableView: React.FC<DynamicTableViewProps> = ({
  data = [],
  loading = false,
  onRefresh,
  tabKeyCandidates,
  hideEmptyColumns = true,
}) => {
  // 1. Dynamic Tabs extracted from data with safety fallback for flat datasets
  const tabTypes = useMemo(() => {
    if (!data || data.length === 0) return ["All Records"];
    const distinct = Array.from(
      new Set(data.map((item) => getRowTabType(item, tabKeyCandidates)))
    ).filter(Boolean);

    // If too many distinct types (e.g. > 8 or every row is unique), fallback to a single clean tab
    if (distinct.length > 8 || (distinct.length === data.length && data.length > 3)) {
      return ["All Records"];
    }

    return distinct.length > 0 ? distinct : ["All Records"];
  }, [data, tabKeyCandidates]);

  const [activeTab, setActiveTab] = useState<string>(tabTypes[0] || "All Records");
  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (!onRefresh || isRefreshing) return;
    setIsRefreshing(true);
    try {
      await Promise.resolve(onRefresh());
    } finally {
      // Ensure smooth clockwise spin animation is visible
      setTimeout(() => {
        setIsRefreshing(false);
      }, 700);
    }
  };

  // Sync activeTab when tabTypes change
  React.useEffect(() => {
    if (tabTypes.length > 0 && !tabTypes.includes(activeTab)) {
      setActiveTab(tabTypes[0]);
    }
  }, [tabTypes, activeTab]);

  // 2. Filter rows for active tab
  const rowsInTab = useMemo(() => {
    if (!data || data.length === 0) return [];
    if (tabTypes.length === 1 && (tabTypes[0] === "All Records" || tabTypes[0] === "General")) {
      return data;
    }
    return data.filter(
      (item) => getRowTabType(item, tabKeyCandidates) === activeTab
    );
  }, [data, activeTab, tabTypes, tabKeyCandidates]);

  // 3. Extract unique columns across rows of active tab
  const columns = useMemo(() => {
    if (rowsInTab.length === 0) return [];
    const keysWithData = new Set<string>();
    const allKeys = new Set<string>();

    // Technical / internal keys to hide from business table view
    const defaultIgnore = new Set([
      "is_deleted",
      "deleted_at",
      "password",
      "password_hash",
      "__v",
      "sync_message",
      "document_id",
    ]);

    // If data is split into multiple tabs by Type, hide that grouping column from the table
    const groupingKeys = (tabKeyCandidates || [
      "type",
      "doctype",
      "doc_type",
      "category",
      "operation",
    ]).map((k) => k.toLowerCase());

    rowsInTab.forEach((row) => {
      if (!row || typeof row !== "object") return;
      Object.keys(row).forEach((key) => {
        const lowerKey = key.toLowerCase();
        if (defaultIgnore.has(lowerKey)) return;
        if (tabTypes.length > 1 && groupingKeys.includes(lowerKey)) return;

        allKeys.add(key);

        const val = row[key];
        if (val !== null && val !== undefined && String(val).trim() !== "") {
          keysWithData.add(key);
        }
      });
    });

    // If hideEmptyColumns is active, only show columns with actual values in the current tab
    if (hideEmptyColumns && keysWithData.size > 0) {
      return Array.from(keysWithData);
    }

    return Array.from(allKeys);
  }, [rowsInTab, tabTypes, tabKeyCandidates, hideEmptyColumns]);

  // 4. Real-time search across all dynamic columns
  const filteredRows = useMemo(() => {
    if (!searchQuery.trim()) return rowsInTab;
    const q = searchQuery.toLowerCase();
    return rowsInTab.filter((row) =>
      columns.some((col) => {
        const val = row[col];
        if (val === null || val === undefined) return false;
        return String(val).toLowerCase().includes(q);
      })
    );
  }, [rowsInTab, columns, searchQuery]);

  // 5. Pagination (Max 10 records per page)
  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(1);

  // Reset to page 1 on tab or search query change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery]);

  const totalPages = Math.ceil(filteredRows.length / PAGE_SIZE) || 1;

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, currentPage]);

  // Sliding window of maximum 3 numbered page buttons
  const visiblePages = useMemo(() => {
    if (totalPages <= 3) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    let start = Math.max(1, currentPage - 1);
    let end = start + 2;
    if (end > totalPages) {
      end = totalPages;
      start = Math.max(1, end - 2);
    }
    const pages: number[] = [];
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }, [currentPage, totalPages]);

  // 6. Universal smart cell renderer (Handles ANY data type safely)
  const renderCellValue = (val: any, colKey?: string) => {
    // A. Null / Undefined / Empty
    if (val === null || val === undefined || val === "") {
      return <span className="text-slate-300 font-mono text-xs">—</span>;
    }

    // Specially handle Document Numbers: strip all commas and show as plain number string
    const isDocNum = colKey && /doc.*num|doc.*no|document/i.test(colKey);
    if (isDocNum) {
      const cleanDocNum = String(val).replace(/,/g, "").trim();
      if (!cleanDocNum) return <span className="text-slate-300 font-mono text-xs">—</span>;
      return (
        <span className="text-slate-800 font-bold text-sm font-mono">
          {cleanDocNum}
        </span>
      );
    }

    // Specially handle Cotton / Carton Boxes: split by comma, remove trailing commas, and display completely
    const isBox = colKey && /cotton|carton|box/i.test(colKey);
    if (isBox) {
      const boxes = String(val)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (boxes.length === 0) return <span className="text-slate-300 font-mono text-xs">—</span>;
      const boxText = boxes.join(", ");
      return (
        <span
          className="text-slate-800 font-semibold text-sm break-words whitespace-normal inline-block max-w-sm"
          title={boxText}
        >
          {boxText}
        </span>
      );
    }

    // B. Boolean Values
    if (typeof val === "boolean") {
      return (
        <Badge
          className={
            val
              ? "bg-emerald-50 text-emerald-700 border-emerald-200 font-bold px-2 py-0.5"
              : "bg-slate-100 text-slate-600 border-slate-200 font-bold px-2 py-0.5"
          }
        >
          {val ? "Yes" : "No"}
        </Badge>
      );
    }

    const isIdCol = isIdentifierCol(colKey);

    // C. Numeric Values
    if (typeof val === "number") {
      // Document numbers, DocEntry, LineNum, Year, or IDs should NEVER have commas
      if (isIdCol || (Number.isInteger(val) && val > 1900 && colKey && /num|id|code|entry|year/i.test(colKey))) {
        return (
          <span className="text-slate-800 font-bold text-sm font-mono">
            {String(val)}
          </span>
        );
      }

      // Format integers vs decimals cleanly
      const isInteger = Number.isInteger(val);
      const displayNum = isInteger
        ? val.toLocaleString()
        : Number(val.toFixed(3)).toLocaleString();
      return (
        <span className="text-slate-800 font-bold text-sm font-mono">
          {displayNum}
        </span>
      );
    }

    // D. String Values
    if (typeof val === "string") {
      let trimmed = val.trim();

      // If this is an ID/Doc column and contains commas (e.g. "12,450" formatted by SQL), strip them!
      if (isIdCol && /^[\d,]+$/.test(trimmed)) {
        trimmed = trimmed.replace(/,/g, "");
      }

      const lower = trimmed.toLowerCase();

      // 1. Common Status Badges
      const successStatuses = [
        "completed", "closed", "success", "approved",
        "dispatched", "dispatch completed", "stock transfer posted", "picked",
        "active", "delivered", "passed", "confirmed"
      ];
      const pendingStatuses = [
        "pending", "in progress", "open", "open request", "checking", "checking completed",
        "picking", "picking completed", "partially picked", "released",
        "processing", "draft", "waiting", "queued", "hold", "in-progress"
      ];
      const dangerStatuses = [
        "failed", "rejected", "cancelled", "canceled",
        "error", "inactive", "blocked", "deleted"
      ];
      const infoStatuses = ["new", "created", "verified", "synced"];

      if (successStatuses.includes(lower)) {
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 font-bold px-2.5 py-0.5 whitespace-nowrap">
            {trimmed}
          </Badge>
        );
      }
      if (pendingStatuses.includes(lower)) {
        return (
          <Badge className="bg-amber-50 text-amber-700 border-amber-200 font-bold px-2.5 py-0.5 whitespace-nowrap">
            {trimmed}
          </Badge>
        );
      }
      if (dangerStatuses.includes(lower)) {
        return (
          <Badge className="bg-rose-50 text-rose-700 border-rose-200 font-bold px-2.5 py-0.5 whitespace-nowrap">
            {trimmed}
          </Badge>
        );
      }
      if (infoStatuses.includes(lower)) {
        return (
          <Badge className="bg-blue-50 text-blue-700 border-blue-200 font-bold px-2.5 py-0.5 whitespace-nowrap">
            {trimmed}
          </Badge>
        );
      }

      // 2. Date Formatting (ISO 2026-09-11 or Timestamp 2026-09-11T...)
      if (trimmed.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
        try {
          const parsed = new Date(trimmed);
          if (!isNaN(parsed.getTime())) {
            return (
              <span className="text-slate-800 font-semibold text-sm whitespace-nowrap">
                {parsed.toISOString().slice(0, 10)}
              </span>
            );
          }
        } catch {
          // fallback
        }
      }

      // 3. SAP Compact Date (YYYYMMDD)
      if (/^\d{8}$/.test(trimmed) && (trimmed.startsWith("20") || trimmed.startsWith("19"))) {
        const y = trimmed.slice(0, 4);
        const m = trimmed.slice(4, 6);
        const d = trimmed.slice(6, 8);
        return (
          <span className="text-slate-800 font-semibold text-sm whitespace-nowrap">
            {`${y}-${m}-${d}`}
          </span>
        );
      }

      // 4. Clean up long text descriptions to prevent table blowout
      if (trimmed.length > 55) {
        return (
          <span
            className="text-slate-800 font-medium text-sm max-w-xs truncate inline-block"
            title={trimmed}
          >
            {trimmed}
          </span>
        );
      }

      return <span className="text-slate-800 font-semibold text-sm">{trimmed}</span>;
    }

    // E. Arrays
    if (Array.isArray(val)) {
      if (val.length === 0) return <span className="text-slate-300 font-mono text-xs">—</span>;
      if (val.every((item) => typeof item === "string" || typeof item === "number")) {
        return (
          <span className="text-slate-700 text-xs font-medium">
            {val.join(", ")}
          </span>
        );
      }
      return (
        <Badge className="bg-slate-100 text-slate-700 border-slate-200 font-mono text-xs">
          {val.length} items
        </Badge>
      );
    }

    // F. Complex Objects
    if (typeof val === "object") {
      return (
        <span className="font-mono text-xs text-slate-600 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200">
          {JSON.stringify(val)}
        </span>
      );
    }

    return <span className="text-slate-800 font-semibold text-sm">{String(val)}</span>;
  };

  // 7. Native Excel Export (.xlsx ONLY - strictly based on selected tab)
  const handleExportExcel = () => {
    // Export rows for the currently active tab (with active search filter applied)
    const exportData = filteredRows.length > 0 ? filteredRows : rowsInTab;
    if (exportData.length === 0 || columns.length === 0) return;

    // Build formatted data with user-friendly headers
    const excelRows = exportData.map((row) => {
      const formattedItem: Record<string, any> = {};
      columns.forEach((col) => {
        let cellVal = row[col] ?? "";
        if (/doc.*num|doc.*no|document/i.test(col)) {
          cellVal = String(cellVal).replace(/,/g, "").trim();
        } else if (/cotton|carton|box/i.test(col) && typeof cellVal === "string") {
          cellVal = cellVal
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .join(", ");
        }
        formattedItem[formatColumnHeader(col, activeTab)] = cellVal;
      });
      return formattedItem;
    });

    const worksheet = XLSX.utils.json_to_sheet(excelRows);

    // Auto-fit column widths so Excel displays cleanly without truncation
    if (excelRows.length > 0) {
      const colWidths = Object.keys(excelRows[0]).map((key) => {
        const maxLen = Math.max(
          key.length,
          ...excelRows.map((r) => String(r[key] ?? "").length)
        );
        return { wch: Math.min(Math.max(maxLen + 3, 12), 40) };
      });
      worksheet["!cols"] = colWidths;
    }

    const workbook = XLSX.utils.book_new();
    const cleanSheetName = activeTab.slice(0, 31).replace(/[:\\/?*\[\]]/g, "_") || "Operations";
    XLSX.utils.book_append_sheet(workbook, worksheet, cleanSheetName);

    const safeTabName = activeTab.replace(/[^a-zA-Z0-9_-]/g, "_");
    const dateStr = new Date().toISOString().slice(0, 10);
    const fileName = `${safeTabName}_Operations_${dateStr}.xlsx`;

    // Pure client-side browser download - works on IIS, localhost, or any server
    XLSX.writeFile(workbook, fileName);
  };

  return (
    <div className="space-y-3 w-full">
      {/* UNIFIED ROW: Tabs on Left + Search/Refresh/Download Excel on Right */}
      <div className="bg-white p-2.5 md:p-3 rounded-xl border border-slate-200 shadow-md flex flex-col xl:flex-row xl:items-center justify-between gap-3 w-full">
        {/* Left: Tab Selection */}
        <div className="overflow-x-auto pb-0.5 scrollbar-thin">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1.5 flex h-auto w-fit">
              {tabTypes.map((type) => {
                const count = data.filter(
                  (d) => getRowTabType(d, tabKeyCandidates) === type
                ).length;
                const isActive = activeTab === type;
                return (
                  <TabsTrigger
                    key={type}
                    value={type}
                    className={`px-4 py-2 rounded-lg font-bold text-sm transition-all duration-200 flex items-center gap-2.5 data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:shadow-md data-[state=active]:shadow-blue-500/25 ${
                      isActive
                        ? "bg-blue-600 text-white shadow-md shadow-blue-500/25 scale-[1.01]"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                    }`}
                  >
                    <span className="whitespace-nowrap">{type}</span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-black transition-colors ${
                        isActive
                          ? "bg-white text-blue-600 shadow-xs"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {count}
                    </span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>
        </div>

        {/* Right: Actions (Search in Tab, Refresh, Download Excel) */}
        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap shrink-0">
          {/* Real-time Search with Deep Inset Focus Shadow */}
          <div className="relative w-full sm:w-60 md:w-72 group">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 group-focus-within:text-blue-600 transition-colors pointer-events-none" />
            <Input
              placeholder={`Search in ${activeTab}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-10 rounded-xl bg-slate-100/70 border border-slate-300/80 text-sm font-medium shadow-[inset_0_2px_4px_rgba(0,0,0,0.08),inset_0_1px_2px_rgba(0,0,0,0.05)] focus:bg-white focus:border-blue-500 focus:shadow-[inset_0_3px_6px_rgba(0,0,0,0.14),0_0_0_3px_rgba(59,130,246,0.25)] transition-all outline-none"
            />
          </div>

          {/* Refresh Button (Blue button with white icon) */}
          {onRefresh && (
            <Button
              size="icon"
              onClick={handleRefresh}
              disabled={isRefreshing || loading}
              title="Refresh data"
              className="rounded-xl h-10 w-10 text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 border border-blue-700/50 shadow-md shadow-blue-500/25 hover:shadow-lg hover:shadow-blue-500/35 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 transition-all shrink-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50"
            >
              <RotateCw
                className={`h-4 w-4 text-white transition-transform ${
                  isRefreshing || loading ? "animate-spin" : ""
                }`}
              />
            </Button>
          )}

          {/* Download Excel Button (Polished Emerald with 3D Shadow) */}
          <Button
            size="default"
            onClick={handleExportExcel}
            disabled={filteredRows.length === 0}
            title={`Download ${activeTab} operations in Excel`}
            className="rounded-xl h-10 px-4 font-bold text-sm text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 border border-emerald-700/50 shadow-md shadow-emerald-600/30 hover:shadow-lg hover:shadow-emerald-600/40 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 transition-all flex items-center gap-2.5 shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-white" />
            <span>Download Excel</span>
          </Button>
        </div>
      </div>

      {/* Dynamic Table Card (Full Width, Rounded-XL, Shadow-MD) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-md overflow-hidden w-full">
        {/* Subtle Progress Strip when Refreshing In-Place */}
        {isRefreshing && (
          <div className="h-0.5 w-full bg-blue-100 overflow-hidden">
            <div className="h-full bg-blue-600 animate-pulse w-full"></div>
          </div>
        )}

        <div className="overflow-x-auto w-full">
          <Table className="w-full">
            <TableHeader className="bg-slate-100 border-b-2 border-slate-200">
              <TableRow className="border-b border-slate-200 hover:bg-slate-100">
                <TableHead className="w-16 text-center text-xs font-black text-slate-700 uppercase tracking-wider py-3.5 px-3 bg-slate-100 whitespace-nowrap">
                  Sl.No
                </TableHead>
                {columns.map((col) => (
                  <TableHead
                    key={col}
                    className="px-4 py-3.5 text-xs font-black text-slate-700 uppercase tracking-wider whitespace-nowrap min-w-[110px] bg-slate-100"
                  >
                    {formatColumnHeader(col, activeTab)}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody className={isRefreshing ? "opacity-60 pointer-events-none transition-opacity duration-300" : "transition-opacity duration-300"}>
              {loading && data.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length + 1 || 2}
                    className="h-64 text-center"
                  >
                    <div className="flex flex-col items-center justify-center gap-3">
                      <RotateCw className="h-8 w-8 text-blue-600 animate-spin" />
                      <p className="text-sm font-bold text-slate-500">
                        Loading warehouse operations data...
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredRows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length + 1 || 2}
                    className="h-64 text-center"
                  >
                    <div className="flex flex-col items-center justify-center gap-3 opacity-60">
                      <FileText className="h-12 w-12 text-slate-400" />
                      <p className="text-base font-bold text-slate-600">
                        {searchQuery
                          ? "No matching records found for your search"
                          : `No records available for "${activeTab}"`}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedRows.map((row, rowIdx) => (
                  <TableRow
                    key={rowIdx}
                    className="border-b border-slate-100 hover:bg-blue-50/40 transition-colors"
                  >
                    <TableCell className="text-center py-3.5 px-3">
                      <span className="text-[13px] font-semibold font-mono text-slate-900 select-none">
                        {(currentPage - 1) * PAGE_SIZE + rowIdx + 1}
                      </span>
                    </TableCell>
                    {columns.map((col) => (
                      <TableCell
                        key={col}
                        className="px-4 py-3.5 whitespace-nowrap text-sm font-semibold text-slate-800 min-w-[110px]"
                      >
                        {renderCellValue(row[col], col)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Footer Summary & Sliding Pagination Controls */}
        <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-bold text-slate-600">
          <div>
            Showing{" "}
            <span className="text-slate-900 font-extrabold">
              {filteredRows.length === 0
                ? 0
                : (currentPage - 1) * PAGE_SIZE + 1}
            </span>{" "}
            to{" "}
            <span className="text-slate-900 font-extrabold">
              {Math.min(currentPage * PAGE_SIZE, filteredRows.length)}
            </span>{" "}
            of{" "}
            <span className="text-slate-900 font-extrabold">
              {filteredRows.length}
            </span>{" "}
            record{filteredRows.length !== 1 ? "s" : ""} in {activeTab}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-9 px-3.5 rounded-xl border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-blue-600 disabled:opacity-40 transition-all font-bold gap-1 active:scale-95 shadow-sm"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </Button>

            {/* Sliding Numbered Page Buttons (Max 3 visible at once) */}
            <div className="flex items-center gap-1">
              {visiblePages[0] > 1 && (
                <>
                  <button
                    onClick={() => setCurrentPage(1)}
                    className="h-9 w-9 rounded-xl font-black text-xs transition-all flex items-center justify-center bg-white text-slate-700 hover:bg-slate-100 hover:text-blue-600 border border-slate-200"
                  >
                    1
                  </button>
                  {visiblePages[0] > 2 && (
                    <span className="px-1 text-slate-400 font-bold text-xs select-none">
                      ...
                    </span>
                  )}
                </>
              )}

              {visiblePages.map((pageNum) => (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`h-9 w-9 rounded-xl font-black text-xs transition-all flex items-center justify-center ${
                    currentPage === pageNum
                      ? "bg-blue-600 text-white shadow-md shadow-blue-200 scale-105"
                      : "bg-white text-slate-700 hover:bg-slate-100 hover:text-blue-600 border border-slate-200"
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              {visiblePages[visiblePages.length - 1] < totalPages && (
                <>
                  {visiblePages[visiblePages.length - 1] < totalPages - 1 && (
                    <span className="px-1 text-slate-400 font-bold text-xs select-none">
                      ...
                    </span>
                  )}
                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    className="h-9 w-9 rounded-xl font-black text-xs transition-all flex items-center justify-center bg-white text-slate-700 hover:bg-slate-100 hover:text-blue-600 border border-slate-200"
                  >
                    {totalPages}
                  </button>
                </>
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              className="h-9 px-3.5 rounded-xl border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-blue-600 disabled:opacity-40 transition-all font-bold gap-1 active:scale-95 shadow-sm"
              disabled={currentPage === totalPages || totalPages === 0}
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DynamicTableView;
