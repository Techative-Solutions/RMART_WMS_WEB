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

const FlowthroughDispatchDetailPage = () => {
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
      const status = item.STATUS;
      const grpo = item.GRPO_DOC_ENTRY;

      return (
        String(whs || "").toLowerCase() ===
          String(whsCode || "").toLowerCase() &&
        Number(type) === 1 &&
        grpo !== null &&
        grpo !== undefined &&
        status !== null &&
        status !== undefined &&
        String(status).toLowerCase() !== "null"
      );
    });

    // Deduplicate identical items to fix inflated counts
    const uniqueMap = new Map();
    filtered.forEach((item) => {
      const id = item.ID ?? "";
      const itemCode = item.ITEM_CODE ?? "";
      const carton = item.CARTON_BARCODE ?? "";
      const grpo = item.GRPO_DOC_ENTRY ?? "";
      const qty = item.QTY ?? 0;
      const lineNo = item.LINE_NO ?? "";
      const key = `${id}_${itemCode}_${carton}_${grpo}_${qty}_${lineNo}`;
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
        item.carton_barcode || item.CARTON_BARCODE || "Unassigned / No Box";
      if (!groups[barcode]) {
        groups[barcode] = [];
      }
      groups[barcode].push(item);
    });
    return Object.entries(groups).map(([barcode, items]) => ({
      barcode,
      items,
      totalQty: items.reduce(
        (sum, item) => sum + Number(item.qty ?? item.QTY ?? 0),
        0,
      ),
      uniqueCount: new Set(items.map((i) => i.ITEM_CODE ?? i.item_code)).size,
    }));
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
          <Badge className="bg-[#FDF6FC] text-[#A62E9C] border border-[#EBD5E8] font-black uppercase text-[10px] px-2.5 py-1 rounded-lg">
            PENDING
          </Badge>
        );
    }
  };

  if (loading && warehouseDetails.length === 0) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center gap-4">
        <Loader2 className="h-12 w-12 text-[#A62E9C] animate-spin" />
        <p className="label-bold !text-[#A74A8C]">
          Loading Warehouse Breakdown...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 bg-[#FDF6FC]/50 p-4 min-h-full">
      {/* HEADER SECTION */}
      <div className="flex items-center justify-between px-8 py-5 bg-white border border-[#EBD5E8] shadow-md shadow-[#EBD5E8] rounded-3xl w-full">
        <div className="flex items-center gap-6">
          <Button
            variant="ghost"
            size="icon"
            className="h-12 w-12 rounded-2xl bg-[#F9EDF6] text-[#5C2457] shadow-lg shadow-[#EBD5E8] hover:bg-gradient-to-r hover:from-white hover:to-[#A62E9C] hover:text-[#D8B667] transition-all shadow-sm active:scale-95"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Warehouse className="w-7 h-7 text-[#A74A8C]" />
              <h1 className="text-xl font-black text-[#5C2457] tracking-tight uppercase">
                {whsName}
              </h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 pr-4">
          <div className="flex flex-col items-end">
            <span className="text-[9px] font-black text-[#A74A8C] uppercase tracking-widest mb-1">
              Carton Boxes
            </span>
            <div className="flex items-center gap-2">
              <Box className="w-5 h-5 text-[#A74A8C]" />
              <span className="text-xl font-black text-[#5C2457] tabular-nums">
                {cartonGroups.length}
              </span>
            </div>
          </div>
          <div className="h-10 w-px bg-[#EBD5E8]" />
          <div className="flex flex-col items-end">
            <span className="text-[9px] font-black text-[#A74A8C] uppercase tracking-widest mb-1">
              Unique Items
            </span>
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-[#A62E9C]" />
              <span className="text-xl font-black text-[#5C2457] tabular-nums">
                {uniqueItemCount}
              </span>
            </div>
          </div>
          <div className="h-10 w-px bg-[#EBD5E8]" />
          <div className="flex flex-col items-end">
            <span className="text-[9px] font-black text-[#A74A8C] uppercase tracking-widest mb-1">
              Total Qty
            </span>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-500" />
              <span className="text-xl font-black text-[#5C2457] tabular-nums">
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
            <Package className="w-16 h-16 text-[#DDB9D7]" />
            <p className="text-lg font-black text-[#A74A8C] uppercase tracking-wider">
              No Cartons Dispatched to this Warehouse
            </p>
          </div>
        ) : (
          cartonGroups.map((group) => (
            <Card
              key={group.barcode}
              className="border border-[#EBD5E8] shadow-md shadow-[#EBD5E8] rounded-3xl overflow-hidden bg-white"
            >
              <div className="bg-[#F9EDF6] border-b border-[#EBD5E8] px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#FDF6FC] text-[#A62E9C] rounded-xl">
                    <Box className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-[#5C2457] uppercase tracking-wider">
                      Box Barcode:{" "}
                      <span className="text-[#A62E9C] font-mono select-all">
                        {group.barcode}
                      </span>
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <Badge className="bg-[#F9EDF6] text-[#A74A8C] border-[#DDB9D7] font-bold px-3 py-1 text-[11px] rounded-lg">
                    {group.uniqueCount}{" "}
                    {group.uniqueCount === 1 ? "Item" : "Items"}
                  </Badge>
                  <Badge className="bg-[#FDF6FC] text-[#A62E9C] border-[#EBD5E8] font-bold px-3 py-1 text-[11px] rounded-lg">
                    Total Qty: {group.totalQty}
                  </Badge>
                </div>
              </div>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-[#F9EDF6] border-b border-[#EBD5E8] text-[10px] font-black text-[#A74A8C] uppercase tracking-wider">
                        <th className="px-6 py-3 text-left w-12">SL</th>
                        <th className="px-6 py-3 text-left min-w-[200px]">
                          Item Details
                        </th>
                        <th className="px-4 py-3 text-center w-24">
                          Required Qty
                        </th>
                        <th className="px-6 py-3 text-left min-w-[180px]">
                          Picking Stage
                        </th>
                        <th className="px-6 py-3 text-left min-w-[180px]">
                          Checking Stage
                        </th>
                        <th className="px-6 py-3 text-left min-w-[180px]">
                          Dispatch Stage
                        </th>
                        <th className="px-6 py-3 text-center w-24">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBD5E8]">
                      {group.items.map((item, idx) => {
                        const itemName =
                          item.ITEM_NAME || item.item_name || "Unknown";
                        const itemCode =
                          item.ITEM_CODE || item.item_code || "N/A";
                        const ean = item.EANBARCODE || item.eanbarcode || "---";
                        const reqQty =
                          item.REQUIREDQTY ||
                          item.requiredqty ||
                          item.req_qty ||
                          0;
                        const pickedQty = item.PICKEDQTY || item.pickedqty || 0;
                        const checkQty = item.QTY || item.qty || 0;

                        const pickSign = getSignatureText(
                          item.PICK_SIGN || item.pick_sign,
                        );
                        const pickTime = formatTime(
                          item.PICK_TIME || item.pick_time,
                        );

                        const checkSign = getSignatureText(
                          item.CHECK_SIGN || item.check_sign,
                        );
                        const checkTime = formatTime(
                          item.CHECK_TIME || item.check_time,
                        );

                        const dispatchSign = getSignatureText(
                          item.DISPATCH_SIGN || item.dispatch_sign,
                        );
                        const dispatchTime = formatTime(
                          item.DISPATCH_TIME || item.dispatch_time,
                        );

                        return (
                          <tr
                            key={idx}
                            className="hover:bg-[#FDF6FC] transition-colors"
                          >
                            <td className="px-6 py-4 text-xs font-mono font-bold text-[#A74A8C]">
                              {idx + 1}
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col gap-1.5">
                                <span className="text-xs font-black text-[#5C2457] uppercase leading-snug">
                                  {itemName}
                                </span>
                                <div className="flex gap-2 items-center">
                                  <Badge
                                    variant="outline"
                                    className="text-[9px] font-bold px-1.5 py-0.5 border-[#DDB9D7] text-[#A74A8C] rounded bg-[#F9EDF6]"
                                  >
                                    Code: {itemCode}
                                  </Badge>
                                  <span className="text-[9px] font-bold text-[#A74A8C] font-mono">
                                    EAN: {ean}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-center">
                              <span className="text-xs font-black text-[#5C2457] bg-[#F9EDF6] px-2.5 py-1.5 rounded-lg border border-[#EBD5E8]">
                                {reqQty}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col gap-1 bg-emerald-50/30 border border-emerald-100 p-2 rounded-xl">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-black text-emerald-800 uppercase bg-emerald-100 px-1.5 py-0.5 rounded">
                                    Qty: {pickedQty}
                                  </span>
                                  <span
                                    className="text-[10px] font-bold text-emerald-700 truncate max-w-[100px]"
                                    title={pickSign}
                                  >
                                    👤 {pickSign}
                                  </span>
                                </div>
                                <span className="text-[9px] font-mono text-emerald-600">
                                  {pickTime}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col gap-1 bg-[#F9EDF6]/50 border border-[#EBD5E8] p-2 rounded-xl">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-black text-[#A74A8C] uppercase bg-[#EBD5E8] px-1.5 py-0.5 rounded">
                                    Qty: {checkQty}
                                  </span>
                                  <span
                                    className="text-[10px] font-bold text-[#A74A8C] truncate max-w-[100px]"
                                    title={checkSign}
                                  >
                                    👤 {checkSign}
                                  </span>
                                </div>
                                <span className="text-[9px] font-mono text-[#A74A8C]">
                                  {checkTime}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col gap-1 bg-[#FDF6FC] border border-[#EBD5E8] p-2 rounded-xl">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className="text-[10px] font-bold text-[#A62E9C] truncate max-w-[140px]"
                                    title={dispatchSign}
                                  >
                                    👤 {dispatchSign}
                                  </span>
                                </div>
                                <span className="text-[9px] font-mono text-[#A74A8C]">
                                  {dispatchTime}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-center">
                              {getStatusBadge(item.STATUS || item.status)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default FlowthroughDispatchDetailPage;