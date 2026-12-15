import { API_ENDPOINTS } from "@/core/config/endpoints";
import api from "@/lib/api";
import axios from "axios";
import { AppDispatch } from "../store";
import {
  packageLoadFailure,
  packageLoadStart,
  packageLoadSuccess,
} from "../store/packageSlice";

const SAP_BASE_URL = "https://firstbluepencil26.conveyor.cloud/api/v1";

interface FetchParams {
  page?: number;
  size?: number;
  search?: string;
  is_paginate?: boolean;
}

export const handleFetchAllPackages =
  (params?: FetchParams) => async (dispatch: AppDispatch) => {
    try {
      dispatch(packageLoadStart());

      const isPaginated = params?.is_paginate ?? true;
      const queryParams = new URLSearchParams({
        is_paginate: isPaginated.toString(),
        page: (params?.page || 1).toString(),
        size: (isPaginated ? params?.size || 10 : 100).toString(),
      });

      if (params?.search) {
        queryParams.append("search", params.search);
      }

      // Call the SAP URL directly for all packagings
      const response = await axios.get<{ status: boolean; data: any }>(
        `${SAP_BASE_URL}/packaging/get_all_packagings?${queryParams.toString()}`,
      );

      if (response.data.status) {
        const rawData = isPaginated
          ? response.data.data.items
          : Array.isArray(response.data.data)
            ? response.data.data
            : response.data.data.items || [];

        const mappedData = rawData.map((pkg: any) => ({
          ...pkg,
          package_code: pkg.barcode, // Map barcode to package_code
          package_type_name: pkg.package_type === 2 ? "Warehouse" : "Standard", // Map numeric type to name
          status: pkg.status === 1 ? "Active" : "Inactive", // Map 1 to Active
        }));

        dispatch(
          packageLoadSuccess({
            data: mappedData,
            total: isPaginated
              ? response.data.data.total ||
                response.data.data.totalCount ||
                mappedData.length
              : mappedData.length,
          }),
        );
        return true;
      } else {
        dispatch(
          packageLoadFailure(
            response.data.data || "Failed to retrieve packages",
          ),
        );
        return false;
      }
    } catch (err: any) {
      dispatch(
        packageLoadFailure(err.message || "Error fetching package data"),
      );
      return false;
    }
  };

export const handleCreatePackage =
  (packageData: any, editId?: number) => async (dispatch: AppDispatch) => {
    try {
      dispatch(packageLoadStart());
      const url = editId
        ? `${API_ENDPOINTS.MASTERS.PACKAGING.CREATE}?packaging_id=${editId}`
        : API_ENDPOINTS.MASTERS.PACKAGING.CREATE;

      // Map UI fields to backend fields if necessary
      const mappedData = {
        name: packageData.package_type_name || packageData.name,
        barcode: packageData.package_code || packageData.barcode,
        package_type: packageData.package_type || 1,
        warehouse_id: packageData.warehouse_id,
        whscode: packageData.whscode,
        status: packageData.status === "Active" ? 1 : (packageData.status ?? 1),
        description: packageData.description,
      };

      const response = await api.post(url, mappedData);
      if (response.data.status || response.status === 200) {
        return true;
      } else {
        dispatch(
          packageLoadFailure(
            response.data.message || "Failed to create package",
          ),
        );
        return false;
      }
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.detail?.[0]?.msg ||
        err.message ||
        "Error creating package";
      dispatch(packageLoadFailure(errorMsg));
      return false;
    }
  };

export const handleDeletePackage =
  (id: number) => async (dispatch: AppDispatch) => {
    try {
      dispatch(packageLoadStart());
      const response = await api.delete(
        `${API_ENDPOINTS.MASTERS.PACKAGING.DELETE}?packaging_id=${id}`,
      );
      if (response.data.status) {
        return true;
      } else {
        dispatch(
          packageLoadFailure(
            response.data.message || "Failed to delete package",
          ),
        );
        return false;
      }
    } catch (err: any) {
      dispatch(packageLoadFailure(err.message || "Error deleting package"));
      return false;
    }
  };

