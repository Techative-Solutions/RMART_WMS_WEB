
import { handleFetchAllWarehouses } from "@/app/manager/warehouseManager";
import { useAppDispatch, useAppSelector } from "@/app/store";
import { API_ENDPOINTS } from "@/core/config/endpoints";
import api from "@/lib/api";
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui";
import axios from "axios";
import * as htmlToImage from "html-to-image";
import { jsPDF } from "jspdf";
import {
  Check,
  ChevronDown,
  FileDown,
  Loader2,
  Package,
  Printer,
  Search,
  Warehouse,
} from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Barcode from "react-barcode";
import { useReactToPrint } from "react-to-print";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────
interface PackagingItem {
  id: number;
  barcode: string;
  whscode: string;
}

interface QRPrintPopupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  whscode?: string;
  docEntry?: string;
}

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
        className="h-11 w-full px-4 rounded-xl border border-[#DDB9D7] focus:ring-4 focus:ring-[#F9EDF6] transition-all bg-white text-sm font-bold flex items-center justify-between cursor-pointer disabled:opacity-50 text-black text-left outline-none hover:border-[#A62E9C]"
      >
        <span
          className={
            selectedOption
              ? "text-black text-ellipsis overflow-hidden whitespace-nowrap"
              : "text-slate-400"
          }
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className="h-4 w-4 text-[#A74A8C] shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1.5 w-full bg-white border border-[#DDB9D7] rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="p-2 border-b border-[#F0DDED] flex items-center gap-2 bg-[#FDF6FC]">
            <Search className="h-4 w-4 text-[#A74A8C] shrink-0 ml-1" />
            <input
              type="text"
              autoFocus
              placeholder="Search warehouse..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold outline-none py-1.5 text-black placeholder:text-slate-400"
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
                    className={`w-full px-4 py-2.5 text-sm font-bold text-left flex items-center justify-between transition-colors ${
                      isSelected
                        ? "bg-gradient-to-r from-[#A62E9C] to-[#A74A8C] text-[#D8B667]"
                        : "hover:bg-[#F9EDF6] text-black"
                    }`}
                  >
                    <span className="text-ellipsis overflow-hidden whitespace-nowrap">
                      {opt.label}
                    </span>
                    {isSelected && (
                      <Check className="h-4 w-4 text-[#D8B667] shrink-0" />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-4 py-3 text-xs text-slate-500 text-center font-semibold">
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

// ─── Main Component ───────────────────────────────────────────────────────────
export const QRPrintPopup: React.FC<QRPrintPopupProps> = ({
  open,
  onOpenChange,
  whscode,
  docEntry,
}) => {
  const dispatch = useAppDispatch();
  const { data: warehouses } = useAppSelector((state) => state.warehouse);

  const [allPackages, setAllPackages] = useState<PackagingItem[]>([]);
  const [loadingPackages, setLoadingPackages] = useState(false);
  const [selectedWhscode, setSelectedWhscode] = useState("");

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

      pdf.save(`Barcodes_${selectedWhscode || "export"}.pdf`);
      toast.success("✅ PDF downloaded successfully!");
      onOpenChange(false);
    } catch (error) {
      console.error("PDF generation failed:", error);
      toast.error("Failed to generate PDF");
    } finally {
      setIsSavingPDF(false);
    }
  };

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Labels_${selectedWhscode}`,
    onAfterPrint: () => {
      toast.success(
        `✅ ${packagesForWarehouse.length} label(s) sent to printer`,
      );
      onOpenChange(false);
    },
  });

  useEffect(() => {
    if (!open) return;
    fetchPackages();
    if (warehouses.length === 0) {
      dispatch(handleFetchAllWarehouses({ is_paginate: false }));
    }
  }, [open, warehouses.length, dispatch]);

  useEffect(() => {
    if (!open || allPackages.length === 0) return;
    if (whscode) {
      setSelectedWhscode(whscode);
    } else if (docEntry) {
      const found = allPackages.find((p) => String(p.id) === docEntry);
      setSelectedWhscode(found?.whscode || allPackages[0]?.whscode || "");
    } else {
      setSelectedWhscode(allPackages[0]?.whscode || "");
    }
  }, [allPackages, open]);

  const fetchPackages = async () => {
    setLoadingPackages(true);
    try {
      let res: any;
      try {
        res = await api.get(
          API_ENDPOINTS.MASTERS.PACKAGING.ALL,
          { params: { is_paginate: false, page: 1, size: 2000 } },
        );
      } catch (e) {
        res = await axios.get(
          "https://firstbluepencil26.conveyor.cloud/api/v1/packaging/get_all_packagings",
          { params: { is_paginate: false, page: 1, size: 2000 } },
        );
      }
      const raw: any[] = res.data?.data?.items || res.data?.data || [];
      setAllPackages(
        raw.map((p) => ({
          id: p.id,
          barcode: p.barcode,
          whscode: p.whscode || p.warehouse_code || "",
        })),
      );
    } catch {
      toast.error("Failed to load packaging list.");
    } finally {
      setLoadingPackages(false);
    }
  };

  const packagesForWarehouse = useMemo(
    () =>
      allPackages.filter(
        (p) =>
          p.whscode?.trim().toLowerCase() === selectedWhscode?.trim().toLowerCase(),
      ),
    [allPackages, selectedWhscode],
  );

  // Map distinct warehouses from Warehouse Master for SearchableDropdown
  const warehouseDropdownOptions = useMemo(() => {
    const list: { value: string; label: string; code: string }[] = [];
    const seenCodes = new Set<string>();

    // 1. First add all warehouses from Warehouse Master (synced from SAP)
    (warehouses || []).filter((w: any) => !w.is_deleted).forEach((wh: any) => {
      const code = (wh.warehouse_code || wh.warehouse_Code || wh.whscode || "").trim();
      if (!code) return;
      seenCodes.add(code.toLowerCase());
      const name = wh.warehouse_name || wh.warehouse_Name || wh.whsname || "Warehouse";
      const count = allPackages.filter(
        (p) => p.whscode?.trim().toLowerCase() === code.toLowerCase(),
      ).length;

      list.push({
        value: code,
        label: count > 0 ? `${code} - ${name} (${count} labels)` : `${code} - ${name}`,
        code: code,
      });
    });

    // 2. Also ensure any package warehouse code not in master is visible
    allPackages.forEach((p) => {
      const code = (p.whscode || "").trim();
      if (code && !seenCodes.has(code.toLowerCase())) {
        seenCodes.add(code.toLowerCase());
        const count = allPackages.filter((item) => item.whscode?.trim().toLowerCase() === code.toLowerCase()).length;
        list.push({
          value: code,
          label: `${code} - Warehouse (${count} labels)`,
          code: code,
        });
      }
    });

    return list.sort((a, b) => a.code.localeCompare(b.code));
  }, [warehouses, allPackages]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden border border-[#DDB9D7] shadow-2xl bg-white rounded-[2rem] flex flex-col">
        {/* Header */}
        <DialogHeader className="px-7 py-5 shrink-0 bg-gradient-to-r from-[#A62E9C] to-[#A74A8C] text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-[#A62E9C] to-[#A74A8C] opacity-90" />
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <DialogTitle className="text-lg font-black tracking-tight text-white uppercase">
                Print Labels
              </DialogTitle>
              <p className="text-[#D8B667] text-[10px] mt-0.5 font-bold uppercase tracking-widest opacity-100">
                Single column thermal roll format
              </p>
            </div>
            <Printer className="w-7 h-7 text-[#D8B667] opacity-80" />
          </div>
        </DialogHeader>

        {/* Body */}
        <div className="p-6 space-y-4 bg-white">
          {loadingPackages ? (
            <div className="py-12 flex flex-col items-center gap-3">
              <Loader2 className="h-10 w-10 text-[#A62E9C] animate-spin" />
              <p className="text-[11px] font-black text-black uppercase tracking-widest">
                Loading packages...
              </p>
            </div>
          ) : (
            <>
              {/* Searchable Warehouse Dropdown */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-black uppercase tracking-widest flex items-center gap-1.5 pl-0.5">
                  <Warehouse className="w-3.5 h-3.5 text-[#A62E9C]" />
                  Select Warehouse
                </label>
                <SearchableDropdown
                  options={warehouseDropdownOptions}
                  placeholder="Search and select warehouse..."
                  value={selectedWhscode}
                  onChange={(val) => setSelectedWhscode(val)}
                />
              </div>

              {/* Summary */}
              {selectedWhscode && packagesForWarehouse.length > 0 && (
                <div className="flex items-center gap-3 px-4 py-3.5 rounded-xl bg-gradient-to-r from-[#FDF6FC] to-[#F9EDF6] border-2 border-[#DDB9D7]">
                  <Package className="w-5 h-5 text-[#A62E9C] shrink-0" />
                  <div>
                    <p className="text-sm font-black text-black">
                      {packagesForWarehouse.length} label(s) ready to print
                    </p>
                    <p className="text-[10px] text-[#A74A8C] font-bold uppercase tracking-widest mt-0.5">
                      Warehouse: {selectedWhscode} · Stacked layout
                    </p>
                  </div>
                </div>
              )}

              {/* Tip */}
              <p className="text-[10px] text-black font-bold text-center leading-relaxed pt-1">
                💡 Browser print dialog will open — select your{" "}
                <strong>TSC</strong> printer
              </p>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-5 border-t border-[#DDB9D7] bg-[#FDF6FC] flex flex-col gap-3 shrink-0">
          <div className="flex gap-3 w-full">
            <Button
              className="flex-1 h-12 rounded-xl bg-gradient-to-r from-white to-[#A62E9C] text-[#D8B667] hover:from-[#FDF6FC] hover:to-[#A74A8C] font-black uppercase tracking-widest text-[10px] shadow-lg shadow-[#A74A8C]/20 active:scale-95 disabled:opacity-40 transition-all flex items-center justify-center gap-2"
              disabled={
                !selectedWhscode ||
                packagesForWarehouse.length === 0 ||
                loadingPackages ||
                isSavingPDF
              }
              onClick={() => handlePrint()}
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
              className="flex-1 h-12 rounded-xl bg-gradient-to-r from-white to-[#A74A8C] text-[#D8B667] hover:from-[#FDF6FC] hover:to-[#A62E9C] font-black uppercase tracking-widest text-[10px] shadow-lg shadow-[#A74A8C]/20 active:scale-95 disabled:opacity-40 transition-all flex items-center justify-center gap-2"
              disabled={
                !selectedWhscode ||
                packagesForWarehouse.length === 0 ||
                loadingPackages ||
                isSavingPDF
              }
              onClick={() => handleSavePDF()}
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
            variant="ghost"
            className="w-full h-12 rounded-xl text-black font-black uppercase tracking-widest text-[10px] hover:bg-[#F9EDF6] hover:text-[#A62E9C]"
            onClick={() => onOpenChange(false)}
            disabled={isSavingPDF}
          >
            Cancel
          </Button>
        </div>
      </DialogContent>

      {/* Hidden print target — off screen */}
      <div className="fixed -top-[9999px] -left-[9999px] pointer-events-none">
        <PrintSheet
          ref={printRef}
          packages={packagesForWarehouse}
          warehouses={warehouses}
        />
      </div>
    </Dialog>
  );
};
