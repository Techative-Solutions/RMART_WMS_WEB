import {
  BarcodeDispatchReportItem,
  handleFetchBarcodeDispatchReport,
} from "@/app/manager/packageManager";
import { handleFetchAllWarehouses } from "@/app/manager/warehouseManager";
import { useAppDispatch, useAppSelector } from "@/app/store";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import {
  ArrowLeft,
  Box,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Loader2,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  Truck,
  Warehouse,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import * as XLSX from "xlsx";

export const BarcodeStatusReport = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: warehouses } = useAppSelector((state) => state.warehouse);

  // Data & loading state
  const [data, setData] = useState<BarcodeDispatchReportItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Filters state (Search completely removed as requested)
  const [selectedWhs, setSelectedWhs] = useState<string>("");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [barcodeStatus, setBarcodeStatus] = useState<string>("");
  const [processStatus, setProcessStatus] = useState<string>("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  // Load warehouses on mount
  useEffect(() => {
    dispatch(handleFetchAllWarehouses({ page: 1, size: 200 }));
  }, [dispatch]);

  // Fetch report data
  const fetchData = async () => {
    setLoading(true);
    try {
      const result = await dispatch(
        handleFetchBarcodeDispatchReport({
          whscode: selectedWhs,
          fromDate,
          toDate,
          barcodeStatus,
          processStatus,
        })
      );
      if (Array.isArray(result)) {
        setData(result);
      } else {
        setData([]);
      }
    } catch (err: any) {
      console.error("Failed to load barcode status report:", err);
      toast.error("Failed to load barcode status report. Please check API connection.");
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedWhs, fromDate, toDate, barcodeStatus, processStatus]);

  // KPI Metrics Calculation (dynamically categorizes against current filter / selected warehouse)
  const metrics = useMemo(() => {
    const total = data.length;
    let assigned = 0;
    let unassigned = 0;
    let dispatched = 0;
    let checking = 0;
    let picking = 0;

    data.forEach((item) => {
      const bStatus = (item.Barcode_Status || "").toUpperCase();
      if (bStatus === "ASSIGNED") assigned++;
      else unassigned++;

      const pStatus = (item.Process_Status || "").toUpperCase();
      if (pStatus.includes("DISPATCH") || item.Status_Code === "1") dispatched++;
      else if (pStatus.includes("CHECKING") || item.Status_Code === "2") checking++;
      else if (pStatus.includes("PICKING") || item.Status_Code === "4") picking++;
    });

    return { total, assigned, unassigned, dispatched, checking, picking };
  }, [data]);

  // Pagination slice
  const totalPages = Math.max(1, Math.ceil(data.length / pageSize));
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, currentPage, pageSize]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedWhs, fromDate, toDate, barcodeStatus, processStatus, pageSize]);

  const clearFilters = () => {
    setSelectedWhs("");
    setFromDate("");
    setToDate("");
    setBarcodeStatus("");
    setProcessStatus("");
  };

  const hasActiveFilters = Boolean(
    selectedWhs || fromDate || toDate || barcodeStatus || processStatus
  );

  // Export to Excel (.xlsx)
  const exportToExcel = () => {
    if (data.length === 0) {
      toast.warning("No records available to export.");
      return;
    }
    setIsExporting(true);
    try {
      const exportRows = data.map((row, idx) => ({
        "SL No": idx + 1,
        // "Package ID": row.Package_ID,
        "Warehouse Code": row.Warehouse_Code,
        "Destination Warehouse": row.Destination_Warehouse || "-",
        "Barcode": row.Carton_Barcode,
        "Status": row.Barcode_Status,
        "Progress": row.Process_Status,

        // "Total Items Count": row.Total_Items_Count || 0,
        // "Required Qty": row.Total_Required_Qty || 0,
        // "Picked Qty": row.Total_Picked_Qty || 0,
        // "Pick Time": row.Picking_Time || "-",
        // "Check Time": row.Checking_Time || "-",
        // "Dispatch Time": row.Dispatch_Time || "-",
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportRows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Barcode_Status_Report");

      const now = new Date();
      const dateStr = now.toISOString().split("T")[0];
      const filename = `Barcode_Status_Report_${selectedWhs || "ALL"}_${dateStr}.xlsx`;

      XLSX.writeFile(workbook, filename);
      toast.success(`Successfully exported ${exportRows.length} records to Excel!`);
    } catch (err: any) {
      console.error("Export error:", err);
      toast.error("Failed to generate Excel file.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 bg-[#f8fafc]/50 p-4 min-h-screen">
      {/* 1. HEADER SECTION */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-4 px-8 py-6 bg-white border border-slate-200 shadow-xl shadow-slate-300 rounded-2xl w-full">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="h-11 w-11 rounded-xl bg-slate-100 text-slate-700 hover:bg-blue-600 hover:text-white transition-all shadow-sm"
            onClick={() => navigate("/masters/packages")}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-200 ring-4 ring-blue-50">
            <Box className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">
              Barcode <span className="text-blue-600">Status</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
              Lifecycle, Workflow Progress & Outward Order Tracking
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="h-11 px-4 rounded-xl border-slate-200 font-bold text-xs uppercase tracking-wider gap-2 text-slate-700 hover:bg-slate-50 active:scale-95 transition-all"
            onClick={fetchData}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-blue-600" : ""}`} />
            Refresh
          </Button>

          <Button
            className="h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-200/50 flex gap-2 active:scale-95 transition-all"
            onClick={exportToExcel}
            disabled={loading || isExporting || data.length === 0}
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            Export Excel (.xlsx)
          </Button>
        </div>
      </div>

      {/* 2. FILTER CONTROLS BAR (Placed FIRST above metrics) */}
      <Card className="border border-slate-300 shadow-2xl shadow-slate-300 rounded-2xl bg-white overflow-hidden">
        <CardContent className="p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            {/* Warehouse Dropdown */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Warehouse className="w-3.5 h-3.5 text-blue-500" />
                Warehouse
              </label>
              <select
                className="w-full h-11 px-3 text-xs font-bold rounded-xl bg-slate-50 border border-slate-200 focus:border-blue-600 focus:bg-white transition-all text-slate-800"
                value={selectedWhs}
                onChange={(e) => setSelectedWhs(e.target.value)}
              >
                <option value="">All Warehouses</option>
                {warehouses.map((w: any) => (
                  <option
                    key={w.warehouse_code || w.warehouse_Code || w.whscode}
                    value={w.warehouse_code || w.warehouse_Code || w.whscode}
                  >
                    {w.warehouse_code || w.warehouse_Code} - {w.warehouse_name || w.warehouse_Name || "Warehouse"}
                  </option>
                ))}
              </select>
            </div>

            {/* From Date */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
                From Date
              </label>
              <Input
                type="date"
                className="h-11 text-xs font-bold rounded-xl bg-slate-50 border-slate-200 focus:border-blue-600"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>

            {/* To Date */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
                To Date
              </label>
              <Input
                type="date"
                className="h-11 text-xs font-bold rounded-xl bg-slate-50 border-slate-200 focus:border-blue-600"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            {/* Barcode Status Filter */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
                Barcode Status
              </label>
              <select
                className="w-full h-11 px-3 text-xs font-bold rounded-xl bg-slate-50 border border-slate-200 focus:border-blue-600 focus:bg-white transition-all text-slate-800"
                value={barcodeStatus}
                onChange={(e) => setBarcodeStatus(e.target.value)}
              >
                <option value="">All Barcodes</option>
                <option value="ASSIGNED">ASSIGNED (Used in Dispatch)</option>
                <option value="UNASSIGNED">UNASSIGNED (Free)</option>
              </select>
            </div>

            {/* Process Status Filter + Reset Button */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
                  Process Status
                </label>
                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="text-rose-600 hover:underline flex items-center gap-1 lowercase text-[10px] font-bold"
                  >
                    <RotateCcw className="w-2.5 h-2.5" /> reset
                  </button>
                )}
              </div>
              <select
                className="w-full h-11 px-3 text-xs font-bold rounded-xl bg-slate-50 border border-slate-200 focus:border-blue-600 focus:bg-white transition-all text-slate-800"
                value={processStatus}
                onChange={(e) => setProcessStatus(e.target.value)}
              >
                <option value="">All Stages</option>
                <option value="1">DISPATCH COMPLETED</option>
                <option value="2">CHECKING COMPLETED</option>
                <option value="4">PICKING COMPLETED</option>
                <option value="NOT STARTED">NOT STARTED</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. KPI METRIC CARDS (Placed directly BELOW the filter to categorize selected warehouse) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Barcodes */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-md shadow-slate-300 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              Total
            </span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center">
              <Box className="w-4 h-4 text-blue-600" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2 font-mono">
            {metrics.total.toLocaleString()}
          </div>
        </div>

        {/* Assigned */}
        <div className="bg-white p-4 rounded-2xl border border-blue-200 bg-blue-50/20 shadow-md shadow-blue-100 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-blue-700">
              Assigned
            </span>
            <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4 text-blue-700" />
            </div>
          </div>
          <div className="text-2xl font-black text-blue-700 mt-2 font-mono">
            {metrics.assigned.toLocaleString()}
          </div>
        </div>

        {/* Unassigned */}
        <div className="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/20 shadow-md shadow-amber-100 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-amber-700">
              Unassigned
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center">
              <Clock className="w-4 h-4 text-amber-700" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-700 mt-2 font-mono">
            {metrics.unassigned.toLocaleString()}
          </div>
        </div>

        {/* Picking Completed */}
        <div className="bg-white p-4 rounded-2xl border border-sky-200 bg-sky-50/20 shadow-md shadow-sky-100 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-sky-700">
              Picking Done
            </span>
            <div className="w-7 h-7 rounded-lg bg-sky-100 flex items-center justify-center">
              <PackageCheck className="w-4 h-4 text-sky-700" />
            </div>
          </div>
          <div className="text-2xl font-black text-sky-700 mt-2 font-mono">
            {metrics.picking.toLocaleString()}
          </div>
        </div>

        {/* Checking Completed */}
        <div className="bg-white p-4 rounded-2xl border border-purple-200 bg-purple-50/20 shadow-md shadow-purple-100 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-purple-700">
              Checking Done
            </span>
            <div className="w-7 h-7 rounded-lg bg-purple-100 flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4 text-purple-700" />
            </div>
          </div>
          <div className="text-2xl font-black text-purple-700 mt-2 font-mono">
            {metrics.checking.toLocaleString()}
          </div>
        </div>

        {/* Dispatch Completed */}
        <div className="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/20 shadow-md shadow-emerald-100 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700">
              Dispatched
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center">
              <Truck className="w-4 h-4 text-emerald-700" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-2 font-mono">
            {metrics.dispatched.toLocaleString()}
          </div>
        </div>
      </div>

      {/* 4. REPORT DATA TABLE */}
      <Card className="border border-slate-200 shadow-xl shadow-slate-300 rounded-2xl overflow-hidden bg-white">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-100/80 hover:bg-slate-100/80 border-b border-slate-200">
                  <TableHead className="px-5 py-2 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                    SL No
                  </TableHead>
                  <TableHead className="px-5 py-2 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                    Warehouse
                  </TableHead>
                  <TableHead className="px-5 py-2 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                    Warehouse Name
                  </TableHead>
                  <TableHead className="px-5 py-2 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                    Carton Barcode
                  </TableHead>
                  <TableHead className="px-5 py-2 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                    Status
                  </TableHead>
                  <TableHead className="px-5 py-2 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                    Progress
                  </TableHead>

                  {/* <TableHead className="px-5 py-2 text-center text-[10px] font-black text-slate-600 uppercase tracking-widest">
                    Items
                  </TableHead>
                  <TableHead className="px-5 py-2 text-center text-[10px] font-black text-slate-600 uppercase tracking-widest">
                    Req / Picked
                  </TableHead>
                  <TableHead className="px-5 py-2 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                    Pick Time
                  </TableHead>
                  <TableHead className="px-5 py-2 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                    Check Time
                  </TableHead>
                  <TableHead className="px-5 py-2 text-[10px] font-black text-slate-600 uppercase tracking-widest">
                    Dispatch Time
                  </TableHead> */}
                </TableRow>
              </TableHeader>

              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={11} className="py-24 text-center">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <Loader2 className="h-10 w-10 text-blue-600 animate-spin" />
                        <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">
                          Loading Barcode Status...
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : paginatedData.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={11}
                      className="py-12 text-center text-slate-400 font-black uppercase tracking-wider text-xs"
                    >
                      No records found matching your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedData.map((row, idx) => (
                    <TableRow
                      key={`${row.Package_ID}_${row.Carton_Barcode}_${idx}`}
                      className="hover:bg-blue-50/30 transition-colors border-b border-slate-100 last:border-0"
                    >
                      {/* SL No */}
                      <TableCell className="px-5 py-2 font-bold text-slate-600 text-[11px]">
                        {(currentPage - 1) * pageSize + idx + 1}
                      </TableCell>

                      {/* Warehouse Code */}
                      <TableCell className="px-5 py-2">
                        <Badge
                          variant="outline"
                          className="font-bold text-[11px] bg-slate-50 text-slate-700 border-slate-400"
                        >
                          {row.Warehouse_Code}
                        </Badge>
                      </TableCell>

                      {/* Destination Warehouse Name */}
                      <TableCell
                        className="px-5 py-2 text-xs font-bold text-slate-700 max-w-[200px] truncate"
                        title={row.Destination_Warehouse || ""}
                      >
                        {row.Destination_Warehouse || <span className="text-slate-300">-</span>}
                      </TableCell>

                      {/* Carton Barcode */}
                      <TableCell className="px-5 py-2">
                        <span className="font-mono font-black text-xs text-blue-700 bg-blue-50/60 px-2 py-0.5 rounded border border-blue-400">
                          {row.Carton_Barcode}
                        </span>
                      </TableCell>

                      {/* Barcode Status */}
                      <TableCell className="px-5 py-2">
                        <Badge
                          className={`font-black text-[10px] tracking-wider uppercase border-0 ${row.Barcode_Status === "ASSIGNED"
                            ? "bg-blue-600 text-white hover:bg-blue-600 hover:text-white border-blue-400"
                            : "bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-400"
                            }`}
                        >
                          {row.Barcode_Status}
                        </Badge>
                      </TableCell>

                      {/* Process Status */}
                      <TableCell className="px-5 py-2">
                        <Badge
                          variant="outline"
                          className={`font-black text-[10px] tracking-wider uppercase px-2 py-0.5 ${row.Process_Status === "DISPATCH COMPLETED"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-400"
                            : row.Process_Status === "CHECKING COMPLETED"
                              ? "bg-purple-50 text-purple-700 border-purple-400"
                              : row.Process_Status === "PICKING COMPLETED"
                                ? "bg-sky-50 text-sky-700 border-sky-400"
                                : "bg-slate-50 text-slate-500 border-slate-400"
                            }`}
                        >
                          {row.Process_Status}
                        </Badge>
                      </TableCell>



                      {/* <TableCell className="px-5 py-2 text-center font-bold text-xs text-slate-800 font-mono">
                        {row.Total_Items_Count || 0}
                      </TableCell>

                      <TableCell className="px-5 py-2 text-center font-mono text-xs">
                        <span className="font-bold text-slate-700">{row.Total_Required_Qty || 0}</span>
                        <span className="text-slate-400 mx-1">/</span>
                        <span className="font-black text-emerald-600">{row.Total_Picked_Qty || 0}</span>
                      </TableCell>

                      <TableCell className="px-5 py-2 text-[11px] font-mono text-slate-600 whitespace-nowrap">
                        {row.Picking_Time || <span className="text-slate-300">-</span>}
                      </TableCell>

                      <TableCell className="px-5 py-2 text-[11px] font-mono text-slate-600 whitespace-nowrap">
                        {row.Checking_Time || <span className="text-slate-300">-</span>}
                      </TableCell>

                      <TableCell className="px-5 py-2 text-[11px] font-mono font-bold text-emerald-700 whitespace-nowrap">
                        {row.Dispatch_Time || <span className="text-slate-300">-</span>}
                      </TableCell> */}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* TABLE FOOTER / PAGINATION */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-500">
                Showing {data.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{" "}
                {Math.min(currentPage * pageSize, data.length)} of {data.length.toLocaleString()} records
              </span>
              <div className="flex items-center gap-1.5 ml-4">
                <span className="text-xs font-bold text-slate-400">Rows per page:</span>
                <select
                  className="h-8 px-2 text-xs font-bold rounded-lg border border-slate-200 bg-white"
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-3 rounded-lg text-xs font-bold border-slate-200"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1 || loading}
              >
                Previous
              </Button>
              <span className="text-xs font-black text-slate-700 px-2 font-mono">
                {currentPage} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-3 rounded-lg text-xs font-bold border-slate-200"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages || loading}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
