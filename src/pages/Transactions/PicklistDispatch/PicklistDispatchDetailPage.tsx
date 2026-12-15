import { useMemo, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  Package,
  Warehouse,
  Clock,
  TrendingUp,
  Box,
} from "lucide-react";
import { Card, CardContent, Button, Badge } from "@/components/ui";
import { useAppSelector, useAppDispatch } from "@/app/store";
import { handleFetchDispatchHistory } from "@/app/manager/dispatchManager";

const PicklistDispatchDetailPage = () => {
  const { whsCode } = useParams<{ whsCode: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: dispatchData, loading } = useAppSelector(
    (state) => state.dispatch,
  );

  useEffect(() => {
    if (dispatchData.length === 0) {
      dispatch(handleFetchDispatchHistory({ page: 1, size: 1000 }));
    }
  }, [dispatch, dispatchData.length]);

  const warehouseDetails = useMemo(() => {
    const filtered = dispatchData.filter((item) => {
      const whs = item.WHSCODE;
      const type = item.DISPATCH_TYPE;

      return (
        String(whs || "").toLowerCase() ===
          String(whsCode || "").toLowerCase() && Number(type) === 2
      );
    });

    // Deduplicate identical items to fix inflated counts
    const uniqueMap = new Map();
    filtered.forEach((item) => {
      const id = item.ID ?? "";
      const itemCode = item.ITEM_CODE ?? "";
      const carton = item.CARTON_BARCODE ?? "";
      const qty = item.QTY ?? 0;
      const lineNo = item.LINE_NO ?? "";
      const key = `${id}_${itemCode}_${carton}_${qty}_${lineNo}`;
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, item);
      }
    });
    return Array.from(uniqueMap.values());
  }, [dispatchData, whsCode]);

  const whsName =
    warehouseDetails[0]?.whsname ||
    warehouseDetails[0]?.WHSNAME ||
    "Mylapore - Sannadhi Street";

  const totalQty = warehouseDetails.reduce(
    (sum, item) => sum + Number(item.qty ?? item.QTY ?? 1),
    0,
  );
  const uniqueItemCount = new Set(
    warehouseDetails.map((i) => i.ITEM_CODE ?? i.item_code),
  ).size;

  const getSignatureText = (val: any) => {
    if (
      !val ||
      typeof val === "object" ||
      String(val) === "null" ||
      String(val).trim() === "" ||
      String(val) === "[object Object]"
    ) {
      return "---";
    }
    return String(val);
  };

  const formatTime = (timeStr: any) => {
    if (
      !timeStr ||
      typeof timeStr === "object" ||
      String(timeStr) === "null" ||
      String(timeStr).trim() === "" ||
      String(timeStr) === "[object Object]"
    ) {
      return "---";
    }
    try {
      const date = new Date(timeStr);
      if (isNaN(date.getTime())) return "---";
      return (
        date.toLocaleDateString("en-GB") +
        " " +
        date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      );
    } catch {
      return "---";
    }
  };

  // Group items by Carton Barcode
  const cartonGroups = useMemo(() => {
    const groups: { [barcode: string]: any[] } = {};
    warehouseDetails.forEach((item) => {
      const barcode =
        item.CARTON_BARCODE || item.carton_barcode || "Unassigned / No Box";
      if (!groups[barcode]) {
        groups[barcode] = [];
      }
      groups[barcode].push(item);
    });

    // Helper: parse last segment as DDMMYY date → Date value
    const parseBarcodeDate = (barcode: string): number => {
      const parts = barcode.split("-");
      const suffix = parts[parts.length - 1]; // e.g. "140726"
      if (!/^\d{6}$/.test(suffix)) return 0;
      const dd = suffix.slice(0, 2);
      const mm = suffix.slice(2, 4);
      const yy = suffix.slice(4, 6);
      const year = Number(yy) + 2000;
      const date = new Date(year, Number(mm) - 1, Number(dd));
      return isNaN(date.getTime()) ? 0 : date.getTime();
    };

    // Helper: extract numeric part from middle segment (e.g. CA007 → 7)
    const parseCartonNumber = (barcode: string): number => {
      const parts = barcode.split("-");
      if (parts.length >= 2) {
        const middle = parts[parts.length - 2]; // e.g. "CA007"
        return Number(middle.replace(/\D/g, "")) || 0;
      }
      return 0;
    };

    return Object.entries(groups)
      .map(([barcode, items]) => ({
        barcode,
        items,
        totalQty: items.reduce(
          (sum, item) => sum + Number(item.QTY ?? item.qty ?? 0),
          0,
        ),
        uniqueCount: new Set(items.map((i) => i.ITEM_CODE ?? i.item_code)).size,
      }))
      .sort((a, b) => {
        // Primary: date descending (newest first)
        const dateDiff = parseBarcodeDate(b.barcode) - parseBarcodeDate(a.barcode);
        if (dateDiff !== 0) return dateDiff;
        // Secondary: carton number ascending (CA001, CA002, ...)
        return parseCartonNumber(a.barcode) - parseCartonNumber(b.barcode);
      });
  }, [warehouseDetails]);

  const getStatusBadge = (status: any) => {
    const statusNum =
      status !== null && status !== undefined ? Number(status) : null;
    switch (statusNum) {
      case 1:
        return (
          <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-300 font-black uppercase text-[10px] px-2.5 py-1 rounded-lg">
            DISPATCHED
          </Badge>
        );
      case 2:
        return (
          <Badge className="bg-[#F9EDF6] text-[#A74A8C] border border-[#DDB9D7] font-black uppercase text-[10px] px-2.5 py-1 rounded-lg">
            CHECKED
          </Badge>
        );
      case 4:
        return (
          <Badge className="bg-amber-100 text-amber-850 border border-amber-300 font-black uppercase text-[10px] px-2.5 py-1 rounded-lg">
            SORTED
          </Badge>
        );
      default:
        return (
          <Badge className="bg-[#F9EDF6] text-[#5C2457] border border-[#DDB9D7] font-black uppercase text-[10px] px-2.5 py-1 rounded-lg">
            PENDING
          </Badge>
        );
    }
  };

  if (loading && warehouseDetails.length === 0) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center gap-4">
        <Loader2 className="h-12 w-12 text-[#A74A8C] animate-spin" />
        <p className="label-bold !text-slate-400">
          Loading Warehouse Breakdown...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 bg-[#FDF6FC]/50 p-4 min-h-full">
      {/* HEADER SECTION */}
      <div className="flex items-center justify-between px-8 py-5 bg-white border border-[#EBD5E8] shadow-md shadow-[#A74A8C]/10 rounded-3xl w-full">
        <div className="flex items-center gap-6">
          <Button
            variant="ghost"
            size="icon"
            className="h-12 w-12 rounded-2xl bg-[#F9EDF6] text-[#5C2457] shadow-lg shadow-[#A74A8C]/20 hover:bg-gradient-to-r hover:from-white hover:to-[#A62E9C] hover:text-[#D8B667] transition-all shadow-sm active:scale-95"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Warehouse className="w-7 h-7 text-[#A74A8C]" />
              <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase">
                {whsName}
              </h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 pr-4">
          <div className="flex flex-col items-end">
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">
              Carton Boxes
            </span>
            <div className="flex items-center gap-2">
              <Box className="w-5 h-5 text-[#A74A8C]" />
              <span className="text-xl font-black text-slate-900 tabular-nums">
                {cartonGroups.length}
              </span>
            </div>
          </div>
          <div className="h-10 w-px bg-slate-100" />
          <div className="flex flex-col items-end">
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">
              Unique Items
            </span>
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-[#A74A8C]" />
              <span className="text-xl font-black text-slate-900 tabular-nums">
                {uniqueItemCount}
              </span>
            </div>
          </div>
          <div className="h-10 w-px bg-slate-100" />
          <div className="flex flex-col items-end">
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">
              Total Qty
            </span>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-500" />
              <span className="text-xl font-black text-slate-900 tabular-nums">
                {totalQty}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* BREAKDOWN CARDS AREA */}
      <div className="flex flex-col gap-6 pr-1 pb-4">
        {cartonGroups.length === 0 ? (
          <div className="bg-white rounded-3xl p-16 border border-[#EBD5E8] text-center flex flex-col items-center justify-center gap-4">
            <Package className="w-16 h-16 text-slate-300" />
            <p className="text-lg font-black text-slate-400 uppercase tracking-wider">
              No Cartons Dispatched to this Warehouse
            </p>
          </div>
        ) : (
          cartonGroups.map((group) => (
            <Card
              key={group.barcode}
              onClick={() =>
                navigate(
                  `/transactions/picklist/dispatch/warehouse/${whsCode}/carton/${encodeURIComponent(group.barcode)}`,
                )
              }
              className="border border-[#EBD5E8] shadow-md shadow-[#A74A8C]/10 rounded-3xl overflow-hidden bg-white hover:shadow-lg hover:border-[#DDB9D7] transition-all cursor-pointer active:scale-[0.99]"
            >
              <div className="px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#F9EDF6] text-[#A74A8C] rounded-xl">
                    <Box className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">
                      Box Barcode:{" "}
                      <span className="text-[#A74A8C] font-mono select-all">
                        {group.barcode}
                      </span>
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="bg-[#F9EDF6] text-[#A74A8C] border border-[#EBD5E8] font-bold px-3 py-1 text-[11px] rounded-lg pointer-events-none select-none">
                    {group.uniqueCount}{" "}
                    {group.uniqueCount === 1 ? "Item" : "Items"}
                  </span>
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 font-bold px-3 py-1 text-[11px] rounded-lg pointer-events-none select-none">
                    Total Qty: {group.totalQty}
                  </span>
                  <div className="p-1.5 rounded-lg bg-[#F9EDF6] text-[#A74A8C]">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default PicklistDispatchDetailPage;