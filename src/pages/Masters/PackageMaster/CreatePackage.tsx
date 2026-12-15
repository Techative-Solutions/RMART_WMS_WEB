
import {
  handleCreatePackage,
  handleFetchCustomerOrders,
  handleGenerateBarcodes,
} from "@/app/manager/packageManager";
import { handleFetchAllWarehouses } from "@/app/manager/warehouseManager";
import { useAppDispatch, useAppSelector } from "@/app/store";
import { Button, Card, CardContent, Input, Label } from "@/components/ui";
import axios from "axios";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";
import {
  ArrowLeft,
  Box,
  Check,
  ChevronDown,
  Download,
  Loader2,
  RefreshCw,
  Search,
} from "lucide-react";
import { forwardRef, useEffect, useRef, useState } from "react";
import Barcode from "react-barcode";
import { useNavigate } from "react-router-dom";
import { useReactToPrint } from "react-to-print";
import { toast } from "sonner";
import { PrintSheetComponent } from "./PrintSheetComponent";

const SAP_BASE_URL = "https://firstbluepencil26.conveyor.cloud/api/v1";

// ─── Local Searchable Dropdown Component ────────────────────────────────────
interface SearchableDropdownProps {
  options: { value: string | number; label: string; code?: string }[];
  placeholder: string;
  value: string | number;
  onChange: (value: string | number, code: string) => void;
  disabled?: boolean;
  searchPlaceholder?: string;
}

