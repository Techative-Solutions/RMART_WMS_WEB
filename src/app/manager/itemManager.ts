import api from '@/lib/api';
import { AppDispatch } from '../store';
import {
  itemLoadStart, itemLoadSuccess, itemLoadFailure, itemDetailSuccess
} from '../store/itemSlice';
import { API_ENDPOINTS } from '@/core/config/endpoints';
import { ItemDTO } from '@/core/models/master.model';

interface FetchParams {
  page?: number;
  size?: number;
  search?: string;
  companyid?: number;
  warehouseid?: number;
}


export const handleFetchAllItems = (params?: FetchParams) => async (dispatch: AppDispatch) => {
  try {
    dispatch(itemLoadStart());

    const queryParams = new URLSearchParams({
      is_paginate: 'true',
      page: (params?.page || 1).toString(),
      size: (params?.size || 10).toString(),
    });

    if (params?.warehouseid) {
      queryParams.append('warehouseid', params.warehouseid.toString());
    }

    if (params?.search) {
      queryParams.append('search', params.search);
    }

    const response = await api.get(
      `${API_ENDPOINTS.MASTERS.ITEMS.ALL}?${queryParams.toString()}`
    );

    if (response.data.status) {
      const respData = response.data.data;

      // Convert uppercase API properties into frontend properties
      const mappedItems: ItemDTO[] = (respData?.items || []).map((item: any) => ({
        ...item,
        id: item.id ?? item.ID,
        warehouse_id: item.warehouse_id ?? item.WAREHOUSE_ID,
        item_code: item.item_code ?? item.ITEM_CODE ?? "",
        item_description: item.item_description ?? item.ITEM_DESCRIPTION ?? "",
        batch_number: item.batch_number ?? item.BATCH_NUMBER ?? "",
        ean_barcode: item.ean_barcode ?? item.EAN_BARCODE ?? "",
        open_quantity: item.open_quantity ?? item.OPEN_QUANTITY ?? 0,
        current_quantity: item.current_quantity ?? item.CURRENT_QUANTITY ?? 0,
      }));

      console.log("MAPPED ITEMS:", mappedItems);

      dispatch(itemLoadSuccess({
        data: mappedItems,
        total: respData?.total ?? 0
      }));

      return true;
    } else {
      dispatch(itemLoadFailure(
        response.data.message || "Failed to retrieve items"
      ));
      return false;
    }
  } catch (err: any) {
    console.error("ITEM FETCH ERROR:", err);

    dispatch(itemLoadFailure(
      err.message || "Error fetching item data"
    ));
    return false;
  }
};


export const handleFetchItemDetailsByCode = (itemCode: string) => async (dispatch: AppDispatch) => {
  try {
    dispatch(itemLoadStart());
    const response = await api.get<{ status: boolean; data: any; message?: string }>(
      `api/Item/details?itemCode=${encodeURIComponent(itemCode)}`
    );
    if (response.data.status && response.data.data) {
      const item = response.data.data;
      const mappedItem = {
        ...item,
        item_code: item.item_code || item.ITEM_CODE || itemCode,
        item_description: item.item_description || item.ITEM_DESCRIPTION || "",
        ean_barcode: item.ean_barcode || item.EAN_BARCODE || "",
        batch_number: item.batch_number || item.BATCH_NUMBER || "",
        open_quantity: item.open_quantity ?? item.OPEN_QUANTITY ?? 0,
        current_quantity: item.current_quantity ?? item.CURRENT_QUANTITY ?? 0,
        warehouse_id: item.warehouse_id || item.WAREHOUSE_ID || 1,
        active: item.active || item.ACTIVE || "Y",
        location: item.location || item.locations || [],
      };
      dispatch(itemDetailSuccess(mappedItem));
      return mappedItem;
    } else {
      dispatch(itemLoadFailure(response.data.message || "Failed to fetch item details"));
      return null;
    }
  } catch (err: any) {
    dispatch(itemLoadFailure(err.message || "Error fetching item details"));
    return null;
  }
};

export const handleFetchItemById = (itemId: number) => async (dispatch: AppDispatch) => {
  try {
    const response = await api.get<{ status: boolean; data: any; message?: string }>(`${API_ENDPOINTS.MASTERS.ITEMS.GET_BY_ID}?item_id=${itemId}`);
    if (response.data.status) {
      dispatch(itemDetailSuccess(response.data.data));
      return response.data.data;
    } else {
      dispatch(itemLoadFailure(response.data.message || "Failed to fetch item details"));
      return null;
    }
  } catch (err: any) {
    dispatch(itemLoadFailure(err.message || "Error fetching item details"));
    return null;
  }
};

export const handleCreateItem = (itemData: Partial<ItemDTO>, editId?: number) => async (dispatch: AppDispatch) => {
  try {
    dispatch(itemLoadStart());
    const url = editId
      ? `${API_ENDPOINTS.MASTERS.ITEMS.CREATE}?item_id=${editId}`
      : API_ENDPOINTS.MASTERS.ITEMS.CREATE;

    const response = await api.post(url, itemData);
    if (response.data.status || response.status === 200) {
      return true;
    } else {
      dispatch(itemLoadFailure(response.data.message || (editId ? "Failed to update item" : "Failed to create item")));
      return false;
    }
  } catch (err: any) {
    const errorMsg = err.response?.data?.detail?.[0]?.msg || err.message || (editId ? "Error updating item" : "Error creating item");
    dispatch(itemLoadFailure(errorMsg));
    return false;
  }
};

export const handleDeleteItem = (id: number) => async (dispatch: AppDispatch) => {
  try {
    dispatch(itemLoadStart());
    const response = await api.delete(`${API_ENDPOINTS.MASTERS.ITEMS.DELETE}?item_id=${id}`);
    if (response.data.status) {
      return true;
    } else {
      dispatch(itemLoadFailure(response.data.message || "Failed to delete item"));
      return false;
    }
  } catch (err: any) {
    dispatch(itemLoadFailure(err.message || "Error deleting item"));
    return false;
  }
};

export const handleRefreshItems = () => async (dispatch: AppDispatch) => {
  try {
    const response = await api.get(API_ENDPOINTS.MASTERS.ITEMS.REFRESH);
    if (response.data.status) {
      return true;
    } else {
      dispatch(itemLoadFailure(response.data.message || "Failed to refresh items"));
      return false;
    }
  } catch (err: any) {
    dispatch(itemLoadFailure(err.message || "Error refreshing items"));
    return false;
  }
};
