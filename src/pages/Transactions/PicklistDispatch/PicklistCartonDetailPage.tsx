import { useMemo, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2, Package, Box, ClipboardList } from "lucide-react";
import { Button, Badge } from "@/components/ui";
import { useAppSelector, useAppDispatch } from "@/app/store";
import { handleFetchDispatchHistory } from "@/app/manager/dispatchManager";

const PicklistCartonDetailPage = () => {
  const { whsCode, cartonBarcode } = useParams<{
    whsCode: string;
    cartonBarcode: string;
  }>();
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

  // Decode URL-encoded barcode (spaces, special chars)
  const decodedBarcode = decodeURIComponent(cartonBarcode ?? "");

  const lineItems = useMemo(() => {
    return dispatchData.filter((item: any) => {
      const whs = item.WHSCODE ?? item.whscode ?? "";
      const barcode = item.CARTON_BARCODE ?? item.carton_barcode ?? "";
      const type = Number(item.DISPATCH_TYPE ?? item.dispatch_type ?? 0);
      return (
        String(whs).toLowerCase() === String(whsCode ?? "").toLowerCase() &&
        barcode === decodedBarcode &&
        type === 2
      );
    });
  }, [dispatchData, whsCode, decodedBarcode]);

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

  const getStatusBadge = (status: any) => {
    const statusNum =
      status !== null && status !== undefined ? Number(status) : null;
    switch (statusNum) {
      case 1:
        return (
          <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 font-black uppercase text-[10px] px-2.5 py-1 rounded-lg pointer-events-none">
            DISPATCHED
          </span>
        );
      case 2:
        return (
          <span className="bg-[#F9EDF6] text-[#A74A8C] border border-[#DDB9D7] font-black uppercase text-[10px] px-2.5 py-1 rounded-lg pointer-events-none">
            CHECKED
          </span>
        );
      case 4:
        return (
          <span className="bg-amber-100 text-amber-700 border border-amber-300 font-black uppercase text-[10px] px-2.5 py-1 rounded-lg pointer-events-none">
            SORTED
          </span>
        );
      default:
        return (
          <span className="bg-[#F9EDF6] text-[#5C2457] border border-[#DDB9D7] font-black uppercase text-[10px] px-2.5 py-1 rounded-lg pointer-events-none">
            PENDING
          </span>
        );
    }
  };

  if (loading && lineItems.length === 0) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center gap-4">
        <Loader2 className="h-12 w-12 text-[#A74A8C] animate-spin" />
        <p className="text-sm font-black text-slate-400 uppercase tracking-widest">
          Loading Carton Details...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 bg-[#FDF6FC]/50 p-4 min-h-full">
      {/* HEADER */}
      <div className="flex items-center justify-between px-8 py-5 bg-white border border-[#EBD5E8] shadow-md shadow-[#A74A8C]/10 rounded-3xl w-full">
        <div className="flex items-center gap-6">
          <Button
            variant="ghost"
            size="icon"
            className="h-12 w-12 rounded-2xl bg-[#F9EDF6] text-[#5C2457] shadow-lg shadow-[#A74A8C]/20 hover:bg-gradient-to-r hover:from-white hover:to-[#A62E9C] hover:text-[#D8B667] transition-all active:scale-95"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <Box className="w-5 h-5 text-[#A74A8C]" />
              <h1 className="text-sm font-black text-slate-900 uppercase tracking-tight font-mono">
                {decodedBarcode}
              </h1>
            </div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Warehouse: {whsCode}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 pr-4">
          <div className="flex flex-col items-end">
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">
              Line Items
            </span>
            <div className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-[#A74A8C]" />
              <span className="text-xl font-black text-slate-900 tabular-nums">
                {lineItems.length}
              </span>
            </div>
          </div>
          <div className="h-10 w-px bg-slate-100" />
          <div className="flex flex-col items-end">
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">
              Total Qty
            </span>
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-emerald-500" />
              <span className="text-xl font-black text-slate-900 tabular-nums">
                {lineItems.reduce(
                  (sum: number, item: any) =>
                    sum + Number(item.QTY ?? item.qty ?? 0),
                  0,
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white border border-[#EBD5E8] shadow-md shadow-[#A74A8C]/10 rounded-3xl overflow-hidden">
        {lineItems.length === 0 ? (
          <div className="p-16 text-center flex flex-col items-center justify-center gap-4">
            <Package className="w-16 h-16 text-slate-300" />
            <p className="text-lg font-black text-slate-400 uppercase tracking-wider">
              No Line Items Found
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-[#F9EDF6] text-[10px] font-black text-[#5C2457] uppercase tracking-wider">
                  <th className="px-5 py-4 text-left w-10">SL</th>
                  <th className="px-5 py-4 text-left min-w-[220px]">
                    Item Details
                  </th>
                  <th className="px-4 py-4 text-center w-24">Req Qty</th>
                  <th className="px-5 py-4 text-left min-w-[190px]">
                    Picking Stage
                  </th>
                  <th className="px-5 py-4 text-left min-w-[190px]">
                    Checking Stage
                  </th>
                  <th className="px-5 py-4 text-left min-w-[180px]">
                    Dispatch Stage
                  </th>
                  <th className="px-5 py-4 text-center w-28">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBD5E8]">
                {lineItems.map((item: any, idx: number) => {
                  const itemName =
                    item.ITEM_NAME ?? item.item_name ?? "Unknown";
                  const itemCode = item.ITEM_CODE ?? item.item_code ?? "N/A";
                  const ean = item.EANBARCODE ?? item.eanbarcode ?? "---";
                  const reqQty =
                    item.REQUIREDQTY ?? item.requiredqty ?? item.req_qty ?? 0;
                  const pickedQty = item.PICKEDQTY ?? item.pickedqty ?? 0;
                  const checkQty = item.QTY ?? item.qty ?? 0;

                  const pickSign = getSignatureText(
                    item.PICK_SIGN ?? item.pick_sign,
                  );
                  const pickTime = formatTime(item.PICK_TIME ?? item.pick_time);
                  const checkSign = getSignatureText(
                    item.CHECK_SIGN ?? item.check_sign,
                  );
                  const checkTime = formatTime(
                    item.CHECK_TIME ?? item.check_time,
                  );
                  const dispatchSign = getSignatureText(
                    item.DISPATCH_SIGN ?? item.dispatch_sign,
                  );
                  const dispatchTime = formatTime(
                    item.DISPATCH_TIME ?? item.dispatch_time,
                  );

                  return (
                    <tr
                      key={idx}
                      className="hover:bg-[#FDF6FC] transition-colors"
                    >
                      {/* SL */}
                      <td className="px-5 py-4 text-xs font-mono font-bold text-slate-400">
                        {idx + 1}
                      </td>

                      {/* Item Details */}
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1.5">
                          <span className="text-xs font-black text-slate-800 uppercase leading-snug">
                            {itemCode} - {itemName}
                          </span>
                        </div>
                      </td>

                      {/* Required Qty */}
                      <td className="px-4 py-4 text-center">
                        <span className="text-xs font-black text-slate-600 bg-[#F9EDF6] px-2.5 py-1.5 rounded-lg border border-[#EBD5E8]">
                          {reqQty}
                        </span>
                      </td>

                      {/* Picking Stage */}
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1 bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-black text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded uppercase">
                              Qty: {pickedQty}
                            </span>
                            <span
                              className="text-[11px] font-bold text-emerald-700 truncate max-w-[110px]"
                              title={pickSign}
                            >
                              👤 {pickSign.toLocaleUpperCase()}
                            </span>
                          </div>
                          <span className="text-[10px] font-semibold text-emerald-600">
                            🕐 {pickTime}
                          </span>
                        </div>
                      </td>

                      {/* Checking Stage */}
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1 bg-[#F9EDF6] border border-[#EBD5E8] p-2.5 rounded-xl">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-black text-[#5C2457] bg-[#F9EDF6] px-1.5 py-0.5 rounded uppercase">
                              Qty: {checkQty}
                            </span>
                            <span
                              className="text-[11px] font-bold text-[#A74A8C] truncate max-w-[110px]"
                              title={checkSign}
                            >
                              👤 {checkSign.toLocaleUpperCase()}
                            </span>
                          </div>
                          <span className="text-[10px] font-semibold text-[#A74A8C]">
                            🕐 {checkTime}
                          </span>
                        </div>
                      </td>

                      {/* Dispatch Stage */}
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1 bg-[#F9EDF6] border border-[#EBD5E8] p-2.5 rounded-xl">
                          <span
                            className="text-[10px] font-bold text-[#A74A8C] truncate max-w-[140px]"
                            title={dispatchSign}
                          >
                            👤 {dispatchSign.toLocaleUpperCase()}
                          </span>
                          <span className="text-[10px] font-semibold text-[#A74A8C]">
                            🕐 {dispatchTime}
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4 text-center">
                        {getStatusBadge(item.STATUS ?? item.status)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PicklistCartonDetailPage;