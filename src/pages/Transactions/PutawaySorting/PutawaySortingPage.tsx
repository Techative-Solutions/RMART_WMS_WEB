
import { handleFetchDispatchHistory } from "@/app/manager/dispatchManager";
import { useAppDispatch, useAppSelector } from "@/app/store";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import api from "@/lib/api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  FileText,
  Loader2,
  RefreshCw,
  Search,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";

export default function PutawaySortingPage() {
  const dispatch = useAppDispatch();
  const { data: dispatchData, loading: dispatchLoading } = useAppSelector(
    (state) => state.dispatch,
  );

  const [picklistData, setPicklistData] = useState<any[]>([]);
  const [loadingPicklist, setLoadingPicklist] = useState(false);

  const [selectedPicklist, setSelectedPicklist] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [activeTab, setActiveTab] = useState("Pending");
  const [mainPage, setMainPage] = useState(1);
  const [detailPage, setDetailPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setMainPage(1);
  }, [activeTab, searchQuery]);

  useEffect(() => {
    setDetailPage(1);
  }, [selectedPicklist]);

  const fetchData = async () => {
    dispatch(handleFetchDispatchHistory({ is_paginate: false }));

    setLoadingPicklist(true);
    try {
      const res = await api.get(
        "https://firstbluepencil26.conveyor.cloud/api/PickListST/GetPickListDetails",
      );
      if (res.data && res.data.pickList) {
        setPicklistData(res.data.pickList);
      } else {
        setPicklistData([]);
      }
    } catch (err) {
      console.error(err);
      setPicklistData([]);
    } finally {
      setLoadingPicklist(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const isLoading = dispatchLoading || loadingPicklist;

  // Pre-compute a Map for O(1) lookups of dispatch items (filtered for Putaway DISPATCH_TYPE === 2)
  const dispatchMap = useMemo(() => {
    const map = new Map<string, any>();
    (dispatchData || []).forEach((d: any) => {
      const type = Number(d.DISPATCH_TYPE || d.dispatch_type);
      if (type === 2) {
        const grpo = String(d.GRPO_DOC_ENTRY || d.grpo_doc_entry || "");
        const itemCode = String(d.ITEM_CODE || d.item_code || "");
        const key = `${grpo}-${itemCode}`;
        map.set(key, d);
      }
    });
    return map;
  }, [dispatchData]);

  // Process data for main screen
  const processedPicklists = useMemo(() => {
    return picklistData
      .filter((pl) => {
        // 1. Check explicit fields
        const plType =
          pl.dispatchType ||
          pl.dispatch_type ||
          pl.picklistType ||
          pl.picklist_type ||
          pl.type;
        if (plType === 2) return true;
        if (plType === 1) return false;

        // 2. Fallback: Check dispatchData lookup
        const match = (dispatchData || []).find(
          (d: any) =>
            String(d.GRPO_DOC_ENTRY || d.grpo_doc_entry) ===
            String(pl.pickListNo),
        );
        if (match) {
          const type = Number(match.DISPATCH_TYPE);
          if (type === 2) return true;
          if (type === 1) return false;
        }

        // 3. Fallback: Default to true for Putaway
        return true;
      })
      .map((pl) => {
        let totalLines = 0;
        let completedLines = 0;
        let hasOngoingLine = false;

        // Extract items from picklist transfers
        const allItems = pl.transfer.flatMap((t: any) =>
          t.line.map((l: any) => ({ ...l, stockEntry: t.stockEntry })),
        );

        totalLines = allItems.length;

        allItems.forEach((item: any) => {
          // Find matching dispatch item via O(1) Map lookup
          const match = dispatchMap.get(`${pl.pickListNo}-${item.itemCode}`);

          if (match) {
            const status = String(match.STATUS || match.status);
            const pickedQty = Number(match.QTY || match.qty || 0);

            if (["1", "2", "4"].includes(status)) {
              completedLines++;
            } else if (
              pickedQty > 0 ||
              (status !== "0" && status !== "null" && status !== "undefined")
            ) {
              hasOngoingLine = true;
            }
          }
        });

        let status = "Pending";
        if (totalLines > 0 && completedLines === totalLines) {
          status = "Completed";
        } else if (completedLines > 0 || hasOngoingLine) {
          status = "Ongoing";
        }

        return {
          ...pl,
          totalLines,
          matchedItems: completedLines,
          status,
          items: allItems,
        };
      })
      .filter((pl) => {
        if (!searchQuery) return true;
        return (
          String(pl.pickListNo).includes(searchQuery) ||
          String(pl.zone).toLowerCase().includes(searchQuery.toLowerCase())
        );
      })
      .sort((a, b) => Number(b.pickListNo) - Number(a.pickListNo));
  }, [picklistData, dispatchMap, searchQuery]);

  // Process data for detail screen
  const detailItems = useMemo(() => {
    if (!selectedPicklist || !selectedPicklist.items) return [];

    return selectedPicklist.items.map((item: any) => {
      const match = dispatchMap.get(
        `${selectedPicklist.pickListNo}-${item.itemCode}`,
      );

      let pickedQty = 0;
      let cartonBarcode = "---";
      let status = "Pending";

      if (match) {
        pickedQty = Number(match.QTY || match.qty || 0);
        cartonBarcode = match.CARTON_BARCODE || match.carton_barcode || "---";

        const matchStatus = String(match.STATUS || match.status);
        if (["1", "2", "4"].includes(matchStatus)) {
          status = "Completed";
        } else if (
          pickedQty > 0 ||
          (matchStatus !== "0" &&
            matchStatus !== "null" &&
            matchStatus !== "undefined")
        ) {
          status = "Ongoing";
        }
      }

      return {
        ...item,
        pickedQty,
        cartonBarcode,
        status,
      };
    });
  }, [selectedPicklist, dispatchMap]);

  // Group items by Item Code to display multi-warehouse allocations in a single row spanned block
  const groupedDetailItems = useMemo(() => {
    const groups: any[] = [];
    detailItems.forEach((item: any) => {
      let group = groups.find((g: any) => g.itemCode === item.itemCode);
      if (!group) {
        group = {
          itemCode: item.itemCode,
          itemName: item.itemName || item.name || "---",
          allocations: [],
        };
        groups.push(group);
      }
      group.allocations.push({
        whsCode: item.whsCode || item.whscode || "---",
        whsName: item.whsName || item.whsname || "---",
        quantity:
          item.putaway_qty ?? item.putaway_quantity ?? item.quantity ?? 0,
        status: item.status,
      });
    });
    return groups;
  }, [detailItems]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Completed":
        return (
          <Badge className="bg-emerald-500 hover:bg-emerald-600">
            Completed
          </Badge>
        );
      case "Ongoing":
        return (
          <Badge className="bg-amber-500 hover:bg-amber-600">Ongoing</Badge>
        );
      default:
        return (
          <Badge className="bg-slate-400 hover:bg-slate-500">Pending</Badge>
        );
    }
  };

  const filteredPicklists = useMemo(() => {
    return processedPicklists.filter(
      (pl) => activeTab === "ALL" || pl.status === activeTab,
    );
  }, [processedPicklists, activeTab]);

  const paginatedPicklists = useMemo(() => {
    const startIndex = (mainPage - 1) * itemsPerPage;
    return filteredPicklists.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredPicklists, mainPage]);

  const mainTotalPages = Math.ceil(filteredPicklists.length / itemsPerPage);

  const filteredDetailItems = useMemo(() => {
    return detailItems;
  }, [detailItems]);

  const paginatedDetailItems = useMemo(() => {
    const startIndex = (detailPage - 1) * itemsPerPage;
    return groupedDetailItems.slice(startIndex, startIndex + itemsPerPage);
  }, [groupedDetailItems, detailPage]);

  const detailTotalPages = Math.ceil(groupedDetailItems.length / itemsPerPage);

  const handleExportExcel = () => {
    if (selectedPicklist) {
      // Export details of the selected picklist
      const data = filteredDetailItems.map((item: any, idx: number) => ({
        "SL No": idx + 1,
        "Picklist No": selectedPicklist.pickListNo,
        Zone: selectedPicklist.zone || "---",
        "Item Code": item.itemCode,
        "Item Name": item.itemName || "---",
        "Warehouse Code": item.whsCode || "---",
        "Warehouse Name": item.whsName || "---",
        "EAN Barcode": item.eanBarcode || "---",
        "Req Qty": item.quantity,
        "Picked Qty": item.pickedQty,
        "Scanned Barcode": item.cartonBarcode,
        Status: item.status,
      }));

      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        `Picklist_${selectedPicklist.pickListNo}`,
      );
      XLSX.writeFile(
        workbook,
        `Picklist_${selectedPicklist.pickListNo}_Details.xlsx`,
      );
    } else {
      // Export summary of all filtered/processed picklists and their item lines
      const summaryData = filteredPicklists.map((pl, idx) => ({
        "SL No": idx + 1,
        "Picklist No": pl.pickListNo,
        Zone: pl.zone || "---",
        "Total Lines": pl.totalLines,
        "Matched Lines": pl.matchedItems,
        "Progress %":
          pl.totalLines > 0
            ? Math.round((pl.matchedItems / pl.totalLines) * 100)
            : 0,
        Status: pl.status,
      }));

      const itemsData: any[] = [];
      let lineIdx = 1;

      filteredPicklists.forEach((pl) => {
        pl.items.forEach((item: any) => {
          const match = dispatchMap.get(`${pl.pickListNo}-${item.itemCode}`);
          let pickedQty = 0;
          let cartonBarcode = "---";
          let status = "Pending";

          if (match) {
            pickedQty = Number(match.QTY || match.qty || 0);
            cartonBarcode =
              match.CARTON_BARCODE || match.carton_barcode || "---";
            const matchStatus = String(match.STATUS || match.status);
            if (["1", "2", "4"].includes(matchStatus)) {
              status = "Completed";
            } else if (
              pickedQty > 0 ||
              (matchStatus !== "0" &&
                matchStatus !== "null" &&
                matchStatus !== "undefined")
            ) {
              status = "Ongoing";
            }
          }

          itemsData.push({
            "SL No": lineIdx++,
            "Picklist No": pl.pickListNo,
            Zone: pl.zone || "---",
            "Stock Entry": item.stockEntry,
            "Line No": item.lineNo,
            "Item Code": item.itemCode,
            "Item Name": item.itemName || "---",
            "Warehouse Code": item.whsCode || "---",
            "Warehouse Name": item.whsName || "---",
            "EAN Barcode": item.eanBarcode || "---",
            "Req Qty": item.quantity,
            "Picked Qty": pickedQty,
            "Scanned Barcode": cartonBarcode,
            Status: status,
          });
        });
      });

      const workbook = XLSX.utils.book_new();

      const summaryWorksheet = XLSX.utils.json_to_sheet(summaryData);
      XLSX.utils.book_append_sheet(
        workbook,
        summaryWorksheet,
        "Picklist Summary",
      );

      if (itemsData.length > 0) {
        const itemsWorksheet = XLSX.utils.json_to_sheet(itemsData);
        XLSX.utils.book_append_sheet(
          workbook,
          itemsWorksheet,
          "All Picklist Items",
        );
      }

      XLSX.writeFile(workbook, "Putaway_Sorting_Report.xlsx");
    }
  };

  const handleExportPDF = () => {
    if (selectedPicklist) {
      const doc = new jsPDF("landscape");

      doc.setFontSize(16);
      doc.text(`Putaway Sorting Picklist Details`, 14, 15);
      doc.setFontSize(10);
      doc.text(`Picklist No: ${selectedPicklist.pickListNo}`, 14, 22);
      doc.text(`Zone: ${selectedPicklist.zone || "---"}`, 14, 27);
      doc.text(`Status Filter: All`, 14, 32);

      const columns = [
        "SL No",
        "Item Code",
        "Item Name",
        "Req Qty",
        "Picked Qty",
        "Scanned Barcode",
        "Status",
      ];

      const rows = filteredDetailItems.map((item, idx) => [
        (idx + 1).toString(),
        item.itemCode,
        item.itemName || "---",
        item.quantity.toString(),
        item.pickedQty.toString(),
        item.cartonBarcode || "---",
        item.status,
      ]);

      autoTable(doc, {
        head: [columns],
        body: rows,
        startY: 37,
        styles: { fontSize: 9 },
        headStyles: { fillColor: [166, 46, 156] },
      });

      doc.save(`Picklist_${selectedPicklist.pickListNo}_Details.pdf`);
    } else {
      const doc = new jsPDF("portrait");

      doc.setFontSize(16);
      doc.text(`Putaway Sorting Summary Report`, 14, 15);
      doc.setFontSize(10);
      doc.text(`Status Filter: ${activeTab}`, 14, 22);
      if (searchQuery) {
        doc.text(`Search Query: ${searchQuery}`, 14, 27);
      }

      const columns = ["SL No", "Picklist No", "Zone", "Progress", "Status"];

      const rows = filteredPicklists.map((pl, idx) => [
        (idx + 1).toString(),
        pl.pickListNo.toString(),
        pl.zone || "---",
        `${pl.matchedItems} / ${pl.totalLines} Lines`,
        pl.status,
      ]);

      autoTable(doc, {
        head: [columns],
        body: rows,
        startY: 32,
        styles: { fontSize: 10 },
        headStyles: { fillColor: [166, 46, 156] },
      });

      doc.save(`Putaway_Sorting_Report.pdf`);
    }
  };

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-500 bg-white p-4 min-h-screen">
      {/* HEADER SECTION */}
      <div className="shrink-0 flex items-center justify-between px-8 py-6 bg-white border border-[#E5E5E5] shadow-md rounded-2xl mb-2 w-full">
        <div className="flex items-center gap-6 w-full flex-1">
          <div className="flex items-center gap-4 flex-1">
            {selectedPicklist ? (
              <Button
                variant="ghost"
                className="rounded-xl px-4 shrink-0 !bg-[#A62E9C] !text-white border border-[#A62E9C] shadow-md hover:!bg-[#A74A8C] hover:!text-white"
                onClick={() => setSelectedPicklist(null)}
              >
                <ArrowLeft className="w-5 h-5 mr-2" /> Back
              </Button>
            ) : (
              <>
                {!selectedPicklist && (
                  <Tabs
                    value={activeTab}
                    onValueChange={setActiveTab}
                    className="w-[320px] shrink-0"
                  >
                    <TabsList className="grid w-full grid-cols-3 h-12 bg-[#F5F5F5] rounded-2xl p-1 shadow-inner border border-[#E5E5E5]">
                      <TabsTrigger
                        value="Pending"
                        className="rounded-xl h-8 font-bold data-[state=active]:!bg-[#A62E9C] data-[state=active]:!text-white data-[state=active]:shadow-md transition-all text-[11px] !text-black uppercase tracking-wider"
                      >
                        Pending
                      </TabsTrigger>
                      <TabsTrigger
                        value="Ongoing"
                        className="rounded-xl h-8 font-bold data-[state=active]:!bg-[#A62E9C] data-[state=active]:!text-white data-[state=active]:shadow-md transition-all text-[11px] !text-black uppercase tracking-wider"
                      >
                        Ongoing
                      </TabsTrigger>
                      <TabsTrigger
                        value="Completed"
                        className="rounded-xl h-8 font-bold data-[state=active]:!bg-[#A62E9C] data-[state=active]:!text-white data-[state=active]:shadow-md transition-all text-[11px] !text-black uppercase tracking-wider"
                      >
                        Completed
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>
                )}
              </>
            )}

            <h2 className="text-xl font-bold !text-black tracking-tight ml-2 shrink-0">
              {selectedPicklist && `Picklist: ${selectedPicklist.pickListNo}`}
            </h2>
            {!selectedPicklist && (
              <div className="relative flex-1 max-w-xl shrink-0">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A62E9C]" />
                <input
                  placeholder="Search Picklist or Zone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-12 w-full pl-11 rounded-2xl bg-white border border-[#D9D9D9] text-sm font-bold !text-black placeholder:!text-black shadow-inner focus-visible:ring-[#A62E9C] transition-all"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-4 ml-auto shrink-0">
            <Button
              variant="outline"
              className="h-12 px-5 rounded-2xl !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white border border-[#A62E9C] shadow-md font-black text-[10px] uppercase tracking-widest flex gap-2 active:scale-95 transition-all"
              onClick={handleExportExcel}
              disabled={
                isLoading ||
                (selectedPicklist
                  ? filteredDetailItems.length === 0
                  : filteredPicklists.length === 0)
              }
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Excel</span>
            </Button>
            <Button
              variant="outline"
              className="h-12 px-5 rounded-2xl !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white border border-[#A62E9C] shadow-md font-black text-[10px] uppercase tracking-widest flex gap-2 active:scale-95 transition-all"
              onClick={handleExportPDF}
              disabled={
                isLoading ||
                (selectedPicklist
                  ? filteredDetailItems.length === 0
                  : filteredPicklists.length === 0)
              }
            >
              <FileText className="w-4 h-4" />
              <span>PDF</span>
            </Button>
            <Button
              variant="outline"
              className="h-12 px-5 rounded-2xl !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white border border-[#A62E9C] shadow-md font-black text-[10px] uppercase tracking-widest flex gap-2 active:scale-95 transition-all"
              onClick={fetchData}
              disabled={isLoading}
            >
              <RefreshCw
                className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </Button>
          </div>
        </div>
      </div>

      {/* TABLE SECTION */}
      <Card className="border border-[#E5E5E5] shadow-md rounded-2xl overflow-hidden bg-white">
        <CardContent className="p-0">
          <div className="overflow-x-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-[#D9D9D9] hover:scrollbar-thumb-[#A62E9C] min-h-[500px]">
            {isLoading ? (
              <div className="flex justify-center items-center py-24">
                <Loader2 className="w-8 h-8 animate-spin text-[#A62E9C]" />
              </div>
            ) : !selectedPicklist ? (
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#F5F5F5] sticky top-0 z-10">
                  <tr>
                    <th className="px-6 py-4 text-[11px] font-black !text-black uppercase tracking-widest whitespace-nowrap border-b border-[#D9D9D9]">
                      SL No
                    </th>
                    <th className="px-6 py-4 text-[11px] font-black !text-black uppercase tracking-widest whitespace-nowrap border-b border-[#D9D9D9]">
                      Picklist No
                    </th>
                    <th className="px-6 py-4 text-[11px] font-black !text-black uppercase tracking-widest whitespace-nowrap border-b border-[#D9D9D9]">
                      Zone
                    </th>
                    <th className="px-6 py-4 text-[11px] font-black !text-black uppercase tracking-widest whitespace-nowrap border-b border-[#D9D9D9]">
                      Progress
                    </th>
                    <th className="px-6 py-4 text-[11px] font-black !text-black uppercase tracking-widest whitespace-nowrap border-b border-[#D9D9D9]">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E5]">
                  {paginatedPicklists.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-16 text-center !text-black"
                      >
                        No Picklists Found
                      </td>
                    </tr>
                  ) : (
                    paginatedPicklists.map((pl, idx) => (
                      <tr
                        key={pl.pickListNo}
                        className="hover:bg-[#FAF5F9] cursor-pointer transition-colors group"
                        onClick={() => setSelectedPicklist(pl)}
                      >
                        <td className="px-6 py-4 text-sm font-medium !text-black">
                          {idx + 1}
                        </td>
                        <td className="px-6 py-4 text-sm font-bold !text-black">
                          {pl.pickListNo}
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold !text-black">
                          {pl.zone || "---"}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-24 bg-[#EEEEEE] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#A62E9C] rounded-full"
                                style={{
                                  width: `${pl.totalLines > 0 ? (pl.matchedItems / pl.totalLines) * 100 : 0}%`,
                                }}
                              />
                            </div>
                            <span className="text-xs font-bold !text-black">
                              {pl.matchedItems} / {pl.totalLines} Lines
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {getStatusBadge(pl.status)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#F5F5F5] sticky top-0 z-10">
                  <tr>
                    <th className="border border-[#D9D9D9] px-6 py-4 text-[11px] font-black !text-black uppercase tracking-widest whitespace-nowrap">
                      SL No
                    </th>
                    <th className="border border-[#D9D9D9] px-6 py-4 text-[11px] font-black !text-black uppercase tracking-widest whitespace-nowrap">
                      Item Code
                    </th>
                    <th className="border border-[#D9D9D9] px-6 py-4 text-[11px] font-black !text-black uppercase tracking-widest whitespace-nowrap">
                      Item Name
                    </th>
                    <th className="border border-[#D9D9D9] px-6 py-4 text-[11px] font-black !text-black uppercase tracking-widest whitespace-nowrap">
                      Warehouse Code
                    </th>
                    <th className="border border-[#D9D9D9] px-6 py-4 text-[11px] font-black !text-black uppercase tracking-widest whitespace-nowrap">
                      Warehouse Name
                    </th>
                    <th className="border border-[#D9D9D9] px-6 py-4 text-center text-[11px] font-black !text-black uppercase tracking-widest whitespace-nowrap">
                      Putaway Qty
                    </th>
                    <th className="border border-[#D9D9D9] px-6 py-4 text-[11px] font-black !text-black uppercase tracking-widest whitespace-nowrap">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E5]">
                  {paginatedDetailItems.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="border border-[#D9D9D9] py-16 text-center !text-black"
                      >
                        No Items Found
                      </td>
                    </tr>
                  ) : (
                    paginatedDetailItems.flatMap((item, itemIdx) => {
                      const rowSpan = item.allocations.length || 1;
                      return item.allocations.map(
                        (alloc: any, allocIdx: number) => (
                          <tr
                            key={`${item.itemCode}-${allocIdx}`}
                            className="hover:bg-[#FAF5F9] transition-colors border-b border-[#E5E5E5] last:border-0"
                          >
                            {allocIdx === 0 && (
                              <>
                                <td
                                  rowSpan={rowSpan}
                                  className="border border-[#D9D9D9] px-6 py-4 text-sm font-bold !text-black align-middle bg-[#FAFAFA]"
                                >
                                  {(detailPage - 1) * itemsPerPage +
                                    itemIdx +
                                    1}
                                </td>
                                <td
                                  rowSpan={rowSpan}
                                  className="border border-[#D9D9D9] px-6 py-4 text-sm font-bold !text-black align-middle bg-[#FAFAFA]"
                                >
                                  {item.itemCode}
                                </td>
                                <td
                                  rowSpan={rowSpan}
                                  className="border border-[#D9D9D9] px-6 py-4 text-sm font-semibold !text-black align-middle bg-[#FAFAFA]"
                                >
                                  {item.itemName}
                                </td>
                              </>
                            )}
                            <td className="border border-[#D9D9D9] px-6 py-4 text-sm font-bold !text-black">
                              {alloc.whsCode}
                            </td>
                            <td className="border border-[#D9D9D9] px-6 py-4 text-sm font-medium !text-black">
                              {alloc.whsName}
                            </td>
                            <td className="border border-[#D9D9D9] px-6 py-4 text-center text-sm font-black !text-black bg-[#FAFAFA]">
                              {alloc.quantity}
                            </td>
                            <td className="border border-[#D9D9D9] px-6 py-4">
                              {getStatusBadge(alloc.status)}
                            </td>
                          </tr>
                        ),
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Main Table Pagination */}
      {!selectedPicklist && mainTotalPages > 1 && (
        <div className="flex items-center justify-between px-10 py-6 bg-white rounded-2xl shadow-md border border-[#E5E5E5]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#A62E9C] flex items-center justify-center">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <p className="text-sm font-black !text-black uppercase tracking-widest">
              Showing page <span className="!text-black">{mainPage}</span> of{" "}
              <span className="!text-black">{mainTotalPages}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              disabled={mainPage === 1}
              onClick={() => setMainPage(1)}
              className="h-12 px-6 rounded-2xl border border-[#A62E9C] !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[12px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
            >
              First
            </Button>
            <Button
              variant="outline"
              disabled={mainPage === 1}
              onClick={() => setMainPage((p) => Math.max(1, p - 1))}
              className="h-12 px-8 rounded-2xl border border-[#A62E9C] !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[12px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={mainPage === mainTotalPages}
              onClick={() =>
                setMainPage((p) => Math.min(mainTotalPages, p + 1))
              }
              className="h-12 px-8 rounded-2xl border border-[#A62E9C] !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[12px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
            <Button
              variant="outline"
              disabled={mainPage === mainTotalPages}
              onClick={() => setMainPage(mainTotalPages)}
              className="h-12 px-6 rounded-2xl border border-[#A62E9C] !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[12px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
            >
              Last
            </Button>
          </div>
        </div>
      )}

      {/* Detail Table Pagination */}
      {selectedPicklist && detailTotalPages > 1 && (
        <div className="flex items-center justify-between px-10 py-6 bg-white rounded-2xl shadow-md border border-[#E5E5E5]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#A62E9C] flex items-center justify-center">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <p className="text-sm font-black !text-black uppercase tracking-widest">
              Showing page <span className="!text-black">{detailPage}</span> of{" "}
              <span className="!text-black">{detailTotalPages}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              disabled={detailPage === 1}
              onClick={() => setDetailPage(1)}
              className="h-12 px-6 rounded-2xl border border-[#A62E9C] !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[12px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
            >
              First
            </Button>
            <Button
              variant="outline"
              disabled={detailPage === 1}
              onClick={() => setDetailPage((p) => Math.max(1, p - 1))}
              className="h-12 px-8 rounded-2xl border border-[#A62E9C] !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[12px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={detailPage === detailTotalPages}
              onClick={() =>
                setDetailPage((p) => Math.min(detailTotalPages, p + 1))
              }
              className="h-12 px-8 rounded-2xl border border-[#A62E9C] !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[12px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
            <Button
              variant="outline"
              disabled={detailPage === detailTotalPages}
              onClick={() => setDetailPage(detailTotalPages)}
              className="h-12 px-6 rounded-2xl border border-[#A62E9C] !bg-[#A62E9C] hover:!bg-[#A74A8C] !text-white font-black text-[12px] uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30"
            >
              Last
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
