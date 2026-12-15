
import { useState, useEffect } from "react";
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
  Eye,
  Pencil,
  Trash2,
  Search,
  Plus,
  Download,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Layers,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui";
import { useDebounce } from "@/hooks/use-debounce";
import { useAppDispatch, useAppSelector } from "@/app/store";
import {
  handleFetchFloors,
  handleDeleteFloor,
} from "@/app/manager/floorManager";
import { downloadCSV } from "@/core/utils/csvHelper";
import config from "./FloorConfig.json";
import DetailPopup from "./DetailPopup";

const PAGE_SIZE = 10;

export const FloorMaster = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: floors, loading } = useAppSelector((state) => state.floor);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [page, setPage] = useState(1);
  const [selectedFloor, setSelectedFloor] = useState<any>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  useEffect(() => {
    dispatch(handleFetchFloors(1));
  }, [dispatch]);

  const handleDelete = async (id: number) => {
    await dispatch(handleDeleteFloor(id));
  };

  const filteredFloors = floors.filter(
    (f) =>
      f.floor_Name?.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      f.barcode?.toLowerCase().includes(debouncedSearch.toLowerCase()),
  );

  const totalCount = filteredFloors.length;
  const displayFloors = filteredFloors.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  const handleExport = () => {
    const exportData = filteredFloors.map((f) => ({
      ID: f.id,
      "Floor Name": f.floor_Name,
    }));
    downloadCSV(
      exportData,
      `Floor_Master_${new Date().toISOString().split("T")[0]}`,
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700 pb-10">
      <Card className="border-1 border-[#DDB9D7] shadow-lg shadow-[#A74A8C]/20 rounded-2xl overflow-hidden bg-white">
        <CardContent className="p-3 flex flex-col lg:flex-row items-center justify-between gap-4">
          <div className="relative w-full lg:w-2/5 shrink-0">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 icon-sm text-[#A74A8C]" />
            <Input
              placeholder={config.strings.searchPlaceholder}
              className="pl-12 h-12 rounded-xl bg-[#FDF6FC] border-[#DDB9D7] hover:bg-white focus:bg-white focus:ring-4 focus:ring-[#A62E9C]/20 transition-all body-main !text-sm w-full"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 justify-end w-full lg:w-auto">
            <Button
              variant="outline"
              className="rounded-xl h-12 px-6 body-strong border-[#DDB9D7] text-[#A74A8C] flex items-center gap-2 hover:bg-[#F9EDF6] transition-all"
              onClick={handleExport}
            >
              <Download className="icon-sm text-[#A74A8C]" />{" "}
              {config.strings.exportBtn}
            </Button>
            <Button
              className="rounded-xl bg-gradient-to-r from-white to-[#A62E9C] hover:from-[#A74A8C] hover:to-[#A62E9C] h-12 px-6 body-strong text-[#D8B667] flex items-center gap-2 shadow-lg shadow-[#A62E9C]/20 transition-all active:scale-95"
              onClick={() => navigate("/masters/floors/create")}
            >
              <Plus className="icon-sm" /> {config.strings.addBtn}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-1 border-[#DDB9D7] shadow-lg shadow-[#A74A8C]/20 rounded-2xl bg-white overflow-hidden relative">
        <CardContent className="p-0">
          <div className="overflow-x-auto scrollbar-premium scrollbar-thin scrollbar-thumb-[#DDB9D7]">
            <Table className="min-w-full">
              <TableHeader>
                <TableRow className="bg-[#F9EDF6] border-b border-[#DDB9D7] hover:bg-[#F9EDF6]">
                  <TableHead className="label-bold px-6 py-5 text-left whitespace-nowrap text-[#A62E9C]">
                    {config.strings.table.id}
                  </TableHead>
                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap text-[#A62E9C]">
                    Floor Name
                  </TableHead>
                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap text-[#A62E9C]">
                    {config.strings.table.barcode}
                  </TableHead>
                  <TableHead className="label-bold px-10 py-5 text-right pr-6 whitespace-nowrap text-[#A62E9C]">
                    {config.strings.table.actions}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-96 text-left">
                      <div className="flex flex-col items-center justify-center gap-4">
                        <Loader2 className="h-12 w-12 text-[#A62E9C] animate-spin" />
                        <p className="label-bold !text-[#A74A8C]">
                          Loading Floor Data...
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : displayFloors.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-96 text-left">
                      <div className="flex flex-col items-center justify-center gap-4 opacity-20">
                        <Layers className="h-20 w-20 text-[#A74A8C]" />
                        <p className="text-xl font-black text-[#A74A8C] uppercase">
                          No floors defined
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  displayFloors.map((floor, idx) => (
                    <TableRow
                      key={floor.id}
                      className="hover:bg-[#F9EDF6] transition-all duration-300 group cursor-default border-b border-[#F0DDED] text-left"
                    >
                      <td className="px-6 py-5 label-bold !text-[#A74A8C] whitespace-nowrap text-left">
                        {(page - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td className="px-4 py-5 text-sm font-black text-[#A62E9C] whitespace-nowrap text-left">
                        {floor.floor_Name || "-"}
                      </td>
                      <td className="px-4 py-5 text-sm font-black text-[#A62E9C] whitespace-nowrap text-left">
                        {floor.barcode || "-"}
                      </td>
                      <td className="px-10 py-5 text-right pr-6">
                        <div className="flex items-center justify-end gap-2">
                          {/* <Button
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 rounded-2xl bg-slate-50/80 text-slate-400 shadow-lg shadow-slate-300 hover:bg-orange-500 hover:text-white transition-all duration-300 shadow-sm border border-slate-100/50"
                            onClick={() =>
                              navigate(`/masters/floors/${floor.id}/edit`)
                            }
                          >
                            <Pencil className="h-4 w-4" />
                          </Button> */}
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-10 w-10 rounded-2xl bg-[#FDF6FC] text-[#A74A8C] shadow-lg shadow-[#A74A8C]/10 hover:bg-[#A62E9C] hover:text-white transition-all duration-300 shadow-sm border border-[#DDB9D7]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-[2rem] border border-[#DDB9D7] shadow-2xl p-0 overflow-hidden bg-white">
                              <div className="bg-gradient-to-r from-[#A74A8C] to-[#A62E9C] py-8 w-full flex items-center justify-center gap-2 shadow-inner relative overflow-hidden">
                                <Trash2 className="icon-xl text-white animate-in zoom-in-50 duration-500 relative z-10" />
                                <AlertDialogTitle className="text-2xl font-black text-white tracking-tight relative z-10">
                                  {config.strings.deleteAlert.title}
                                </AlertDialogTitle>
                              </div>
                              <div className="p-10 text-center flex flex-col items-center">
                                <AlertDialogHeader>
                                  <AlertDialogDescription className="body-strong text-[#A74A8C] pt-2 text-[15px] leading-relaxed  mx-auto">
                                    {config.strings.deleteAlert.descriptionTemplate.replace(
                                      "{value}",
                                      floor.floor_Name,
                                    )}
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <div className="flex gap-4 w-full mt-10">
                                  <AlertDialogCancel className="rounded-xl border-[#DDB9D7] body-strong flex-1 h-12 text-[#A74A8C] hover:bg-[#F9EDF6]">
                                    {config.strings.deleteAlert.cancelBtn}
                                  </AlertDialogCancel>
                                  <AlertDialogAction
                                    className="bg-[#A62E9C] hover:bg-[#A74A8C] body-strong rounded-xl px-10 flex-1 h-12 text-white shadow-lg shadow-[#A62E9C]/20 transition-all active:scale-95"
                                    onClick={() => handleDelete(floor.id)}
                                  >
                                    {config.strings.deleteAlert.confirmBtn}
                                  </AlertDialogAction>
                                </div>
                              </div>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </td>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="p-8 border-t border-[#DDB9D7] flex flex-col md:flex-row items-center justify-between gap-6">
            <Badge className="h-10 px-4 rounded-xl border-1 border-[#A62E9C] bg-gradient-to-r from-[#A74A8C] to-[#A62E9C] text-[#D8B667] label-bold uppercase tracking-widest text-[11px]">
              Total Records:{" "}
              <span className="ml-2 font-black text-[#D8B667]">{totalCount}</span>
            </Badge>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="h-12 w-12 rounded-2xl border-2 border-[#DDB9D7] p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95 hover:bg-[#F9EDF6]"
                disabled={page === 1 || loading}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-6 w-6 text-[#A74A8C]" />
              </Button>
              <Button
                variant="outline"
                className="h-12 w-12 rounded-2xl border-2 border-[#DDB9D7] p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95 hover:bg-[#F9EDF6]"
                disabled={page * PAGE_SIZE >= totalCount || loading}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-6 w-6 text-[#A74A8C]" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <DetailPopup
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        floor={selectedFloor}
      />
    </div>
  );
};

export default FloorMaster;
