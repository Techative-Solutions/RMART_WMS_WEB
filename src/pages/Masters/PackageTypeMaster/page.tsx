import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { downloadCSV } from "@/core/utils/csvHelper";
import { useDebounce } from "@/hooks/use-debounce";
import axios from "axios";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

const SAP_BASE_URL = "https://greatpurpletree86.conveyor.cloud/api/v1";
const PAGE_SIZE = 10;

interface PackageTypeItem {
  id: number;
  packageName: string;
  packageCode: string;
}

export const PackageTypeMaster = () => {
  const [items, setItems] = useState<PackageTypeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [page, setPage] = useState(1);

  // Dialog management
  const [isOpen, setIsOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    packageName: "",
    packageCode: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchPackageTypes = async () => {
    setLoading(true);
    try {
      const response = await axios.get(
        `${SAP_BASE_URL}/packaging/GetAllGetAllPacMas`,
      );
      if (response.data?.status) {
        const rawItems = response.data.data?.items || response.data.data || [];
        setItems(rawItems);
      } else {
        toast.error(
          response.data?.message || "Failed to retrieve package types",
        );
      }
    } catch (error: any) {
      console.error("Error fetching package types:", error);
      toast.error(error.message || "Failed to connect to SAP API");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackageTypes();
  }, []);

  const handleOpenCreate = () => {
    setEditId(null);
    setFormData({ packageName: "", packageCode: "" });
    setIsOpen(true);
  };

  const handleOpenEdit = (item: PackageTypeItem) => {
    setEditId(item.id);
    setFormData({
      packageName: item.packageName || "",
      packageCode: item.packageCode || "",
    });
    setIsOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.packageName.trim()) {
      toast.error("Package Type Name is required");
      return;
    }
    if (!formData.packageCode.trim()) {
      toast.error("Package Type Code is required");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        id: editId || 0,
        packageName: formData.packageName,
        packageCode: formData.packageCode,
      };

      const response = await axios.post(
        `${SAP_BASE_URL}/packaging/CreatePackageMAS`,
        payload,
      );
      if (response.status === 200 || response.data?.status) {
        toast.success(
          `Package Type successfully ${editId ? "updated" : "created"}`,
        );
        setIsOpen(false);
        fetchPackageTypes();
      } else {
        toast.error(response.data?.message || "Failed to save Package Type");
      }
    } catch (error: any) {
      console.error("Error saving package type:", error);
      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Error submitting package type",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const response = await axios.delete(
        `${SAP_BASE_URL}/packaging/deletePackageMas?id=${id}`,
      );
      if (response.status === 200 || response.data?.status) {
        toast.success("Package Type successfully deleted");
        fetchPackageTypes();
      } else {
        toast.error(response.data?.message || "Failed to delete package type");
      }
    } catch (error: any) {
      console.error("Error deleting package type:", error);
      toast.error(error.message || "Failed to delete package type");
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter(
      (item) =>
        item.packageName
          ?.toLowerCase()
          .includes(debouncedSearch.toLowerCase()) ||
        item.packageCode?.toLowerCase().includes(debouncedSearch.toLowerCase()),
    );
  }, [items, debouncedSearch]);

  const totalCount = filteredItems.length;
  const displayItems = useMemo(() => {
    return filteredItems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  }, [filteredItems, page]);

  const handleExport = () => {
    const exportData = filteredItems.map((item) => ({
      ID: item.id,
      "Package Name": item.packageName,
      "Package Code": item.packageCode,
    }));
    downloadCSV(
      exportData,
      `Package_Type_Master_${new Date().toISOString().split("T")[0]}`,
    );
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 bg-[#f8fafc]/50 p-4 min-h-screen">
      {/* Header section */}
      <div className="shrink-0 flex flex-col md:flex-row items-center justify-between px-8 py-6 bg-white border border-slate-200 shadow-lg shadow-slate-300 rounded-2xl gap-4 w-full">
        <div className="flex items-center gap-6">
          <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-200 ring-4 ring-blue-50">
            <Archive className="w-7 h-7 text-white" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">
              Package Type <span className="text-blue-600">Master</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
              SAP Master Configuration
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
          <div className="relative group w-full sm:w-80">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
            <Input
              placeholder="Search by name or code..."
              className="pl-12 h-12 w-full rounded-xl bg-slate-50 border-1 border-slate-200 focus:border-blue-600 focus:ring-4 focus:ring-blue-50 text-sm font-black shadow-sm"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto shrink-0 justify-end">
            <Button
              variant="outline"
              className="rounded-xl h-12 px-6 font-black uppercase text-[10px] tracking-widest border-slate-200 flex items-center gap-2 hover:bg-slate-50 transition-all bg-white"
              onClick={handleExport}
              disabled={filteredItems.length === 0}
            >
              <Download className="w-4 h-4 text-emerald-500" /> Export
            </Button>
            <Button
              className="rounded-xl bg-blue-600 hover:bg-blue-700 h-12 px-6 font-black uppercase text-[10px] tracking-widest text-white flex items-center gap-2 shadow-lg shadow-blue-100 transition-all active:scale-95"
              onClick={handleOpenCreate}
            >
              <Plus className="w-4 h-4" /> Add Type
            </Button>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <Card className="border border-slate-200 shadow-lg shadow-slate-300 rounded-2xl overflow-hidden bg-white">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-100 hover:bg-slate-100 border-b border-slate-200">
                  <TableHead className="px-8 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest">
                    SL No
                  </TableHead>
                  <TableHead className="px-6 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest">
                    Package Type Name
                  </TableHead>
                  <TableHead className="px-6 py-5 text-[11px] font-black text-slate-500 uppercase tracking-widest">
                    Package Type Code
                  </TableHead>
                  <TableHead className="px-10 py-5 text-right text-[11px] font-black text-slate-500 uppercase tracking-widest w-40">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-32 text-center">
                      <div className="flex flex-col items-center justify-center gap-4">
                        <Loader2 className="h-14 w-14 text-blue-600 animate-spin" />
                        <p className="text-sm font-black text-slate-400 uppercase tracking-[0.3em]">
                          Loading Package Types...
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : displayItems.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-32 text-center text-slate-400 font-black uppercase tracking-widest text-sm"
                    >
                      No Package Types Found
                    </TableCell>
                  </TableRow>
                ) : (
                  displayItems.map((item, idx) => (
                    <TableRow
                      key={item.id}
                      className="hover:bg-blue-50/30 transition-all duration-300 border-b border-slate-100 last:border-0 group"
                    >
                      <TableCell className="px-8 py-5 font-black text-slate-400 text-sm">
                        {(page - 1) * PAGE_SIZE + idx + 1}
                      </TableCell>
                      <TableCell className="px-6 py-5 font-black text-slate-900 text-sm tracking-tight uppercase">
                        {item.packageName || "---"}
                      </TableCell>
                      <TableCell className="px-6 py-5">
                        <Badge
                          variant="outline"
                          className="bg-slate-50 text-slate-600 border-slate-200 font-black text-xs px-3 py-1 rounded-lg uppercase tracking-wider"
                        >
                          {item.packageCode || "---"}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-10 py-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 rounded-2xl bg-slate-50/80 text-slate-400 shadow-lg shadow-slate-300 hover:bg-blue-600 hover:text-white transition-all duration-300 border border-slate-100/50"
                            onClick={() => handleOpenEdit(item)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-10 w-10 rounded-2xl bg-slate-50/80 text-slate-400 shadow-lg shadow-slate-300 hover:bg-red-600 hover:text-white transition-all duration-300 border border-slate-100/50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-[2rem] border-0 shadow-2xl p-0 overflow-hidden bg-white max-w-md">
                              <div className="bg-rose-600 py-8 w-full flex items-center justify-center gap-2 shadow-inner relative overflow-hidden">
                                <Trash2 className="w-10 h-10 text-white animate-in zoom-in-50 duration-500 relative z-10" />
                                <AlertDialogTitle className="text-xl font-black text-white tracking-tight relative z-10">
                                  Confirm Delete
                                </AlertDialogTitle>
                              </div>
                              <div className="p-8 text-center flex flex-col items-center">
                                <AlertDialogHeader>
                                  <AlertDialogDescription className="body-strong text-slate-500 pt-2 text-sm leading-relaxed max-w-xs mx-auto">
                                    Are you sure you want to delete the package
                                    type{" "}
                                    <strong className="text-slate-900 font-bold">
                                      "{item.packageName}"
                                    </strong>
                                    ?
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <div className="flex gap-4 w-full mt-8">
                                  <AlertDialogCancel className="rounded-xl border-slate-200 font-bold flex-1 h-12 text-slate-600 hover:bg-slate-50">
                                    Cancel
                                  </AlertDialogCancel>
                                  <AlertDialogAction
                                    className="bg-rose-600 hover:bg-rose-700 font-bold rounded-xl px-8 flex-1 h-12 text-white shadow-lg shadow-rose-100 transition-all active:scale-95"
                                    onClick={() => handleDelete(item.id)}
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

          {/* Pagination Section */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-10 py-8 bg-slate-50/50 border-t border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center border border-slate-100">
                  <RefreshCw className="w-5 h-5 text-blue-400" />
                </div>
                <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                  Showing page <span className="text-blue-600">{page}</span> of{" "}
                  <span className="text-blue-600">{totalPages}</span>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  disabled={page === 1 || loading}
                  onClick={() => setPage((p) => p - 1)}
                  className="h-12 px-8 rounded-2xl border-0 bg-white hover:bg-blue-50 text-blue-600 font-black text-[10px] uppercase tracking-widest shadow-lg shadow-slate-100 transition-all active:scale-95 disabled:opacity-30"
                >
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  disabled={page === totalPages || loading}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-12 px-8 rounded-2xl border-0 bg-white hover:bg-blue-50 text-blue-600 font-black text-[10px] uppercase tracking-widest shadow-lg shadow-slate-100 transition-all active:scale-95 disabled:opacity-30"
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden border-0 shadow-2xl bg-white rounded-[2rem] flex flex-col">
          <DialogHeader className="px-7 py-6 shrink-0 bg-slate-950 text-white relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950 to-blue-950" />
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <DialogTitle className="text-lg font-black tracking-tight text-white uppercase">
                  {editId ? "Edit Package Type" : "Add Package Type"}
                </DialogTitle>
                <p className="text-blue-400 text-[10px] mt-0.5 font-bold uppercase tracking-widest opacity-80">
                  SAP Master Config Item
                </p>
              </div>
              <Archive className="w-6 h-6 text-white opacity-30 animate-pulse" />
            </div>
          </DialogHeader>

          <form
            onSubmit={handleSubmit}
            className="flex-1 flex flex-col"
            autoComplete="off"
          >
            <div className="p-7 space-y-6">
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-600 uppercase tracking-wider pl-0.5">
                  Package Type Name
                </Label>
                <Input
                  placeholder="e.g. Standard Carton Box"
                  className="rounded-xl h-12 bg-slate-50 border-slate-200 font-bold text-sm text-slate-900 transition-all focus:bg-white focus:ring-4 focus:ring-blue-50"
                  value={formData.packageName}
                  onChange={(e) =>
                    setFormData({ ...formData, packageName: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-600 uppercase tracking-wider pl-0.5">
                  Package Type Code
                </Label>
                <Input
                  placeholder="e.g. STD-CTN-BX"
                  className="rounded-xl h-12 bg-slate-50 border-slate-200 font-bold text-sm text-slate-900 transition-all focus:bg-white focus:ring-4 focus:ring-blue-50 uppercase"
                  value={formData.packageCode}
                  onChange={(e) =>
                    setFormData({ ...formData, packageCode: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <div className="px-7 py-5 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3 shrink-0">
              <Button
                type="button"
                variant="ghost"
                className="h-12 px-6 rounded-xl text-slate-400 font-black uppercase tracking-widest text-[10px] hover:bg-white"
                onClick={() => setIsOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="h-12 px-8 rounded-xl bg-blue-600 text-white hover:bg-blue-700 font-black uppercase tracking-widest text-[10px] shadow-lg shadow-blue-100 active:scale-95 disabled:opacity-40 transition-all flex items-center gap-2"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin h-4 w-4" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Save Config</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PackageTypeMaster;
