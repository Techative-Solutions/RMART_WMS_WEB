import { handleFetchAllWarehouses } from "@/app/manager/warehouseManager";
import { useAppDispatch, useAppSelector } from "@/app/store";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import { API_ENDPOINTS } from "@/core/config/endpoints";
import api from "@/lib/api";
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ClipboardCheck,
  Layers,
  RefreshCw,
  Search,
  Warehouse as WarehouseIcon,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export interface AuditDocument {
  id?: string;
  docEntry?: number;
  docNum: string;
  whsCode: string;
  whsName: string;
  entityType?: "WAREHOUSE" | "BRANCH";
  itmsGrpCod?: number;
  itmsGrpNam?: string;
  status:
    | "Not Started"
    | "Ongoing"
    | "In Progress"
    | "Completed"
    | "Pending Review";
  createdAt: string;
  createdBy: string;
  createdIp?: string;
  completedBy?: string;
  completedAt?: string;
  sapTotalItems?: number;
  physicalTotalItems?: number;
  totalUnitsCounted?: number;
  closedBinsCount?: number;
  totalItemsCount?: number;
  totalCounted?: number;
}

const STORAGE_KEY = "WMS_AUDITING_DOCUMENTS_V1";

export const AuditingPage = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { userData } = useAppSelector((state) => state.auth);
  const { data: warehouses, loading: loadingWarehouses } = useAppSelector(
    (state) => state.warehouse,
  );

  // Dynamic SAP Categories loaded 100% from OITB table via API (zero hardcoding)
  const [categories, setCategories] = useState<
    Array<{ code: number; name: string }>
  >([]);
  const [loadingCategories, setLoadingCategories] = useState(false);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoadingCategories(true);
        const res = await api.get(API_ENDPOINTS.AUDIT.CATEGORIES);
        if (res.data?.status && Array.isArray(res.data.data)) {
          setCategories(res.data.data);
        }
      } catch (e) {
        console.error("Could not fetch categories from SAP OITB table.", e);
        toast.error("Failed to load item categories from SAP database.");
      } finally {
        setLoadingCategories(false);
      }
    };
    fetchCategories();
  }, []);

  // Audit Documents State with Local Storage persistence
  const [documents, setDocuments] = useState<AuditDocument[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error("Error reading audit documents from storage", e);
    }
    return [];
  });

  // Save documents to localStorage whenever updated
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(documents));
    } catch (e) {
      console.error("Error saving audit documents", e);
    }
  }, [documents]);

  // Warehouse selection for Starting a new audit in popup
  const [selectedAuditWhs, setSelectedAuditWhs] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [auditEntityType, setAuditEntityType] = useState<
    "WAREHOUSE" | "BRANCH"
  >("WAREHOUSE");
  const [popupSearch, setPopupSearch] = useState("");

  // Confirmation Modal state
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [docToClose, setDocToClose] = useState<AuditDocument | null>(null);
  const [loadingDocs, setLoadingDocs] = useState(false);

  const fetchAuditDocuments = async (whs = filterWhsCode) => {
    try {
      setLoadingDocs(true);
      const params: Record<string, string> = {};
      if (whs && whs !== "ALL") {
        params.whsCode = whs;
      }
      const res = await api.get(API_ENDPOINTS.AUDIT.DOCUMENTS, { params });
      if (res.data?.status && Array.isArray(res.data.data)) {
        const mapped: AuditDocument[] = res.data.data.map((item: any) => ({
          docEntry: item.docEntry,
          id: String(item.docEntry || item.docNum),
          docNum: item.docNum,
          whsCode: item.whsCode,
          whsName: item.whsName,
          entityType: item.entityType,
          itmsGrpCod: item.itmsGrpCod || 0,
          itmsGrpNam: item.itmsGrpNam || "",
          status: item.status || "Ongoing",
          createdAt: item.createdAt,
          createdBy: item.createdBy,
          createdIp: item.createdIp,
          sapTotalItems: item.sapTotalItems || 0,
          physicalTotalItems: item.physicalTotalItems || 0,
          totalUnitsCounted: item.totalUnitsCounted || 0,
          closedBinsCount: item.closedBinsCount || 0,
          totalItemsCount: item.sapTotalItems || 0,
          totalCounted: item.physicalTotalItems || 0,
        }));
        setDocuments(mapped);
      }
    } catch (e) {
      console.warn(
        "Could not fetch audit documents from API, keeping existing list:",
        e,
      );
    } finally {
      setLoadingDocs(false);
    }
  };

  useEffect(() => {
    fetchAuditDocuments();
  }, []);

  const handleConfirmCloseAudit = async () => {
    if (!docToClose) return;
    try {
      if (docToClose.docEntry) {
        const res = await api.post(API_ENDPOINTS.AUDIT.DOCUMENT_STATUS, {
          action: "CLOSE",
          docEntry: docToClose.docEntry,
          userName:
            userData?.USERNAME || (userData as any)?.username || "admin",
        });
        if (res.data?.status) {
          toast.success(
            `Audit document ${docToClose.docNum} closed successfully.`,
          );
          await fetchAuditDocuments();
        } else {
          toast.error(
            res.data?.message ||
              `Failed to close audit document ${docToClose.docNum}`,
          );
        }
      } else {
        setDocuments((prev) =>
          prev.map((d) =>
            d.id === docToClose.id ? { ...d, status: "Completed" } : d,
          ),
        );
        toast.success(
          `Audit document ${docToClose.docNum} closed successfully.`,
        );
      }
    } catch (e: any) {
      toast.error(
        `Failed to close audit: ${e?.response?.data?.message || e?.message}`,
      );
    } finally {
      setDocToClose(null);
    }
  };

  // Filters State
  const [filterWhsCode, setFilterWhsCode] = useState("ALL");
  const [statusTab, setStatusTab] = useState<
    "ALL" | "Not Started" | "Ongoing" | "Completed"
  >("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Fetch warehouses on mount
  useEffect(() => {
    dispatch(handleFetchAllWarehouses({ page: 1, size: 100 }));
  }, [dispatch]);

  // Find Warehouse Name helper
  const getWarehouseName = (code: string): string => {
    if (!code) return "---";
    const found = warehouses.find(
      (w) =>
        w.warehouse_node &&
        w.warehouse_node.toLowerCase() === code.toLowerCase(),
    );
    return found ? found.warehouse_name : code;
  };

  // Filtered warehouses for the popup search
  const filteredPopupWarehouses = useMemo(() => {
    if (!popupSearch.trim()) return warehouses;
    const q = popupSearch.toLowerCase();
    return warehouses.filter(
      (w) =>
        (w.warehouse_name && w.warehouse_name.toLowerCase().includes(q)) ||
        (w.warehouse_node && w.warehouse_node.toLowerCase().includes(q)),
    );
  }, [warehouses, popupSearch]);

  // Trigger Confirmation Modal
  const handleInitiateAudit = () => {
    setSelectedAuditWhs("");
    setPopupSearch("");
    setIsConfirmOpen(true);
  };

  // Create & Start new audit session
  const handleConfirmStartAudit = async () => {
    if (!selectedAuditWhs) {
      toast.error("Please select a location first.");
      return;
    }
    if (categories.length === 0) {
      toast.error(
        "No categories loaded from SAP OITB. Please check SAP connection.",
      );
      return;
    }
    const whsName = getWarehouseName(selectedAuditWhs);
    const loggedInUser =
      userData?.USERNAME ||
      (userData as any)?.username ||
      userData?.EMAIL ||
      "admin";

    try {
      if (selectedCategory === "ALL") {
        let createdCount = 0;
        for (const cat of categories) {
          const payload = {
            action: "START",
            whsCode: selectedAuditWhs,
            whsName: whsName,
            entityType: auditEntityType,
            itmsGrpCod: cat.code,
            itmsGrpNam: cat.name,
            userName: loggedInUser,
          };
          await api.post(API_ENDPOINTS.AUDIT.DOCUMENT_STATUS, payload);
          createdCount++;
        }
        toast.success(
          `Generated ${createdCount} category audit documents for ${whsName}!`,
        );
        await fetchAuditDocuments();
      } else {
        const chosen = categories.find(
          (c) => String(c.code) === String(selectedCategory),
        );
        const payload = {
          action: "START",
          whsCode: selectedAuditWhs,
          whsName: whsName,
          entityType: auditEntityType,
          itmsGrpCod: chosen?.code || 0,
          itmsGrpNam: chosen?.name || "",
          userName: loggedInUser,
        };

        const res = await api.post(
          API_ENDPOINTS.AUDIT.DOCUMENT_STATUS,
          payload,
        );
        if (res.data?.status && res.data.data) {
          const created = res.data.data;
          toast.success(
            `New audit document ${created.docNum} opened for ${whsName} (${chosen?.name || "General"})!`,
          );
          await fetchAuditDocuments();
        } else {
          toast.error(res.data?.message || "Failed to start audit session");
        }
      }
    } catch (e: any) {
      toast.error(
        `Failed to start audit: ${e?.response?.data?.message || e?.message}`,
      );
    } finally {
      setIsConfirmOpen(false);
      setSelectedAuditWhs("");
      setSelectedCategory("ALL");
      setPopupSearch("");
      setPage(1);
    }
  };

  // Dynamic counts for Status Tabs
  const statusCounts = useMemo(() => {
    const base = documents.filter((doc) => {
      if (filterWhsCode !== "ALL" && doc.whsCode !== filterWhsCode)
        return false;
      if (doc.createdAt) {
        const docDate = new Date(doc.createdAt);
        docDate.setHours(0, 0, 0, 0);

        if (fromDate && !toDate) {
          const from = new Date(fromDate);
          from.setHours(0, 0, 0, 0);
          if (docDate.getTime() !== from.getTime()) return false;
        } else if (!fromDate && toDate) {
          const to = new Date(toDate);
          to.setHours(0, 0, 0, 0);
          if (docDate.getTime() !== to.getTime()) return false;
        } else if (fromDate && toDate) {
          const from = new Date(fromDate);
          from.setHours(0, 0, 0, 0);
          if (docDate < from) return false;

          const to = new Date(toDate);
          to.setHours(0, 0, 0, 0);
          if (docDate > to) return false;
        }
      }
      return true;
    });

    return {
      all: base.length,
      notStarted: base.filter((d) => d.status === "Not Started").length,
      ongoing: base.filter(
        (d) => d.status === "Ongoing" || d.status === "In Progress",
      ).length,
      completed: base.filter((d) => d.status === "Completed").length,
    };
  }, [documents, filterWhsCode, fromDate, toDate]);

  // Filter & Sort Documents in STRICT Descending Order (newest first)
  const filteredAndSortedDocuments = useMemo(() => {
    return documents
      .filter((doc) => {
        // Warehouse Filter
        if (filterWhsCode !== "ALL" && doc.whsCode !== filterWhsCode) {
          return false;
        }

        // Status Tab Filter
        if (statusTab !== "ALL") {
          if (statusTab === "Not Started" && doc.status !== "Not Started") {
            return false;
          }
          if (
            statusTab === "Ongoing" &&
            doc.status !== "Ongoing" &&
            doc.status !== "In Progress"
          ) {
            return false;
          }
          if (statusTab === "Completed" && doc.status !== "Completed") {
            return false;
          }
        }

        // Date Filter
        if (doc.createdAt) {
          const docDate = new Date(doc.createdAt);
          docDate.setHours(0, 0, 0, 0);

          if (fromDate && !toDate) {
            const from = new Date(fromDate);
            from.setHours(0, 0, 0, 0);
            if (docDate.getTime() !== from.getTime()) return false;
          } else if (!fromDate && toDate) {
            const to = new Date(toDate);
            to.setHours(0, 0, 0, 0);
            if (docDate.getTime() !== to.getTime()) return false;
          } else if (fromDate && toDate) {
            const from = new Date(fromDate);
            from.setHours(0, 0, 0, 0);
            if (docDate < from) return false;

            const to = new Date(toDate);
            to.setHours(0, 0, 0, 0);
            if (docDate > to) return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        // Strict descending order by creation date (newest first)
        const timeA = new Date(a.createdAt).getTime();
        const timeB = new Date(b.createdAt).getTime();
        return timeB - timeA;
      });
  }, [documents, filterWhsCode, statusTab, fromDate, toDate]);

  // Pagination
  const totalPages =
    Math.ceil(filteredAndSortedDocuments.length / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredAndSortedDocuments.slice(start, start + pageSize);
  }, [filteredAndSortedDocuments, page, pageSize]);

  // Windowed pagination items
  const paginationItems = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (page <= 4) {
      return [1, 2, 3, 4, 5, "...", totalPages];
    }
    if (page >= totalPages - 3) {
      return [
        1,
        "...",
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ];
    }
    return [1, "...", page - 1, page, page + 1, "...", totalPages];
  }, [page, totalPages]);

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-500 bg-[#f8fafc]/50 p-2 min-h-screen">
      {/* 1. SINGLE UNIFIED HEADER & CONTROLS CONTAINER (Warehouse on Left, Actions on Right) */}
      <div className="shrink-0 flex items-center justify-between px-6 py-4 bg-white border border-slate-200 shadow-lg shadow-slate-300 rounded-2xl mb-2 w-full gap-4 flex-wrap">
        {/* Left: Warehouse Filter */}
        <div className="w-80 sm:w-96 shrink-0">
          <Select
            value={filterWhsCode}
            onValueChange={(v) => {
              setFilterWhsCode(v);
              setPage(1);
              fetchAuditDocuments(v);
            }}
          >
            <SelectTrigger className="h-12 w-full px-4 rounded-2xl bg-white border border-slate-200 shadow-md shadow-slate-300 text-xs font-black uppercase tracking-wider text-slate-700 hover:border-blue-400 transition-all cursor-pointer">
              <SelectValue placeholder="All Warehouses" />
            </SelectTrigger>
            <SelectContent className="w-[var(--radix-select-trigger-width)] min-w-[320px] max-h-80 rounded-2xl border-slate-200 shadow-xl p-1.5 bg-white">
              <SelectItem
                value="ALL"
                className="py-2.5 pl-9 pr-3 rounded-xl text-xs font-bold cursor-pointer"
              >
                All Warehouses
              </SelectItem>
              {warehouses.map((w) => {
                const code = w.warehouse_node || "";
                return (
                  <SelectItem
                    key={code}
                    value={code}
                    className="py-2.5 pl-9 pr-3 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    {w.warehouse_name}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        {/* Right: Action Buttons Grouped on the Far Right */}
        <div className="flex items-center gap-3 ml-auto shrink-0 flex-wrap sm:flex-nowrap">
          {/* Date Filter Popover */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={`h-12 px-5 rounded-2xl border font-black text-xs uppercase tracking-wider flex gap-2 active:scale-95 transition-all cursor-pointer ${
                  fromDate || toDate
                    ? "bg-blue-50 border-blue-400 text-blue-600 shadow-md shadow-blue-400/20"
                    : "bg-white border-slate-200 text-slate-600 shadow-md shadow-slate-300/40"
                }`}
              >
                <Calendar className="w-4 h-4" />
                {fromDate || toDate ? "Date Filtered" : "Date Filter"}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="w-80 p-5 rounded-3xl border border-slate-100 bg-white shadow-xl flex flex-col gap-4"
              align="end"
            >
              <div className="flex flex-col gap-1">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">
                  Filter by Date
                </h4>
              </div>
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] font-black text-slate-800 uppercase tracking-wider">
                    From Date
                  </span>
                  <Input
                    type="date"
                    className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-black text-slate-700 font-mono"
                    value={fromDate}
                    onChange={(e) => {
                      setFromDate(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] font-black text-slate-800 uppercase tracking-wider">
                    To Date
                  </span>
                  <Input
                    type="date"
                    className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-black text-slate-700 font-mono"
                    value={toDate}
                    onChange={(e) => {
                      setToDate(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
              </div>
              {(fromDate || toDate) && (
                <Button
                  variant="ghost"
                  className="h-9 w-full rounded-xl text-xs font-black uppercase tracking-wider text-rose-500 hover:bg-rose-50 hover:text-rose-600 active:scale-95 transition-all mt-1 cursor-pointer"
                  onClick={() => {
                    setFromDate("");
                    setToDate("");
                    setPage(1);
                  }}
                >
                  Clear Date Filters
                </Button>
              )}
            </PopoverContent>
          </Popover>

          {/* Refresh Button (Blue) */}
          <Button
            variant="outline"
            className="h-12 px-4 rounded-2xl bg-blue-50 hover:bg-blue-100 border border-blue-200 shadow-md shadow-blue-200/50 font-black text-xs uppercase tracking-wider text-blue-600 flex gap-2 active:scale-95 transition-all cursor-pointer"
            onClick={async () => {
              dispatch(handleFetchAllWarehouses({ page: 1, size: 100 }));
              await fetchAuditDocuments(filterWhsCode);
              toast.success("Synchronized audit records.");
            }}
          >
            <RefreshCw
              className={`w-4 h-4 ${loadingWarehouses || loadingDocs ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </Button>

          {/* Start Auditing Button (Primary Blue) */}
          <Button
            onClick={() => navigate("/audit/create")}
            className="h-12 px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-blue-500/25 active:scale-95 transition-all shrink-0 cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4 mr-2" />
            Start Auditing
          </Button>
        </div>
      </div>

      {/* 2. CONFIRMATION & SEARCHABLE WAREHOUSE SELECTION MODAL POPUP */}
      <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <DialogContent className="sm:max-w-[480px] p-6 rounded-[32px] bg-white border border-slate-100">
          <DialogHeader className="mb-2">
            <DialogTitle className="text-xl font-black text-slate-800 flex items-center gap-3">
              <div className="p-2.5 bg-blue-50 rounded-2xl border border-blue-200">
                <ClipboardCheck className="w-6 h-6 text-blue-600" />
              </div>
              Start Warehouse Audit
            </DialogTitle>
            <DialogDescription className="text-xs font-bold text-slate-800 uppercase tracking-widest mt-1">
              Select warehouse to initiate inventory counting
            </DialogDescription>
          </DialogHeader>

          <div className="py-2 flex flex-col gap-3">
            {/* Entity Type Toggle: Warehouse vs Branch */}
            <div className="flex rounded-xl bg-slate-100 p-1 border border-slate-200">
              <button
                type="button"
                onClick={() => setAuditEntityType("WAREHOUSE")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  auditEntityType === "WAREHOUSE"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                WAREHOUSE
              </button>
              <button
                type="button"
                onClick={() => setAuditEntityType("BRANCH")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  auditEntityType === "BRANCH"
                    ? "bg-white text-purple-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                BRANCH (STORE)
              </button>
            </div>

            {/* Category Selection */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                <span>Item Category / Group (SAP OITB):</span>
                <span className="text-[10px] text-blue-600 font-bold lowercase">
                  {categories.length} active groups
                </span>
              </label>
              <Select
                value={selectedCategory}
                onValueChange={setSelectedCategory}
              >
                <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold text-slate-800">
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent className="max-h-64 rounded-xl bg-white border border-slate-200 shadow-xl">
                  {loadingCategories ? (
                    <div className="p-3 text-xs font-semibold text-slate-400 text-center">
                      Loading categories from SAP OITB...
                    </div>
                  ) : categories.length === 0 ? (
                    <div className="p-3 text-xs font-semibold text-rose-500 text-center">
                      No categories found in SAP OITB
                    </div>
                  ) : (
                    <>
                      <SelectItem
                        value="ALL"
                        className="font-extrabold text-blue-600"
                      >
                        ⚡ ALL {categories.length} ACTIVE CATEGORIES (BULK
                        GENERATE)
                      </SelectItem>
                      {categories.map((cat) => (
                        <SelectItem
                          key={cat.code}
                          value={String(cat.code)}
                          className="font-semibold text-slate-700"
                        >
                          [{cat.code}] {cat.name}
                        </SelectItem>
                      ))}
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Search Input for Warehouse */}
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                value={popupSearch}
                onChange={(e) => setPopupSearch(e.target.value)}
                placeholder="Search location by name..."
                className="h-11 w-full pl-10 pr-3 rounded-xl bg-slate-50 border-slate-200 text-sm font-semibold text-slate-700 shadow-inner shadow-slate-100 focus-visible:ring-blue-500"
              />
            </div>

            {/* Warehouse Dropdown / List */}
            <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 p-1 bg-slate-50/50 flex flex-col gap-1 scrollbar-thin">
              {filteredPopupWarehouses.length === 0 ? (
                <div className="p-4 text-center text-xs font-bold text-slate-400">
                  No warehouses found
                </div>
              ) : (
                filteredPopupWarehouses.map((wh) => {
                  const code = wh.warehouse_node || "";
                  const isSelected = selectedAuditWhs === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setSelectedAuditWhs(code)}
                      className={`w-full px-3.5 py-2.5 rounded-lg text-left text-sm font-bold flex items-center justify-between transition-all cursor-pointer ${
                        isSelected
                          ? "bg-blue-600 text-white shadow-sm"
                          : "text-slate-700 hover:bg-blue-50 hover:text-blue-600"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <WarehouseIcon
                          className={`w-4 h-4 ${isSelected ? "text-white" : "text-slate-400"}`}
                        />
                        <span>{wh.warehouse_name}</span>
                      </div>
                      {isSelected && (
                        <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {selectedAuditWhs && (
              <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-xl text-xs font-semibold text-blue-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  Selected:{" "}
                  <strong>{getWarehouseName(selectedAuditWhs)}</strong>
                </span>
              </div>
            )}
          </div>

          <DialogFooter className="mt-3 flex gap-3">
            <Button
              variant="outline"
              onClick={() => setIsConfirmOpen(false)}
              className="flex-1 h-12 rounded-xl font-black text-slate-600 uppercase tracking-wider text-xs border-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmStartAudit}
              disabled={!selectedAuditWhs}
              className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 font-black text-white uppercase tracking-wider text-xs shadow-lg shadow-blue-500/25 cursor-pointer disabled:opacity-50"
            >
              Yes, Start Audit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Close Audit Confirmation Modal */}
      <Dialog
        open={!!docToClose}
        onOpenChange={(open) => !open && setDocToClose(null)}
      >
        <DialogContent className="sm:max-w-[540px] p-8 rounded-[32px] bg-white border border-slate-100 shadow-2xl">
          <DialogHeader className="mb-3">
            <DialogTitle className="text-xl font-black text-slate-800 flex items-center gap-3">
              <div className="p-3 bg-rose-50 rounded-2xl border border-rose-200">
                <CheckCircle2 className="w-6 h-6 text-rose-600" />
              </div>
              Close Audit Session
            </DialogTitle>
            <DialogDescription className="text-md font-semibold text-center text-slate-600 mt-2 leading-relaxed">
              Are you sure you want to close audit document{" "}
              <strong className="text-slate-900 font-mono text-base">
                {docToClose?.docNum}
              </strong>{" "}
              for{" "}
              <strong className="text-slate-900">{docToClose?.whsName}</strong>?
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-6 flex gap-4">
            <Button
              variant="outline"
              onClick={() => setDocToClose(null)}
              className="flex-1 h-12 rounded-xl font-black text-slate-600 uppercase tracking-wider text-xs border-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmCloseAudit}
              className="flex-1 h-12 rounded-xl bg-rose-600 hover:bg-rose-700 font-black text-white uppercase tracking-wider text-xs shadow-md shadow-rose-500/25 cursor-pointer"
            >
              Yes, Close Audit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 3. STATUS FILTER TAB SWITCH BAR */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-1">
        <div className="inline-flex p-1 bg-slate-200/80 border border-slate-200 rounded-2xl shadow-inner gap-1 flex-wrap sm:flex-nowrap">
          {[
            { key: "ALL", label: "All Documents", count: statusCounts.all },
            {
              key: "Not Started",
              label: "Not Started",
              count: statusCounts.notStarted,
            },
            { key: "Ongoing", label: "Ongoing", count: statusCounts.ongoing },
            {
              key: "Completed",
              label: "Completed",
              count: statusCounts.completed,
            },
          ].map((tab) => {
            const isSelected = statusTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStatusTab(tab.key as any);
                  setPage(1);
                }}
                className={`py-2 px-4 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                  isSelected
                    ? "bg-blue-600 text-white shadow-md shadow-blue-500/30 scale-[1.02]"
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                    isSelected
                      ? "bg-white/20 text-white"
                      : "bg-slate-300 text-slate-700"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="text-xs font-bold text-slate-500 px-2">
          Showing{" "}
          <strong className="text-slate-900">
            {filteredAndSortedDocuments.length}
          </strong>{" "}
          {statusTab === "ALL" ? "total" : statusTab.toLowerCase()} documents
        </div>
      </div>

      {/* 4. AUDIT DOCUMENTS TABLE (Descending Order - Newest on Top) */}
      <Card className="border border-slate-200 shadow-xl shadow-slate-400 rounded-2xl overflow-hidden bg-white">
        <CardContent className="p-0">
          <div className="overflow-x-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-slate-200 min-h-[460px]">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-100/80 border-b border-slate-200">
                  <th className="px-6 py-4 text-center text-xs font-black text-slate-600 uppercase tracking-wider whitespace-nowrap w-16">
                    Sl No
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-black text-slate-600 uppercase tracking-wider whitespace-nowrap">
                    Doc Num
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-black text-slate-600 uppercase tracking-wider whitespace-nowrap">
                    Item Group
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-black text-slate-600 uppercase tracking-wider whitespace-nowrap">
                    Warehouse
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-black text-slate-600 uppercase tracking-wider whitespace-nowrap">
                    Started Date & Time
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-black text-slate-600 uppercase tracking-wider whitespace-nowrap">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-black text-slate-600 uppercase tracking-wider whitespace-nowrap">
                    Created By
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-black text-slate-600 uppercase tracking-wider whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {filteredAndSortedDocuments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-24 text-center">
                      <div className="flex flex-col items-center justify-center gap-3 opacity-40">
                        <Layers className="h-16 w-16 text-slate-400" />
                        <p className="text-base font-black text-slate-500 uppercase tracking-wider">
                          No Audit Documents Found
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedData.map((doc, idx) => {
                    const isNewest = idx === 0 && page === 1;
                    const isNotStarted = doc.status === "Not Started";
                    const isOngoing =
                      doc.status === "Ongoing" || doc.status === "In Progress";
                    const isCompleted = doc.status === "Completed";
                    const hasAuditedBins =
                      (doc.closedBinsCount && doc.closedBinsCount > 0) ||
                      (doc.totalUnitsCounted && doc.totalUnitsCounted > 0);
                    const canClose = isOngoing || hasAuditedBins;
                    return (
                      <tr
                        key={doc.id}
                        className={`hover:bg-blue-50/40 transition-colors ${
                          isNewest ? "bg-blue-50/20" : ""
                        }`}
                      >
                        <td className="px-6 py-4 text-center font-bold text-xs text-slate-800">
                          {(page - 1) * pageSize + idx + 1}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="font-mono font-bold text-sm text-blue-700">
                            {doc.docNum}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {doc.itmsGrpNam ? (
                            <span className="inline-flex items-center text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200">
                              {doc.itmsGrpNam}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400 font-semibold italic">
                              All Groups
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-slate-800">
                              {doc.whsName
                                ? `${doc.whsName} - ${doc.whsCode}`
                                : doc.whsCode}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 font-semibold text-xs text-slate-700 whitespace-nowrap">
                          {new Date(doc.createdAt).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-center whitespace-nowrap">
                          <Badge
                            variant="outline"
                            className={`font-bold text-xs px-2.5 py-1 transition-colors cursor-default ${
                              isNotStarted
                                ? "bg-sky-50 text-sky-700 border-sky-200"
                                : isOngoing
                                  ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 hover:text-amber-800"
                                  : doc.status === "Completed"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 hover:text-emerald-800"
                                    : "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 hover:text-blue-800"
                            }`}
                          >
                            {isNotStarted
                              ? "Not Started"
                              : isOngoing
                                ? "Ongoing"
                                : doc.status}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-xs font-bold text-slate-700">
                          {doc.createdBy.toUpperCase()}
                        </td>
                        <td className="px-6 py-4 text-center whitespace-nowrap">
                          {isCompleted ? (
                            <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg">
                              Closed
                            </span>
                          ) : canClose ? (
                            <Button
                              size="sm"
                              className="h-8 px-3.5 rounded-xl bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold text-xs gap-1.5 transition-all active:scale-95 cursor-pointer shadow-md shadow-red-500/20"
                              onClick={() => setDocToClose(doc)}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                              <span>Close</span>
                            </Button>
                          ) : (
                            <span className="text-xs font-semibold text-slate-300 select-none">
                              -
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* 5. FOOTER & PAGINATION */}
          <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-bold text-slate-600">
            {/* Left: Range and Rows per Page */}
            <div className="flex flex-wrap items-center gap-4">
              <div>
                Showing{" "}
                <span className="text-slate-900 font-extrabold">
                  {filteredAndSortedDocuments.length === 0
                    ? 0
                    : (page - 1) * pageSize + 1}
                </span>{" "}
                to{" "}
                <span className="text-slate-900 font-extrabold">
                  {Math.min(page * pageSize, filteredAndSortedDocuments.length)}
                </span>{" "}
                of{" "}
                <span className="text-slate-900 font-extrabold">
                  {filteredAndSortedDocuments.length}
                </span>{" "}
                Documents
              </div>

              {/* Rows Per Page Selector */}
              <div className="flex items-center gap-2 border-l border-slate-300 pl-4">
                <span className="text-slate-500 font-semibold text-[11px]">
                  Rows per page:
                </span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="h-8 px-2 rounded-lg bg-white border border-slate-200 text-xs font-black text-slate-800 shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            {/* Right: Navigation Buttons */}
            <div className="flex items-center gap-1.5">
              {/* First Page */}
              <Button
                variant="outline"
                size="sm"
                className="h-9 w-9 p-0 rounded-xl border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-blue-600 disabled:opacity-40 transition-all font-bold active:scale-95 shadow-sm"
                disabled={page === 1}
                onClick={() => setPage(1)}
                title="First Page"
              >
                <ChevronsLeft className="h-4 w-4" />
              </Button>

              {/* Previous Page */}
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3 rounded-xl border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-blue-600 disabled:opacity-40 transition-all font-bold gap-1 active:scale-95 shadow-sm"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Prev</span>
              </Button>

              {/* Numbered Page Buttons with Windowing */}
              <div className="flex items-center gap-1">
                {paginationItems.map((item, idx) => {
                  if (item === "...") {
                    return (
                      <span
                        key={`ellipsis-${idx}`}
                        className="h-9 w-6 text-slate-400 font-black flex items-center justify-center select-none text-xs"
                      >
                        ...
                      </span>
                    );
                  }
                  const pageNum = item as number;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setPage(pageNum)}
                      className={`h-9 w-9 rounded-xl font-black text-xs transition-all flex items-center justify-center cursor-pointer ${
                        page === pageNum
                          ? "bg-blue-600 text-white shadow-md shadow-blue-200 scale-105"
                          : "bg-white text-slate-700 hover:bg-slate-100 hover:text-blue-600 border border-slate-200"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              {/* Next Page */}
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3 rounded-xl border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-blue-600 disabled:opacity-40 transition-all font-bold gap-1 active:scale-95 shadow-sm"
                disabled={page === totalPages || totalPages === 0}
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-4 w-4" />
              </Button>

              {/* Last Page */}
              <Button
                variant="outline"
                size="sm"
                className="h-9 w-9 p-0 rounded-xl border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-blue-600 disabled:opacity-40 transition-all font-bold active:scale-95 shadow-sm"
                disabled={page === totalPages || totalPages === 0}
                onClick={() => setPage(totalPages)}
                title="Last Page"
              >
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AuditingPage;
