
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Eye,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Box,
  Calendar,
} from "lucide-react";
import {
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Button,
  Badge,
} from "@/components/ui";
import { useAppSelector, useAppDispatch } from "@/app/store";
import { handleFetchDispatchHistory } from "@/app/manager/dispatchManager";
import config from "./DispatchConfig.json";

export const DispatchHistory = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const {
    data: storeData,
    loading,
    totalCount: storeTotalCount,
  } = useAppSelector((state) => state.dispatch);

  const [page, setPage] = useState(1);
  const pageSize = 15;

  const dispatchData = Array.isArray(storeData) ? storeData : [];

  useEffect(() => {
    dispatch(
      handleFetchDispatchHistory({
        page,
        size: pageSize,
        search: "",
      }),
    );
  }, [dispatch, page]);

  // Pagination calculation
  const totalRecords = Number(storeTotalCount) || 0;

  // Always keep at least one page visible
  const totalPages = Math.max(
    1,
    Math.ceil(totalRecords / pageSize),
  );

  const startPage = Math.max(
    1,
    Math.min(page - 2, totalPages - 4),
  );

  const endPage = Math.min(
    totalPages,
    Math.max(page + 2, 5),
  );

  const visiblePages = Array.from(
    { length: endPage - startPage + 1 },
    (_, index) => startPage + index,
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-10">
      {/* Main Table */}
      <Card className="border border-[#A74A8C]/20 shadow-2xl rounded-[3rem] bg-white overflow-hidden relative">
        <CardContent className="p-0">
          <div className="overflow-x-auto scrollbar-premium scrollbar-thin scrollbar-thumb-[#A74A8C]/30">
            <Table className="min-w-full">
              <TableHeader className="bg-[#A74A8C]/5">
                <TableRow className="border-b-2 border-[#A74A8C]/20">
                  <TableHead className="label-bold px-6 py-5 text-left whitespace-nowrap">
                    {config.strings.table.id}
                  </TableHead>

                  <TableHead className="label-bold px-4 py-5 text-left hover:text-[#A74A8C] transition-colors cursor-help whitespace-nowrap">
                    {config.strings.table.docNo}
                  </TableHead>

                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap">
                    {config.strings.table.putawayType}
                  </TableHead>

                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap">
                    {config.strings.table.cardName}
                  </TableHead>

                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap">
                    {config.strings.table.docDate}
                  </TableHead>

                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap">
                    {config.strings.table.itemCode}
                  </TableHead>

                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap">
                    {config.strings.table.totalQty}
                  </TableHead>

                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap">
                    {config.strings.table.filledQty}
                  </TableHead>

                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap">
                    {config.strings.table.remainingQty}
                  </TableHead>

                  <TableHead className="label-bold px-10 py-5 text-right pr-6 whitespace-nowrap">
                    {config.strings.table.actions}
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={10} className="h-64 text-left">
                      <div className="flex flex-col items-center justify-center gap-4">
                        <Loader2 className="h-12 w-12 text-[#A74A8C] animate-spin" />
                        <p className="label-bold !text-slate-400">
                          Loading Dispatch History...
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : dispatchData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="h-64 text-left">
                      <div className="flex flex-col items-center justify-center gap-4 opacity-20">
                        <Box className="h-20 w-20 text-slate-400" />
                        <p className="text-xl font-black text-slate-400 uppercase">
                          {config.strings.noRecords}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  dispatchData.map((row, idx) => {
                    // Access legacy API fields not declared in DispatchHistoryDTO.
                    const rowData = row as unknown as Record<string, unknown>;

                    const putawayType = Number(rowData.putaway_type);
                    const docDate = rowData.docdate;
                    const totalQuantity = rowData.total_quntity;
                    const filledQuantity = rowData.filled_quntity;
                    const remainingQuantity = rowData.remaining_quntity;

                    return (
                      <TableRow
                        key={row.ID}
                        className="hover:bg-[#A74A8C]/5 transition-all duration-300 group cursor-default border-b border-[#A74A8C]/10 text-left"
                      >
                        <td className="px-6 py-5 label-bold !text-slate-400 whitespace-nowrap text-left">
                          {(page - 1) * pageSize + idx + 1}
                        </td>

                        <td className="px-4 py-5 text-left">
                          <span className="text-sm font-black text-[#A74A8C] bg-[#A74A8C]/10 rounded-lg whitespace-nowrap">
                            {row.docnum}
                          </span>
                        </td>

                        <td className="px-4 py-5 text-left">
                          <Badge
                            className={`label-bold !tracking-wide px-3 py-1 rounded-lg border transition-all hover:scale-105 duration-300 ${
                              putawayType === 1
                                ? "bg-emerald-50 text-emerald-700 border-emerald-100 shadow-sm shadow-emerald-50"
                                : putawayType === 2
                                  ? "bg-[#A74A8C]/10 text-[#A74A8C] border-[#A74A8C]/20 hover:bg-[#A74A8C] hover:text-white shadow-sm shadow-[#A74A8C]/10"
                                  : "bg-slate-50 text-slate-700 hover:bg-[#A74A8C] hover:text-white border-slate-200"
                            }`}
                          >
                            {putawayType === 1
                              ? "INWARD"
                              : putawayType === 2
                                ? "OUTWARD"
                                : "N/A"}
                          </Badge>
                        </td>

                        <td className="px-4 py-5 text-sm font-black text-slate-800 whitespace-nowrap text-left">
                          {row.cardname}
                        </td>

                        <td className="px-4 py-5 whitespace-nowrap text-left">
                          <div className="flex items-center gap-2 text-slate-600">
                            <Calendar className="h-3 w-3 text-[#A74A8C]" />
                            <span className="text-xs font-bold tabular-nums">
                              {docDate == null ? "" : String(docDate)}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-5 text-sm font-black text-[#A74A8C] tabular-nums uppercase text-left whitespace-nowrap">
                          {row.ITEM_CODE}
                        </td>

                        <td className="px-4 py-5 text-left font-black text-slate-900 tabular-nums whitespace-nowrap">
                          {totalQuantity == null ? "" : String(totalQuantity)}
                        </td>

                        <td className="px-4 py-5 text-left whitespace-nowrap">
                          <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-lg font-black tabular-nums">
                            {filledQuantity == null ? "" : String(filledQuantity)}
                          </span>
                        </td>

                        <td className="px-4 py-5 text-left whitespace-nowrap">
                          <span className="bg-rose-50 text-rose-700 px-3 py-1 rounded-lg font-black tabular-nums">
                            {remainingQuantity == null ? "" : String(remainingQuantity)}
                          </span>
                        </td>

                        <td className="px-10 py-5 text-right pr-6">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 rounded-2xl bg-[#A74A8C]/10 shadow-lg shadow-[#A74A8C]/10 text-[#A74A8C] hover:bg-[#A62E9C] hover:text-white transition-all duration-300 shadow-sm border border-[#A74A8C]/20"
                            onClick={() =>
                              navigate(
                                `/transactions/tasks/${row.ID}?type=dispatch`,
                              )
                            }
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </td>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="p-8 border-t border-[#A74A8C]/15 flex flex-col md:flex-row items-center justify-between gap-6">

            {/* Total Records */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="h-10 px-4 rounded-xl border border-[#A74A8C]/20 bg-[#A74A8C]/5 hover:bg-white flex items-center gap-3 transition-all cursor-default pointer-events-none group shadow-sm"
              >
                <div className="flex items-center gap-2.5">
                  <span className="label-bold text-slate-400 text-[11px] uppercase tracking-widest font-black leading-none pt-0.5">
                    {config.strings.totalRecords}
                  </span>

                  <div className="h-6 px-2.5 bg-gradient-to-r from-white to-[#A62E9C] group-hover:to-[#A74A8C] text-[#D8B667] rounded-[6px] flex items-center justify-center font-black text-xs tabular-nums shadow-md shadow-[#A74A8C]/20 transition-colors">
                    {totalRecords}
                  </div>
                </div>
              </Button>
            </div>

            {/* Page Navigation - Always Visible */}
            <div className="flex items-center gap-2">

              {/* First Page */}
              <Button
                variant="outline"
                className="h-12 w-12 rounded-2xl border-2 border-[#A74A8C]/20 p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95"
                disabled={page <= 1 || loading}
                onClick={() => setPage(1)}
              >
                <ChevronsLeft className="icon-sm text-[#A74A8C]" />
              </Button>

              {/* Previous Page */}
              <Button
                variant="outline"
                className="h-12 w-12 rounded-2xl border-2 border-[#A74A8C]/20 p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-6 w-6 text-[#A74A8C]" />
              </Button>

              {/* Page Numbers */}
              <div className="flex items-center gap-2 px-4">
                {visiblePages.map((p) => (
                  <Button
                    key={p}
                    variant={page === p ? "default" : "ghost"}
                    className={`h-10 w-10 rounded-xl font-black text-xs ${
                      page === p
                        ? "bg-gradient-to-r from-white to-[#A62E9C] text-[#D8B667] shadow-md shadow-[#A74A8C]/20"
                        : "text-slate-400 hover:text-[#A74A8C]"
                    }`}
                    disabled={loading}
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </Button>
                ))}
              </div>

              {/* Next Page */}
              <Button
                variant="outline"
                className="h-12 w-12 rounded-2xl border-2 border-[#A74A8C]/20 p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95"
                disabled={page >= totalPages || loading}
                onClick={() =>
                  setPage((p) => Math.min(totalPages, p + 1))
                }
              >
                <ChevronRight className="h-6 w-6 text-[#A74A8C]" />
              </Button>

              {/* Last Page */}
              <Button
                variant="outline"
                className="h-12 w-12 rounded-2xl border-2 border-[#A74A8C]/20 p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95"
                disabled={page >= totalPages || loading}
                onClick={() => setPage(totalPages)}
              >
                <ChevronsRight className="icon-sm text-[#A74A8C]" />
              </Button>

            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DispatchHistory;

