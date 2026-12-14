import { API_ENDPOINTS } from "@/core/config/endpoints";
import api from "@/lib/api";
import axios from "axios";
import { AppDispatch } from "../store";
import {
  clearCurrentWarehouse,
  warehouseDetailSuccess,
  warehouseLoadFailure,
  warehouseLoadStart,
  warehouseLoadSuccess,
} from "../store/warehouseSlice";

const SAP_BASE_URL = "https://greatpurpletree86.conveyor.cloud/";

export const handleFetchAllWarehouses =
  (params?: {
    page?: number;
    size?: number;
    companyid?: number;
    is_paginate?: boolean;
  }) =>
  async (dispatch: AppDispatch) => {
    try {
      dispatch(warehouseLoadStart());
      const isPaginated = params?.is_paginate !== false;
      const queryParams = new URLSearchParams({
        is_paginate: isPaginated.toString(),
        companyid: (params?.companyid ?? 1).toString(),
        page: (params?.page ?? 1).toString(),
        size: (params?.size ?? 10).toString(),
      }).toString();

      let response: any;
      try {
        response = await api.get<{ status: boolean; data: any }>(
          `${API_ENDPOINTS.MASTERS.WAREHOUSE.ALL}?${queryParams}`,
        );
      } catch (apiErr) {
        console.warn("api.get failed for warehouses, trying fallback SAP_BASE_URL...", apiErr);
        response = await axios.get<{ status: boolean; data: any }>(
          `${SAP_BASE_URL}/${API_ENDPOINTS.MASTERS.WAREHOUSE.ALL}?${queryParams}`,
        );
      }
      console.log(response.data);
      if (response.data && (response.data.status || response.data.data)) {
        const rawData = isPaginated
          ? response.data.data?.items || []
          : Array.isArray(response.data.data)
            ? response.data.data
            : response.data.data?.items || [];

        const mappedData = rawData.map((wh: any) => ({
          ...wh,
          id: wh.id ?? wh.Id ?? wh.ID,
          warehouse_name: wh.warehouse_Name || wh.warehouse_name || wh.whsname || wh.WhsName,
          warehouse_code: wh.warehouse_Code || wh.warehouse_code || wh.whscode || wh.WhsCode,
          warehouse_node:
            wh.warehouse_Code || wh.warehouse_code || wh.whscode || wh.WhsCode,
          whscode: wh.warehouse_Code || wh.warehouse_code || wh.whscode || wh.WhsCode,
          whsname: wh.warehouse_Name || wh.warehouse_name || wh.whsname || wh.WhsName,
          is_deleted:
            wh.is_Deleted !== undefined ? wh.is_Deleted : (wh.is_deleted ?? false),
          created_at: wh.created_At || wh.created_at,
          updated_at: wh.updated_At || wh.updated_at,
          deleted_at: wh.deleted_At || wh.deleted_at,
        }));

        dispatch(
          warehouseLoadSuccess({
            data: mappedData,
          }),
        );
        return true;
      } else {
        dispatch(warehouseLoadFailure("Failed to retrieve warehouses"));
        return false;
      }
    } catch (err: any) {
      dispatch(
        warehouseLoadFailure(err.message || "Error fetching warehouse data"),
      );
      return false;
    }
  };

export const handleGetWarehouseById =
  (warehouse_id: number) => async (dispatch: AppDispatch) => {
    try {
      const response = await api.get<{ status: boolean; data: any }>(
        `${API_ENDPOINTS.MASTERS.WAREHOUSE.GET_BY_ID}?warehouse_id=${warehouse_id}`,
      );
      if (response.data.status) {
        dispatch(warehouseDetailSuccess(response.data.data));
        return response.data.data;
      } else {
        dispatch(warehouseLoadFailure("Failed to retrieve warehouse details"));
        return null;
      }
    } catch (err: any) {
      dispatch(
        warehouseLoadFailure(err.message || "Error fetching warehouse details"),
      );
      return null;
    }
  };

export const handleCreateWarehouse =
  (data: any, editId?: number) => async (dispatch: AppDispatch) => {
    try {
      dispatch(warehouseLoadStart());
      const url = editId
        ? `${API_ENDPOINTS.MASTERS.WAREHOUSE.CREATE}?warehouse_id=${editId}`
        : API_ENDPOINTS.MASTERS.WAREHOUSE.CREATE;

      const response = await api.post(url, data);
      if (response.data.status) {
        return true;
      } else {
        dispatch(
          warehouseLoadFailure(
            response.data.message ||
              (editId
                ? "Failed to update warehouse"
                : "Failed to create warehouse"),
          ),
        );
        return false;
      }
    } catch (err: any) {
      dispatch(
        warehouseLoadFailure(err.message || "Error processing warehouse"),
      );
      return false;
    }
  };

export const handleRefreshWarehouse = () => async (dispatch: AppDispatch) => {
  try {
    const response = await api.get<{ status: boolean; data: any }>(
      API_ENDPOINTS.MASTERS.WAREHOUSE.REFRESH,
    );
    if (response.data.status) {
      return true;
    } else {
      dispatch(warehouseLoadFailure("Failed to refresh warehouse data"));
      return false;
    }
  } catch (err: any) {
    dispatch(
      warehouseLoadFailure(err.message || "Error refreshing warehouse data"),
    );
    return false;
  }
};

export const handleDeleteWarehouse =
  (warehouse_id: number) => async (dispatch: AppDispatch) => {
    try {
      dispatch(warehouseLoadStart());
      const response = await api.delete(
        `${API_ENDPOINTS.MASTERS.WAREHOUSE.DELETE}?warehouse_id=${warehouse_id}`,
      );
      if (response.data.status) {
        return true;
      } else {
        dispatch(warehouseLoadFailure("Failed to delete warehouse"));
        return false;
      }
    } catch (err: any) {
      dispatch(warehouseLoadFailure(err.message || "Error deleting warehouse"));
      return false;
    }
  };

export const handleClearCurrentWarehouse = () => (dispatch: AppDispatch) => {
  dispatch(clearCurrentWarehouse());
};
