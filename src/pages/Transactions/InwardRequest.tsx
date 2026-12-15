import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui";
import { Input } from "@/components/ui";
import { Button } from "@/components/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import {
  Search,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  Package,
  Loader2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAppDispatch, useAppSelector } from "@/app/store";
import { handleFetchInwardRequests } from "@/app/manager/requestManager";

const InwardRequest = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: inwardData, loading } = useAppSelector(
    (state) => state.request.inward,
  );
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    dispatch(handleFetchInwardRequests({ page: 1, size: 50 }));
  }, [dispatch]);

  return (
    <div className="space-y-6 animate-in fade-in duration-700 pb-10">
      {/* Filters Area */}
      <Card className="border border-[#EBD5E8] shadow-sm shadow-[#A74A8C]/10 rounded-3xl overflow-hidden bg-white">
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="relative w-2/3">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A74A8C]" />
              <Input
                placeholder="Search by Document, Item, or Partner..."
                className="pl-11 h-12 rounded-2xl bg-[#FDF6FC] border-[#EBD5E8] hover:border-[#A74A8C] focus-visible:ring-[#A74A8C] transition-all text-sm font-medium"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-0 bg-[#F9EDF6] rounded-2xl px-2 h-12 border border-[#DDB9D7]">
              <div className="flex items-center px-2">
                <Input
                  type="text"
                  placeholder="From: YYYY-MM-DD"
                  className="w-[180px] h-9 border-0 bg-transparent focus-visible:ring-0 text-[13px] font-medium text-slate-600"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
                <Calendar className="h-4 w-4 text-[#A74A8C] ml-1" />
              </div>
              <div className="w-px h-6 bg-[#DDB9D7] mx-2" />
              <div className="flex items-center px-2">
                <Input
                  type="text"
                  placeholder="To: YYYY-MM-DD"
                  className="w-[180px] h-9 border-0 bg-transparent focus-visible:ring-0 text-[13px] font-medium text-slate-600"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
                <Calendar className="h-4 w-4 text-[#A74A8C] ml-1" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card className="border border-[#EBD5E8] shadow-2xl shadow-[#A74A8C]/10 rounded-[2rem] overflow-hidden bg-white">
        <CardContent className="p-0 relative">
          <Table className="min-w-max border-collapse">
            <TableHeader>
              <TableRow className="bg-[#F9EDF6] hover:bg-[#F9EDF6] border-b border-[#EBD5E8]">
                <TableHead className="label-bold !text-[#5C2457] px-8 py-5 tracking-widest uppercase text-left whitespace-nowrap">
                  ID
                </TableHead>
                <TableHead className="label-bold !text-[#5C2457] px-4 tracking-widest uppercase text-left whitespace-nowrap">
                  DocEntry
                </TableHead>
                <TableHead className="label-bold !text-[#5C2457] px-4 tracking-widest uppercase text-left whitespace-nowrap">
                  Doc Number
                </TableHead>
                <TableHead className="label-bold !text-[#5C2457] px-4 tracking-widest uppercase text-left whitespace-nowrap">
                  Card Code
                </TableHead>
                <TableHead className="label-bold !text-[#5C2457] px-4 tracking-widest uppercase text-left whitespace-nowrap">
                  Card Name
                </TableHead>
                <TableHead className="label-bold !text-[#5C2457] px-4 tracking-widest uppercase text-center whitespace-nowrap">
                  Doc Date
                </TableHead>
                <TableHead className="label-bold !text-[#5C2457] px-6 tracking-widest uppercase text-center whitespace-nowrap">
                  Line
                </TableHead>
                <TableHead className="label-bold !text-[#5C2457] px-4 tracking-widest uppercase text-left whitespace-nowrap">
                  Item Code
                </TableHead>
                <TableHead className="label-bold !text-[#5C2457] px-4 tracking-widest uppercase text-left whitespace-nowrap">
                  Item Name
                </TableHead>
                <TableHead className="label-bold !text-[#5C2457] px-4 tracking-widest uppercase text-left whitespace-nowrap">
                  Warehouse
                </TableHead>
                <TableHead className="label-bold !text-[#5C2457] px-4 tracking-widest uppercase text-left whitespace-nowrap">
                  Batch No
                </TableHead>
                <TableHead className="label-bold !text-[#5C2457] px-4 tracking-widest uppercase text-right whitespace-nowrap">
                  Available Qty
                </TableHead>
                <TableHead className="label-bold !text-[#5C2457] px-4 tracking-widest uppercase text-right whitespace-nowrap">
                  Put Qty
                </TableHead>
                <TableHead className="label-bold !text-[#5C2457] px-8 tracking-widest uppercase text-right whitespace-nowrap pr-10">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={14} className="h-64 text-center">
                    <div className="flex flex-col items-center justify-center gap-4">
                      <Loader2 className="h-10 w-10 text-[#A74A8C] animate-spin" />
                      <p className="caption-small !text-slate-400 uppercase tracking-widest font-black">
                        Syncing Requests...
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : inwardData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={14} className="h-64 text-center">
                    <div className="flex flex-col items-center justify-center opacity-40">
                      <Package className="h-16 w-16 mb-4 text-[#DDB9D7]" />
                      <p className="heading-section !text-xl text-slate-400">
                        NO INWARD DOCUMENTS FOUND
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                inwardData.map((row: any) => (
                  <TableRow
                    key={row.id}
                    className="hover:bg-[#FDF6FC] border-b border-[#F3E5F0] last:border-0 transition-all duration-300 group"
                  >
                    <td className="px-8 py-5 text-[12px] font-black text-slate-400 font-mono">
                      #{row.id}
                    </td>
                    <td className="px-4 font-bold text-slate-900 tabular-nums">
                      {row.inwardheader?.docentry || row.doc_entry || "-"}
                    </td>
                    <td className="px-4 font-black text-[#A74A8C] tabular-nums">
                      <span className="px-2.5 py-1 bg-[#F9EDF6] rounded-lg shadow-sm border border-[#EBD5E8]">
                        {row.inwardheader?.docnum || row.docnum || "-"}
                      </span>
                    </td>
                    <td className="px-4 text-slate-500 label-bold !tracking-wide">
                      {row.inwardheader?.cardcode || row.cardcode || "-"}
                    </td>
                    <td className="px-4 text-slate-800 font-black !text-[12px] truncate max-w-[180px]">
                      {row.inwardheader?.cardname || row.cardname || "-"}
                    </td>
                    <td className="px-4 text-slate-500 font-bold text-center tabular-nums text-[12px] whitespace-nowrap">
                      {row.inwardheader?.docdate || row.docdate || "-"}
                    </td>
                    <td className="px-6 text-center font-black text-slate-400 tabular-nums">
                      {row.lineid || "-"}
                    </td>
                    <td className="px-4 font-black text-[#A74A8C] text-[12px]">
                      {row.itemcode || row.item_code}
                    </td>
                    <td className="px-4 text-slate-600 font-bold text-[12px] truncate max-w-[200px]">
                      {row.name || row.item_description}
                    </td>
                    <td className="px-4 font-black text-slate-800 text-[12px]">
                      {row.whscode || row.whs_code}
                    </td>
                    <td className="px-4 text-slate-400 label-bold !tracking-tight">
                      {row.batchnumber || row.batch_number || "N/A"}
                    </td>
                    <td className="px-4 text-right font-black text-slate-900 tabular-nums">
                      {row.quantity || 0}
                    </td>
                    <td className="px-4 text-right">
                      <span className="px-4 py-1.5 bg-[#F9EDF6] rounded-xl font-black !text-[#5C2457] tabular-nums border border-[#DDB9D7]">
                        {row.putQty || 0}
                      </span>
                    </td>
                    <td className="px-8 text-right pr-10">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 rounded-xl shadow-lg shadow-[#A74A8C]/10 bg-[#F9EDF6] text-[#A74A8C] hover:bg-gradient-to-r hover:from-[#A74A8C] hover:to-[#A62E9C] hover:text-white transition-all duration-300 shadow-sm border border-[#EBD5E8]"
                        onClick={() =>
                          navigate(
                            `/transactions/tasks/${row.id}?type=request&reqType=inward`,
                          )
                        }
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </td>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Static Pagination Information */}
      <div className="flex items-center justify-end px-6 pt-2">
        <div className="flex gap-2 opacity-50 cursor-not-allowed">
          <Button
            variant="outline"
            size="sm"
            className="rounded-2xl px-8 h-12 border-[#DDB9D7] text-[#5C2457] font-bold pointer-events-none"
            disabled
          >
            <ChevronLeft className="h-4 w-4 mr-2" /> PREV
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-2xl px-8 h-12 border-[#DDB9D7] text-[#5C2457] font-bold pointer-events-none"
            disabled
          >
            NEXT <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default InwardRequest;