
import {
  handleCreatePackage,
  handleFetchAllPackages
} from "@/app/manager/packageManager";
import { handleFetchAllWarehouses } from "@/app/manager/warehouseManager";
import { useAppDispatch, useAppSelector } from "@/app/store";
import { clearPackages } from "@/app/store/packageSlice";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  ScrollArea,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { useDebounce } from "@/hooks/use-debounce";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";
import {
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  ImageIcon,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Warehouse,
  Wifi
} from "lucide-react";
import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import Barcode from "react-barcode";
import { useNavigate } from "react-router-dom";
import { useReactToPrint } from "react-to-print";
import { toast } from "sonner";

const PAGE_SIZE = 10;

// Printable component for barcodes
const PrintableBarcodes = forwardRef<
  HTMLDivElement,
  { codes: string[]; typeName: string }
>(({ codes, typeName }, ref) => (
  <div
    ref={ref}
    id="barcode-print-root"
    className="p-0 bg-white flex flex-col w-[210mm]"
  >
    {codes.map((code, idx) => (
      <div
        key={idx}
        className="label-item border border-slate-300 p-4 flex flex-col items-center justify-between rounded-lg overflow-hidden bg-white box-border"
        style={{
          width: "92mm",
          height: "50.6mm",
          marginBottom: "10px",
        }}
      >
        <div className="text-center font-black text-[10px] uppercase tracking-wider text-black pb-1 border-b border-slate-100 w-full mb-1">
          {typeName}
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
        <div className="text-center font-black text-xs tracking-widest text-black uppercase mt-1 w-full">
          {code}
        </div>
      </div>
    ))}
  </div>
));

