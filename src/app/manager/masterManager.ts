import api from '@/lib/api';
import { AppDispatch } from '../store';
import {
  userLoadStart, userLoadSuccess, userDetailSuccess, userLoadFailure,
  clearCurrentUser,
  webUserLoadStart, webUserLoadSuccess, webUserDetailSuccess, webUserLoadFailure,
  clearCurrentWebUser
} from '../store/masterSlice';
import { toast } from 'sonner';
import { API_ENDPOINTS } from '@/core/config/endpoints';
import { UserDTO, HSTDeviceDTO, WebUserDTO } from '@/core/models/master.model';

interface FetchParams {
  page?: number;
  size?: number;
  search?: string;
  companyid?: number;
  status?: string;
}

interface PaginatedResponse<T> {
  status: boolean;
  data: {
    items: T[];
    totalCount: number;
  };
}

export const handleFetchUsers = (params?: FetchParams) => async (dispatch: AppDispatch) => {
  try {
    dispatch(userLoadStart());

    const queryParams = new URLSearchParams({
      companyid: (params?.companyid || 1).toString(),
    });

    // We now fetch all users and paginate on the client
    queryParams.append('is_paginate', 'false');

    const response = await api.get<{ status: boolean; data: { items: UserDTO[]; total: number } | UserDTO[] }>(
      `${API_ENDPOINTS.MASTERS.USERS}?${queryParams.toString()}`
    );

    if (response.data.status) {
      if (Array.isArray(response.data.data)) {
        dispatch(userLoadSuccess({ data: response.data.data }));
      } else {
        dispatch(userLoadSuccess({
          data: response.data.data.items,
          total: response.data.data.total
        }));
      }
    } else {
      dispatch(userLoadFailure("Failed to retrieve users"));
    }
  } catch (err: any) {
    dispatch(userLoadFailure(err.message || "Error fetching user data"));
  }
};

export const handleFetchUserById = (userId: number) => async (dispatch: AppDispatch) => {
  try {
    dispatch(userLoadStart());
    const response = await api.get<{ status: boolean; data: UserDTO }>(`${API_ENDPOINTS.MASTERS.USER_BY_ID}?user_id=${userId}`);
    if (response.data.status) {
      dispatch(userDetailSuccess(response.data.data));
    } else {
      dispatch(userLoadFailure("Failed to retrieve user details"));
    }
  } catch (err: any) {
    dispatch(userLoadFailure(err.message || "Error fetching user details"));
  }
};



export const handleCreateUser = (userData: any) => async (dispatch: AppDispatch) => {
  try {
    dispatch(userLoadStart());
    const response = await api.post(API_ENDPOINTS.MASTERS.CREATE_USER, userData);
    if (response.data.status) {
      // Refresh user list
      dispatch(handleFetchUsers({ companyid: 1 }));
      return true;
    } else {
      dispatch(userLoadFailure(response.data.message || "Failed to create user"));
      return false;
    }
  } catch (err: any) {
    const errorMsg = err.response?.data?.detail?.[0]?.msg || err.message || "Error creating user";
    dispatch(userLoadFailure(errorMsg));
    return false;
  }
};



export const handleUpdateUser = (userData: any) => async (dispatch: AppDispatch) => {
  try {
    dispatch(userLoadStart());
    const response = await api.post(`${API_ENDPOINTS.MASTERS.CREATE_USER}`, userData);
    if (response.data.status) {
      toast.success("User updated successfully");
      // Refresh user list
      dispatch(handleFetchUsers({ companyid: 1 }));
      return true;
    } else {
      dispatch(userLoadFailure(response.data.message || "Failed to update user"));
      return false;
    }
  } catch (err: any) {
    const errorMsg = err.response?.data?.detail?.[0]?.msg || err.message || "Error updating user";
    dispatch(userLoadFailure(errorMsg));
    return false;
  }
};

export const handleDeleteUser = (userId: number | string) => async (dispatch: AppDispatch) => {
  try {
    dispatch(userLoadStart());
    const response = await api.post(`${API_ENDPOINTS.MASTERS.DELETE_USER}?user_id=${userId}`);
    if (response.data.status) {
      toast.success("User deleted successfully");
      dispatch(handleFetchUsers({ companyid: 1 }));
      return true;
    } else {
      dispatch(userLoadFailure(response.data.message || "Failed to delete user"));
      return false;
    }
  } catch (err: any) {
    const errorMsg = err.response?.data?.detail?.[0]?.msg || err.message || "Error deleting user";
    dispatch(userLoadFailure(errorMsg));
    return false;
  }
};

export const handleFetchWebUsers = () => async (dispatch: AppDispatch) => {
  try {
    dispatch(webUserLoadStart());

    const response = await api.get<any>(
      API_ENDPOINTS.MASTERS.WEB_USERS.ALL
    );

    const resData: any = response.data;
    if (Array.isArray(resData)) {
      dispatch(webUserLoadSuccess({ data: resData }));
    } else if (resData && Array.isArray(resData.data)) {
      dispatch(webUserLoadSuccess({ data: resData.data }));
    } else if (resData && resData.status && Array.isArray(resData.items)) {
      dispatch(webUserLoadSuccess({ data: resData.items }));
    } else {
      dispatch(webUserLoadSuccess({ data: [] }));
    }
  } catch (err: any) {
    dispatch(webUserLoadFailure(err.message || "Error fetching web users data"));
  }
};

export const handleFetchWebUserById = (userId: number) => async (dispatch: AppDispatch) => {
  try {
    dispatch(webUserLoadStart());
    const response = await api.get<any>(`${API_ENDPOINTS.MASTERS.WEB_USERS.GET_BY_ID}/${userId}`);
    
    const resData = response.data;
    const webUserData = resData.data || resData;
    dispatch(webUserDetailSuccess(webUserData));
  } catch (err: any) {
    dispatch(webUserLoadFailure(err.message || "Error fetching web user details"));
  }
};

export const handleSaveWebUser = (userData: any) => async (dispatch: AppDispatch) => {
  try {
    dispatch(webUserLoadStart());
    const response = await api.post<any>(API_ENDPOINTS.MASTERS.WEB_USERS.SAVE, userData);
    
    const isSuccess = response.data.status || response.status === 200 || response.status === 201;
    if (isSuccess) {
      toast.success("Web User saved successfully");
      dispatch(handleFetchWebUsers());
      return true;
    } else {
      dispatch(webUserLoadFailure(response.data.message || "Failed to save web user"));
      return false;
    }
  } catch (err: any) {
    const errorMsg = err.response?.data?.detail?.[0]?.msg || err.message || "Error saving web user";
    dispatch(webUserLoadFailure(errorMsg));
    return false;
  }
};

export const handleDeleteWebUser = (userId: number) => async (dispatch: AppDispatch) => {
  try {
    dispatch(webUserLoadStart());
    const response = await api.delete<any>(`${API_ENDPOINTS.MASTERS.WEB_USERS.DELETE}/${userId}`);
    
    const isSuccess = response.data.status || response.status === 200;
    if (isSuccess) {
      toast.success("Web User deleted successfully");
      dispatch(handleFetchWebUsers());
      return true;
    } else {
      dispatch(webUserLoadFailure(response.data.message || "Failed to delete web user"));
      return false;
    }
  } catch (err: any) {
    const errorMsg = err.response?.data?.detail?.[0]?.msg || err.message || "Error deleting web user";
    dispatch(webUserLoadFailure(errorMsg));
    return false;
  }
};
