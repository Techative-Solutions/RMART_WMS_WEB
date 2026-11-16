import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  Input,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Badge,
} from "@/components/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui";
import {
  Search,
  RefreshCw,
  Eye,
  Trash2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Edit2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { useAppSelector, useAppDispatch } from "@/app/store";
import {
  handleFetchAllItems,
  handleDeleteItem,
  handleRefreshItems,
  handleCreateItem,
} from "@/app/manager/itemManager";
import { handleFetchBins } from "@/app/manager/binManager";
import { useDebounce } from "@/hooks/use-debounce";
import config from "./ItemConfig.json";
import { ItemDTO } from "@/core/models/master.model";
import { clearItems, itemLoadStart } from "@/app/store/itemSlice";

const PAGE_SIZE = 10;

export const ItemMaster = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const {
    data: items,
    loading,
    totalCount,
  } = useAppSelector((state) => state.item);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [page, setPage] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Determine if we should perform a global search
  const isSearchActive = debouncedSearch.length >= 5;
  const searchTerm = isSearchActive ? debouncedSearch : "";

  useEffect(() => {
    dispatch(handleFetchBins({ warehouseid: 1 }));
    return () => {
      dispatch(clearItems());
    };
  }, [dispatch]);

  useEffect(() => {
    const targetPage = searchTerm && page !== 1 ? 1 : page;

    dispatch(
      handleFetchAllItems({
        page: targetPage,
        size: PAGE_SIZE,
        search: searchTerm,
        warehouseid: 1,
      }),
    );

    if (searchTerm && page !== 1) {
      setPage(1);
    }
  }, [dispatch, page, searchTerm]);

  const handleSync = async () => {
    setIsRefreshing(true);
    dispatch(itemLoadStart());
    const success = await dispatch(handleRefreshItems());
    if (success) {
      await dispatch(
        handleFetchAllItems({
          page,
          size: PAGE_SIZE,
          search: isSearchActive ? debouncedSearch : "",
          warehouseid: 1,
        }),
      );
      toast.success("Item Master Refreshed Successfully");
    }
    setIsRefreshing(false);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const fileName = file.name.toLowerCase();
    const isExcel = fileName.endsWith(".xlsx") || fileName.endsWith(".xls");
    const isCsv = fileName.endsWith(".csv");

    if (!isExcel && !isCsv) {
      toast.error("Please upload a valid CSV or Excel file");
      return;
    }

    setIsLoading(true);
    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: isCsv ? "string" : "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        if (!jsonData || jsonData.length === 0) {
          toast.error("The selected file is empty");
          setIsLoading(false);
          return;
        }

        const extractedItems: Partial<ItemDTO>[] = jsonData.map((row: any) => {
          const getValue = (targetKey: string) => {
            const key = Object.keys(row).find(
              (k) => k.toLowerCase().replace(/[\s_-]/g, "") === targetKey.toLowerCase().replace(/[\s_-]/g, "")
            );
            return key ? String(row[key]).trim() : "";
          };

          const openQtyStr = getValue("openquantity") || getValue("openqty") || getValue("quantity") || getValue("qty") || "0";
          const openQty = parseInt(openQtyStr, 10) || 0;

          return {
            warehouse_id: 1,
            item_code: getValue("itemcode") || getValue("code") || getValue("sku") || "",
            item_description: getValue("itemdescription") || getValue("description") || getValue("desc") || "",
            ean_barcode: getValue("eanbarcode") || getValue("ean") || getValue("barcode") || "",
            batch_number: getValue("batchnumber") || getValue("batch") || "",
            sap_barcode: getValue("sapbarcode") || "",
            active: "Y",
            open_quantity: openQty,
            location: [],
            floor: [],
            device: [],
          };
        });

        const validItems = extractedItems.filter(item => item.item_code);
        if (validItems.length === 0) {
          toast.error("Could not find any 'Item Code' column in the uploaded file.");
          setIsLoading(false);
          return;
        }

        toast.info(`Importing ${validItems.length} items...`);

        let successCount = 0;
        let failCount = 0;

        for (const item of validItems) {
          try {
            const success = await dispatch(handleCreateItem(item));
            if (success) {
              successCount++;
            } else {
              failCount++;
            }
          } catch (err) {
            failCount++;
          }
        }

        if (successCount > 0) {
          toast.success(`Successfully imported ${successCount} items.`);
          dispatch(
            handleFetchAllItems({
              page: 1,
              size: PAGE_SIZE,
              search: "",
              warehouseid: 1,
            }),
          );
          setPage(1);
        }

        if (failCount > 0) {
          toast.error(`Failed to import ${failCount} items.`);
        }
      } catch (error) {
        toast.error("Failed to parse file. Check format.");
        console.error(error);
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = "";
        setIsLoading(false);
      }
    };

    if (isCsv) {
      reader.readAsText(file);
    } else {
      reader.readAsArrayBuffer(file);
    }
  };

  const handleOpenDialog = (item: ItemDTO | null = null) => {
    if (item) {
      navigate(`/masters/items/${item.id}/edit`);
    } else {
      navigate("/masters/items/create");
    }
  };

  const handleView = (id: number) => {
    navigate(`/masters/items/${id}?type=item`);
  };

  const handleRemove = async (id: number) => {
    const success = await dispatch(handleDeleteItem(id));
    if (success) {
      toast.success("Item removed successfully");
      dispatch(
        handleFetchAllItems({
          page,
          size: PAGE_SIZE,
          search: isSearchActive ? debouncedSearch : "",
          warehouseid: 1,
        }),
      );
    }
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);
  const startPage = Math.max(1, Math.min(page - 2, totalPages - 4));
  const endPage = Math.min(totalPages, Math.max(page + 2, 5));

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <Card className="border-1 border-slate-200 shadow-lg shadow-slate-300 rounded-2xl overflow-hidden bg-white/80 backdrop-blur-xl">
        <CardContent className="p-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="relative w-full md:flex-1 group">
            <Search
              className={`absolute left-5 top-1/2 -translate-y-1/2 icon-sm transition-colors ${search.length > 0 && !isSearchActive ? "text-orange-400" : "text-slate-400"}`}
            />
            <Input
              placeholder={config.strings.searchPlaceholder}
              className="pl-12 h-12 rounded-xl bg-slate-50/50 border-slate-200 hover:bg-white focus:bg-white focus:ring-4 focus:ring-blue-50 transition-all body-main !text-sm w-full"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search.length > 0 && !isSearchActive && (
              <div className="absolute -bottom-6 left-2 flex items-center gap-1 animate-in fade-in slide-in-from-top-1">
                <div className="h-1 w-1 rounded-full bg-orange-400 animate-pulse" />
                <span className="text-[9px] font-black uppercase tracking-widest text-orange-500">
                  Type atleast 5 characters to search in entire catalog
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".csv, .xlsx, .xls"
              className="hidden"
            />
            <Button
              className="h-12 px-5 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 hover:bg-blue-100 hover:border-blue-200 transition-all active:scale-95 flex items-center gap-2 group shadow-sm disabled:opacity-50"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading || isRefreshing}
            >
              {isLoading ? (
                <Loader2 className="icon-sm animate-spin" />
              ) : (
                <Upload className="icon-sm group-hover:-translate-y-1 transition-transform" />
              )}
              <span className="ml-2 uppercase tracking-widest text-[10px] font-black">
                {isLoading ? "Uploading..." : "Import File"}
              </span>
            </Button>
            <Button
              variant="outline"
              className="h-12 px-5 rounded-xl border border-slate-200 body-strong text-slate-600 hover:bg-slate-50 transition-all active:scale-95 group"
              onClick={handleSync}
              disabled={isRefreshing || isLoading}
            >
              <RefreshCw
                className={`icon-sm ${isRefreshing ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-500"}`}
              />
              <span className="ml-2 uppercase tracking-widest text-[10px] font-black">
                {isRefreshing ? "Refreshing..." : "Refresh"}
              </span>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-1 border-slate-200 shadow-lg shadow-slate-300 rounded-2xl overflow-hidden bg-white relative">
        <CardContent className="p-0">
          <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-200">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-slate-100 border-b border-slate-200 hover:bg-slate-100">
                  <TableHead className="px-5 py-4 text-[11px] font-black text-slate-900 uppercase tracking-wider whitespace-nowrap w-[50px]">
                    SL NO
                  </TableHead>
                  <TableHead className="px-5 py-4 text-[11px] font-black text-slate-900 uppercase tracking-wider whitespace-nowrap w-[150px]">
                    ITEM CODE
                  </TableHead>
                  <TableHead className="px-5 py-4 text-[11px] font-black text-slate-900 uppercase tracking-wider whitespace-nowrap w-auto">
                    DESCRIPTION
                  </TableHead>
                  <TableHead className="px-5 py-4 text-[11px] font-black text-slate-900 uppercase tracking-wider whitespace-nowrap w-[150px]">
                    EAN BARCODE
                  </TableHead>
                  <TableHead className="px-5 py-4 text-[11px] font-black text-slate-900 uppercase tracking-wider whitespace-nowrap w-[120px]">
                    OPEN QTY
                  </TableHead>
                  <TableHead className="px-5 py-4 text-[11px] font-black text-slate-900 uppercase tracking-wider whitespace-nowrap text-right w-[150px]">
                    ACTIONS
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-40 text-center">
                      <div className="flex flex-col items-center gap-4">
                        <Loader2 className="icon-xl text-blue-600 animate-spin" />
                        <p className="text-sm font-black text-slate-400 uppercase">
                          Loading Item List ...
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="h-40 text-center text-slate-400 font-bold uppercase tracking-widest"
                    >
                      {search
                        ? `No results found for "${search}"`
                        : config.strings.noItems}
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item, idx) => (
                    <TableRow
                      key={item.id}
                      className="group border-b border-slate-50 even:bg-slate-50/30 hover:bg-blue-50/50 transition-all font-bold"
                    >
                      <TableCell className="px-5 py-4 text-sm font-black text-slate-600 uppercase tracking-tight whitespace-nowrap">
                        {(page - 1) * PAGE_SIZE + idx + 1}
                      </TableCell>
                      <TableCell className="px-5 py-4 text-sm font-black text-slate-950 uppercase tracking-tight whitespace-nowrap">
                        {item.item_code}
                      </TableCell>
                      <TableCell className="px-5 text-sm font-bold text-slate-800 py-4 leading-relaxed group-hover:text-slate-950 transition-colors">
                        {item.item_description}
                      </TableCell>
                      <TableCell className="px-5 py-4 text-sm font-bold text-slate-700 whitespace-nowrap">
                        {item.ean_barcode || "—"}
                      </TableCell>
                      <TableCell className="px-5 py-4 whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className="rounded-lg border border-blue-200 bg-blue-50/30 text-sm font-bold px-3 py-1 text-blue-700 shadow-sm whitespace-nowrap"
                        >
                          {item.open_quantity ?? 0}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-9 w-9 rounded-xl bg-slate-100 text-slate-800 border-1 border-slate-200 shadow-md shadow-slate-300 hover:bg-blue-600 hover:text-white transition-all"
                            onClick={() => handleView(item.id)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 rounded-xl bg-slate-100 text-slate-800 border-1 border-slate-200 shadow-md shadow-slate-300 hover:bg-orange-500 hover:text-white transition-all"
                            onClick={() => handleOpenDialog(item)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 rounded-xl bg-slate-100 text-slate-800 border-1 border-slate-200 shadow-md shadow-slate-300 hover:bg-red-600 hover:text-white transition-all"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-[2rem] border-0 shadow-2xl p-0 overflow-hidden bg-white">
                              <div className="bg-rose-600 py-8 w-full flex items-center justify-center gap-2 relative">
                                <Trash2 className="icon-xl text-white relative z-10" />
                                <AlertDialogTitle className="text-2xl font-black text-white tracking-tight relative z-10">
                                  {config.strings.deleteDialog.title}
                                </AlertDialogTitle>
                              </div>
                              <div className="p-10 text-center flex flex-col items-center">
                                <AlertDialogDescription className="body-strong text-slate-500 pt-2 text-[15px] leading-relaxed mx-auto text-center">
                                  {config.strings.deleteDialog.descriptionTemplate.replace(
                                    "{itemcode}",
                                    item.item_code,
                                  )}
                                </AlertDialogDescription>
                                <div className="flex gap-4 w-full mt-10">
                                  <AlertDialogCancel className="rounded-xl border-slate-200 body-strong flex-1 h-12 text-slate-600 hover:bg-slate-50">
                                    {config.strings.deleteDialog.cancelBtn}
                                  </AlertDialogCancel>
                                  <AlertDialogAction
                                    className="bg-rose-600 hover:bg-rose-700 body-strong rounded-xl px-10 flex-1 h-12 text-white transition-all active:scale-95"
                                    onClick={() => handleRemove(item.id)}
                                  >
                                    {config.strings.deleteDialog.confirmBtn}
                                  </AlertDialogAction>
                                </div>
                              </div>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="p-8 border-t border-slate-50 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3 bg-blue-600 px-5 py-2.5 rounded-2xl border border-blue-500/20 shadow-lg shadow-blue-100">
              <span className="text-[10px] font-black text-white uppercase tracking-[0.2em] whitespace-nowrap">
                {config.strings.totalCatalog}
              </span>
              <span className="h-4 w-[2px] bg-blue-400/50 rounded-full mx-1" />
              <span className="text-sm font-black text-white tabular-nums">
                {totalCount}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="h-12 w-12 rounded-2xl border-2 border-slate-100 p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95"
                disabled={page === 1 || loading}
                onClick={() => setPage(1)}
              >
                <ChevronsLeft className="icon-sm text-slate-600" />
              </Button>
              <Button
                variant="outline"
                className="h-12 w-12 rounded-2xl border-2 border-slate-100 p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95"
                disabled={page === 1 || loading}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-6 w-6 text-slate-600" />
              </Button>
              <div className="flex items-center gap-2 px-4">
                {Array.from(
                  { length: Math.min(totalPages, endPage - startPage + 1) },
                  (_, i) => {
                    const p = startPage + i;
                    if (p <= 0) return null;
                    return (
                      <Button
                        key={p}
                        variant={page === p ? "default" : "ghost"}
                        className={`h-10 w-10 rounded-xl font-black text-xs ${page === p ? "bg-blue-600 text-white shadow-md shadow-blue-100" : "text-slate-400 hover:text-slate-900"}`}
                        onClick={() => setPage(p)}
                      >
                        {p}
                      </Button>
                    );
                  },
                )}
              </div>
              <Button
                variant="outline"
                className="h-12 w-12 rounded-2xl border-2 border-slate-100 p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95"
                disabled={page === totalPages || loading}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-6 w-6 text-slate-600" />
              </Button>
              <Button
                variant="outline"
                className="h-12 w-12 rounded-2xl border-2 border-slate-100 p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95"
                disabled={page === totalPages || loading}
                onClick={() => setPage(totalPages)}
              >
                <ChevronsRight className="icon-sm text-slate-600" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ItemMaster;
