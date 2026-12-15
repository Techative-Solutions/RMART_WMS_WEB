
import { useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  Package,
  Calendar,
  Warehouse,
  ClipboardCheck,
  Tag,
  Clock,
  History,
  TrendingUp,
  Box,
  Layers,
  MapPin,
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
import { useAppSelector } from "@/app/store";

const FlowthroughTransferDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: outwardData, loading } = useAppSelector(
    (state) => state.request.outward,
  );

  const headersForGrpo = useMemo(() => {
    return outwardData.filter(
      (h) => String(h.grpo_docentry).trim() === String(id).trim(),
    );
  }, [outwardData, id]);

  const headerData = useMemo(() => {
    if (headersForGrpo.length === 0) return null;

    const firstHeader = headersForGrpo[0];
    const combinedLines: any[] = [];

    headersForGrpo.forEach((h) => {
      (h.lines || []).forEach((line: any) => {
        // Ensure uniqueness by itemcode and lineid
        const isDuplicate = combinedLines.some(
          (el) =>
            String(el.itemcode).trim() === String(line.itemcode).trim() &&
            String(el.lineid).trim() === String(line.lineid).trim()
        );

        if (!isDuplicate) {
          combinedLines.push(line);
        }
      });
    });

    return {
      ...firstHeader,
      lines: combinedLines,
    };
  }, [headersForGrpo]);

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "---";
    return new Date(dateStr).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  if (loading && !headerData) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center gap-4">
        <Loader2 className="h-12 w-12 text-[#A74A8C] animate-spin" />
        <p className="label-bold !text-black font-black uppercase tracking-widest">
          Loading Line Items...
        </p>
      </div>
    );
  }

  if (!headerData) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center gap-4">
        <Package className="h-16 w-16 text-[#A74A8C]" />

        <p className="text-xl font-black text-black uppercase tracking-widest">
          Header Not Found
        </p>

        <Button
          onClick={() => navigate(-1)}
          variant="outline"
          className="rounded-2xl px-8 h-12 !bg-[#A74A8C] hover:!bg-[#842D70] !text-white !border-[#A74A8C] font-black text-[10px] uppercase tracking-widest"
          style={{
            backgroundColor: "#A74A8C",
            color: "#FFFFFF",
            borderColor: "#A74A8C",
          }}
        >
          Back to Headers
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700 bg-[#FDF6FC]/50 p-4 min-h-screen">

      {/* HEADER SECTION */}
      <div className="flex items-center justify-between px-8 py-6 bg-white shadow-md shadow-[#A74A8C]/10 rounded-[32px] w-full border border-[#EBD5E8]">
        <div className="flex items-center gap-6">
          <Button
            variant="ghost"
            size="icon"
            className="h-12 w-12 rounded-2xl !bg-[#A74A8C] !text-white hover:!bg-[#842D70] hover:!text-white transition-all shadow-sm active:scale-95"
            style={{
              backgroundColor: "#A74A8C",
              color: "#FFFFFF",
            }}
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-5 w-5 text-white" />
          </Button>

          <div className="space-y-1">
            <h1 className="text-2xl font-black text-black tracking-tight uppercase">
              Stock Transfer Details
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-6 pr-4">
          <div className="flex flex-col items-end">
            <span className="text-[9px] font-black text-black uppercase tracking-widest mb-1">
              Status
            </span>

            <Badge className="!bg-[#A74A8C] !text-white border-0 font-black uppercase text-[10px] px-4 py-1 rounded-lg">
              Flowthrough
            </Badge>
          </div>

          <div className="h-10 w-px bg-gray-200" />

          <div className="flex flex-col items-end">
            <span className="text-[9px] font-black text-black uppercase tracking-widest mb-1">
              Line Count
            </span>

            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-black" />

              <span className="text-2xl font-black text-black tabular-nums">
                {headerData.lines?.length || 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* LINE ITEMS TABLE */}
      <Card className="border border-gray-200 shadow-lg rounded-[40px] overflow-hidden bg-white">
        <CardContent className="p-0">
          <div className="overflow-x-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-[#A74A8C] hover:scrollbar-thumb-[#842D70]">
            <table className="w-full border-collapse min-w-[1000px]">
              <thead>
                <tr className="bg-gray-100">
                  <th className="px-8 py-5 text-left text-[11px] font-black text-black uppercase tracking-widest whitespace-nowrap">
                    SL No
                  </th>

                  <th className="px-6 py-5 text-left text-[11px] font-black text-black uppercase tracking-widest whitespace-nowrap">
                    Item Description
                  </th>

                  <th className="px-6 py-5 text-left text-[11px] font-black text-black uppercase tracking-widest whitespace-nowrap">
                    Item Code
                  </th>

                  <th className="px-6 py-5 text-left text-[11px] font-black text-black uppercase tracking-widest whitespace-nowrap">
                    Warehouse
                  </th>

                  <th className="px-6 py-5 text-center text-[11px] font-black text-black uppercase tracking-widest whitespace-nowrap">
                    Quantity
                  </th>
                </tr>
              </thead>

              <tbody className="bg-white">
                {(headerData.lines || []).map((line: any, idx: number) => (
                  <tr
                    key={line.id}
                    className="hover:bg-gray-50 transition-all duration-300 border-b border-gray-200 last:border-0 group"
                  >
                    <td className="px-8 py-5 font-black text-black font-mono text-sm">
                      {idx + 1}
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-black text-black uppercase tracking-tight group-hover:text-[#A74A8C] transition-colors">
                          {line.name}
                        </span>

                        <div className="flex items-center gap-2">
                          <Box className="w-3 h-3 text-black" />

                          <span className="text-[12px] font-bold text-black uppercase tracking-wider">
                            Line Reference: {line.lineid}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      <Badge
                        variant="outline"
                        className="!bg-gray-100 !text-black !border-gray-300 font-black text-sm px-3 py-1 rounded-lg"
                      >
                        {line.itemcode}
                      </Badge>
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center border border-gray-200">
                          <MapPin className="w-4 h-4 text-black" />
                        </div>

                        <div className="flex flex-col">
                          <span className="text-sm font-black text-black uppercase leading-none mb-1">
                            {line.whsname || "----"}
                          </span>

                          <span className="text-sm font-bold text-black uppercase tracking-tight">
                            Code: {line.whscode}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-5 text-center">
                      <span
                        className="text-sm font-black !text-white !bg-[#A74A8C] px-4 py-1.5 rounded-xl shadow-sm"
                        style={{
                          backgroundColor: "#A74A8C",
                          color: "#FFFFFF",
                        }}
                      >
                        {line.quantity || line.qty || line.openqty || line.openQty || line.open_qty || 0}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default FlowthroughTransferDetailPage;
