import { handleFetchAllWarehouses } from "@/app/manager/warehouseManager";
import { useAppDispatch, useAppSelector } from "@/app/store";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";
import { API_ENDPOINTS } from "@/core/config/endpoints";
import api from "@/lib/api";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  Store,
  Warehouse as WarehouseIcon,
  X,
} from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface SapCategory {
  code: number;
  name: string;
}

export const CreateAuditPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const { data: warehouses = [], loading: loadingWarehouses } = useAppSelector(
    (state) => state.warehouse,
  );
  const { userData } = useAppSelector((state) => state.auth);

  const loggedInUser =
    userData?.USERNAME ||
    (userData as any)?.username ||
    userData?.EMAIL ||
    "admin";

  // Form State
  const [entityType, setEntityType] = useState<"WAREHOUSE" | "BRANCH">(
    "WAREHOUSE",
  );
  const [selectedWhsCode, setSelectedWhsCode] = useState<string>("");
  const [locationSearch, setLocationSearch] = useState<string>("");

  // Categories State
  const [categories, setCategories] = useState<SapCategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState<boolean>(true);
  const [categorySearch, setCategorySearch] = useState<string>("");
  const [selectedCategoryCodes, setSelectedCategoryCodes] = useState<number[]>(
    [],
  );

  // Submission State
  const [remarks, setRemarks] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitProgress, setSubmitProgress] = useState<string>("");

  // Fetch warehouses on mount
  useEffect(() => {
    dispatch(handleFetchAllWarehouses({ page: 1, size: 200 }));
  }, [dispatch]);

  // Fetch active categories from SAP OITB
  const loadCategories = async () => {
    setLoadingCategories(true);
    try {
      const res = await api.get(API_ENDPOINTS.AUDIT.CATEGORIES);
      if (res.data?.status && Array.isArray(res.data.data)) {
        const sorted = [...res.data.data].sort(
          (a: SapCategory, b: SapCategory) => a.code - b.code,
        );
        setCategories(sorted);
      } else {
        toast.error(
          res.data?.message || "Failed to load categories from SAP OITB",
        );
      }
    } catch (e: any) {
      toast.error(
        `Error loading SAP categories: ${e?.response?.data?.message || e?.message}`,
      );
    } finally {
      setLoadingCategories(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  // Filtered locations (split by entityType: Warehouse vs Branch)
  const filteredWarehouses = useMemo(() => {
    if (!warehouses || warehouses.length === 0) return [];

    let baseList = warehouses;
    if (entityType === "WAREHOUSE") {
      baseList = warehouses.filter((w: any) => {
        const code = (w.warehouse_node || w.warehouse_code || "").toUpperCase();
        return w.is_warehouse === "Y" || code.startsWith("DC");
      });
    } else if (entityType === "BRANCH") {
      baseList = warehouses.filter((w: any) => {
        const code = (w.warehouse_node || w.warehouse_code || "").toUpperCase();
        const isWh = w.is_warehouse === "Y" || code.startsWith("DC");
        return w.is_branch === "Y" || !isWh;
      });
    }

    if (!locationSearch.trim()) return baseList;
    const q = locationSearch.toLowerCase();
    return baseList.filter(
      (w) =>
        (w.warehouse_name && w.warehouse_name.toLowerCase().includes(q)) ||
        (w.warehouse_node && w.warehouse_node.toLowerCase().includes(q)),
    );
  }, [warehouses, entityType, locationSearch]);

  // Filtered categories
  const filteredCategories = useMemo(() => {
    if (!categorySearch.trim()) return categories;
    const q = categorySearch.toLowerCase();
    return categories.filter(
      (c) => c.name.toLowerCase().includes(q) || String(c.code).includes(q),
    );
  }, [categories, categorySearch]);

  // Selected warehouse object
  const selectedWarehouse = useMemo(() => {
    if (!selectedWhsCode) return null;
    return (
      warehouses.find(
        (w) =>
          w.warehouse_node &&
          w.warehouse_node.toLowerCase() === selectedWhsCode.toLowerCase(),
      ) || null
    );
  }, [warehouses, selectedWhsCode]);

  // Toggle category selection
  const toggleCategory = (code: number) => {
    setSelectedCategoryCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  // Select all visible categories
  const selectAllCategories = () => {
    const allCodes = categories.map((c) => c.code);
    setSelectedCategoryCodes(allCodes);
  };

  // Deselect all categories
  const clearAllCategories = () => {
    setSelectedCategoryCodes([]);
  };

  // Submit Handler: Bulk Generate Audit Documents
  const handleCreateAuditSessions = async () => {
    if (!selectedWhsCode) {
      toast.error("Please select a target location.");
      return;
    }
    if (selectedCategoryCodes.length === 0) {
      toast.error("Please select at least one SAP item category.");
      return;
    }

    const whsName = selectedWarehouse?.warehouse_name || selectedWhsCode;
    setIsSubmitting(true);
    let successCount = 0;
    const total = selectedCategoryCodes.length;

    try {
      for (let i = 0; i < total; i++) {
        const catCode = selectedCategoryCodes[i];
        const catObj = categories.find((c) => c.code === catCode);
        const catName = catObj?.name || "";

        setSubmitProgress(
          `Generating session ${i + 1} of ${total}: [${catCode}] ${catName}...`,
        );

        const payload = {
          action: "START",
          whsCode: selectedWhsCode,
          whsName: whsName,
          entityType: entityType,
          itmsGrpCod: catCode,
          itmsGrpNam: catName,
          userName: loggedInUser,
          remarks: remarks.trim() || undefined,
        };

        const res = await api.post(
          API_ENDPOINTS.AUDIT.DOCUMENT_STATUS,
          payload,
        );
        if (res.data?.status) {
          successCount++;
        }
      }

      toast.success(
        `Successfully generated ${successCount} audit sessions for ${whsName}!`,
      );
      navigate("/audit/auditing");
    } catch (e: any) {
      toast.error(
        `Error generating audit sessions: ${e?.response?.data?.message || e?.message}`,
      );
    } finally {
      setIsSubmitting(false);
      setSubmitProgress("");
    }
  };

  return (
    <div className="p-4 sm:p-2 lg:p-4 space-y-4 max-w-7xl mx-auto">
      {/* 1. Header Card Container */}
      <Card className="border border-slate-200 shadow-xl shadow-slate-300 rounded-2xl bg-white p-5">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate("/audit/auditing")}
              className="w-12 h-12 rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-400  flex items-center justify-center bg-slate-200 hover:bg-slate-50 transition-all cursor-pointer shrink-0"
              title="Back to Audit Sessions"
            >
              <ArrowLeft className="w-5 h-5 text-slate-700" />
            </button>
            <div className="flex items-center gap-3">
              <span className="p-2.5 rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-500/20 shrink-0">
                <ClipboardCheck className="w-6 h-6" />
              </span>
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Create Inventory Audit Session
                </h1>
                <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-0.5">
                  Select target warehouse or branch, then choose one or multiple
                  SAP item categories to generate counting documents.
                </p>
              </div>
            </div>
          </div>

          <Button
            onClick={handleCreateAuditSessions}
            disabled={
              isSubmitting ||
              !selectedWhsCode ||
              selectedCategoryCodes.length === 0
            }
            className="w-full lg:w-auto h-12 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 font-black text-white uppercase tracking-wider text-xs shadow-lg shadow-blue-500/25 cursor-pointer disabled:opacity-50 shrink-0"
          >
            {isSubmitting ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>{submitProgress || "Generating..."}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-white" />
                <span>
                  Generate {selectedCategoryCodes.length || 0} Audit Sessions
                </span>
              </div>
            )}
          </Button>
        </div>
      </Card>

      {/* 2. Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Location Selection (5 Cols) */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="border border-slate-200 shadow-xl shadow-slate-300 rounded-2xl bg-white overflow-hidden">
            <CardHeader className="bg-slate-50/80 border-b border-slate-200 pb-4">
              <CardTitle className="text-base font-black text-slate-900 flex items-center gap-2">
                <WarehouseIcon className="w-4 h-4 text-blue-600" />
                Step 1: Select Target Location
              </CardTitle>
            </CardHeader>

            <CardContent className="p-4 space-y-3">
              {/* Entity Type Toggle */}
              <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl border border-slate-200 gap-1">
                <button
                  type="button"
                  onClick={() => setEntityType("WAREHOUSE")}
                  className={`py-2.5 px-3 rounded-lg text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    entityType === "WAREHOUSE"
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <WarehouseIcon className="w-4 h-4" />
                  <span>WAREHOUSE</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEntityType("BRANCH")}
                  className={`py-2.5 px-3 rounded-lg text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    entityType === "BRANCH"
                      ? "bg-white text-purple-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Store className="w-4 h-4" />
                  <span>BRANCH (STORE)</span>
                </button>
              </div>

              {/* Location Search Input */}
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  value={locationSearch}
                  onChange={(e) => setLocationSearch(e.target.value)}
                  placeholder="Search warehouse by name or code..."
                  className="h-11 pl-10 pr-3 rounded-xl bg-slate-50 border-slate-200 text-sm font-semibold text-slate-800 focus-visible:ring-blue-500"
                />
              </div>

              {/* Location List */}
              <div className="max-h-[395px] overflow-y-auto space-y-1.5 p-1 rounded-xl border border-slate-200 bg-slate-50/50 scrollbar-thin">
                {filteredWarehouses.length === 0 ? (
                  <div className="p-6 text-center text-xs font-bold text-slate-400">
                    No locations match your search.
                  </div>
                ) : (
                  filteredWarehouses.map((wh) => {
                    const code = wh.warehouse_node || "";
                    const isSelected = selectedWhsCode === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setSelectedWhsCode(code)}
                        className={`w-full p-3 rounded-xl text-left transition-all flex items-center justify-between cursor-pointer border ${
                          isSelected
                            ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20"
                            : "bg-white text-slate-800 border-slate-200/80 hover:bg-blue-50 hover:border-blue-300"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`p-2 rounded-lg shrink-0 ${
                              isSelected
                                ? "bg-white/20 text-white"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {entityType === "WAREHOUSE" ? (
                              <WarehouseIcon className="w-4 h-4" />
                            ) : (
                              <Store className="w-4 h-4" />
                            )}
                          </div>
                          <div className="truncate">
                            <p className="text-sm font-black truncate">
                              {wh.warehouse_name}
                            </p>
                            <p
                              className={`text-xs font-mono font-bold ${
                                isSelected ? "text-blue-100" : "text-slate-400"
                              }`}
                            >
                              Code: {code}
                            </p>
                          </div>
                        </div>

                        {isSelected && (
                          <CheckCircle2 className="w-5 h-5 text-white shrink-0 ml-2" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Multi-Category Selection (7 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          <Card className="border border-slate-200 shadow-xl shadow-slate-300 rounded-2xl bg-white overflow-hidden">
            <CardHeader className="bg-slate-50/80 border-b border-slate-200 pb-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-black text-slate-900 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-indigo-600" />
                    Step 2: Multi-Select Item Groups (SAP OITB)
                  </CardTitle>
                </div>

                <Badge
                  variant="outline"
                  className="bg-indigo-50 border-indigo-200 text-indigo-700 font-black text-xs px-2.5 py-1"
                >
                  {selectedCategoryCodes.length} / {categories.length} Selected
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="p-5 space-y-4">
              {/* Category Search & Quick Actions Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    value={categorySearch}
                    onChange={(e) => setCategorySearch(e.target.value)}
                    placeholder="Filter categories (e.g., Books, Food, Agarbathy)..."
                    className="h-10 pl-10 pr-3 rounded-xl bg-slate-50 border-slate-200 text-xs font-semibold text-slate-800 focus-visible:ring-indigo-500"
                  />
                  {categorySearch.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCategorySearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={selectAllCategories}
                    className="h-10 text-xs font-bold border-indigo-200 text-indigo-700 hover:bg-indigo-50 rounded-xl cursor-pointer"
                  >
                    Select All
                  </Button>
                  {selectedCategoryCodes.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={clearAllCategories}
                      className="h-10 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer"
                    >
                      Clear
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={loadCategories}
                    disabled={loadingCategories}
                    className="h-10 w-10 border-slate-200 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                    title="Reload from SAP OITB"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${loadingCategories ? "animate-spin text-blue-600" : ""}`}
                    />
                  </Button>
                </div>
              </div>

              {/* Selected Categories Chip / Tag Cloud */}
              {selectedCategoryCodes.length > 0 && (
                <div className="p-3 bg-indigo-50/60 border border-indigo-100 rounded-xl space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-black text-indigo-900 uppercase tracking-wider">
                    <span>
                      Selected Categories ({selectedCategoryCodes.length}):
                    </span>
                    <button
                      type="button"
                      onClick={clearAllCategories}
                      className="text-rose-600 hover:underline cursor-pointer lowercase"
                    >
                      clear all
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto scrollbar-thin">
                    {selectedCategoryCodes.map((code) => {
                      const cat = categories.find((c) => c.code === code);
                      return (
                        <span
                          key={code}
                          className="inline-flex items-center gap-1.5 bg-white text-indigo-900 text-xs font-bold px-2.5 py-1 rounded-lg border border-indigo-200 shadow-xs"
                        >
                          <span className="font-mono text-[10px] text-indigo-500 font-extrabold">
                            [{code}]
                          </span>
                          <span>{cat?.name || `Cat ${code}`}</span>
                          <button
                            type="button"
                            onClick={() => toggleCategory(code)}
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Category Grid with Checkboxes */}
              {loadingCategories ? (
                <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400">
                  <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                  <p className="text-xs font-bold">
                    Querying categories from SAP OITB table...
                  </p>
                </div>
              ) : filteredCategories.length === 0 ? (
                <div className="py-12 text-center text-xs font-bold text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  No categories match "{categorySearch}".
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 max-h-[440px] overflow-y-auto p-1 scrollbar-thin">
                  {filteredCategories.map((cat) => {
                    const isChecked = selectedCategoryCodes.includes(cat.code);
                    return (
                      <div
                        key={cat.code}
                        onClick={() => toggleCategory(cat.code)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center gap-3 select-none ${
                          isChecked
                            ? "bg-indigo-50/70 border-indigo-300 text-indigo-950 shadow-xs"
                            : "bg-white border-slate-200/80 hover:bg-slate-50 hover:border-slate-300 text-slate-700"
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-all ${
                            isChecked
                              ? "bg-indigo-600 border-indigo-600 text-white"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {isChecked && (
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold truncate">
                            {cat.name} - {cat.code}
                          </p>
                          {/* <span className="font-mono text-[10px] text-slate-400 font-extrabold">
                            Code: 
                          </span> */}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* <Card className="border border-slate-200 shadow-xl shadow-slate-200/70 rounded-2xl bg-white overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2 flex-1">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Session Generation Overview
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <div className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700">
                  Target:{" "}
                  <strong className="text-slate-900">
                    {selectedWarehouse?.warehouse_name || "None Selected"}
                  </strong>
                </div>

                <div className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700">
                  Type: <strong className="text-slate-900">{entityType}</strong>
                </div>

                <div className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-900">
                  Categories:{" "}
                  <strong className="text-indigo-700">
                    {selectedCategoryCodes.length} selected
                  </strong>
                </div>

                <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
                  Documents to create:{" "}
                  <strong className="text-emerald-700">
                    {selectedCategoryCodes.length} Sequential Documents
                  </strong>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
              <Button
                variant="outline"
                onClick={() => navigate("/audit/auditing")}
                disabled={isSubmitting}
                className="w-full sm:w-auto h-12 px-6 rounded-xl border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </Button>

              <Button
                onClick={handleCreateAuditSessions}
                disabled={
                  isSubmitting ||
                  !selectedWhsCode ||
                  selectedCategoryCodes.length === 0
                }
                className="w-full sm:w-auto h-12 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 font-black text-white uppercase tracking-wider text-xs shadow-lg shadow-blue-500/25 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>{submitProgress || "Generating..."}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <ClipboardCheck className="w-4 h-4 text-white" />
                    <span>
                      Generate {selectedCategoryCodes.length || 0} Audit
                      Sessions
                    </span>
                  </div>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card> */}
    </div>
  );
};

export default CreateAuditPage;
