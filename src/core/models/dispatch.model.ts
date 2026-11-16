export interface DispatchHistoryDTO {
  ID: number;
  OUTWARD_HEADER_ID: number | null;
  GRPO_DOC_ENTRY: string | null;
  doc_entry: string | null;
  LINE_ID: number | null;
  LINE_NO: string | null;
  ITEM_CODE: string;
  item_name: string;
  QTY: number;
  WHSCODE: string;
  WHSNAME: string | null;
  CARTON_BARCODE: string;
  STATUS: number | null;
  sync_message: string | null;
  sync_status: string | null;
  sync_date: string | null;
  DISPATCH_TYPE: number | null;
  created_at: string | null;
  updated_at: string | null;
  deleted_at: string | null;
  is_deleted: boolean;
  // Legacy fields for compatibility if needed
  box_barcode?: string;
  cardname?: string;
  docnum?: string;
  // Flowthrough / Picklist Dispatch Workflow metrics and signs
  REQUIREDQTY?: string | number | null;
  requiredqty?: string | number | null;
  req_qty?: string | number | null;
  PICKEDQTY?: string | number | null;
  pickedqty?: string | number | null;
  PICK_SIGN?: any;
  pick_sign?: any;
  CHECK_SIGN?: any;
  check_sign?: any;
  DISPATCH_SIGN?: any;
  dispatch_sign?: any;
  PICK_TIME?: any;
  pick_time?: any;
  CHECK_TIME?: any;
  check_time?: any;
  DISPATCH_TIME?: any;
  dispatch_time?: any;
  EANBARCODE?: string | null;
  eanbarcode?: string | null;
}

export interface DispatchHistoryResponse {
  status: boolean;
  message: string;
  data: {
    items: DispatchHistoryDTO[];
    total: number;
    page: number;
    size: number;
    pages: number;
  };
}
