import React, { useState, useEffect, useCallback } from "react";
import { useAppSelector } from "@/app/store";
import api from "@/lib/api";
import { DynamicTableView } from "@/components/DynamicTableView";
import { Card, CardContent } from "@/components/ui";
import { Badge } from "@/components/ui";
import { Warehouse, Boxes, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export const WarehousePortalPage: React.FC = () => {
  const { userData } = useAppSelector((state) => state.auth);

  const rawWarehouseCode =
    userData?.warehouse_code ||
    (userData as any)?.WarehouseCode ||
    userData?.DB_WAREHOUSE?.WAREHOUSE_CODE ||
    "WH01";

  // Clean and parse warehouse codes (handling comma-separated values like "WH01,WH02" safely)
  const warehouseCodes = React.useMemo(() => {
    return String(rawWarehouseCode)
      .split(",")
      .map((c) => c.trim().replace(/^['"]+|['"]+$/g, ""))
      .filter(Boolean);
  }, [rawWarehouseCode]);

  const [selectedWarehouseCode, setSelectedWarehouseCode] = useState<string>(
    warehouseCodes[0] || "WH01"
  );

  useEffect(() => {
    if (
      warehouseCodes.length > 0 &&
      !warehouseCodes.includes(selectedWarehouseCode)
    ) {
      setSelectedWarehouseCode(warehouseCodes[0]);
    }
  }, [warehouseCodes, selectedWarehouseCode]);

  const warehouseName =
    (userData as any)?.warehouse_name ||
    (userData as any)?.WarehouseName ||
    userData?.DB_WAREHOUSE?.WAREHOUSE_NAME ||
    "";

  const userName = userData?.USERNAME || (userData as any)?.username || "";

  const [data, setData] = useState<Record<string, any>[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchDynamicData = useCallback(async () => {
    setLoading(true);
    try {
      // Query backend endpoint with sanitized userName and warehouseCode (no stray commas or spaces)
      const targetWhsCode = selectedWarehouseCode.trim();
      const response = await api.get<{ status: boolean; data: any[] }>(
        `api/v1/warehouse/GetOperationsData?userName=${encodeURIComponent(userName)}&warehouseCode=${encodeURIComponent(targetWhsCode)}`
      );

      if (response.data && response.data.status && Array.isArray(response.data.data)) {
        setData(response.data.data);
      } else {
        setData([]);
      }
    } catch (err: any) {
      console.error("Failed to fetch warehouse operations data:", err);
      toast.error(err?.response?.data?.message || "Failed to fetch live warehouse operations data");
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [userName, selectedWarehouseCode]);

  useEffect(() => {
    fetchDynamicData();
  }, [fetchDynamicData]);

  // Quick Stats
  const totalOperations = data.length;
  const completedCount = data.filter(
    (d) => String(d.Status || d.Type || "").toLowerCase() === "completed"
  ).length;
  const pendingCount = data.filter(
    (d) =>
      String(d.Status || d.Type || "").toLowerCase() === "pending" ||
      String(d.Status || d.Type || "").toLowerCase() === "open" ||
      String(d.Status || d.Type || "").toLowerCase() === "in progress"
  ).length;

  return (
    <div className="space-y-4 pb-4 animate-in fade-in duration-300 w-full">
      {/* If user has multiple assigned warehouses, render a switcher */}
      {warehouseCodes.length > 1 && (
        <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-[#EBD5E8] shadow-sm">
          <div className="flex items-center gap-2 text-[#5C2457] font-bold text-sm">
            <Warehouse className="h-4 w-4 text-[#A62E9C]" />
            <span>Select Warehouse:</span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {warehouseCodes.map((code) => (
              <button
                key={code}
                onClick={() => setSelectedWarehouseCode(code)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  selectedWarehouseCode === code
                    ? "bg-gradient-to-r from-white to-[#A62E9C] text-[#D8B667] shadow-sm"
                    : "bg-[#F9EDF6] text-[#A74A8C] hover:bg-[#EBD5E8]"
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Dynamic Tabs & Dynamic Grid Component */}
      <DynamicTableView
        data={data}
        loading={loading}
        onRefresh={() => {
          fetchDynamicData();
          toast.success("Refreshing warehouse operations data...");
        }}
        title="Active Warehouse Workstreams"
        subtitle={
          warehouseName
            ? `Dynamically rendered operations for ${warehouseName} (${selectedWarehouseCode})`
            : `Dynamically rendered operations for warehouse code ${selectedWarehouseCode}`
        }
      />
    </div>
  );
};

export default WarehousePortalPage;