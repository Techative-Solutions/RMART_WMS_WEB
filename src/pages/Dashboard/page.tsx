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
        <Loader2 className="h-16 w-16 text-blue-600 animate-spin" />
        <p className="text-sm font-black text-slate-400 uppercase tracking-widest">
          Synchronizing Warehouse Intelligence...
        </p>
      </div>
    );
  }

  /* -------- KPI card configs -------- */
  const kpis = [
    {
      title: "Web Users",
      value: webUserCount,
      icon: Users,
      bg: "bg-blue-50",
      iconBg: "bg-blue-600",
      textColor: "text-blue-700",
      sub: "Active web console users",
    },
    {
      title: "Mobile Users",
      value: mobileUserCount,
      icon: Smartphone,
      bg: "bg-violet-50",
      iconBg: "bg-violet-600",
      textColor: "text-violet-700",
      sub: "Active HHT/app users",
    },
    {
      title: "Warehouses",
      value: warehouseCount,
      icon: Warehouse,
      bg: "bg-emerald-50",
      iconBg: "bg-emerald-600",
      textColor: "text-emerald-700",
      sub: "Registered warehouse nodes",
    },
    {
      title: "Dispatch Boxes",
      value: totalCartons,
      icon: Truck,
      bg: "bg-amber-50",
      iconBg: "bg-amber-500",
      textColor: "text-amber-700",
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
              className="border border-slate-200 shadow-xl shadow-slate-300 rounded-3xl overflow-hidden bg-white"
            >
              <CardContent className="p-5">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-2xl ${kpi.iconBg}`}>
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <span className="text-sm font-black text-slate-900 uppercase tracking-widest">
                      {kpi.title}
                    </span>
                    <div className="flex flex-col gap-1">
                      {kpi.loading ? (
                        <Loader2 className="w-6 h-6 text-slate-300 animate-spin mt-1" />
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
      <div className="bg-white border border-slate-100 shadow-md rounded-3xl overflow-hidden">
        {/* Header Section with Search and Refresh */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-8 py-6 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest">
              Dispatch Overview
            </h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
              Carton breakdown by warehouse (Alphabetical)
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search Bar */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                value={dispatchSearchQuery}
                onChange={(e) => setDispatchSearchQuery(e.target.value)}
                placeholder="Search warehouse..."
                className="pl-9 pr-4 h-10 w-full rounded-xl border-slate-200 focus:border-blue-500 shadow-inner bg-slate-50/50"
              />
            </div>

            <button
              onClick={handleRefreshDispatch}
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-500 transition-all active:scale-95 shrink-0"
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
            <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
              Loading Dispatch Data...
            </p>
          </div>
        ) : filteredAndSortedDispatch.length === 0 ? (
          <div className="py-20 flex flex-col items-center gap-3 opacity-30">
            <Box className="w-14 h-14 text-slate-300" />
            <p className="text-sm font-black text-slate-400 uppercase tracking-widest">
              No Dispatch Records Found
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                    <th className="px-8 py-4 text-left w-12">SL</th>
                    <th className="px-6 py-4 text-left">Warehouse Name</th>
                    <th className="px-6 py-4 text-left">Warehouse Code</th>
                    <th className="px-6 py-4 text-center">Total Cartons</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {paginatedDispatch.map((row: any, idx: number) => (
                    <tr
                      key={idx}
                      className="hover:bg-blue-50/20 transition-colors"
                    >
                      <td className="px-8 py-4 text-xs font-mono font-bold text-slate-400">
                        {(dispatchPage - 1) * itemsPerPage + idx + 1}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-black text-slate-800 uppercase tracking-tight">
                          {row.WHSNAME ?? row.WHSCODE}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-black bg-blue-50 text-blue-600 border border-blue-100 px-3 py-1.5 rounded-lg font-mono">
                          {row.WHSCODE}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="text-sm font-black text-sky-600 bg-sky-50 border border-sky-100 px-3 py-1 rounded-lg">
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
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-8 py-5 border-t border-slate-100 bg-slate-50/30">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                    <Clock className="w-4 h-4 text-blue-600" />
                  </div>
                  <p className="text-[11px] font-black text-slate-500 uppercase tracking-widest">
                    Page <span className="text-blue-600">{dispatchPage}</span>{" "}
                    of <span className="text-blue-600">{totalPages}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    disabled={dispatchPage === 1}
                    onClick={() => setDispatchPage(1)}
                    className="h-10 px-4 rounded-xl border-0 bg-slate-200 hover:bg-sky-50 text-sky-700 font-black text-[11px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
                  >
                    First
                  </Button>
                  <Button
                    variant="outline"
                    disabled={dispatchPage === 1}
                    onClick={() => setDispatchPage((p) => p - 1)}
                    className="h-10 px-5 rounded-xl border-0 bg-slate-200 hover:bg-sky-50 text-sky-700 font-black text-[11px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
                  >
                    <ChevronLeft className="w-4 h-4 mr-1" />
                    Prev
                  </Button>
                  <Button
                    variant="outline"
                    disabled={dispatchPage === totalPages}
                    onClick={() => setDispatchPage((p) => p + 1)}
                    className="h-10 px-5 rounded-xl border-0 bg-slate-200 hover:bg-sky-50 text-sky-700 font-black text-[11px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
                  >
                    Next
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                  <Button
                    variant="outline"
                    disabled={dispatchPage === totalPages}
                    onClick={() => setDispatchPage(totalPages)}
                    className="h-10 px-4 rounded-xl border-0 bg-slate-200 hover:bg-sky-50 text-sky-700 font-black text-[11px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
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
