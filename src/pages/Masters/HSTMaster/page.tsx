
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui";
import { Input } from "@/components/ui";
import { Button } from "@/components/ui";
import { Badge } from "@/components/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import {
  Plus,
  Smartphone,
  Search,
  Pencil,
  Trash2,
  Loader2,
  Eye,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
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
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/app/store";
import { handleFetchAllHST, handleDeleteHST } from "@/app/manager/hstManager";
import { clearAllHST, hstLoadStart } from "@/app/store/hstSlice";
import config from "./HSTConfig.json";

const parseDeviceName = (name: string) => {
  if (!name) return { section: "-", incharge: "-", zone: "-" };

  let section = "-";
  let incharge = "-";
  let zone = "-";

  const parts = name.split(/\s*-\s*/);
  if (parts.length > 1) {
    incharge = parts[1];
  }

  const mainPart = parts[0];
  const zoneMatch = mainPart.match(/\(([^)]+)\)/);
  if (zoneMatch) {
    zone = zoneMatch[1].replace(/[zZ]/g, "").trim();
    section = mainPart.replace(/\([^)]+\)/, "").trim();
  } else {
    section = mainPart.trim();
  }

  return { section, incharge, zone };
};

export const HSTMaster = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const {
    data: devices,
    loading,
    totalCount,
  } = useAppSelector((state) => state.hst);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  useEffect(() => {
    dispatch(handleFetchAllHST({ page, size: PAGE_SIZE }));
    return () => {
      dispatch(clearAllHST());
    };
  }, [dispatch, page]);

  const handleView = (id: number) => {
    navigate(`/masters/hst/${id}?type=hst`);
  };

  const handleDelete = async (id: number) => {
    const success = await dispatch(handleDeleteHST(id));
    if (success) {
      toast.success("Device deleted successfully");
      dispatch(handleFetchAllHST({ page, size: PAGE_SIZE }));
    }
  };

  const handleAdd = () => {
    navigate("/masters/hst/new/edit");
  };

  const handleEdit = (device: any) => {
    navigate(`/masters/hst/${device.id}/edit`);
  };

  const filteredDevices = devices.filter(
    (d) =>
      d.deviceSerialNumber.toLowerCase().includes(search.toLowerCase()) ||
      (d.deviceName &&
        d.deviceName.toLowerCase().includes(search.toLowerCase())) ||
      d.deviceType.toLowerCase().includes(search.toLowerCase()),
  );

  // Sort devices: Primarily by deviceName using natural numeric sorting (e.g. GIRI 8 -> GIRI 9 -> GIRI 10)
  const sortedDevices = [...filteredDevices].sort((a, b) => {
    const nameA = a.deviceName || "";
    const nameB = b.deviceName || "";
    return nameA.localeCompare(nameB, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });

  const handleRefresh = async () => {
    dispatch(hstLoadStart());
    await dispatch(handleFetchAllHST({ page, size: PAGE_SIZE }));
    toast.success("Device Master Refreshed Successfully");
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);
  const startPage = Math.max(1, Math.min(page - 2, totalPages - 4));
  const endPage = Math.min(totalPages, Math.max(page + 2, 5));

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-[#DDB9D7] shadow-lg shadow-[#A74A8C]/10">
        <div className="relative group flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A74A8C] group-focus-within:text-[#A62E9C] transition-colors" />
          <Input
            placeholder="Search By Device Name ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-11 pr-6 h-14 w-full rounded-2xl bg-white border-2 border-[#DDB9D7] shadow-md shadow-[#A74A8C]/10 text-[#A62E9C] placeholder:text-[#A74A8C]/60 focus-visible:ring-[#A62E9C]"
          />
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            onClick={handleRefresh}
            disabled={loading}
            className="h-14 px-6 rounded-2xl bg-white border-2 border-[#DDB9D7] text-[#A74A8C] hover:text-[#A62E9C] hover:border-[#A74A8C] hover:bg-[#F9EDF6] transition-all shadow-md group flex items-center gap-2 font-black text-[10px] uppercase tracking-widest"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-500"}`}
            />
            {loading ? "Refreshing..." : "Refresh"}
          </Button>

          <Button
            onClick={handleAdd}
            className="h-14 px-8 rounded-2xl bg-gradient-to-r from-white to-[#A62E9C] hover:from-[#F9EDF6] hover:to-[#A74A8C] font-black text-[#D8B667] border border-[#DDB9D7] flex items-center gap-3 transition-all active:scale-95 text-sm uppercase tracking-widest shadow-md shadow-[#A62E9C]/15"
          >
            <Plus className="h-5 w-5" /> Create Device
          </Button>
        </div>
      </div>

      <Card className="border border-[#DDB9D7] shadow-lg shadow-[#A74A8C]/10 rounded-2xl overflow-hidden bg-white relative">
        {loading && (
          <div className="absolute inset-0 bg-white/60 flex items-center justify-center z-20 backdrop-blur-[1px]">
            <Loader2 className="h-8 w-8 text-[#A62E9C] animate-spin" />
          </div>
        )}
        <CardContent className="p-0 overflow-x-auto">
          <Table className="min-w-[1000px]">
            <TableHeader>
              <TableRow className="bg-[#F9EDF6] hover:bg-[#F9EDF6] border-b border-[#DDB9D7]">
                <TableHead className="px-6 py-5 text-[10px] font-black text-[#A62E9C] uppercase tracking-widest">
                  {config.strings.table.slNo}
                </TableHead>
                <TableHead className="px-4 py-5 text-[10px] font-black text-[#A62E9C] uppercase tracking-widest">
                  {config.strings.table.deviceId}
                </TableHead>
                <TableHead className="px-4 py-5 text-[10px] font-black text-[#A62E9C] uppercase tracking-widest">
                  {config.strings.table.deviceName}
                </TableHead>
                <TableHead className="px-4 py-5 text-[10px] font-black text-[#A62E9C] uppercase tracking-widest">
                  {config.strings.table.brandName}
                </TableHead>
                <TableHead className="px-4 py-5 text-[10px] font-black text-[#A62E9C] uppercase tracking-widest">
                  Type
                </TableHead>
                <TableHead className="px-4 py-5 text-[10px] font-black text-[#A62E9C] uppercase tracking-widest">
                  Zone
                </TableHead>
                <TableHead className="px-4 py-5 text-[10px] font-black text-[#A62E9C] uppercase tracking-widest text-center">
                  Incharge
                </TableHead>
                <TableHead className="px-4 py-5 text-[10px] font-black text-[#A62E9C] uppercase tracking-widest text-center">
                  Section
                </TableHead>
                <TableHead className="px-6 py-5 text-[10px] font-black text-[#A62E9C] uppercase tracking-widest text-right">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedDevices.map((d: any, index: number) => {
                return (
                  <TableRow
                    key={d.id}
                    className="border-b border-[#F0DDED] hover:bg-[#FDF6FC] transition-colors group"
                  >
                    <TableCell className="px-6 py-4 text-sm font-black text-[#A74A8C]">
                      {(page - 1) * PAGE_SIZE + index + 1}
                    </TableCell>
                    <TableCell className="px-4 py-4 font-bold text-[#A62E9C] text-sm font-mono">
                      {d.deviceId || "-"}
                    </TableCell>
                    <TableCell className="px-4 py-4 font-black text-[#A62E9C] text-sm">
                      {d.deviceName || "-"}
                    </TableCell>
                    <TableCell className="px-4 py-4 text-sm font-bold text-[#A74A8C] uppercase">
                      {d.brandName || "-"}
                    </TableCell>
                    <TableCell className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Smartphone className="h-4 w-4 text-[#A74A8C]" />
                        <span className="text-sm font-bold text-[#A62E9C] uppercase">
                          {d.deviceType}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-4 text-sm font-bold text-[#A62E9C]">
                      {d.locations}
                    </TableCell>
                    <TableCell className="px-4 py-4 text-sm font-bold text-center text-[#A62E9C]">
                      {d.incharge}
                    </TableCell>
                    <TableCell className="px-4 py-4 text-sm font-bold text-center text-[#A62E9C]">
                      {d.section}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-9 w-9 rounded-xl bg-[#F9EDF6] border-2 border-[#DDB9D7] shadow-md shadow-[#A74A8C]/10 text-[#A62E9C] hover:bg-[#A74A8C] hover:text-white transition-all shadow-sm"
                          onClick={() => handleEdit(d)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-9 w-9 rounded-xl bg-[#F9EDF6] border-2 border-[#DDB9D7] shadow-md shadow-[#A74A8C]/10 text-[#A62E9C] hover:bg-[#A74A8C] hover:text-white transition-all shadow-sm"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="rounded-[2.5rem] border border-[#DDB9D7] shadow-2xl p-0 overflow-hidden bg-white">
                            <div className="bg-gradient-to-r from-[#A74A8C] to-[#A62E9C] py-10 flex flex-col items-center justify-center text-[#D8B667] gap-2">
                              <Trash2 className="h-12 w-12" />
                              <AlertDialogTitle className="text-2xl font-black uppercase tracking-tighter">
                                De-provision Device
                              </AlertDialogTitle>
                            </div>
                            <div className="p-10 space-y-8">
                              <AlertDialogDescription className="text-center font-black text-[#A74A8C] text-sm leading-relaxed">
                                Are you sure you want to remove{" "}
                                <span className="text-[#A62E9C] underline">
                                  {d.deviceId}
                                </span>{" "}
                                from the network? This action cannot be undone.
                              </AlertDialogDescription>
                              <div className="flex gap-4">
                                <AlertDialogCancel className="flex-1 h-14 rounded-2xl border-[#DDB9D7] text-[#A74A8C] font-black uppercase tracking-widest text-[10px] hover:bg-[#F9EDF6]">
                                  Abort
                                </AlertDialogCancel>
                                <AlertDialogAction
                                  className="flex-1 h-14 rounded-2xl bg-gradient-to-r from-white to-[#A62E9C] hover:from-[#F9EDF6] hover:to-[#A74A8C] text-[#D8B667] font-black uppercase tracking-widest text-[10px] shadow-lg shadow-[#A62E9C]/15 border border-[#DDB9D7]"
                                  onClick={() => handleDelete(d.id)}
                                >
                                  Confirm Removal
                                </AlertDialogAction>
                              </div>
                            </div>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
        <div className="p-8 border-t border-[#F0DDED] flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3 bg-gradient-to-r from-[#A74A8C] to-[#A62E9C] px-5 py-2.5 rounded-2xl border border-[#DDB9D7] shadow-lg shadow-[#A74A8C]/15">
            <span className="text-[10px] font-black text-[#D8B667] uppercase tracking-[0.2em] whitespace-nowrap">
              Total Devices
            </span>
            <span className="h-4 w-[2px] bg-[#D8B667]/50 rounded-full mx-1" />
            <span className="text-sm font-black text-white tabular-nums">
              {totalCount}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="h-12 w-12 rounded-2xl border-2 border-[#DDB9D7] bg-white p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95 hover:bg-[#F9EDF6] hover:border-[#A74A8C]"
              disabled={page === 1 || loading}
              onClick={() => setPage(1)}
            >
              <ChevronsLeft className="icon-sm text-[#A62E9C]" />
            </Button>
            <Button
              variant="outline"
              className="h-12 w-12 rounded-2xl border-2 border-[#DDB9D7] bg-white p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95 hover:bg-[#F9EDF6] hover:border-[#A74A8C]"
              disabled={page === 1 || loading}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="h-6 w-6 text-[#A62E9C]" />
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
                      className={`h-10 w-10 rounded-xl font-black text-xs ${page === p ? "bg-[#A74A8C] hover:bg-[#A62E9C] text-[#D8B667] shadow-md shadow-[#A74A8C]/20" : "text-[#A74A8C] hover:bg-[#F9EDF6] hover:text-[#A62E9C]"}`}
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
              className="h-12 w-12 rounded-2xl border-2 border-[#DDB9D7] bg-white p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95 hover:bg-[#F9EDF6] hover:border-[#A74A8C]"
              disabled={page === totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="h-6 w-6 text-[#A62E9C]" />
            </Button>
            <Button
              variant="outline"
              className="h-12 w-12 rounded-2xl border-2 border-[#DDB9D7] bg-white p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95 hover:bg-[#F9EDF6] hover:border-[#A74A8C]"
              disabled={page === totalPages || loading}
              onClick={() => setPage(totalPages)}
            >
              <ChevronsRight className="icon-sm text-[#A62E9C]" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default HSTMaster;