export const handleGenerateBarcodes =
  (data: {
    package_type: number;
    warehouse_id: number;
    whscode: string;
    quntity: number;
    is_customer_order?: boolean;
    document_number?: string;
    customer_name?: string;
  }) =>
  async (dispatch: AppDispatch) => {
    try {
      dispatch(packageLoadStart());

      // Use SAP URL directly for barcode generation
      const response = await axios.post(
        `${SAP_BASE_URL}/packaging/generate-barcode`,
        {
          packageType: data.package_type,
          warehouseId: data.warehouse_id,
          whscode: data.whscode,
          quntity: data.quntity,
          isCustomerOrder: data.is_customer_order ?? false,
          documentNumber: data.document_number ?? "",
          customerName: data.customer_name ?? "",
        },
      );

      if (response.data.status || response.status === 200) {
        // The API returns an array of barcodes in response.data.message or response.data.data
        return response.data.message || response.data.data;
      } else {
        dispatch(
          packageLoadFailure(
            response.data.message || "Failed to generate barcodes",
          ),
        );
        return null;
      }
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.detail?.[0]?.msg ||
        err.message ||
        "Error generating barcodes";
      dispatch(packageLoadFailure(errorMsg));
      return null;
    }
  };

export const handleFetchCustomerOrders = () => async () => {
  try {
    const response = await axios.get(
      `${SAP_BASE_URL}/packaging/get_customer_orders`,
    );
    if (response.data?.status && Array.isArray(response.data?.data)) {
      return response.data.data;
    } else if (Array.isArray(response.data)) {
      return response.data;
    }
    return [];
  } catch (err: any) {
    console.error("Error fetching customer orders for packaging:", err);
    return [];
  }
};

export interface BarcodeDispatchReportParams {
  whscode?: string;
  fromDate?: string;
  toDate?: string;
  barcodeStatus?: string;
  processStatus?: string;
  outwardHeaderId?: number;
}

export interface BarcodeDispatchReportItem {
  Package_ID: number;
  Warehouse_Code: string;
  Carton_Barcode: string;
  Package_Type: number | string;
  Generated_Date: string;
  Barcode_Status: "ASSIGNED" | "UNASSIGNED";
  Process_Status: string;
  Status_Code: string;
  Outward_Header_ID: number | null;
  Destination_Warehouse: string | null;
  Total_Items_Count: number;
  Total_Required_Qty: number;
  Total_Picked_Qty: number;
  Picking_Time: string | null;
  Checking_Time: string | null;
  Dispatch_Time: string | null;
}

export const handleFetchBarcodeDispatchReport =
  (params?: BarcodeDispatchReportParams) => async () => {
    const queryParams = new URLSearchParams();
    if (params?.whscode) queryParams.append("whscode", params.whscode);
    if (params?.fromDate) queryParams.append("fromDate", params.fromDate);
    if (params?.toDate) queryParams.append("toDate", params.toDate);
    if (params?.barcodeStatus)
      queryParams.append("barcodeStatus", params.barcodeStatus);
    if (params?.processStatus)
      queryParams.append("processStatus", params.processStatus);
    if (params?.outwardHeaderId)
      queryParams.append("outwardHeaderId", params.outwardHeaderId.toString());

    try {
      const res = await api.get(
        `/api/v1/packaging/barcode-dispatch-report?${queryParams.toString()}`,
      );
      if (res.data?.status && Array.isArray(res.data?.data)) {
        return res.data.data as BarcodeDispatchReportItem[];
      } else if (Array.isArray(res.data)) {
        return res.data as BarcodeDispatchReportItem[];
      }
      return [];
    } catch (err: any) {
      console.warn(
        "api.get failed, trying direct SAP_BASE_URL fallback...",
        err,
      );
      try {
        const res2 = await axios.get(
          `${SAP_BASE_URL}/packaging/barcode-dispatch-report?${queryParams.toString()}`,
        );
        return (res2.data?.data || []) as BarcodeDispatchReportItem[];
      } catch (fallbackErr) {
        console.error("Error fetching barcode dispatch report:", fallbackErr);
        throw fallbackErr;
      }
    }
  };
