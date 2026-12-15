
import { useState, useEffect, useMemo } from "react";
import {
  Users,
  Warehouse,
  Smartphone,
  Truck,
  Loader2,
  Box,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react";
import { Card, CardContent, Button, Input } from "@/components/ui";
import { useAppDispatch, useAppSelector } from "@/app/store";
import {
  handleFetchUsers,
  handleFetchWebUsers,
} from "@/app/manager/masterManager";
import { handleFetchAllWarehouses } from "@/app/manager/warehouseManager";
import api from "@/lib/api";
import { API_ENDPOINTS } from "@/core/config/endpoints";

/* ------------------------------------------------------------------ */
/*  Dashboard                                                           */
/* ------------------------------------------------------------------ */
export const Dashboard = () => {
  const dispatch = useAppDispatch();

  // --- Redux state ---
  const { data: mobileUsers } = useAppSelector((state) => state.master.users);
  const { data: webUsers } = useAppSelector((state) => state.master.webUsers);
  const { data: warehouses } = useAppSelector((state) => state.warehouse);

  // --- Local state for dispatch API ---
  const [dispatchData, setDispatchData] = useState<any[]>([]);
  const [dispatchLoading, setDispatchLoading] = useState(false);
  const [dataReady, setDataReady] = useState(false);

  // --- Search and Pagination state for dispatch table ---
  const [dispatchSearchQuery, setDispatchSearchQuery] = useState("");
  const [dispatchPage, setDispatchPage] = useState(1);
  const itemsPerPage = 8;

  /* -------- Fetch everything on mount -------- */
  useEffect(() => {
    const init = async () => {
      try {
        await Promise.all([
          dispatch(handleFetchUsers({ companyid: 1, size: 1000 })),
          dispatch(handleFetchWebUsers()),
          dispatch(handleFetchAllWarehouses({ page: 1, size: 500 })),
        ]);
      } catch (err) {
        console.error("Dashboard fetch error:", err);
      }

      // Call the dispatch list API separately using configuration endpoint
      setDispatchLoading(true);
      try {
        const res = await api.get(
          API_ENDPOINTS.TRANSACTIONS.DISPATCH.GET_CONFIRM_LIST,
        );
        const raw = res.data;
        if (raw?.status && Array.isArray(raw.data)) {
          setDispatchData(raw.data);
        } else if (Array.isArray(raw)) {
          setDispatchData(raw);
        } else {
          setDispatchData([]);
        }
      } catch (err) {
        console.error("GetConfirmDispatchList error:", err);
        setDispatchData([]);
      } finally {
        setDispatchLoading(false);
      }

      setDataReady(true);
    };
    init();
  }, [dispatch]);

  /* -------- Derived counts -------- */
  // Mobile users whose USERNAME starts with a lowercase letter (a–z)
  const mobileUserCount = useMemo(
    () =>
      (mobileUsers ?? []).filter((u: any) => {
        const name = String(u.USERNAME ?? u.username ?? u.FIRSTNAME ?? "");
        return name.length > 0 && /^[a-z]/.test(name);
      }).length,
    [mobileUsers],
  );

  // Web users — count all regardless of case
  const webUserCount = useMemo(() => (webUsers ?? []).length, [webUsers]);

  const warehouseCount = (warehouses ?? []).length;

  // Total cartons across all warehouses in the dispatch list
  const totalCartons = useMemo(
    () =>
      dispatchData.reduce(
        (sum: number, row: any) => sum + Number(row.TOTAL_CARTONS ?? 0),
        0,
      ),
    [dispatchData],
  );

  /* -------- Filter, Sort, & Paginate Dispatch Data -------- */
  const filteredAndSortedDispatch = useMemo(() => {
    const query = dispatchSearchQuery.trim().toLowerCase();

    // 1. Filter
    const filtered = dispatchData.filter((row: any) => {
      if (!query) return true;
      const whsName = String(row.WHSNAME ?? "").toLowerCase();
      const whsCode = String(row.WHSCODE ?? "").toLowerCase();
      return whsName.includes(query) || whsCode.includes(query);
    });

    // 2. Sort alphabetically by WHSNAME
    return filtered.sort((a: any, b: any) => {
      const nameA = String(a.WHSNAME ?? a.WHSCODE).toLowerCase();
      const nameB = String(b.WHSNAME ?? b.WHSCODE).toLowerCase();
      return nameA.localeCompare(nameB);
    });
  }, [dispatchData, dispatchSearchQuery]);

  // Reset page to 1 when search query changes
  useEffect(() => {
    setDispatchPage(1);
  }, [dispatchSearchQuery]);

  // Paginated chunk
  const paginatedDispatch = useMemo(() => {
    const start = (dispatchPage - 1) * itemsPerPage;
    return filteredAndSortedDispatch.slice(start, start + itemsPerPage);
  }, [filteredAndSortedDispatch, dispatchPage]);

  const totalPages = Math.ceil(filteredAndSortedDispatch.length / itemsPerPage);

  /* -------- Refresh handler -------- */
  const handleRefreshDispatch = async () => {
    setDispatchLoading(true);
    try {
      const res = await api.get(
        API_ENDPOINTS.TRANSACTIONS.DISPATCH.GET_CONFIRM_LIST,
      );
      const raw = res.data;
      if (raw?.status && Array.isArray(raw.data)) {
        setDispatchData(raw.data);
      } else if (Array.isArray(raw)) {
        setDispatchData(raw);
      } else {
        setDispatchData([]);
      }
    } catch (err) {
      console.error("Refresh error:", err);
    } finally {
      setDispatchLoading(false);
    }
  };

  /* -------- Loading screen -------- */
  if (!dataReady) {
    return (
      <div className="h-[80vh] flex flex-col items-center justify-center gap-6 animate-in fade-in zoom-in duration-700">
        <Loader2 className="h-16 w-16 text-[#A62E9C] animate-spin" />
        <p className="text-sm font-black text-slate-500 uppercase tracking-widest">
          Synchronizing Warehouse Intelligence...
        </p>
      </div>
    );
  }

  /* -------- KPI card configs -------- */
  /* -------- KPI card configs -------- */
const kpis = [
  {
    title: "Web Users",
    value: webUserCount,
    icon: Users,
    bg: "bg-blue-50",
    iconBg: "bg-blue-600",
    textColor: "text-blue-600",
    sub: "Active web console users",
  },
  {
    title: "Mobile Users",
    value: mobileUserCount,
    icon: Smartphone,
    bg: "bg-emerald-50",
    iconBg: "bg-emerald-600",
    textColor: "text-emerald-600",
    sub: "Active HHT/app users",
  },
  {
    title: "Warehouses",
    value: warehouseCount,
    icon: Warehouse,
    bg: "bg-orange-50",
    iconBg: "bg-orange-500",
    textColor: "text-orange-600",
    sub: "Registered warehouse nodes",
  },
  {
    title: "Dispatch Boxes",
    value: totalCartons,
    icon: Truck,
    bg: "bg-[#A74A8C]/5",
    iconBg: "bg-[#A74A8C]",
    textColor: "text-[#A74A8C]",
    sub: `Across ${dispatchData.length} warehouse${dispatchData.length !== 1 ? "s" : ""}`,
    loading: dispatchLoading,
  },
];

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-10">
      {/* ---- KPI Cards ---- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <Card
              key={idx}
              className="border border-[#A74A8C]/20 shadow-xl shadow-[#A74A8C]/5 rounded-3xl overflow-hidden bg-white"
            >
              <CardContent className="p-5">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-2xl ${kpi.iconBg}`}>
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <span className="text-sm font-black !text-black uppercase tracking-widest">
                      {kpi.title}
                    </span>
                    <div className="flex flex-col gap-1">
                      {kpi.loading ? (
                        <Loader2 className="w-6 h-6 text-[#A74A8C] animate-spin mt-1" />
                      ) : (
                        <span
                          className={`text-4xl font-black tabular-nums tracking-tight ${kpi.textColor}`}
                        >
                          {kpi.value.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* ---- Dispatch Warehouse Breakdown ---- */}
      <div className="bg-white border border-[#A74A8C]/20 shadow-md rounded-3xl overflow-hidden">
        {/* Header Section with Search and Refresh */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-8 py-6 border-b border-[#A74A8C]/15">
          <div>
            <h2 className="text-sm font-black !text-black uppercase tracking-widest">
              Dispatch Overview
            </h2>
            <p className="text-[10px] font-bold !text-black uppercase tracking-wider mt-0.5">
              Carton breakdown by warehouse (Alphabetical)
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search Bar */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A74A8C]" />
              <Input
                value={dispatchSearchQuery}
                onChange={(e) => setDispatchSearchQuery(e.target.value)}
                placeholder="Search warehouse..."
                className="pl-9 pr-4 h-10 w-full rounded-xl border-[#A74A8C]/30 focus:border-[#A62E9C] shadow-inner bg-white !text-black placeholder:text-slate-400"
              />
            </div>

            <button
              onClick={handleRefreshDispatch}
              className="p-2.5 rounded-xl bg-[#A62E9C] hover:bg-[#A74A8C] text-white transition-all active:scale-95 shrink-0"
              title="Refresh Data"
            >
              <RefreshCw
                className={`w-4 h-4 ${dispatchLoading ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>

        {dispatchLoading ? (
          <div className="py-20 flex flex-col items-center gap-3">
            <Loader2 className="w-10 h-10 text-[#A62E9C] animate-spin" />
            <p className="text-xs font-black !text-black uppercase tracking-widest">
              Loading Dispatch Data...
            </p>
          </div>
        ) : filteredAndSortedDispatch.length === 0 ? (
          <div className="py-20 flex flex-col items-center gap-3 opacity-30">
            <Box className="w-14 h-14 text-[#A74A8C]" />
            <p className="text-sm font-black !text-black uppercase tracking-widest">
              No Dispatch Records Found
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[#A74A8C]/5 text-[10px] font-black !text-black uppercase tracking-widest">
                    <th className="px-8 py-4 text-left w-12">SL</th>
                    <th className="px-6 py-4 text-left">Warehouse Name</th>
                    <th className="px-6 py-4 text-left">Warehouse Code</th>
                    <th className="px-6 py-4 text-center">Total Cartons</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#A74A8C]/10">
                  {paginatedDispatch.map((row: any, idx: number) => (
                    <tr
                      key={idx}
                      className="hover:bg-[#A74A8C]/5 transition-colors"
                    >
                      <td className="px-8 py-4 text-xs font-mono font-bold !text-black">
                        {(dispatchPage - 1) * itemsPerPage + idx + 1}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-black !text-black uppercase tracking-tight">
                          {row.WHSNAME ?? row.WHSCODE}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-black !text-black bg-white border border-[#A74A8C]/30 px-3 py-1.5 rounded-lg font-mono">
                          {row.WHSCODE}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="text-sm font-black !text-black bg-white border border-[#A74A8C]/30 px-3 py-1 rounded-lg">
                          {row.TOTAL_CARTONS ?? 0}{" "}
                          {(row.TOTAL_CARTONS ?? 0) === 1 ? "Box" : "Boxes"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-8 py-5 border-t border-[#A74A8C]/15 bg-white">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#A62E9C] flex items-center justify-center">
                    <Clock className="w-4 h-4 text-white" />
                  </div>
                  <p className="text-[11px] font-black !text-black uppercase tracking-widest">
                    Page <span className="!text-black">{dispatchPage}</span>{" "}
                    of <span className="!text-black">{totalPages}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    disabled={dispatchPage === 1}
                    onClick={() => setDispatchPage(1)}
                    className="h-10 px-4 rounded-xl border-0 !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[11px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
                  >
                    First
                  </Button>

                  <Button
                    variant="outline"
                    disabled={dispatchPage === 1}
                    onClick={() => setDispatchPage((p) => p - 1)}
                    className="h-10 px-5 rounded-xl border-0 !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[11px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
                  >
                    <ChevronLeft className="w-4 h-4 mr-1" />
                    Prev
                  </Button>

                  <Button
                    variant="outline"
                    disabled={dispatchPage === totalPages}
                    onClick={() => setDispatchPage((p) => p + 1)}
                    className="h-10 px-5 rounded-xl border-0 !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[11px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
                  >
                    Next
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>

                  <Button
                    variant="outline"
                    disabled={dispatchPage === totalPages}
                    onClick={() => setDispatchPage(totalPages)}
                    className="h-10 px-4 rounded-xl border-0 !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[11px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
                  >
                    Last
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Dashboard;


