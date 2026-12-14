export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: 'api/v1/users/LoginWeb',
  },
  Common: {
    GET_HISTORY_DETAILS: 'api/v1/users/get_history_details',
  },
  DASHBOARD: {
    GET_STATS: 'api/v1/dashboard/get_dashboard_stats',
  },
  MASTERS: {
    USERS: 'api/v1/users/get_all_user',
    CREATE_USER: 'api/v1/users/create_user',
    USER_BY_ID: 'api/v1/users/get_user_by_id',
    DELETE_USER: 'api/v1/users/delete_user',
    WEB_USERS: {
      ALL: 'api/v1/users/GetAllWebUsers',
      SAVE: 'api/v1/users/SaveWebUser',
      GET_BY_ID: 'api/v1/users/GetWebUserById',
      DELETE: 'api/v1/users/DeleteWebUserById',
    },
    HST: {
      ALL: 'api/v1/device/get_all_device',
      CREATE: 'api/v1/device/device_create',
      GET_BY_ID: 'api/v1/device/get_device',
      UNASSIGNED: 'api/v1/device/get_all_unassigned_device',
      DELETE: 'api/v1/device/delete_device',
      TYPE_CREATE: 'api/v1/device/device_type_create',
      TYPE_ALL: 'api/v1/device/get_all_device_type',
    },
    BINS_GET: 'api/layer/all',
    BINS_CREATE: 'api/layer/create',
    BINS_DELETE: 'api/layer/',
    BINS_UPDATE: 'api/layer/update/',
    BINS_GET_BY_ID: 'api/layer/',
    BINS_BULK_IMPORT: 'api/layer/bulk',
    LAYER_CONFIG_DB: 'api/layer/db',
    BIN_V2: {
      ALL: 'api/v1/bin/all',
      REFRESH: 'api/v1/bin/refresh',
      AISLES: 'api/v1/bin/aisles',
      METRICS: 'api/v1/bin/metrics',
      MAP: 'api/v1/bin/map',
      DELETE: 'api/v1/bin/',
    },
    ITEMS: {
      ALL: 'api/Item/all',
      CREATE: 'api/Item/create',
      GET_BY_ID: 'api/Item/',
      REFRESH: 'api/Item/refresh',
      DELETE: 'api/Item/',
    },
    WAREHOUSE: {
      ALL: 'api/v1/warehouse/get_all_warehouse',
      CREATE: 'api/v1/warehouse/warehouse_create',
      GET_BY_ID: 'api/v1/warehouse/get_warehouse',
      REFRESH: 'api/v1/warehouse/refresh_warehouse',
      DELETE: 'api/v1/warehouse/delete_warehouse',
    },
    PACKAGING: {
      ALL: 'api/v1/packaging/get_all_packagings',
      CREATE: 'api/v1/packaging/packaging_create',
      GET_BY_ID: 'api/v1/packaging/get_packaging',
      DELETE: 'api/v1/packaging/delete_package',
      GENERATE: 'api/v1/packaging/generate-barcode',
      GET_CUSTOMER_ORDERS: 'api/v1/packaging/get_customer_orders',
    },
    FLOOR: {
      ALL: 'api/v1/floor/get_all_floors',
      CREATE: 'api/v1/floor/floor_create',
      GET_BY_ID: 'api/v1/floor/get_floor',
      DELETE: 'api/v1/floor/delete_floor',
    },
  },
  TRANSACTIONS: {
    INWARD: {
      // Use PUTAWAY common endpoint
    },
    OUTWARD: {
      GET_ALL: 'api/v1/outward/get_all_outward',
      GENERATE: 'api/v1/outward/generate_picklist',
      GET_ONWARD_PICKLIST: 'api/v1/outward/get_all_onward_picklist',
      GET_MANUAL_PICKLIST: 'api/v1/outward/get_all_manual_picklist',
      GET_ALL_SORTING: 'api/v1/outward/get_all_sorting',
    },
    TASKS: {
      GET_BY_ID: 'api/v1/picklist/get_picklist',
      GET_ITEMS: 'api/v1/picklist/get_all_picklist',
      PICKLIST_DETAILS: 'api/PickListST/GetPickListDetails',
      FLOWTHROUGH_DETAILS: 'api/GRNBasedST/GetFlowThrough',
    },
    DISPATCH: {
      GET_HISTORY: 'outward/get_all_dispatch',
      GET_DETAIL: 'outward/get_dispatch',
      GET_CONFIRM_LIST: 'api/PickListST/GetConfirmDispatchList',
    },
    PUTAWAY: {
      GET_ALL: 'api/v1/putaway/get_all_putaway',
      GET_BY_ID: 'api/v1/putaway/get_putaway',
    },
    GIN: {
      ALL: 'api/v1/gin/get_all_gin',
      GET_BY_ID: 'api/v1/gin/get_gin',
      CREATE: 'api/v1/gin/create_gin',
      UPDATE_HEADER: 'api/v1/gin/update_header',
      UPDATE_LINE: 'api/v1/gin/update_line',
      LINE_STATUS: 'api/v1/gin/line_status',
      DELETE_HEADER: 'api/v1/gin/delete_header',
      DELETE_LINE: 'api/v1/gin/delete_line',
    }
  },
  AUDIT: {
    DOCUMENTS: 'api/v1/audit/documents',
    DOCUMENT_STATUS: 'api/v1/audit/document-status',
    RECONCILIATION: 'api/v1/audit/reconciliation',
    CATEGORIES: 'api/v1/audit/categories',
  }
};