const SearchableDropdown = ({
  options,
  placeholder,
  value,
  onChange,
  disabled = false,
  searchPlaceholder = "Search...",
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
        className="h-11 w-full px-4 rounded-xl border border-[#DDB9D7] focus:ring-4 focus:ring-[#F9EDF6] transition-all bg-white text-sm font-bold flex items-center justify-between cursor-pointer disabled:opacity-50 !text-black text-left outline-none hover:border-[#A74A8C]"
      >
        <span className="!text-black">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className="h-4 w-4 !text-black shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1.5 w-full bg-white border border-[#DDB9D7] rounded-xl shadow-xl shadow-[#A74A8C]/10 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="p-2 border-b border-[#F0DDED] flex items-center gap-2 bg-[#FDF6FC]">
            <Search className="h-4 w-4 !text-black shrink-0 ml-1" />
            <input
              type="text"
              autoFocus
              placeholder={searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold outline-none py-1.5 !text-black placeholder:!text-black"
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
                      onChange(opt.value, opt.code || "");
                      setIsOpen(false);
                    }}
                    className={`w-full px-4 py-2.5 text-sm font-bold text-left flex items-center justify-between transition-colors !text-black ${
                      isSelected
                        ? "bg-[#F9EDF6] !text-black"
                        : "hover:bg-[#FDF6FC] !text-black"
                    }`}
                  >
                    <span className="!text-black">{opt.label}</span>
                    {isSelected && (
                      <Check className="h-4 w-4 !text-black shrink-0" />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="px-4 py-3 text-xs !text-black text-center font-semibold">
                No matching options found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Printable component for high-quality capture
const PrintableBarcodes = forwardRef<
  HTMLDivElement,
  { codes: string[]; typeName: string; subtitle?: string }
>(({ codes, typeName, subtitle }, ref) => (
  <div ref={ref} className="p-0 bg-white flex flex-col w-[210mm]">
    {codes.map((code, idx) => (
      <div
        key={idx}
        className="label-item border border-[#DDB9D7] p-4 flex flex-col items-center justify-between rounded-lg overflow-hidden bg-white box-border"
        style={{
          width: "92mm",
          height: "50.6mm",
          marginBottom: "10px",
        }}
      >
        <div className="text-center font-black text-[10px] uppercase tracking-wider !text-black pb-1 border-b border-[#F0DDED] w-full mb-1">
          <div>{typeName}</div>
          {subtitle && (
            <div className="text-[9px] !text-black font-bold tracking-normal normal-case mt-0.5">
              {subtitle}
            </div>
          )}
        </div>
        <div className="bg-white p-1 w-full flex flex-col items-center justify-center overflow-hidden">
          <Barcode
            value={code}
            width={1.6}
            height={50}
            fontSize={0}
            displayValue={false}
            background="#ffffff"
            lineColor="#000000"
            margin={0}
          />
        </div>
        <div className="text-center font-black text-xs tracking-widest !text-black uppercase mt-1 w-full">
          {code}
        </div>
      </div>
    ))}
  </div>
));

const RollPrintableBarcodes = forwardRef<
  HTMLDivElement,
  { codes: string[]; typeName: string; subtitle?: string }
>(({ codes, typeName, subtitle }, ref) => (
  <div ref={ref}>
    <style>{`
      @media print {
        @page {
          size: 101.6mm 76.2mm;
          margin: 0;
        }

        html,
        body {
          margin: 0 !important;
          padding: 0 !important;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
          background: #fff;
        }

        .barcode-label {
          width: 101.6mm;
          height: 76.2mm;
          page-break-after: always;
          break-after: page;
          box-sizing: border-box;
        }

        .barcode-label:last-child {
          page-break-after: auto;
          break-after: auto;
        }
      }
    `}</style>

    {codes.map((code, idx) => (
      <div
        key={idx}
        className="barcode-label"
        style={{
          width: "101.6mm",
          height: "76.2mm",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-evenly",
          alignItems: "center",
          background: "#fff",
          boxSizing: "border-box",
          padding: "4mm",
        }}
      >
        {/* Customer / Warehouse Name */}
        <div
          style={{
            width: "100%",
            textAlign: "center",
            fontFamily: "Arial, sans-serif",
            fontWeight: 700,
            fontSize: "6.5mm",
            lineHeight: 1.1,
            textTransform: "uppercase",
            color: "#000000",
          }}
        >
          {typeName}
        </div>

        {subtitle && (
          <div
            style={{
              width: "100%",
              textAlign: "center",
              fontFamily: "monospace",
              fontWeight: 700,
              fontSize: "4mm",
              color: "#000000",
            }}
          >
            {subtitle}
          </div>
        )}

        {/* Barcode */}
        <div
          style={{
            width: "100%",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            overflow: "hidden",
          }}
        >
          <Barcode
            value={code}
            format="CODE128"
            width={1.5}
            height={70}
            margin={0}
            displayValue={false}
            background="#FFFFFF"
            lineColor="#000000"
          />
        </div>

        {/* Barcode Text */}
        <div
          style={{
            width: "100%",
            textAlign: "center",
            fontFamily: "monospace",
            fontWeight: 700,
            fontSize: "5.5mm",
            letterSpacing: "0.35mm",
            marginTop: "3mm",
            color: "#000000",
          }}
        >
          {code}
        </div>
      </div>
    ))}
  </div>
));

export const CreatePackage = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: warehouses } = useAppSelector((state) => state.warehouse);

  const [selectedWarehouseId, setSelectedWarehouseId] = useState<number>(0);
  const [selectedWhsCode, setSelectedWhsCode] = useState<string>("");
  const [batchCount, setBatchCount] = useState(10);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedBarcodes, setGeneratedBarcodes] = useState<string[]>([]);

  // Generation Mode: Warehouse vs Customer Order
  const [generationMode, setGenerationMode] = useState<
    "WAREHOUSE" | "CUSTOMER"
  >("WAREHOUSE");
  const [customerOrders, setCustomerOrders] = useState<any[]>([]);
  const [selectedDocNum, setSelectedDocNum] = useState<string>("");
  const [selectedCustomerName, setSelectedCustomerName] = useState<string>("");
  const [loadingOrders, setLoadingOrders] = useState<boolean>(false);

  // Locked metadata state for generated barcodes
  const [generatedMetadata, setGeneratedMetadata] = useState<{
    mode: "WAREHOUSE" | "CUSTOMER";
    title: string;
    docNum?: string;
    whsCode?: string;
  }>({ mode: "WAREHOUSE", title: "" });

  // Package Type State
  const [packageTypes, setPackageTypes] = useState<any[]>([]);
  const [selectedPackageTypeId, setSelectedPackageTypeId] = useState<number>(0);
  const [selectedPackageTypeName, setSelectedPackageTypeName] =
    useState<string>("");
  const [selectedPackageTypeCode, setSelectedPackageTypeCode] =
    useState<string>("");

  const printRef = useRef<HTMLDivElement>(null);
  const printSheetRef = useRef<HTMLDivElement>(null);
  const rollPrintRef = useRef<HTMLDivElement>(null);
  const [isSavingPDF, setIsSavingPDF] = useState(false);

  const handleSavePDF = async () => {
    const pagesList = printSheetRef.current?.querySelectorAll(
      ".barcode-print-page",
    );
    if (!pagesList || pagesList.length === 0) {
      toast.error("No pages found to export. Please generate barcodes first.");
      return;
    }
    setIsSavingPDF(true);
    toast.info("Generating A4 print PDF...");
    try {
      const pdf = new jsPDF("p", "mm", "a4");

      for (let i = 0; i < pagesList.length; i++) {
        const pageEl = pagesList[i] as HTMLElement;
        const dataUrl = await toPng(pageEl, {
          pixelRatio: 2.5,
          backgroundColor: "#ffffff",
        });

        if (i > 0) {
          pdf.addPage();
        }

        pdf.addImage(dataUrl, "PNG", 0, 0, 210, 297);
      }

      pdf.save(
        `Barcodes_${generationMode === "CUSTOMER" ? selectedDocNum : selectedWhsCode || "export"}.pdf`,
      );
      toast.success("✅ PDF downloaded successfully!");
    } catch (error) {
      console.error("PDF generation failed:", error);
      toast.error("Failed to generate PDF");
    } finally {
      setIsSavingPDF(false);
    }
  };

  const handlePrintRoll = useReactToPrint({
    contentRef: rollPrintRef,
    documentTitle: `Labels_${generationMode === "CUSTOMER" ? selectedDocNum : selectedWhsCode || "export"}`,
    onAfterPrint: () => {
      toast.success("✅ Sent to printer!");
    },
  });

  useEffect(() => {
    dispatch(handleFetchAllWarehouses({ is_paginate: false }));

    const fetchTypes = async () => {
      try {
        const response = await axios.get(
          `${SAP_BASE_URL}/packaging/GetAllGetAllPacMas`,
        );
        if (response.data?.status) {
          const items = response.data.data?.items || response.data.data || [];
          setPackageTypes(items);
        }
      } catch (err) {
        console.error("Error fetching package types:", err);
      }
    };
    fetchTypes();
  }, [dispatch]);

  // Load Customer Orders when toggled to CUSTOMER mode
  useEffect(() => {
    if (generationMode === "CUSTOMER") {
      const loadOrders = async () => {
        setLoadingOrders(true);
        const orders = await dispatch(handleFetchCustomerOrders());
        setCustomerOrders(orders || []);
        setLoadingOrders(false);
      };
      loadOrders();
    }
  }, [generationMode, dispatch]);

  const handleGenerateBatch = async () => {
    if (generationMode === "WAREHOUSE" && !selectedWarehouseId) {
      toast.error("Please select a target warehouse");
      return;
    }
    if (generationMode === "CUSTOMER" && !selectedDocNum) {
      toast.error("Please select a customer order");
      return;
    }
    if (!selectedPackageTypeId) {
      toast.error("Please select a package type");
      return;
    }
    if (batchCount <= 0) {
      toast.error("Quantity must be at least 1");
      return;
    }

    setIsGenerating(true);
    toast.info("Generating sequences from SAP...");

    const isCust = generationMode === "CUSTOMER";
    const result = await dispatch(
      handleGenerateBarcodes({
        package_type: selectedPackageTypeId,
        warehouse_id: selectedWarehouseId || 0,
        whscode: isCust ? selectedDocNum : selectedWhsCode,
        quntity: batchCount,
        is_customer_order: isCust,
        document_number: selectedDocNum,
        customer_name: selectedCustomerName,
      }),
    );

    if (result) {
      let parsedBarcodes: string[] = [];
      if (Array.isArray(result)) {
        parsedBarcodes = result.map((item: any) => {
          if (typeof item === "string") return item;
          if (item && typeof item === "object") {
            return (
              item.barcode ||
              item.package_code ||
              item.code ||
              item.package_barcode ||
              String(item)
            );
          }
          return String(item);
        });
      } else if (typeof result === "object") {
        const potentialArray =
          result.barcodes ||
          result.data ||
          result.items ||
          result.package_codes ||
          result.barcode_list ||
          result.barcode;
        if (Array.isArray(potentialArray)) {
          parsedBarcodes = potentialArray.map((item: any) => {
            if (typeof item === "string") return item;
            if (item && typeof item === "object") {
              return (
                item.barcode ||
                item.package_code ||
                item.code ||
                item.package_barcode ||
                String(item)
              );
            }
            return String(item);
          });
        } else if (
          result.barcode ||
          result.package_code ||
          result.code ||
          result.package_barcode
        ) {
          parsedBarcodes = [
            result.barcode ||
            result.package_code ||
            result.code ||
            result.package_barcode,
          ];
        }
      } else if (typeof result === "string") {
        parsedBarcodes = [result];
      }

      parsedBarcodes = parsedBarcodes.filter(Boolean);

      if (parsedBarcodes.length > 0) {
        setGeneratedBarcodes(parsedBarcodes);
        const lockedTitle =
          generationMode === "CUSTOMER"
            ? selectedCustomerName || selectedDocNum || "Customer Order"
            : (warehouses || []).find((w: any) => w.id === selectedWarehouseId)
              ?.warehouse_name ||
            selectedWhsCode ||
            "Warehouse";
        setGeneratedMetadata({
          mode: generationMode,
          title: lockedTitle,
          docNum: selectedDocNum,
          whsCode: selectedWhsCode,
        });
        toast.success(
          `🎉 Successfully generated ${parsedBarcodes.length} sequences!`,
        );
      } else {
        toast.error("No valid barcodes found in response");
      }
    } else {
      toast.error("Failed to generate barcodes from SAP API");
    }
    setIsGenerating(false);
  };

  const handleSaveBatch = async () => {
    if (generatedBarcodes.length === 0) {
      toast.error("Please generate barcodes first");
      return;
    }

    setIsGenerating(true);
    toast.info(
      `Registering ${generatedBarcodes.length} packages to database...`,
    );
    let successCount = 0;

    for (const code of generatedBarcodes) {
      const success = await dispatch(
        handleCreatePackage({
          package_type_name: selectedPackageTypeName,
          package_code: code,
          package_type: selectedPackageTypeId,
          warehouse_id: selectedWarehouseId,
          whscode: selectedWhsCode,
          status: "Active",
        }),
      );
      if (success) successCount++;
    }

    if (successCount > 0) {
      toast.success(
        `🎉 Successfully created and registered ${successCount} packages!`,
      );
      navigate("/masters/packages");
    } else {
      toast.error("Failed to register generated packages");
    }
    setIsGenerating(false);
  };

  const downloadAsImage = async () => {
    if (!printRef.current || generatedBarcodes.length === 0) return;
    try {
      toast.info("Preparing image...");
      const dataUrl = await toPng(printRef.current, {
        quality: 1,
        backgroundColor: "#fff",
        pixelRatio: 2,
      });
      const link = document.createElement("a");
      link.download = `Labels_${selectedPackageTypeName || "Package"}.png`;
      link.href = dataUrl;
      link.click();
      toast.success("Image downloaded successfully!");
    } catch (err) {
      toast.error("Failed to download image");
    }
  };

  const downloadAsPDF = async () => {
    if (!printRef.current || generatedBarcodes.length === 0) return;
    try {
      toast.info("Generating PDF...");
      const pdf = new jsPDF("p", "mm", "a4");
      const pageHeight = pdf.internal.pageSize.getHeight();
      const pageWidth = pdf.internal.pageSize.getWidth();

      const margin = 10;
      const horizontalGap = 6;
      const verticalGap = 6;
      const colWidth = (pageWidth - margin * 2 - horizontalGap) / 2;
      const rowHeight = (pageHeight - margin * 2 - verticalGap * 4) / 5;

      const items = printRef.current.querySelectorAll(".label-item");

      const imgDatas = await Promise.all(
        Array.from(items).map((item) =>
          toPng(item as HTMLElement, {
            pixelRatio: 2,
            backgroundColor: "#fff",
          }),
        ),
      );

      for (let i = 0; i < imgDatas.length; i++) {
        const pageItemIdx = i % 10;
        const row = Math.floor(pageItemIdx / 2);
        const col = pageItemIdx % 2;

        if (i > 0 && pageItemIdx === 0) {
          pdf.addPage();
        }

        const xPos = margin + col * (colWidth + horizontalGap);
        const yPos = margin + row * (rowHeight + verticalGap);

        pdf.addImage(imgDatas[i], "PNG", xPos, yPos, colWidth, rowHeight);
      }

      pdf.save(`Labels_${selectedPackageTypeName || "Package"}.pdf`);
      toast.success("PDF Downloaded");
    } catch (err) {
      toast.error("Failed to generate PDF");
    }
  };

  // Map warehouses for SearchableDropdown
  const warehouseOptions = (warehouses || [])
    .map((wh: any) => ({
      value: wh.id,
      label: `${wh.warehouse_code || wh.warehouse_Code || wh.warehouse_node || ""} - ${wh.warehouse_name || wh.warehouse_Name || wh.warehouse_came || ""}`,
      code: wh.warehouse_code || wh.warehouse_Code || wh.warehouse_node || "",
    }))
    .sort((a: any, b: any) => a.code.localeCompare(b.code));

  // Map package types for SearchableDropdown
  const packageTypeOptions = packageTypes.map((pt) => ({
    value: pt.id,
    label: `${pt.packageName} (${pt.packageCode})`,
    code: pt.packageCode,
  }));

  // Map customer orders for SearchableDropdown
  const customerOrderOptions = (customerOrders || []).map((order: any) => {
    const docNum =
      order.DOCUMENT_NUMBER || order.document_number || order.docNum || "";
    const custName = order.CUSTOMER_NAME || order.customer_name || "";
    return {
      value: docNum,
      label: `${docNum} — ${custName}`,
      code: custName,
    };
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-7xl mx-auto pb-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Card: Configuration */}
        <Card className="lg:col-span-1 border border-[#DDB9D7] shadow-xl shadow-[#A74A8C]/10 rounded-3xl bg-white overflow-hidden">
          <CardContent className="p-8 space-y-6">
            <div className="flex items-center gap-4 border-b border-[#F0DDED] pb-4">
              <button
                onClick={() => navigate("/masters/packages")}
                disabled={isGenerating}
                className="w-9 h-9 rounded-xl !bg-[#A62E9C] hover:!bg-[#A74A8C] flex items-center justify-center border border-[#A62E9C] transition-colors cursor-pointer group disabled:opacity-50 shrink-0"
                title="Back to Packages"
              >
                <ArrowLeft className="h-4 w-4 text-white group-hover:-translate-x-0.5 transition-transform" />
              </button>
              <div>
                <h3 className="text-md font-black !text-black tracking-tight">
                  Configuration
                </h3>
                <p className="text-[9px] !text-black font-bold uppercase tracking-wider">
                  Generate Sequences
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Generation Mode Toggle */}
              <div className="flex bg-[#F9EDF6] p-1 rounded-2xl border border-[#DDB9D7]">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setGenerationMode("WAREHOUSE")}
                  className={`flex-1 py-2 text-xs font-black rounded-xl transition-all ${
                    generationMode === "WAREHOUSE"
                      ? "!bg-[#A62E9C] !text-white shadow-sm"
                      : "!bg-white !text-black hover:!bg-[#A74A8C] hover:!text-white"
                  }`}
                >
                  🏢 Warehouse
                </button>
                {/* <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setGenerationMode("CUSTOMER")}
                  className={`flex-1 py-2 text-xs font-black rounded-xl transition-all ${
                    generationMode === "CUSTOMER"
                      ? "!bg-[#A62E9C] !text-white shadow-sm"
                      : "!bg-white !text-black hover:!bg-[#A74A8C] hover:!text-white"
                  }`}
                >
                  👤 Customer Order
                </button> */}
              </div>

              {generationMode === "WAREHOUSE" ? (
                /* Warehouse Dropdown */
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold !text-black">
                    Select Warehouse
                  </Label>
                  <SearchableDropdown
                    options={warehouseOptions}
                    placeholder="Select Warehouse Node"
                    value={selectedWarehouseId}
                    searchPlaceholder="Search warehouse..."
                    onChange={(val, code) => {
                      setSelectedWarehouseId(Number(val));
                      setSelectedWhsCode(code);
                    }}
                    disabled={isGenerating}
                  />
                  {selectedWhsCode && (
                    <p className="text-[10px] !text-black font-black uppercase tracking-widest pl-1 mt-1">
                      Active Node: {selectedWhsCode}
                    </p>
                  )}
                </div>
              ) : (
                /* Customer Order Dropdown */
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold !text-black flex items-center justify-between">
                    <span>Select Customer Order</span>
                    {loadingOrders && (
                      <span className="text-[10px] !text-black font-bold animate-pulse">
                        Loading orders...
                      </span>
                    )}
                  </Label>
                  <SearchableDropdown
                    options={customerOrderOptions}
                    placeholder="Select Order (Doc # - Customer)"
                    value={selectedDocNum}
                    searchPlaceholder="Search doc # or customer..."
                    onChange={(val, code) => {
                      setSelectedDocNum(String(val));
                      setSelectedCustomerName(code);
                    }}
                    disabled={isGenerating || loadingOrders}
                  />
                  {/* {selectedDocNum && (
                    <div className="p-2.5 rounded-xl bg-[#F9EDF6] border border-[#DDB9D7] text-[11px] space-y-0.5 mt-1">
                      <p className="!text-black font-black">
                        Doc #: {selectedDocNum}
                      </p>
                      <p className="!text-black font-bold">
                        {selectedCustomerName}
                      </p>
                    </div>
                  )} */}
                </div>
              )}

              {/* Package Type Dropdown */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold !text-black">
                  Select Package Type
                </Label>
                <SearchableDropdown
                  options={packageTypeOptions}
                  placeholder="Select Package Type"
                  value={selectedPackageTypeId}
                  searchPlaceholder="Search package type..."
                  onChange={(val, code) => {
                    setSelectedPackageTypeId(Number(val));
                    setSelectedPackageTypeCode(code);
                    const found = packageTypes.find(
                      (pt) => pt.id === Number(val),
                    );
                    setSelectedPackageTypeName(found ? found.packageName : "");
                  }}
                  disabled={isGenerating}
                />
                {selectedPackageTypeCode && (
                  <p className="text-[10px] !text-black font-black uppercase tracking-widest pl-1 mt-1">
                    Active Package Code: {selectedPackageTypeCode}
                  </p>
                )}
              </div>

              {/* Quantity Input */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold !text-black">
                  Quantity (Number of Packages)
                </Label>
                <Input
                  type="number"
                  disabled={isGenerating}
                  value={batchCount === 0 ? "" : batchCount}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBatchCount(val === "" ? 0 : parseInt(val, 10));
                  }}
                  className="h-11 rounded-xl border-[#DDB9D7] bg-white focus:ring-4 focus:ring-[#F9EDF6] focus:border-[#A62E9C] transition-all text-sm font-bold !text-black placeholder:!text-black"
                  min={1}
                  placeholder="0"
                />
              </div>

              <Button
                className="w-full h-11 rounded-xl !bg-[#A62E9C] !text-white hover:!bg-[#A74A8C] hover:!text-white font-bold text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
                onClick={handleGenerateBatch}
                disabled={
                  isGenerating ||
                  (generationMode === "WAREHOUSE"
                    ? !selectedWarehouseId
                    : !selectedDocNum) ||
                  !selectedPackageTypeId ||
                  batchCount <= 0
                }
              >
                {isGenerating ? (
                  <Loader2 className="animate-spin h-4 w-4 text-white" />
                ) : (
                  <RefreshCw className="h-4 w-4 text-white" />
                )}
                Generate Sequence
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Right Card: Sequence Preview */}
        <Card className="lg:col-span-2 border border-[#DDB9D7] shadow-xl shadow-[#A74A8C]/10 rounded-3xl bg-white !text-black overflow-hidden">
          <CardContent className="p-8 h-full flex flex-col">
            <div className="flex items-center justify-between mb-6 border-b border-[#DDB9D7] pb-4">
              <div>
                <h3 className="text-lg font-bold !text-black">
                  Sequence Preview
                </h3>
                <p className="text-[11px] !text-black font-semibold">
                  {generatedBarcodes.length} Barcodes prepared
                </p>
              </div>
              <div className="flex gap-2">
                {/* <Button
                  className="h-12 px-6 rounded-2xl !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[10px] uppercase tracking-widest shadow-lg flex gap-2 active:scale-95 transition-all disabled:opacity-50"
                  disabled={
                    isGenerating ||
                    generatedBarcodes.length === 0 ||
                    isSavingPDF
                  }
                  onClick={handleSavePDF}
                >
                  {isSavingPDF ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Printer className="w-4 h-4" />
                  )}
                  {isSavingPDF ? "Saving PDF..." : "Print Label"}
                </Button> */}
                <Button
                  className="h-12 px-6 rounded-2xl !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white hover:!text-white font-black text-[10px] uppercase tracking-widest shadow-lg flex gap-2 active:scale-95 transition-all disabled:opacity-50"
                  disabled={isGenerating || generatedBarcodes.length === 0}
                  onClick={() => handlePrintRoll()}
                >
                  <Download className="w-4 h-4 text-white" />
                  Barcode Label
                </Button>
              </div>
              {/* <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="h-9 px-4 rounded-lg !bg-[#A62E9C] border border-[#A62E9C] !text-white hover:!bg-[#A74A8C] font-bold text-[10px] uppercase tracking-wider transition-all shadow-sm"
                  disabled={generatedBarcodes.length === 0}
                  onClick={downloadAsImage}
                >
                  <ImageIcon className="mr-2 h-3.5 w-3.5" /> PNG
                </Button>
                <Button
                  variant="outline"
                  className="h-9 px-4 rounded-lg !bg-[#A62E9C] border border-[#A62E9C] !text-white hover:!bg-[#A74A8C] font-bold text-[10px] uppercase tracking-wider transition-all shadow-sm"
                  disabled={generatedBarcodes.length === 0}
                  onClick={downloadAsPDF}
                >
                  <Download className="mr-2 h-3.5 w-3.5" /> PDF
                </Button>
              </div> */}
            </div>

            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 overflow-y-auto max-h-[400px] pr-2 scrollbar-thin scrollbar-thumb-[#DDB9D7]">
              {generatedBarcodes.length > 0 ? (
                generatedBarcodes.map((code, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-[#DDB9D7] rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm hover:border-[#A74A8C] transition-all animate-in zoom-in-95 duration-200"
                  >
                    <div className="text-center font-black text-[9px] uppercase tracking-wider !text-black pb-0.5 border-b border-[#F0DDED] w-full">
                      {generatedMetadata.title ||
                        (generationMode === "CUSTOMER"
                          ? "Customer Order"
                          : "Warehouse")}
                      {/* {generationMode === "CUSTOMER" && selectedDocNum ? (
                        <div className="text-[8px] !text-black font-bold tracking-normal normal-case">
                          Doc #: {selectedDocNum}
                        </div>
                      ) : null} */}
                    </div>
                    <div className="bg-[#FDF6FC] w-full p-2 rounded-lg flex items-center justify-center border border-[#F0DDED]">
                      <Barcode
                        value={code}
                        width={1}
                        height={35}
                        fontSize={0}
                        displayValue={false}
                        background="transparent"
                      />
                    </div>
                    <span className="font-black text-[11px] tracking-wider !text-black">
                      {code}
                    </span>
                  </div>
                ))
              ) : (
                <div className="col-span-full h-60 flex flex-col items-center justify-center opacity-60 border-2 border-dashed border-[#DDB9D7] rounded-2xl bg-white">
                  <Box className="h-12 w-12 mb-4 !text-black" />
                  <span className="text-xs font-semibold !text-black">
                    Generate barcodes to see preview
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Hidden printable target container for PDF/Image capture */}
      <div
        className="fixed -top-[10000px] -left-[10000px] bg-white pointer-events-none"
        style={{ width: "210mm" }}
      >
        <PrintableBarcodes
          ref={printRef}
          codes={generatedBarcodes}
          typeName={generatedMetadata.title || "Barcode Asset"}
        />
      </div>

      {/* Hidden PrintSheetComponent for identical A4 PDF print layout */}
      <div className="fixed -top-[9999px] -left-[9999px] pointer-events-none">
        <PrintSheetComponent
          ref={printSheetRef}
          packages={generatedBarcodes.map((code, idx) => ({
            id: idx,
            barcode: code,
            whscode:
              generatedMetadata.mode === "CUSTOMER"
                ? generatedMetadata.docNum
                : generatedMetadata.whsCode,
            createdAt: new Date().toISOString(),
          }))}
          warehouses={warehouses}
          titleOverride={
            generatedMetadata.mode === "CUSTOMER"
              ? generatedMetadata.title
              : undefined
          }
        // subtitleOverride={
        //   generationMode === "CUSTOMER" && selectedDocNum
        //     ? `Doc #: ${selectedDocNum}`
        //     : undefined
        // }
        />
      </div>

      {/* Hidden Roll Print target */}
      <div className="fixed -top-[9999px] -left-[9999px] pointer-events-none">
        <RollPrintableBarcodes
          ref={rollPrintRef}
          codes={generatedBarcodes}
          typeName={generatedMetadata.title || "Barcode Asset"}
        />
      </div>
    </div>
  );
};
