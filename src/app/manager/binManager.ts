import api from "@/lib/api";
import { toast } from "sonner";
import { AppDispatch } from "../store";
import {
  binFetchStart,
  binFetchSuccess,
  binFetchFailure,
} from "../store/binSlice";
import { API_ENDPOINTS } from "@/core/config/endpoints";

export interface BinItem {
  id: number;
  bin_code: string;
  aisle: string;
  bay: string;
  shelf: string;
  item_code?: string;
  item_name?: string;
  item_group?: string;
  quantity?: number;
  uom?: string;
  barcode?: string;
  warehouse_id?: number;
  is_occupied: boolean;
}

export interface AisleInfo {
  aisle: string;
  totalBins: number;
  occupiedBins: number;
  availableBins: number;
  occupancyRate: number;
}

export interface SaveBinMappingPayload {
  binCode: string;
  aisle?: string;
  bay?: string;
  shelf?: string;
  itemCode?: string;
  itemName?: string;
  itemGroup?: string;
  quantity?: number;
  warehouseId?: number;
}

/**
 * Fetch all bins with optional search and aisle filters
 */
export const handleFetchBins =
  (params: { warehouseid?: number; search?: string; aisle?: string } = {}) =>
  async (dispatch: AppDispatch) => {
    try {
      dispatch(binFetchStart());
      const query = new URLSearchParams();
      if (params.warehouseid)
        query.append("warehouseId", params.warehouseid.toString());
      if (params.search) query.append("search", params.search);
      if (params.aisle) query.append("aisle", params.aisle);

      const response = await api.get<{
        status: boolean;
        data: any[];
        total?: number;
      }>(`${API_ENDPOINTS.MASTERS.BIN_V2.ALL}?${query.toString()}`);

      if (response.data.status) {
        const rawList = response.data.data || [];
        const normalizedData: BinItem[] = rawList.map((b: any) => {
          const binCode = (b.bin_code || b.BIN_CODE || "").toString().trim();
          const aisle = (
            b.aisle ||
            b.AISLE ||
            (binCode.length >= 3 ? binCode.substring(0, 3) : "A01")
          )
            .toString()
            .trim();
          const bay = (
            b.bay ||
            b.BAY ||
            (binCode.length >= 6 ? binCode.substring(3, 6) : "B01")
          )
            .toString()
            .trim();
          const shelf = (
            b.shelf ||
            b.SHELF ||
            (binCode.length >= 9 ? binCode.substring(6, 9) : "S01")
          )
            .toString()
            .trim();
          const itemCode = (b.item_code || b.ITEM_CODE || "").toString().trim();
          const itemName = (b.item_name || b.ITEM_NAME || "").toString().trim();
          const itemGroup = (b.item_group || b.ITEM_GROUP || "General")
            .toString()
            .trim();
          const quantity = Number(b.quantity ?? b.QUANTITY ?? 0);
          const uom = (b.uom || b.UOM).toString().trim();
          const barcode = (b.barcode || b.BARCODE || "").toString().trim();
          const isOccupied = Boolean(
            b.is_occupied ?? b.IS_OCCUPIED ?? itemCode !== "",
          );

          return {
            id: Number(b.id || b.ID || 0),
            bin_code: binCode,
            aisle,
            bay,
            shelf,
            item_code: itemCode,
            item_name: itemName,
            item_group: itemGroup,
            quantity,
            uom,
            barcode,
            warehouse_id: Number(b.warehouse_id || b.WAREHOUSE_ID || 1),
            is_occupied: isOccupied,
          };
        });

        dispatch(binFetchSuccess(normalizedData as any));
        return normalizedData;
      } else {
        dispatch(binFetchFailure("Failed to retrieve Bins"));
        return [];
      }
    } catch (err: any) {
      dispatch(binFetchFailure(err.message || "Error fetching Bin data"));
      return [];
    }
  };

/**
 * Fetch distinct aisles with occupancy statistics for the RedBus style tabs
 */
export const handleFetchAisles =
  (warehouseId: number = 1) =>
  async () => {
    try {
      const response = await api.get<{ status: boolean; data: AisleInfo[] }>(
        `${API_ENDPOINTS.MASTERS.BIN_V2.AISLES}?warehouseId=${warehouseId}`,
      );
      if (response.data.status) {
        return response.data.data || [];
      }
      return [];
    } catch (err) {
      return [];
    }
  };

/**
 * Live Sync from SAP (@TEC_OBIN + OITM + OITB)
 */
export const handleRefreshBins = () => async (dispatch: AppDispatch) => {
  try {
    toast.info("Syncing bins from SAP Master (@TEC_OBIN)...");
    const response = await api.get<{ status: boolean; message: string }>(
      API_ENDPOINTS.MASTERS.BIN_V2.REFRESH,
    );
    if (response.data.status) {
      toast.success(response.data.message || "Bins synchronized successfully");
      await dispatch(handleFetchBins({ warehouseid: 1 }));
      return true;
    } else {
      toast.error(response.data.message || "Failed to sync bins");
      return false;
    }
  } catch (err: any) {
    toast.error(err.message || "Error syncing bins");
    return false;
  }
};

/**
 * Save / Update bin item mapping or create new bin
 */
export const handleSaveBinMapping =
  (payload: SaveBinMappingPayload) => async (dispatch: AppDispatch) => {
    try {
      const response = await api.post<{ status: boolean; message: string }>(
        API_ENDPOINTS.MASTERS.BIN_V2.MAP,
        payload,
      );
      if (response.data.status) {
        toast.success(response.data.message || "Bin updated successfully");
        await dispatch(
          handleFetchBins({ warehouseid: payload.warehouseId || 1 }),
        );
        return true;
      } else {
        toast.error(response.data.message || "Failed to update bin");
        return false;
      }
    } catch (err: any) {
      toast.error(err.message || "Error saving bin mapping");
      return false;
    }
  };

/**
 * Delete a bin
 */
export const handleDeleteBin =
  (id: number) => async (dispatch: AppDispatch) => {
    try {
      const response = await api.delete(
        `${API_ENDPOINTS.MASTERS.BIN_V2.DELETE}${id}`,
      );
      if (response.data.status) {
        toast.success("Bin deleted successfully");
        await dispatch(handleFetchBins({ warehouseid: 1 }));
        return true;
      } else {
        toast.error("Failed to delete bin");
        return false;
      }
    } catch (err: any) {
      toast.error(err.message || "Error deleting bin");
      return false;
    }
  };

/**
 * Lookup SKU details (Item Name, Group, Barcode) directly from Bin Controller
 */
export const handleLookupBinItem =
  (itemCode: string) => async () => {
    try {
      const response = await api.get<{
        status: boolean;
        data: {
          item_code: string;
          item_name: string;
          item_group: string;
          barcode: string;
          quantity: number;
        };
        message?: string;
      }>(`api/bin/lookup-item?itemCode=${encodeURIComponent(itemCode)}`);
      if (response.data.status && response.data.data) {
        return response.data.data;
      }
      return null;
    } catch (err: any) {
      return null;
    }
  };
