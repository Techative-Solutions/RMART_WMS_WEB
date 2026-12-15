
import * as React from "react";
import { useState, useEffect, useRef, forwardRef } from "react";
import {
  Card,
  CardContent,
  Input,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Badge,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Label,
  Separator,
  ScrollArea,
} from "@/components/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui";
import {
  Search,
  RefreshCw,
  Trash2,
  Loader2,
  Plus,
  Edit2,
  Smartphone,
  Box,
  Hash,
  X,
  CheckCircle2,
  Printer,
  Download,
  Settings2,
  Wifi,
  ImageIcon,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { toast } from "sonner";
import { useAppSelector, useAppDispatch } from "@/app/store";
import {
  handleFetchAllPackages,
  handleCreatePackage,
  handleDeletePackage,
} from "@/app/manager/packageManager";
import { clearPackages } from "@/app/store/packageSlice";
import { useDebounce } from "@/hooks/use-debounce";
import config from "./PackageConfig.json";
import { PackageDTO } from "@/core/models/master.model";
import Barcode from "react-barcode";
import { useReactToPrint } from "react-to-print";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";
import { QRPrintPopup } from "./QRPrintPopup";

const PAGE_SIZE = 10;

// Printable component for barcodes
const PrintableBarcodes = forwardRef<
  HTMLDivElement,
  { codes: string[]; typeName: string }
>(({ codes, typeName }, ref) => (
  <div
    ref={ref}
    id="barcode-print-root"
    className="p-10 bg-white grid grid-cols-2 gap-8 w-[210mm]"
  >
    {codes.map((code, idx) => (
      <div
        key={idx}
        className="label-item border-2 border-black p-8 flex flex-col items-center justify-center gap-4 rounded-xl overflow-hidden w-full h-[80mm] bg-white box-border"
      >
        <div className="bg-white p-2 w-full flex justify-center overflow-hidden">
          <Barcode
            value={code}
            width={2.2}
            height={140}
            fontSize={0}
            displayValue={false}
            background="#ffffff"
            lineColor="#000000"
            margin={0}
          />
        </div>
      </div>
    ))}
  </div>
));

export const PackageMaster = () => {
  const dispatch = useAppDispatch();
  const {
    data: packages,
    loading,
    totalCount,
  } = useAppSelector((state) => state.package);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [page, setPage] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PackageDTO | null>(null);

  // Printing states
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [selectedDocEntry, setSelectedDocEntry] = useState("");

  const handleOpenCommonPrint = () => {
    setSelectedDocEntry("");
    setIsPrintOpen(true);
  };

  const handleOpenRowPrint = (id: number) => {
    setSelectedDocEntry(String(id));
    setIsPrintOpen(true);
  };

  // Generation state
  const [generateCount, setGenerateCount] = useState<number>(4);
  const [generatePrefix, setGeneratePrefix] = useState<string>("PKG");
  const [generatedBarcodes, setGeneratedBarcodes] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [typeNameForBatch, setTypeNameForBatch] =
    useState<string>("Standard Package");

  // Form state
  const [formData, setFormData] = useState<Partial<PackageDTO>>({
    package_type_name: "",
    package_code: "",
    description: "",
    status: "Active",
  });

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
      const items = printRef.current.querySelectorAll(".label-item");

      const imgDatas = await Promise.all(
        Array.from(items).map((item) =>
          toPng(item as HTMLElement, {
            pixelRatio: 2,
            backgroundColor: "#fff",
          }),
        ),
      );

      let currentHeight = margin;
      for (let i = 0; i < imgDatas.length; i++) {
        const imgData = imgDatas[i];
        const imgProps = pdf.getImageProperties(imgData);
        const targetWidth = (pageWidth - margin * 3) / 2;
        const targetHeight = (imgProps.height * targetWidth) / imgProps.width;

        if (currentHeight + targetHeight > pageHeight - margin) {
          pdf.addPage();
          currentHeight = margin;
        }

        let xPos = margin;
        if (i % 2 !== 0) {
          xPos = pageWidth / 2 + margin / 2;
        }

        pdf.addImage(
          imgData,
          "PNG",
          xPos,
          currentHeight,
          targetWidth,
          targetHeight,
        );

        if (i % 2 !== 0 || i === imgDatas.length - 1) {
          currentHeight += targetHeight + 10;
        }
      }

      pdf.save(`Labels_${typeNameForBatch}_${Date.now()}.pdf`);
      toast.success("PDF Downloaded!");
    } catch (err) {
      console.error("PDF Generate Error:", err);
      toast.error("Process failed. Try a smaller batch.");
    }
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);
  const startPage = Math.max(1, Math.min(page - 2, totalPages - 4));
  const endPage = Math.min(totalPages, Math.max(page + 2, 5));

  useEffect(() => {
    return () => {
      dispatch(clearPackages());
    };
  }, [dispatch]);

  useEffect(() => {
    dispatch(
      handleFetchAllPackages({
        page,
        size: PAGE_SIZE,
        search: debouncedSearch,
      }),
    );
  }, [dispatch, page, debouncedSearch]);

  const handleOpenDialog = (item: PackageDTO | null = null) => {
    if (item) {
      setEditingItem(item);
      setFormData(item);
    } else {
      setEditingItem(null);
      setFormData({
        package_type_name: "",
        package_code: "",
        description: "",
        status: "Active",
      });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.package_code || !formData.package_type_name) {
      toast.error("Code and Name are required");
      return;
    }

    const success = await dispatch(
      handleCreatePackage(formData, editingItem?.id || undefined),
    );
    if (success) {
      toast.success(editingItem ? "Package updated" : "Package created");
      setIsDialogOpen(false);
      dispatch(
        handleFetchAllPackages({
          page,
          size: PAGE_SIZE,
          search: debouncedSearch,
        }),
      );
    }
  };

  const handleRemove = async (id: number) => {
    const success = await dispatch(handleDeletePackage(id));
    if (success) {
      toast.success("Package removed successfully");
      dispatch(
        handleFetchAllPackages({
          page,
          size: PAGE_SIZE,
          search: debouncedSearch,
        }),
      );
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    const newCodes: string[] = [];
    const timestamp = new Date().getTime().toString().slice(-4);

    for (let i = 0; i < generateCount; i++) {
      let code = "";
      let isUnique = false;
      let attempts = 0;

      while (!isUnique && attempts < 10) {
        const random = Math.random().toString(36).substring(2, 6).toUpperCase();
        code = `${generatePrefix}-${timestamp}-${random}`;

        const alreadyExists =
          packages.some((p) => p.package_code === code) ||
          newCodes.includes(code);
        if (!alreadyExists) {
          isUnique = true;
        }
        attempts++;
      }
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
          package_code: code,
          package_type_name: typeNameForBatch,
          description: `Batch generated at ${new Date().toLocaleDateString()}`,
          status: "Active",
        }),
      );
    }
    toast.success("Batch saved to master");
    setIsGenerateOpen(false);
    setGeneratedBarcodes([]);
    dispatch(handleFetchAllPackages({ page, size: PAGE_SIZE }));
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 text-black">
      <Card className="border border-[#DDB9D7] shadow-lg shadow-[#A74A8C]/10 rounded-2xl overflow-hidden bg-white/80 backdrop-blur-xl">
        <CardContent className="p-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="relative w-full md:flex-1">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 icon-sm text-black" />
            <Input
              placeholder={config.strings.searchPlaceholder}
              className="pl-12 h-12 rounded-xl bg-[#FDF6FC] border-[#DDB9D7] hover:bg-white hover:border-[#A74A8C] focus:bg-white focus:ring-4 focus:ring-[#F9EDF6] transition-all body-main !text-sm !text-black w-full"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            {/* <Button
              variant="outline"
              className="h-12 px-8 rounded-xl bg-emerald-600 hover:bg-emerald-800 hover:text-white text-white body-strong transition-all shadow-lg shadow-emerald-100 active:scale-95 flex-1 md:flex-none flex items-center gap-2"
              onClick={handleOpenCommonPrint}
            >
              <Printer className="icon-sm" />
              Print Label
            </Button> */}
            <Button
              variant="outline"
              className="h-12 px-8 rounded-xl bg-gradient-to-r from-white to-[#A62E9C] hover:from-[#FDF6FC] hover:to-[#A74A8C] hover:text-[#D8B667] text-[#D8B667] body-strong transition-all shadow-lg shadow-[#A74A8C]/20 active:scale-95 flex-1 md:flex-none border-0"
              onClick={() => setIsGenerateOpen(true)}
            >
              <Plus className="icon-sm mr-2" />
              {config.strings.dialog.generate}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border border-[#DDB9D7] shadow-lg shadow-[#A74A8C]/10 rounded-2xl p-4 overflow-hidden bg-white">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#F9EDF6] border-b border-[#DDB9D7] hover:bg-[#F9EDF6]">
                  <TableHead className="px-6 py-4 text-[11px] font-black text-black uppercase tracking-wider">
                    SL NO
                  </TableHead>
                  <TableHead className="px-6 py-4 text-[11px] font-black text-black uppercase tracking-wider">
                    CODE
                  </TableHead>
                  <TableHead className="px-6 py-4 text-[11px] font-black text-black uppercase tracking-wider">
                    TYPE NAME
                  </TableHead>
                  <TableHead className="px-6 py-4 text-[11px] font-black text-black uppercase tracking-wider">
                    STATUS
                  </TableHead>
                  <TableHead className="px-6 py-4 text-[11px] font-black text-black uppercase tracking-wider text-right">
                    ACTIONS
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-40 text-center">
                      <Loader2 className="h-8 w-8 text-[#A62E9C] animate-spin mx-auto" />
                    </TableCell>
                  </TableRow>
                ) : packages.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="h-40 text-center text-black font-bold uppercase tracking-widest"
                    >
                      {config.strings.noItems}
                    </TableCell>
                  </TableRow>
                ) : (
                  packages.map((pkg, index) => (
                    <TableRow
                      key={pkg.id}
                      className="group hover:bg-[#FDF6FC] transition-all border-b border-[#F0DDED] last:border-0"
                    >
                      <TableCell className="px-6 py-4 text-[13px] font-black text-black uppercase">
                        {(page - 1) * PAGE_SIZE + index + 1}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-[13px] font-black text-[#A62E9C] uppercase">
                        {pkg.package_code}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-black font-medium">
                        {pkg.package_type_name}
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <Badge
                          variant="outline"
                          className={`rounded-lg ${pkg.status === "Active" ? "bg-[#F9EDF6] text-[#A62E9C] border-[#DDB9D7]" : "bg-slate-50 text-black border-slate-200"}`}
                        >
                          {pkg.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right px-6 py-4">
                        <div className="flex items-center justify-end gap-2 text-left transition-all">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 rounded-xl bg-[#F9EDF6] text-[#A74A8C] hover:bg-[#A62E9C] hover:text-[#D8B667] transition-all shadow-sm border border-[#DDB9D7]"
                            onClick={() => handleOpenRowPrint(pkg.id)}
                          >
                            <Printer className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 rounded-xl bg-[#F9EDF6] text-[#A74A8C] hover:bg-[#A62E9C] hover:text-[#D8B667] transition-all shadow-sm border border-[#DDB9D7]"
                            onClick={() => handleOpenDialog(pkg)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 rounded-xl bg-[#F9EDF6] text-[#A74A8C] hover:bg-[#A74A8C] hover:text-white transition-all shadow-sm border border-[#DDB9D7]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-[2rem] border border-[#DDB9D7] shadow-2xl p-0 overflow-hidden bg-white">
                              <div className="bg-[#A74A8C] py-8 w-full flex items-center justify-center gap-2">
                                <Trash2 className="h-8 w-8 text-white animate-in zoom-in-50 duration-500" />
                                <AlertDialogTitle className="text-2xl font-black text-white">
                                  Delete Package
                                </AlertDialogTitle>
                              </div>
                              <div className="p-10 text-center flex flex-col items-center">
                                <AlertDialogDescription className="body-strong text-black text-[15px]">
                                  {config.strings.deleteDialog.descriptionTemplate.replace(
                                    "{code}",
                                    pkg.package_code,
                                  )}
                                </AlertDialogDescription>
                                <div className="flex gap-4 w-full mt-10">
                                  <AlertDialogCancel className="rounded-xl flex-1 border-[#DDB9D7] text-black">
                                    Cancel
                                  </AlertDialogCancel>
                                  <AlertDialogAction
                                    className="bg-[#A74A8C] hover:bg-[#A62E9C] rounded-xl flex-1 text-white"
                                    onClick={() => handleRemove(pkg.id)}
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </div>
                              </div>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <div className="p-8 border-t border-[#F0DDED] flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3 bg-gradient-to-r from-white to-[#A74A8C] px-5 py-2.5 rounded-2xl border border-[#A74A8C] shadow-lg shadow-[#A74A8C]/20">
            <span className="text-[10px] font-black text-[#D8B667] uppercase tracking-[0.2em] whitespace-nowrap">
              {config.strings.totalCatalog}
            </span>
            <span className="h-4 w-[2px] bg-[#D8B667]/50 rounded-full mx-1" />
            <span className="text-sm font-black text-white tabular-nums">
              {totalCount}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="h-12 w-12 rounded-2xl border-2 border-[#DDB9D7] bg-white p-0 flex items-center justify-center hover:bg-[#F9EDF6] disabled:opacity-30 transition-all active:scale-95"
              disabled={page === 1 || loading}
              onClick={() => setPage(1)}
            >
              <ChevronsLeft className="icon-sm text-black" />
            </Button>
            <Button
              variant="outline"
              className="h-12 w-12 rounded-2xl border-2 border-[#DDB9D7] bg-white p-0 flex items-center justify-center hover:bg-[#F9EDF6] disabled:opacity-30 transition-all active:scale-95"
              disabled={page === 1 || loading}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="h-6 w-6 text-black" />
            </Button>
            <div className="flex items-center gap-2 px-4">
              {Array.from(
                { length: Math.min(totalPages, endPage - startPage + 1) },
                (_, i) => {
                  const p = startPage + i;
                  if (p <= 0) return null;
                  return (
                    <Button
                      key={p}
                      variant={page === p ? "default" : "ghost"}
                      className={`h-10 w-10 rounded-xl font-black text-xs ${page === p ? "bg-[#A74A8C] text-[#D8B667] shadow-md shadow-[#A74A8C]/20" : "text-black hover:text-[#A62E9C] hover:bg-[#F9EDF6]"}`}
                      onClick={() => setPage(p)}
                    >
                      {p}
                    </Button>
                  );
                },
              )}
            </div>
            <Button
              variant="outline"
              className="h-12 w-12 rounded-2xl border-2 border-[#DDB9D7] bg-white p-0 flex items-center justify-center hover:bg-[#F9EDF6] disabled:opacity-30 transition-all active:scale-95"
              disabled={page === totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="h-6 w-6 text-black" />
            </Button>
            <Button
              variant="outline"
              className="h-12 w-12 rounded-2xl border-2 border-[#DDB9D7] bg-white p-0 flex items-center justify-center hover:bg-[#F9EDF6] disabled:opacity-30 transition-all active:scale-95"
              disabled={page === totalPages || loading}
              onClick={() => setPage(totalPages)}
            >
              <ChevronsRight className="icon-sm text-black" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Manual Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden border border-[#DDB9D7] shadow-3xl bg-white rounded-[2rem] text-black">
          <DialogHeader className="p-8 bg-[#A74A8C] text-white">
            <DialogTitle className="text-2xl font-black tracking-tight text-white">
              {editingItem
                ? config.strings.dialog.edit
                : config.strings.dialog.create}
            </DialogTitle>
          </DialogHeader>
          <div className="p-8 space-y-6 text-black">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-xs font-black text-black uppercase">
                  Package Code
                </Label>
                <Input
                  value={formData.package_code}
                  onChange={(e) =>
                    setFormData({ ...formData, package_code: e.target.value })
                  }
                  className="h-12 rounded-xl border-[#DDB9D7] text-black"
                  placeholder="e.g. PKG-001"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs font-black text-black uppercase">
                  Type Name
                </Label>
                <Input
                  value={formData.package_type_name}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      package_type_name: e.target.value,
                    })
                  }
                  className="h-12 rounded-xl border-[#DDB9D7] text-black"
                  placeholder="e.g. Outer Box"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-black text-black uppercase">
                Description
              </Label>
              <Input
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="h-12 rounded-xl border-[#DDB9D7] text-black"
                placeholder="Detailed description..."
              />
            </div>
            <div className="flex gap-4 pt-4">
              <Button
                variant="outline"
                className="h-14 flex-1 rounded-2xl border-[#DDB9D7] text-black hover:bg-[#F9EDF6]"
                onClick={() => setIsDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                className="h-14 flex-1 rounded-2xl bg-gradient-to-r from-white to-[#A62E9C] text-[#D8B667] hover:from-[#FDF6FC] hover:to-[#A74A8C]"
                onClick={handleSubmit}
              >
                Save Package
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Batch Generation Dialog */}
      <Dialog open={isGenerateOpen} onOpenChange={setIsGenerateOpen}>
        <DialogContent className="max-w-7xl p-0 overflow-hidden border border-[#DDB9D7] shadow-4xl bg-white rounded-[2.5rem] max-h-[95vh] flex flex-col text-black [&>button]:text-white/80 [&>button]:hover:text-white">
          <DialogHeader className="p-10 shrink-0 bg-gradient-to-r from-white to-[#A74A8C] text-white relative">
            <div className="relative z-10">
              <DialogTitle className="text-2xl font-black tracking-lighter text-[#D8B667] uppercase">
                Batch Package Generator
              </DialogTitle>
              <p className="text-white text-sm mt-1 opacity-90 font-medium tracking-tight">
                Enterprise Label Provisioning Engine
              </p>
            </div>
            <div className="absolute right-10 top-1/2 -translate-y-1/2 flex items-center gap-2 opacity-20">
              <Wifi className="h-8 w-8 text-white animate-pulse" />
              <Settings2 className="h-12 w-12 text-white animate-spin-slow" />
            </div>
          </DialogHeader>

          <ScrollArea className="flex-1 overflow-y-auto px-10 pb-10">
            <div className="mt-8 flex flex-col lg:flex-row gap-10">
              {/* Configuration Panel */}
              <div className="flex-[1] space-y-8 bg-[#FDF6FC] p-6 rounded-3xl border border-[#DDB9D7]">
                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-black uppercase tracking-widest ml-1">
                      Type Name
                    </Label>
                    <Input
                      value={typeNameForBatch}
                      onChange={(e) => setTypeNameForBatch(e.target.value)}
                      className="h-12 rounded-xl bg-white border-[#DDB9D7] text-black focus:ring-4 focus:ring-[#F9EDF6] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black text-black uppercase tracking-widest ml-1">
                        Prefix
                      </Label>
                      <Input
                        value={generatePrefix}
                        onChange={(e) =>
                          setGeneratePrefix(e.target.value.toUpperCase())
                        }
                        className="h-12 rounded-xl bg-white border-[#DDB9D7] text-black"
                        maxLength={5}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black text-black uppercase tracking-widest ml-1">
                        Quantity
                      </Label>
                      <Input
                        type="number"
                        value={generateCount}
                        onChange={(e) =>
                          setGenerateCount(Number(e.target.value))
                        }
                        className="h-12 rounded-xl bg-white border-[#DDB9D7] text-black"
                        min={1}
                      />
                    </div>
                  </div>
                  <Button
                    className="w-full h-14 rounded-2xl bg-gradient-to-r from-white to-[#A62E9C] text-[#D8B667] hover:from-[#FDF6FC] hover:to-[#A74A8C] transition-all font-black text-lg shadow-xl shadow-[#A74A8C]/20"
                    onClick={handleGenerate}
                    disabled={isGenerating}
                  >
                    {isGenerating ? (
                      <Loader2 className="animate-spin mr-2" />
                    ) : (
                      <RefreshCw className="mr-2" size={20} />
                    )}
                    Build Batch
                  </Button>
                </div>
              </div>

              {/* Preview Panel */}
              <div className="flex-[2] space-y-6">
                <div className="flex items-center justify-between border-b border-[#F0DDED] pb-4">
                  <div>
                    <h4 className="text-sm font-black text-black uppercase tracking-widest flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      Generated Batch
                    </h4>
                    <p className="text-[10px] text-black font-bold uppercase mt-1">
                      Ready for registration
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-10 px-4 rounded-xl border-2 border-[#DDB9D7] bg-[#F9EDF6] text-[10px] font-black uppercase text-[#A62E9C] hover:bg-[#A62E9C] hover:text-[#D8B667] transition-all shadow-sm"
                      onClick={handleDownloadImage}
                      disabled={generatedBarcodes.length === 0}
                    >
                      <ImageIcon className="mr-2 h-3.5 w-3.5" /> Download Image
                      (PNG)
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-10 px-6 rounded-xl border-2 border-[#DDB9D7] bg-[#F9EDF6] text-[10px] font-black uppercase text-[#A62E9C] hover:bg-[#A62E9C] hover:text-[#D8B667] transition-all shadow-sm"
                      onClick={handleDownloadPDF}
                      disabled={generatedBarcodes.length === 0}
                    >
                      <Download className="mr-2 h-3.5 w-3.5" /> Download PDF
                    </Button>
                  </div>
                </div>

                <div className="grid gap-4 grid-cols-2">
                  {generatedBarcodes.length > 0 ? (
                    generatedBarcodes.map((code, idx) => (
                      <div
                        key={idx}
                        className="bg-[#FDF6FC] border border-[#DDB9D7] rounded-2xl p-6 flex flex-col items-center gap-4 group hover:border-[#A62E9C] transition-all shadow-sm"
                      >
                        <div className="bg-white w-full p-6 rounded-2xl flex items-center justify-center shadow-inner overflow-hidden">
                          <Barcode
                            value={code}
                            width={1.2}
                            height={50}
                            fontSize={10}
                            background="transparent"
                          />
                        </div>
                        <span className="font-black text-[12px] text-black tracking-tight uppercase border-t border-[#DDB9D7] pt-3 w-full text-center">
                          {typeNameForBatch}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="col-span-full h-64 border-2 border-dashed border-[#DDB9D7] rounded-[2.5rem] flex flex-col items-center justify-center gap-4 bg-[#FDF6FC]">
                      <div className="p-6 rounded-full bg-[#F9EDF6]">
                        <Box className="h-10 w-10 text-[#A74A8C]" />
                      </div>
                      <p className="text-[11px] font-black text-black uppercase tracking-[0.3em]">
                        Create Batch
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </ScrollArea>

          <div className="p-8 border-t border-[#F0DDED] bg-[#FDF6FC] flex items-center justify-end gap-5 shrink-0 rounded-b-[2.5rem]">
            <Button
              variant="ghost"
              className="h-14 px-10 rounded-2xl text-black bg-[#F9EDF6] font-bold hover:text-[#A62E9C] uppercase tracking-widest text-[11px]"
              onClick={() => setIsGenerateOpen(false)}
            >
              Discard
            </Button>
            <Button
              className="h-14 px-14 rounded-2xl bg-gradient-to-r from-white to-[#A62E9C] text-[#D8B667] hover:from-[#FDF6FC] hover:to-[#A74A8C] font-black text-lg transition-all shadow-xl shadow-[#A74A8C]/20 active:scale-95 disabled:bg-slate-200 disabled:shadow-none uppercase tracking-tighter"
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

      {/* QR Print Dialog */}
      <QRPrintPopup
        open={isPrintOpen}
        onOpenChange={setIsPrintOpen}
        docEntry={selectedDocEntry}
      />
    </div>
  );
};

export default PackageMaster;
