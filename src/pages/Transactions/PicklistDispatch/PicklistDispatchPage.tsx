import { useState, useEffect, useMemo } from "react";
import {
  Card,
  CardContent,
  Badge,
  Button,
  Input,
  Popover,
  PopoverTrigger,
  PopoverContent,
  Tabs,
  TabsList,
  TabsTrigger,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  RadioGroup,
  RadioGroupItem,
  Label,
} from "@/components/ui";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Truck,
  Clock,
  Package,
  Calendar,
  Download,
  FileText,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "@/app/store";
import { handleFetchDispatchHistory } from "@/app/manager/dispatchManager";
import { handleFetchAllWarehouses } from "@/app/manager/warehouseManager";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const PicklistDispatchPage = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: dispatchData, loading } = useAppSelector(
    (state) => state.dispatch,
  );
  const { data: warehouses } = useAppSelector((state) => state.warehouse);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const itemsPerPage = 10;

  // PDF Dialog State
  const [isPdfDialogOpen, setIsPdfDialogOpen] = useState(false);
  const [pdfStatus, setPdfStatus] = useState("ALL"); // 'ALL', '4', '2', '1'
  const [pdfFromDate, setPdfFromDate] = useState("");
  const [pdfToDate, setPdfToDate] = useState("");
  const [pdfFormat, setPdfFormat] = useState("detailed"); // 'detailed' or 'consolidated'

  useEffect(() => {
    dispatch(handleFetchDispatchHistory({ page: 1, size: 1000 }));
    dispatch(handleFetchAllWarehouses({ page: 1, size: 100 }));
  }, [dispatch]);

  const getWarehouseNameByCode = (code: string): string => {
    if (!code) return "---";
    const found = warehouses.find(
      (w) => w.warehouse_node?.toLowerCase() === code.toLowerCase(),
    );
    return found ? found.warehouse_name : code;
  };

  const getStatusText = (status: string) => {
    switch (String(status)) {
      case "4":
        return "Sorting Completed";
      case "2":
        return "Checking Completed";
      case "1":
        return "Dispatched";
      default:
        return "Pending";
    }
  };

  // List of unique warehouses for the PDF dropdown
  const uniqueWarehouses = useMemo(() => {
    const whsMap = new Map();
    dispatchData.forEach((row: any) => {
      const isDispatchType2 =
        row.DISPATCH_TYPE === 2 || row.dispatch_type === 2;
      if (isDispatchType2) {
        const code = row.WHSCODE || row.whscode;
        if (code && !whsMap.has(code)) {
          whsMap.set(code, getWarehouseNameByCode(code));
        }
      }
    });
    return Array.from(whsMap.entries()).map(([code, name]) => ({ code, name }));
  }, [dispatchData, warehouses]);

  const filteredData = useMemo(() => {
    return dispatchData.filter((row: any) => {
      // 1. Must be DISPATCH_TYPE 2
      const isDispatchType2 =
        row.DISPATCH_TYPE === 2 || row.dispatch_type === 2;
      if (!isDispatchType2) return false;

      // 2. Date Filter
      if (row.CREATED_AT || row.created_at) {
        const rowDate = new Date(row.CREATED_AT || row.created_at);
        rowDate.setHours(0, 0, 0, 0);

        if (fromDate && !toDate) {
          const from = new Date(fromDate);
          from.setHours(0, 0, 0, 0);
          if (rowDate.getTime() !== from.getTime()) return false;
        } else if (!fromDate && toDate) {
          const to = new Date(toDate);
          to.setHours(0, 0, 0, 0);
          if (rowDate.getTime() !== to.getTime()) return false;
        } else if (fromDate && toDate) {
          const from = new Date(fromDate);
          from.setHours(0, 0, 0, 0);
          if (rowDate < from) return false;

          const to = new Date(toDate);
          to.setHours(0, 0, 0, 0);
          if (rowDate > to) return false;
        }
      }

      return true;
    });
  }, [dispatchData, fromDate, toDate]);

  // GROUP BY WAREHOUSE: Count unique carton boxes per warehouse
  const groupedWarehouses = useMemo(() => {
    const whsMap = new Map<string, any>();
    filteredData.forEach((row: any) => {
      const key = String(row.WHSCODE || row.whscode || "UNKNOWN");
      if (!whsMap.has(key)) {
        whsMap.set(key, {
          whscode: key,
          whsname: row.WHSNAME || row.whsname || getWarehouseNameByCode(key),
          total_boxes: new Set<string>(),
        });
      }
      const existing = whsMap.get(key);
      const barcode = String(row.CARTON_BARCODE || row.carton_barcode || "");
      if (barcode && barcode !== "null" && barcode !== "undefined") {
        existing.total_boxes.add(barcode);
      }
    });

    // Build list, apply local warehouse search, then sort alphabetically
    const query = searchQuery.trim().toLowerCase();
    return Array.from(whsMap.values())
      .filter((whs) => {
        if (!query) return true;
        return (
          whs.whsname.toLowerCase().includes(query) ||
          whs.whscode.toLowerCase().includes(query)
        );
      })
      .sort((a, b) =>
        a.whsname.toLowerCase().localeCompare(b.whsname.toLowerCase()),
      );
  }, [filteredData, searchQuery]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [fromDate, toDate, searchQuery]);

  const paginatedData = useMemo(() => {
    return groupedWarehouses.slice(
      (page - 1) * itemsPerPage,
      page * itemsPerPage,
    );
  }, [groupedWarehouses, page]);

  const totalPages = Math.ceil(groupedWarehouses.length / itemsPerPage);

  const handleDownloadPDF = () => {
    const doc = new jsPDF("landscape");
    const title = `Picklist Dispatch Report`;

    // 1. Filter specifically for the PDF based on the Dialog options
    let pdfData = dispatchData.filter((row: any) => {
      const isDispatchType2 =
        row.DISPATCH_TYPE === 2 || row.dispatch_type === 2;
      if (!isDispatchType2) return false;

      const rowStatus = String(row.STATUS || row.status || "");
      if (pdfStatus !== "ALL" && rowStatus !== pdfStatus) return false;

      if (row.CREATED_AT || row.created_at) {
        const rowDate = new Date(row.CREATED_AT || row.created_at);
        rowDate.setHours(0, 0, 0, 0);

        if (pdfFromDate && !pdfToDate) {
          const from = new Date(pdfFromDate);
          from.setHours(0, 0, 0, 0);
          if (rowDate.getTime() !== from.getTime()) return false;
        } else if (!pdfFromDate && pdfToDate) {
          const to = new Date(pdfToDate);
          to.setHours(0, 0, 0, 0);
          if (rowDate.getTime() !== to.getTime()) return false;
        } else if (pdfFromDate && pdfToDate) {
          const from = new Date(pdfFromDate);
          from.setHours(0, 0, 0, 0);
          if (rowDate < from) return false;

          const to = new Date(pdfToDate);
          to.setHours(0, 0, 0, 0);
          if (rowDate > to) return false;
        }
      }

      return true;
    });

    // Arrange by Date (Newest first)
    pdfData.sort((a: any, b: any) => {
      const dateA = new Date(a.CREATED_AT || a.created_at).getTime();
      const dateB = new Date(b.CREATED_AT || b.created_at).getTime();
      return dateB - dateA; // Descending order
    });

    if (pdfData.length === 0) {
      alert("No records found for the selected configuration.");
      return;
    }

    let columns: string[] = [];
    let rows: any[] = [];

    if (pdfFormat === "consolidated") {
      // Aggregate quantities by item code
      const aggregated = new Map();
      pdfData.forEach((row: any) => {
        const iCode = String(row.ITEM_CODE || row.item_code || "---");
        const iName = String(row.ITEM_NAME || row.item_name || "---");
        const qty = Number(row.QTY || row.qty || 0);

        if (aggregated.has(iCode)) {
          const existing = aggregated.get(iCode);
          existing.qty += qty;
        } else {
          aggregated.set(iCode, { iCode, iName, qty });
        }
      });

      columns = ["#", "Item Code", "Item Name", "Total Qty"];
      rows = Array.from(aggregated.values()).map((item, index) => [
        (index + 1).toString(),
        item.iCode,
        item.iName,
        item.qty.toString(),
      ]);
    } else {
      // Aggregate items by Carton Barcode
      const aggregated = new Map();
      pdfData.forEach((row: any) => {
        const barcode = String(
          row.CARTON_BARCODE || row.carton_barcode || "---",
        );
        const whs = String(
          row.WHSNAME ||
            row.whsname ||
            getWarehouseNameByCode(row.WHSCODE || row.whscode),
        );
        const status = getStatusText(row.STATUS || row.status);
        const createdAt = row.CREATED_AT || row.created_at;
        const updatedAt =
          row.UPDATED_AT || row.updated_at || row.CREATED_AT || row.created_at;

        const itemCode = String(row.ITEM_CODE || row.item_code || "---");
        const itemName = String(row.ITEM_NAME || row.item_name || "---");
        const qty = Number(row.QTY || row.qty || 0);
        const reqQty = Number(row.REQUIREDQTY || row.req_qty || 0);

        if (!aggregated.has(barcode)) {
          aggregated.set(barcode, {
            barcode,
            whs,
            status,
            createdAt,
            updatedAt,
            itemsMap: new Map(),
          });
        }

        const existing = aggregated.get(barcode);
        if (existing.itemsMap.has(itemCode)) {
          existing.itemsMap.get(itemCode).qty += qty;
          existing.itemsMap.get(itemCode).reqQty += reqQty;
        } else {
          existing.itemsMap.set(itemCode, { name: itemName, qty, reqQty });
        }
      });

      columns = [
        "#",
        "Carton Barcode",
        "Warehouse",
        "Item Details",
        "Req Qty",
        "Picked Qty",
        "Status",
        "Created At",
        "Updated At",
      ];

      rows = [];
      let cartonIndex = 1;

      Array.from(aggregated.values()).forEach((item: any) => {
        const items = Array.from(item.itemsMap.entries());

        items.forEach(([code, data]: any, i: number) => {
          if (i === 0) {
            rows.push([
              cartonIndex.toString(),
              item.barcode,
              item.whs,
              `${data.name} (${code})`,
              data.reqQty.toString(),
              data.qty.toString(),
              item.status,
              item.createdAt
                ? new Date(item.createdAt).toLocaleString()
                : "---",
              item.updatedAt
                ? new Date(item.updatedAt).toLocaleString()
                : "---",
            ]);
          } else {
            rows.push([
              "",
              "",
              "",
              `${data.name} (${code})`,
              data.reqQty.toString(),
              data.qty.toString(),
              "",
              "",
              "",
            ]);
          }
        });

        cartonIndex++;
      });
    }

    doc.setFontSize(16);
    doc.text(title, 14, 15);
    doc.setFontSize(10);
    doc.text(`Status Filter: ${getStatusText(pdfStatus)}`, 14, 22);

    let dateRangeText = "All Dates";
    if (pdfFromDate && pdfToDate) {
      dateRangeText = `${pdfFromDate} to ${pdfToDate}`;
    } else if (pdfFromDate) {
      dateRangeText = `Date: ${pdfFromDate}`;
    } else if (pdfToDate) {
      dateRangeText = `Date: ${pdfToDate}`;
    }

    doc.text(`Date Filter: ${dateRangeText}`, 14, 27);
    doc.text(
      `Format: ${pdfFormat === "consolidated" ? "Consolidated Unique Items" : "Carton Barcode List"}`,
      14,
      32,
    );

    autoTable(doc, {
      head: [columns],
      body: rows,
      startY: 37,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [2, 132, 199] }, // sky-600
    });

    doc.save(`Dispatch_Report_${new Date().getTime()}.pdf`);
    setIsPdfDialogOpen(false); // Close dialog
  };

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-500 bg-[#f8fafc]/50 p-4 min-h-screen">
      {/* HEADER SECTION */}
      <div className="shrink-0 flex items-center justify-between px-8 py-6 bg-white border-1 border-slate-50 shadow-md shadow-slate-400 rounded-2xl mb-2 w-full">
        <div className="flex items-center gap-6 w-full">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1); // Reset page on search
              }}
              placeholder="Search Code, Name or Barcode..."
              className="h-12 w-full pl-11 rounded-2xl bg-slate-100 border-slate-200 text-sm font-bold text-slate-700 shadow-inner shadow-slate-400 focus-visible:ring-sky-500 transition-all"
            />
          </div>

          <div className="flex items-center gap-4 ml-auto shrink-0">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={`h-12 px-6 rounded-2xl border-1 font-black text-[10px] uppercase tracking-widest flex gap-2 active:scale-95 transition-all ${
                    fromDate || toDate
                      ? "bg-sky-50 border-sky-400 text-sky-600 shadow-md shadow-sky-400 hover:shadow-lg hover:shadow-sky-400"
                      : "bg-white border-slate-200 text-slate-600 shadow-md shadow-slate-400 hover:shadow-lg hover:shadow-slate-400"
                  }`}
                >
                  <Calendar className="w-4 h-4" />
                  {fromDate || toDate ? "Filtered" : "Date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-80 p-5 rounded-3xl border border-slate-100 bg-white shadow-xl flex flex-col gap-4"
                align="end"
              >
                <div className="flex flex-col gap-1.5">
                  <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">
                    Filter by Date
                  </h4>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Narrow down by creation date
                  </p>
                </div>
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">
                      From Date
                    </span>
                    <Input
                      type="date"
                      className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-black text-slate-700 font-mono"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">
                      To Date
                    </span>
                    <Input
                      type="date"
                      className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-black text-slate-700 font-mono"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                    />
                  </div>
                </div>
                {(fromDate || toDate) && (
                  <Button
                    variant="ghost"
                    className="h-9 w-full rounded-xl text-[10px] font-black uppercase tracking-widest text-rose-500 hover:bg-rose-50 hover:text-rose-600 active:scale-95 transition-all mt-1"
                    onClick={() => {
                      setFromDate("");
                      setToDate("");
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
              </PopoverContent>
            </Popover>

            {/* PDF CONFIGURATION DIALOG */}
            <Dialog open={isPdfDialogOpen} onOpenChange={setIsPdfDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  className="h-12 px-5 rounded-2xl bg-white hover:bg-sky-50 border-1 border-slate-200 shadow-md shadow-slate-400 hover:shadow-lg hover:shadow-slate-400 font-black text-[10px] uppercase tracking-widest text-sky-700 flex gap-2 active:scale-95 transition-all"
                >
                  <Download className="w-4 h-4" />
                  PDF
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[450px] p-6 rounded-[32px] bg-white border border-slate-100 shadow-2xl">
                <DialogHeader className="mb-4">
                  <DialogTitle className="text-xl font-black text-slate-800 flex items-center gap-3">
                    <div className="p-2 bg-sky-50 rounded-xl">
                      <FileText className="w-5 h-5 text-sky-600" />
                    </div>
                    Export Dispatch Report
                  </DialogTitle>
                  <DialogDescription className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-2">
                    Configure what data goes into your PDF.
                  </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-6 py-4">
                  {/* STATUS SELECT */}
                  <div className="flex flex-col gap-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                      Dispatch Status
                    </Label>
                    <Select value={pdfStatus} onValueChange={setPdfStatus}>
                      <SelectTrigger className="w-full h-12 rounded-xl bg-slate-50 border-slate-200 text-sm font-bold text-slate-700">
                        <SelectValue placeholder="Select Status" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-100">
                        <SelectItem value="ALL" className="text-sm font-bold">
                          All Statuses
                        </SelectItem>
                        <SelectItem value="4" className="text-sm font-bold">
                          Sorting Completed (4)
                        </SelectItem>
                        <SelectItem value="2" className="text-sm font-bold">
                          Checking Completed (2)
                        </SelectItem>
                        <SelectItem value="1" className="text-sm font-bold">
                          Dispatched (1)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* DATE SELECT */}
                  <div className="flex gap-4">
                    <div className="flex flex-col gap-2 flex-1">
                      <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                        From Date
                      </Label>
                      <Input
                        type="date"
                        className="h-12 rounded-xl bg-slate-50 border-slate-200 text-sm font-bold text-slate-700"
                        value={pdfFromDate}
                        onChange={(e) => setPdfFromDate(e.target.value)}
                      />
                    </div>
                    <div className="flex flex-col gap-2 flex-1">
                      <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                        To Date
                      </Label>
                      <Input
                        type="date"
                        className="h-12 rounded-xl bg-slate-50 border-slate-200 text-sm font-bold text-slate-700"
                        value={pdfToDate}
                        onChange={(e) => setPdfToDate(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* FORMAT RADIO */}
                  <div className="flex flex-col gap-3">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                      Report Format
                    </Label>
                    <RadioGroup
                      value={pdfFormat}
                      onValueChange={setPdfFormat}
                      className="flex flex-col gap-3"
                    >
                      <div
                        className="flex items-center space-x-3 bg-slate-50 p-3 rounded-xl border border-slate-200 cursor-pointer"
                        onClick={() => setPdfFormat("detailed")}
                      >
                        <RadioGroupItem
                          value="detailed"
                          id="r1"
                          className="text-sky-600 border-slate-300"
                        />
                        <Label
                          htmlFor="r1"
                          className="text-sm font-bold text-slate-700 cursor-pointer flex-1"
                        >
                          Carton Barcode List
                        </Label>
                      </div>
                      <div
                        className="flex items-center space-x-3 bg-slate-50 p-3 rounded-xl border border-slate-200 cursor-pointer"
                        onClick={() => setPdfFormat("consolidated")}
                      >
                        <RadioGroupItem
                          value="consolidated"
                          id="r2"
                          className="text-sky-600 border-slate-300"
                        />
                        <Label
                          htmlFor="r2"
                          className="text-sm font-bold text-slate-700 cursor-pointer flex-1"
                        >
                          Consolidated Unique Items
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>
                </div>

                <DialogFooter className="mt-2 flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setIsPdfDialogOpen(false)}
                    className="flex-1 h-12 rounded-xl font-black text-slate-500 uppercase tracking-widest text-xs border-slate-200 hover:bg-slate-50"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleDownloadPDF}
                    className="flex-1 h-12 rounded-xl bg-sky-600 hover:bg-sky-700 font-black text-white uppercase tracking-widest text-xs shadow-lg shadow-sky-200"
                  >
                    Generate PDF
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button
              variant="outline"
              className="h-12 px-5 rounded-2xl bg-white hover:bg-slate-50 border-1 border-slate-200 shadow-md shadow-slate-400 hover:shadow-lg hover:shadow-slate-400 font-black text-[10px] uppercase tracking-widest text-slate-600 flex gap-2 active:scale-95 transition-all"
              onClick={() =>
                dispatch(handleFetchDispatchHistory({ page: 1, size: 1000 }))
              }
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />{" "}
              <span>Refresh</span>
            </Button>
          </div>
        </div>
      </div>

      {/* TABLE SECTION */}
      <Card className="border-1 border-slate-50 shadow-md shadow-slate-400 rounded-2xl overflow-hidden bg-white">
        <CardContent className="p-0">
          <div className="overflow-x-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-slate-100 hover:scrollbar-thumb-slate-200 min-h-[500px]">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-100">
                  <th className="px-8 py-5 text-left text-[11px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">
                    SL NO
                  </th>
                  <th className="px-6 py-5 text-left text-[11px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">
                    Warehouse Name
                  </th>
                  <th className="px-6 py-5 text-left text-[11px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">
                    Warehouse Code
                  </th>
                  <th className="px-6 py-5 text-center text-[11px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">
                    Carton Boxes
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-32 text-center">
                      <div className="flex flex-col items-center justify-center gap-4">
                        <Loader2 className="h-14 w-14 text-sky-600 animate-spin" />
                        <p className="text-sm font-black text-slate-400 uppercase tracking-[0.3em]">
                          Syncing Dispatch Records...
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : paginatedData.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-32 text-center">
                      <div className="flex flex-col items-center justify-center gap-4 opacity-20">
                        <Package className="h-24 w-24 text-slate-300" />
                        <p className="text-xl font-black text-slate-400 uppercase tracking-widest">
                          No Records Found
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedData.map((row: any, idx: number) => {
                    return (
                      <tr
                        key={row.whscode}
                        onClick={() =>
                          navigate(
                            `/transactions/picklist/dispatch/warehouse/${row.whscode}`,
                          )
                        }
                        className="hover:bg-sky-50/30 transition-all duration-300 border-b border-slate-100 last:border-0 cursor-pointer"
                      >
                        <td className="px-8 py-5 font-black text-slate-400 font-mono text-xs">
                          {(page - 1) * itemsPerPage + idx + 1}
                        </td>
                        <td className="px-6 py-5">
                          <span className="text-sm font-black text-slate-900 tracking-tight uppercase">
                            {row.whsname != ""
                              ? row.whsname
                              : "Mylapore - Sannadhi Street"}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <span className="text-xs font-black bg-blue-50 text-blue-600 px-3 py-1.5 rounded-lg border border-blue-100 font-mono">
                            {row.whscode}
                          </span>
                        </td>
                        <td className="px-6 py-5 text-center">
                          <span className="text-sm font-black text-sky-600 bg-sky-50 px-3 py-1 rounded-lg">
                            {row.total_boxes.size}{" "}
                            {row.total_boxes.size === 1 ? "Box" : "Boxes"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* PAGINATION SECTION */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-10 py-6 bg-white rounded-2xl shadow-md shadow-slate-400">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-700 flex items-center justify-center">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <p className="text-sm font-black text-slate-800 uppercase tracking-widest">
              Showing page <span className="text-sky-500">{page}</span> of{" "}
              <span className="text-sky-600">{totalPages}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              disabled={page === 1}
              onClick={() => setPage(1)}
              className="h-12 px-6 rounded-2xl border-0 bg-slate-200 hover:bg-sky-50 text-sky-600 font-black text-[12px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
            >
              First
            </Button>
            <Button
              variant="outline"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="h-12 px-8 rounded-2xl border-0 bg-slate-200 hover:bg-sky-50 text-sky-600 font-black text-[12px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="h-12 px-8 rounded-2xl border-0 bg-slate-200 hover:bg-sky-50 text-sky-600 font-black text-[12px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
            <Button
              variant="outline"
              disabled={page === totalPages}
              onClick={() => setPage(totalPages)}
              className="h-12 px-6 rounded-2xl border-0 bg-slate-200 hover:bg-sky-50 text-sky-600 font-black text-[12px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
            >
              Last
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PicklistDispatchPage;
