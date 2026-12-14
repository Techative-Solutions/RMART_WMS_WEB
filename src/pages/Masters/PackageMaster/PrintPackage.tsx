import { handleFetchAllWarehouses } from "@/app/manager/warehouseManager";
import { useAppDispatch, useAppSelector } from "@/app/store";
import { API_ENDPOINTS } from "@/core/config/endpoints";
import api from "@/lib/api";
import { Button, Card, CardContent, Label } from "@/components/ui";
import axios from "axios";
import * as htmlToImage from "html-to-image";
import { jsPDF } from "jspdf";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  FileDown,
  Loader2,
  Package,
  Printer,
  Search,
  Warehouse,
  X,
} from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Barcode from "react-barcode";
import { useNavigate } from "react-router-dom";
import { useReactToPrint } from "react-to-print";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────
interface PackagingItem {
  id: number;
  barcode: string;
  whscode: string;
  createdAt: string;
}

const getBatchKey = (dateString: string) => {
  if (!dateString) return "Unknown Time";
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return "Unknown Time";

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

// ─── Local Searchable Dropdown Component ────────────────────────────────────
interface SearchableDropdownProps {
  options: { value: string; label: string; code?: string }[];
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const SearchableDropdown = ({
  options,
  placeholder,
  value,
  onChange,
  disabled = false,
}: SearchableDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find((opt) => opt.value === value);

  const filteredOptions = options.filter(
    (opt) =>
      opt.label.toLowerCase().includes(search.toLowerCase()) ||
      (opt.code && opt.code.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <div className="relative w-full" ref={containerRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setIsOpen(!isOpen);
          setSearch("");
        }}
        className="h-11 w-full px-4 rounded-xl border-2 border-slate-500 focus:ring-4 focus:ring-blue-50 transition-all bg-white text-sm font-bold flex items-center justify-between cursor-pointer disabled:opacity-50 text-slate-900 text-left outline-none hover:border-blue-300"
      >
        <span
          className={
            selectedOption
              ? "text-slate-900 text-ellipsis overflow-hidden whitespace-nowrap"
              : "text-slate-400"
          }
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="p-2 border-b border-slate-100 flex items-center gap-2 bg-slate-50">
            <Search className="h-4 w-4 text-slate-400 shrink-0 ml-1" />
            <input
              type="text"
              autoFocus
              placeholder="Search warehouse..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold outline-none py-1.5 text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <div className="max-h-48 overflow-y-auto py-1 scrollbar-thin">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={`w-full px-4 py-2.5 text-sm font-bold text-left flex items-center justify-between transition-colors ${isSelected
                      ? "bg-blue-50 text-blue-600"
                      : "hover:bg-slate-50 text-slate-700"
                      }`}
                  >
                    <span className="text-ellipsis overflow-hidden whitespace-nowrap">
                      {opt.label}
                    </span>
                    {isSelected && (
                      <Check className="h-4 w-4 text-blue-600 shrink-0" />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-4 py-3 text-xs text-slate-400 text-center font-semibold">
                No matching warehouses found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Helper to chunk array
const chunkArray = <T,>(arr: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
};

// ─── Print Sheet Component ──────────────────────────────────────────────────
const PrintSheet = React.forwardRef<
  HTMLDivElement,
  { packages: PackagingItem[]; warehouses: any[] }
>(({ packages, warehouses }, ref) => {
  const pages = chunkArray(packages, 10);

  return (
    <div
      ref={ref}
      style={{
        backgroundColor: "#fff",
        boxSizing: "border-box",
        width: "210mm",
      }}
    >
      <style>{`
        @media print {
          @page {
            margin: 0;
            size: A4 portrait;
          }
          body {
            margin: 0;
          }
        }
      `}</style>

      {pages.map((pagePackages, pageIdx) => (
        <div
          key={pageIdx}
          className="barcode-print-page"
          style={{
            width: "210mm",
            height: "297mm",
            padding: "12mm 10mm 10mm 10mm",
            boxSizing: "border-box",
            display: "grid",
            gridTemplateColumns: "repeat(2, 92mm)",
            gridTemplateRows: "repeat(5, 50mm)",
            columnGap: "6mm",
            rowGap: "6mm",
            justifyContent: "center",
            alignContent: "start",
            pageBreakAfter: pageIdx < pages.length - 1 ? "always" : "auto",
            breakAfter: pageIdx < pages.length - 1 ? "page" : "auto",
          }}
        >
          {pagePackages.map((pkg, idx) => {
            const wh = warehouses.find(
              (w: any) =>
                (w.warehouse_code || w.warehouse_Code)?.trim().toLowerCase() ===
                pkg.whscode?.trim().toLowerCase(),
            );
            const displayName = wh
              ? wh.warehouse_name || wh.warehouse_Name || wh.warehouse_came
              : pkg.whscode;

            return (
              <div
                key={`${pkg.id}-${idx}`}
                className="barcode-label-card"
                style={{
                  border: "1.5px solid #222",
                  borderRadius: 8,
                  padding: "4mm 3mm",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "#fff",
                  width: "92mm",
                  height: "50mm",
                  boxSizing: "border-box",
                }}
              >
                <p
                  style={{
                    fontSize: "14px",
                    color: "#111",
                    margin: "0 0 3mm 0",
                    textAlign: "center",
                    fontWeight: "900",
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                    wordBreak: "break-all",
                    fontFamily: "sans-serif",
                  }}
                >
                  {displayName}
                </p>

                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "center",
                    overflow: "hidden",
                  }}
                >
                  <Barcode
                    value={pkg.barcode || `ID-${pkg.id}`}
                    width={1.8}
                    height={60}
                    fontSize={0}
                    displayValue={false}
                    background="#ffffff"
                    lineColor="#000000"
                    margin={0}
                  />
                </div>

                <p
                  style={{
                    fontSize: "12px",
                    color: "#222",
                    margin: "2.5mm 0 0 0",
                    textAlign: "center",
                    fontFamily: "monospace",
                    letterSpacing: 0.5,
                    wordBreak: "break-all",
                    fontWeight: "bold",
                  }}
                >
                  {pkg.barcode}
                </p>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
});

export const PrintPackage = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: warehouses } = useAppSelector((state) => state.warehouse);

  const [allPackages, setAllPackages] = useState<PackagingItem[]>([]);
  const [loadingPackages, setLoadingPackages] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState("");

  const printRef = useRef<HTMLDivElement>(null);
  const [isSavingPDF, setIsSavingPDF] = useState(false);

  const handleSavePDF = async () => {
    const pages = document.querySelectorAll(".barcode-print-page");
    if (!pages || pages.length === 0) {
      toast.error("No pages found to export");
      return;
    }
    setIsSavingPDF(true);
    try {
      const pdf = new jsPDF("p", "mm", "a4");

      for (let i = 0; i < pages.length; i++) {
        const pageEl = pages[i] as HTMLElement;
        const dataUrl = await htmlToImage.toPng(pageEl, {
          pixelRatio: 2.5,
          backgroundColor: "#ffffff",
        });

        if (i > 0) {
          pdf.addPage();
        }

        pdf.addImage(dataUrl, "PNG", 0, 0, 210, 297);
      }

      pdf.save(`Barcodes_${selectedBatchId.replace("|", "_") || "export"}.pdf`);
      toast.success("✅ PDF downloaded successfully!");
    } catch (error) {
      console.error("PDF generation failed:", error);
      toast.error("Failed to generate PDF");
    } finally {
      setIsSavingPDF(false);
    }
  };

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Labels_${selectedBatchId.replace("|", "_")}`,
    onAfterPrint: () => {
      toast.success(
        `✅ ${packagesForWarehouse.length} label(s) sent to printer`,
      );
      navigate("/masters/packages");
    },
  });

  useEffect(() => {
    fetchPackages();
    if (warehouses.length === 0) {
      dispatch(handleFetchAllWarehouses({ is_paginate: false }));
    }
  }, [dispatch, warehouses.length]);

  const fetchPackages = async () => {
    setLoadingPackages(true);
    try {
      let res: any;
      try {
        res = await api.get(
          API_ENDPOINTS.MASTERS.PACKAGING.ALL,
          { params: { is_paginate: false, page: 1, size: 10000 } },
        );
      } catch (e) {
        res = await axios.get(
          "https://greatpurpletree86.conveyor.cloud/api/v1/packaging/get_all_packagings",
          { params: { is_paginate: false, page: 1, size: 10000 } },
        );
      }
      const raw: any[] = res.data?.data?.items || res.data?.data || [];
      setAllPackages(
        raw.map((p) => ({
          id: p.id,
          barcode: p.barcode,
          whscode: p.whscode || p.warehouse_code || "",
          createdAt: p.created_At || p.createdAt || new Date().toISOString(),
        })),
      );
    } catch {
      toast.error("Failed to load packaging list.");
    } finally {
      setLoadingPackages(false);
    }
  };

  const warehouseDropdownOptions = useMemo(() => {
    const list: {
      value: string;
      label: string;
      code: string;
      order: number;
    }[] = [];

    const seenCodes = new Set<string>();

    // 1. Add all warehouses from Warehouse Master (synced from SAP live DB)
    (warehouses || []).filter((w: any) => !w.is_deleted).forEach((wh: any) => {
      const code = (wh.warehouse_code || wh.warehouse_Code || wh.whscode || "").trim();
      if (!code) return;
      seenCodes.add(code.toLowerCase());
      const name = wh.warehouse_name || wh.warehouse_Name || wh.whsname || "Warehouse";
      const totalCount = allPackages.filter(
        (p) => p.whscode?.trim().toLowerCase() === code.toLowerCase(),
      ).length;

      list.push({
        value: code,
        label: totalCount > 0 ? `🏢 ${code} - ${name} (${totalCount} labels)` : `🏢 ${code} - ${name}`,
        code: code,
        order: 1,
      });
    });

    // 2. Also add specific date/time batches for existing packages
    const groups: Record<
      string,
      {
        code: string;
        time: string;
        count: number;
        name: string;
      }
    > = {};

    allPackages.forEach((p) => {
      if (!p.whscode) return;
      const code = p.whscode.trim();
      const timeStr = getBatchKey(p.createdAt);
      const key = `${code}|${timeStr}`;

      if (!groups[key]) {
        const wh = warehouses.find(
          (w: any) =>
            (w.warehouse_code || w.warehouse_Code)?.trim().toLowerCase() ===
            code.toLowerCase(),
        );
        const whName = wh
          ? wh.warehouse_name || "Warehouse"
          : "Warehouse";

        groups[key] = {
          code,
          time: timeStr,
          count: 0,
          name: whName,
        };
      }
      groups[key].count++;
    });

    Object.entries(groups).forEach(([key, data]) => {
      list.push({
        value: key,
        label: `📦 ${data.code} - ${data.name} [Batch: ${data.time}] (${data.count} items)`,
        code: data.code,
        order: 2,
      });
    });

    return list.sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return a.code.localeCompare(b.code);
    });
  }, [allPackages, warehouses]);

  const packagesForWarehouse = useMemo(() => {
    if (!selectedBatchId) return [];
    if (selectedBatchId.includes("|")) {
      const [code, timeStr] = selectedBatchId.split("|");
      return allPackages.filter(
        (p) =>
          p.whscode?.trim().toLowerCase() === code.trim().toLowerCase() &&
          getBatchKey(p.createdAt) === timeStr,
      );
    } else {
      // Selected by warehouse code directly -> show all packages for this warehouse
      return allPackages.filter(
        (p) =>
          p.whscode?.trim().toLowerCase() === selectedBatchId.trim().toLowerCase(),
      );
    }
  }, [allPackages, selectedBatchId]);

  return (
    <div className="flex items-center justify-center min-h-[85vh] p-2 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <Card className="w-full max-w-3xl border border-slate-200 shadow-xl rounded-3xl bg-white overflow-hidden">
        <CardContent className="p-10 space-y-8">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
            <button
              onClick={() => navigate("/masters/packages")}
              disabled={loadingPackages}
              className="w-11 h-11 rounded-xl bg-slate-50 hover:bg-slate-100 flex items-center justify-center border border-slate-200 transition-colors cursor-pointer group disabled:opacity-50 shrink-0"
              title="Back to Packages"
            >
              <ArrowLeft className="h-5 w-5 text-slate-600 group-hover:-translate-x-0.5 transition-transform" />
            </button>
            <div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">
                Print Labels
              </h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                Single column thermal roll format
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {loadingPackages ? (
              <div className="py-12 flex flex-col items-center gap-3">
                <Loader2 className="h-10 w-10 text-blue-600 animate-spin" />
                <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  Loading packages...
                </p>
              </div>
            ) : (
              <>
                {/* Searchable Warehouse Dropdown */}
                <div className="space-y-2">
                  <Label className="text-xs  font-semibold text-slate-600 flex items-center gap-1.5 pl-0.5">
                    <Warehouse className="w-3.5 h-3.5 text-blue-500" />
                    Select Batch to Print
                  </Label>
                  <SearchableDropdown
                    options={warehouseDropdownOptions}
                    placeholder="Search by warehouse or time..."
                    value={selectedBatchId}
                    onChange={(val) => setSelectedBatchId(val)}
                  />
                </div>

                {/* Summary */}
                {selectedBatchId && packagesForWarehouse.length > 0 && (
                  <div className="flex items-center gap-3 px-5 py-4 rounded-2xl bg-emerald-50 border border-emerald-100">
                    <Package className="w-5 h-5 text-emerald-600 shrink-0 animate-bounce-slow" />
                    <div>
                      <p className="text-sm font-black text-emerald-900">
                        {packagesForWarehouse.length} label(s) ready to print
                      </p>
                      <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest mt-0.5">
                        Batch: {selectedBatchId.replace("|", " at ")}
                      </p>
                    </div>
                  </div>
                )}

                {/* Tip */}
                <p className="text-[10px] text-slate-400 font-bold text-center leading-relaxed pt-2">
                  💡 Browser print dialog will open — select your{" "}
                  <strong>TSC</strong> printer
                </p>
              </>
            )}

            {/* Action Buttons */}
            <div className="pt-4 flex flex-col gap-3">
              <div className="flex gap-3 w-full">
                <Button
                  className="flex-1 h-12 rounded-xl bg-blue-600 text-white hover:bg-blue-700 font-bold text-sm shadow-md shadow-blue-100 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                  onClick={() => handlePrint()}
                  disabled={
                    !selectedBatchId ||
                    packagesForWarehouse.length === 0 ||
                    loadingPackages ||
                    isSavingPDF
                  }
                >
                  <Printer className="h-4 w-4" />
                  <span>
                    Print{" "}
                    {packagesForWarehouse.length > 0
                      ? `(${packagesForWarehouse.length})`
                      : ""}
                  </span>
                </Button>

                <Button
                  className="flex-1 h-12 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 font-bold text-sm shadow-md shadow-emerald-100 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                  onClick={() => handleSavePDF()}
                  disabled={
                    !selectedBatchId ||
                    packagesForWarehouse.length === 0 ||
                    loadingPackages ||
                    isSavingPDF
                  }
                >
                  {isSavingPDF ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4" />
                  )}
                  <span>
                    {isSavingPDF ? "Saving..." : "Save PDF"}{" "}
                    {packagesForWarehouse.length > 0
                      ? `(${packagesForWarehouse.length})`
                      : ""}
                  </span>
                </Button>
              </div>

              <Button
                variant="outline"
                className="w-full h-12 rounded-xl border border-slate-200 font-bold text-sm text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-all"
                onClick={() => navigate("/masters/packages")}
                disabled={loadingPackages || isSavingPDF}
              >
                <X className="mr-1.5 h-4 w-4" /> Cancel
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Hidden print target — off screen */}
      <div className="fixed -top-[9999px] -left-[9999px] pointer-events-none">
        <PrintSheet
          ref={printRef}
          packages={packagesForWarehouse}
          warehouses={warehouses}
        />
      </div>
    </div>
  );
};