export const PackageList = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const {
    data: packages,
    loading,
    totalCount,
  } = useAppSelector((state) => state.package);
  const { data: warehouses } = useAppSelector((state) => state.warehouse);

  const getWarehouseNameByCode = (code: string): string => {
    if (!code) return "Warehouse";
    const found = warehouses.find(
      (w: any) =>
        (w.warehouse_code || w.warehouse_Code)?.toLowerCase() ===
        code.toLowerCase(),
    );
    return found
      ? (found as any).warehouse_name ||
      (found as any).warehouse_Name ||
      (found as any).warehouse_came ||
      "Warehouse"
      : "Warehouse";
  };

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [page, setPage] = useState(1);
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  // Generation state
  const [generateCount, setGenerateCount] = useState<number>(4);
  const [generatePrefix, setGeneratePrefix] = useState<string>("PKG");
  const [generatedBarcodes, setGeneratedBarcodes] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [typeNameForBatch, setTypeNameForBatch] =
    useState<string>("Standard Package");

  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Barcodes_${typeNameForBatch}_${Date.now()}`,
  });

  const handleDownloadImage = async () => {
    if (!printRef.current) return;
    try {
      toast.info("Preparing digital media...");
      const dataUrl = await toPng(printRef.current, {
        quality: 1,
        backgroundColor: "#fff",
        pixelRatio: 2,
      });
      const link = document.createElement("a");
      link.download = `Labels_${typeNameForBatch}_${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      toast.success("Image downloaded!");
    } catch (err) {
      console.error("Export error:", err);
      toast.error("Failed to download image.");
    }
  };

  const handleDownloadPDF = async () => {
    if (!printRef.current) return;
    try {
      toast.info("Generating high-speed PDF...");
      const pdf = new jsPDF("p", "mm", "a4");
      const pageHeight = pdf.internal.pageSize.getHeight();
      const pageWidth = pdf.internal.pageSize.getWidth();

      const margin = 10;
      const horizontalGap = 6;
      const verticalGap = 6;
      const colWidth = (pageWidth - margin * 2 - horizontalGap) / 2; // 92mm
      const rowHeight = (pageHeight - margin * 2 - verticalGap * 4) / 5; // 50.6mm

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

      pdf.save(`Labels_${typeNameForBatch}_${Date.now()}.pdf`);
      toast.success("PDF Downloaded!");
    } catch (err) {
      console.error("PDF Generate Error:", err);
      toast.error("Process failed. Try a smaller batch.");
    }
  };

  useEffect(() => {
    dispatch(handleFetchAllWarehouses({ is_paginate: false }));
    return () => {
      dispatch(clearPackages());
    };
  }, [dispatch]);

  useEffect(() => {
    dispatch(
      handleFetchAllPackages({
        is_paginate: false,
        search: debouncedSearch,
      }),
    );
  }, [dispatch, debouncedSearch]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    const newCodes: string[] = [];
    const timestamp = new Date().getTime().toString().slice(-4);

    for (let i = 0; i < generateCount; i++) {
      const random = Math.random().toString(36).substring(2, 6).toUpperCase();
      const code = `${generatePrefix}-${timestamp}-${random}`;
      newCodes.push(code);
    }

    setGeneratedBarcodes(newCodes);
    setIsGenerating(false);
    toast.success(`${newCodes.length} barcodes generated uniquely`);
  };

  const saveGeneratedBarcodes = async () => {
    toast.info("Saving generated batch...");
    for (const code of generatedBarcodes) {
      await dispatch(
        handleCreatePackage({
          package_type_name: typeNameForBatch,
          package_code: code,
          package_type: 1, // Default to 1
          status: "Active",
        }),
      );
    }
    toast.success("Batch saved to master");
    setIsGenerateOpen(false);
    setGeneratedBarcodes([]);
    dispatch(handleFetchAllPackages({ is_paginate: false }));
  };

  // Group packages by whscode and time
  const groupedPackages = useMemo(() => {
    const groups: Record<
      string,
      {
        whscode: string;
        name: string;
        count: number;
        id: number;
        date: string;
        rawDate: number;
      }
    > = {};
    packages.forEach((pkg: any) => {
      const whsCode = pkg.whscode || "---";
      const whsName =
        pkg.whsname || pkg.name || (pkg.whscode ? "Warehouse" : "---");

      const dateStr = pkg.created_At || pkg.createdAt || "";
      let dateKey = "Unknown Time";
      let rawDateNum = 0;
      if (dateStr) {
        const d = new Date(dateStr);
        if (!isNaN(d.getTime())) {
          dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
          rawDateNum = d.getTime();
        }
      }

      const key = `${whsCode}_${dateKey}`;

      if (!groups[key]) {
        groups[key] = {
          whscode: whsCode,
          name: whsName,
          count: 0,
          id: pkg.id,
          date: dateKey,
          rawDate: rawDateNum,
        };
      }
      groups[key].count++;
    });
    return Object.values(groups).sort((a, b) => b.rawDate - a.rawDate);
  }, [packages]);

  const totalPages = Math.ceil(groupedPackages.length / PAGE_SIZE);
  const paginatedGroups = useMemo(() => {
    return groupedPackages.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  }, [groupedPackages, page]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 bg-white p-4 min-h-screen text-black">
      {/* HEADER SECTION */}
      <div className="shrink-0 flex items-center justify-between px-8 py-6 bg-white border border-[#E8D5E5] shadow-lg shadow-[#A74A8C]/10 rounded-2xl w-full">
        <div className="flex items-center gap-6">
          <div className="w-14 h-14 rounded-2xl bg-[#A62E9C] flex items-center justify-center shadow-lg shadow-[#A74A8C]/20 ring-4 ring-[#F9EDF6]">
            <Box className="w-7 h-7 text-white" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-black text-black tracking-tight uppercase">
              Package <span className="text-[#A62E9C]">Master</span>
            </h1>
            <p className="text-[10px] text-black font-bold uppercase tracking-[0.2em]">
              Barcode Management
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative group">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-[#A62E9C] transition-colors" />
            <Input
              placeholder="Search By Warehouse Name ..."
              className="pl-12 h-12 w-80 rounded-lg bg-white border border-[#DDB9D7] focus:border-[#A62E9C] focus:ring-4 focus:ring-[#F9EDF6] text-sm font-black text-black shadow-lg shadow-[#A74A8C]/10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {/* <Button
            className="h-12 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] uppercase tracking-widest shadow-lg shadow-emerald-100 flex gap-2 active:scale-95 transition-all"
            onClick={() => navigate("/masters/packages/print")}
          >
            <Printer className="w-4 h-4" />
            Print Label
          </Button> */}
          <Button
            className="h-12 px-5 rounded-2xl !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[10px] uppercase tracking-widest shadow-lg shadow-[#A74A8C]/20 flex gap-2 active:scale-95 transition-all"
            onClick={() => navigate("/masters/packages/status-report")}
          >
            <Box className="w-4 h-4 text-white" />
            Barcode Report
          </Button>
          <Button
            className="h-12 px-6 rounded-2xl !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[10px] uppercase tracking-widest shadow-lg shadow-[#A74A8C]/20 flex gap-2 active:scale-95 transition-all"
            onClick={() => navigate("/masters/packages/create")}
          >
            <Plus className="w-4 h-4 text-white" />
            Add Package
          </Button>
        </div>
      </div>

      <Card className="border border-[#E8D5E5] shadow-lg shadow-[#A74A8C]/10 rounded-2xl overflow-hidden bg-white">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-white hover:bg-[#F8EDF6] border-b border-[#E8D5E5]">
                  <TableHead className="px-8 py-5 text-[11px] font-black text-black uppercase tracking-widest">
                    SL No
                  </TableHead>
                  <TableHead className="px-6 py-5 text-[11px] font-black text-black uppercase tracking-widest">
                    Warehouse Name
                  </TableHead>
                  <TableHead className="px-6 py-5 text-[11px] font-black text-black uppercase tracking-widest">
                    Whs Code
                  </TableHead>
                  <TableHead className="px-6 py-5 text-[11px] font-black text-black uppercase tracking-widest">
                    Date & Time
                  </TableHead>
                  <TableHead className="px-6 py-5 text-center text-[11px] font-black text-black uppercase tracking-widest">
                    Generated Barcodes
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-32 text-center">
                      <div className="flex flex-col items-center justify-center gap-4">
                        <Loader2 className="h-14 w-14 text-[#A62E9C] animate-spin" />
                        <p className="text-sm font-black text-black uppercase tracking-[0.3em]">
                          Fetching Packages List...
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : paginatedGroups.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-32 text-center text-black font-black uppercase tracking-widest"
                    >
                      No Assets Found
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedGroups.map((pkg, idx) => (
                    <TableRow
                      key={pkg.whscode}
                      className="hover:bg-[#F8EDF6] transition-all duration-300 border-b border-[#F0DDED] last:border-0 group cursor-pointer"
                      onClick={() =>
                        navigate(`/masters/packages/detail/${pkg.whscode}`)
                      }
                    >
                      <TableCell className="px-8 py-5 font-black text-black text-sm">
                        {(page - 1) * PAGE_SIZE + idx + 1}
                      </TableCell>
                      <TableCell className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[#F8EDF6] flex items-center justify-center border border-[#E8D5E5]">
                            <Warehouse className="w-4 h-4 text-[#A74A8C] group-hover:text-[#A62E9C] transition-colors" />
                          </div>
                          <span className="text-sm font-black text-black uppercase tracking-tight">
                            {getWarehouseNameByCode(pkg.whscode)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-5">
                        <Badge
                          variant="outline"
                          className="bg-[#F8EDF6] text-black border-[#DDB9D7] font-black text-sm px-3 py-1 rounded-lg"
                        >
                          {pkg.whscode}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-6 py-5">
                        <span className="text-sm font-semibold text-black">
                          {pkg.date}
                        </span>
                      </TableCell>
                      <TableCell className="px-6 py-5 text-center">
                        <Badge className="bg-[#A62E9C] text-white hover:bg-[#A74A8C] border border-[#A62E9C] font-black text-sm px-4 py-1.5 rounded-xl shadow-sm">
                          {pkg.count} Barcodes
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* PAGINATION SECTION */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-10 py-8 bg-[#F8EDF6] border-t border-[#E8D5E5]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white shadow-sm border border-[#E8D5E5] flex items-center justify-center">
                  <RefreshCw className="w-5 h-5 text-[#A74A8C]" />
                </div>
                <p className="text-[11px] font-black text-black uppercase tracking-widest">
                  Showing page <span className="text-[#A62E9C]">{page}</span> of{" "}
                  <span className="text-[#A62E9C]">{totalPages}</span>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="h-12 px-8 rounded-2xl border border-[#A62E9C] !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[10px] uppercase tracking-widest shadow-lg transition-all active:scale-95 disabled:opacity-30"
                >
                  <ChevronLeft className="w-4 h-4 mr-2 text-white" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-12 px-8 rounded-2xl border border-[#A62E9C] !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[10px] uppercase tracking-widest shadow-lg transition-all active:scale-95 disabled:opacity-30"
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-2 text-white" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Batch Generation Dialog */}
      <Dialog open={isGenerateOpen} onOpenChange={setIsGenerateOpen}>
        <DialogContent className="max-w-7xl p-0 overflow-hidden border border-[#E8D5E5] shadow-4xl bg-white rounded-[3rem] max-h-[90vh] flex flex-col">
          <DialogHeader className="p-12 shrink-0 bg-[#A62E9C] text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-1/2 h-full bg-white/10 skew-x-12 translate-x-20" />
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <DialogTitle className="text-3xl font-black tracking-tighter text-white uppercase italic">
                  Packaging Engine
                </DialogTitle>
                <p className="text-white text-xs mt-2 font-black uppercase tracking-[0.3em] opacity-90">
                  Mass Provisioning & Label Services
                </p>
              </div>
              <div className="flex items-center gap-6 opacity-40">
                <Wifi className="h-10 w-10 text-white animate-pulse" />
                <Settings2 className="h-14 w-14 text-white animate-spin-slow" />
              </div>
            </div>
          </DialogHeader>

          <ScrollArea className="flex-1 overflow-y-auto px-12 pb-12">
            <div className="mt-10 flex flex-col lg:flex-row gap-12">
              {/* Configuration Panel */}
              <div className="flex-[1] space-y-10 bg-[#F8EDF6] p-8 rounded-[2.5rem] border border-[#E8D5E5] shadow-inner">
                <div className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-[11px] font-black text-black uppercase tracking-widest ml-1">
                      Box Type Designation
                    </label>
                    <Input
                      value={typeNameForBatch}
                      onChange={(e) => setTypeNameForBatch(e.target.value)}
                      className="h-14 rounded-2xl bg-white border-[#DDB9D7] focus:ring-4 focus:ring-[#F9EDF6] body-strong text-black shadow-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-5">
                    <div className="space-y-3">
                      <label className="text-[11px] font-black text-black uppercase tracking-widest ml-1">
                        Prefix
                      </label>
                      <Input
                        value={generatePrefix}
                        onChange={(e) =>
                          setGeneratePrefix(e.target.value.toUpperCase())
                        }
                        className="h-14 rounded-2xl bg-white border-[#DDB9D7] focus:ring-4 focus:ring-[#F9EDF6] text-center font-black text-black"
                        maxLength={5}
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="text-[11px] font-black text-black uppercase tracking-widest ml-1">
                        Volume
                      </label>
                      <Input
                        type="number"
                        value={generateCount}
                        onChange={(e) =>
                          setGenerateCount(Number(e.target.value))
                        }
                        className="h-14 rounded-2xl bg-white border-[#DDB9D7] focus:ring-4 focus:ring-[#F9EDF6] text-center font-black text-black"
                        min={1}
                      />
                    </div>
                  </div>
                  <Button
                    className="w-full h-16 rounded-[1.5rem] !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white transition-all font-black text-xl shadow-2xl shadow-[#A74A8C]/20 active:scale-95 group mt-4"
                    onClick={handleGenerate}
                    disabled={isGenerating}
                  >
                    {isGenerating ? (
                      <Loader2 className="animate-spin mr-2 text-white" />
                    ) : (
                      <RefreshCw
                        className="mr-3 group-hover:rotate-180 transition-transform duration-700 text-white"
                        size={24}
                      />
                    )}
                    Generate Batch
                  </Button>
                </div>
              </div>

              {/* Preview Panel */}
              <div className="flex-[2] space-y-8">
                <div className="flex items-center justify-between border-b border-[#F0DDED] pb-6">
                  <div>
                    <h4 className="text-lg font-black text-black uppercase tracking-tight flex items-center gap-3">
                      <CheckCircle2 className="h-6 w-6 text-[#A74A8C]" />
                      Sequence Verification
                    </h4>
                    <p className="text-[11px] text-black font-bold uppercase mt-1 tracking-widest">
                      {generatedBarcodes.length} Labels Prepared
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      className="h-12 px-5 rounded-2xl border-2 border-[#A62E9C] !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white text-[10px] font-black uppercase transition-all shadow-sm"
                      onClick={handleDownloadImage}
                      disabled={generatedBarcodes.length === 0}
                    >
                      <ImageIcon className="mr-2 h-4 w-4 text-white" /> PNG Export
                    </Button>
                    <Button
                      variant="outline"
                      className="h-12 px-5 rounded-2xl border-2 border-[#A62E9C] !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white text-[10px] font-black uppercase transition-all shadow-sm"
                      onClick={handleDownloadPDF}
                      disabled={generatedBarcodes.length === 0}
                    >
                      <Download className="mr-2 h-4 w-4 text-white" /> PDF Export
                    </Button>
                  </div>
                </div>

                <div className="grid gap-6 grid-cols-2">
                  {generatedBarcodes.length > 0 ? (
                    generatedBarcodes.map((code, idx) => (
                      <div
                        key={idx}
                        className="bg-white border border-[#E8D5E5] rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm hover:border-[#A74A8C] transition-all animate-in zoom-in-95 duration-200"
                      >
                        <div className="text-center font-black text-[10px] uppercase tracking-wider text-black pb-0.5 border-b border-[#F0DDED] w-full">
                          {typeNameForBatch}
                        </div>
                        <div className="bg-[#F8EDF6] w-full p-2 rounded-lg flex items-center justify-center border border-[#F0DDED]">
                          <Barcode
                            value={code}
                            width={1.2}
                            height={45}
                            fontSize={0}
                            displayValue={false}
                            background="transparent"
                          />
                        </div>
                        <span className="font-black text-[12px] tracking-widest text-black">
                          {code}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="col-span-full h-80 border-4 border-dashed border-[#DDB9D7] rounded-[3rem] flex flex-col items-center justify-center gap-6 bg-[#F8EDF6]">
                      <div className="p-8 rounded-full bg-white shadow-inner">
                        <Box className="h-14 w-14 text-[#A74A8C]" />
                      </div>
                      <p className="text-[12px] font-black text-black uppercase tracking-[0.4em]">
                        System Ready for Generation
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </ScrollArea>

          <div className="p-10 border-t border-[#F0DDED] bg-[#F8EDF6] flex items-center justify-end gap-5 shrink-0">
            <Button
              variant="ghost"
              className="h-16 px-12 rounded-2xl !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black uppercase tracking-widest text-[11px] transition-all"
              onClick={() => setIsGenerateOpen(false)}
            >
              Cancel
            </Button>
            <Button
              className="h-16 px-16 rounded-2xl !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black uppercase tracking-widest text-[11px] transition-all shadow-2xl shadow-[#A74A8C]/20 active:scale-95"
              disabled={generatedBarcodes.length === 0}
              onClick={saveGeneratedBarcodes}
            >
              Commit to Master
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Hidden printing target */}
      <div className="hidden">
        <PrintableBarcodes
          ref={printRef}
          codes={generatedBarcodes}
          typeName={typeNameForBatch}
        />
      </div>
    </div>
  );
};
