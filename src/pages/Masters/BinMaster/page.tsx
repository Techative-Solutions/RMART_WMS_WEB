import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Card,
  CardContent,
  Input,
  Button,
  Badge,
  Label,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui";
import {
  Search,
  RefreshCw,
  Plus,
  Box,
  Layers,
  LayoutGrid,
  List,
  CheckCircle2,
  Package,
  Sparkles,
  Barcode,
  Tag,
  ArrowRight,
  Trash2,
  X,
  Compass,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch } from "@/app/store";
import {
  handleFetchBins,
  handleRefreshBins,
  handleSaveBinMapping,
  handleLookupBinItem,
  BinItem,
} from "@/app/manager/binManager";

export interface BinSeat {
  bin_code: string;
  aisle: string;
  bay: string;
  shelf: string;
  items: BinItem[];
  total_quantity: number;
  is_occupied: boolean;
}

export const LocationMaster: React.FC = () => {
  const dispatch = useAppDispatch();
  const [bins, setBins] = useState<BinItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedAisle, setSelectedAisle] = useState<string>("ALL");
  const [selectedBay, setSelectedBay] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Pagination State for Data Table View
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Scroll references for sliders
  const aisleScrollRef = useRef<HTMLDivElement>(null);
  const bayScrollRef = useRef<HTMLDivElement>(null);

  // Selected Seat & Drawer State
  const [selectedSeat, setSelectedSeat] = useState<BinSeat | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form State for Mapping new item to existing bin
  const [mapItemCode, setMapItemCode] = useState("");
  const [mapItemName, setMapItemName] = useState("");
  const [mapItemGroup, setMapItemGroup] = useState("");
  const [mapQty, setMapQty] = useState<number>(0);
  const [showAddForm, setShowAddForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingItem, setIsFetchingItem] = useState(false);

  // New Bin Create State
  const [newBinCode, setNewBinCode] = useState("");
  const [newAisle, setNewAisle] = useState("");
  const [newBay, setNewBay] = useState("");
  const [newShelf, setNewShelf] = useState("");
  const [newItemCode, setNewItemCode] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [newItemGroup, setNewItemGroup] = useState("");
  const [newQty, setNewQty] = useState<number>(0);
  const [isFetchingNewItem, setIsFetchingNewItem] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const result = await dispatch(handleFetchBins({ warehouseid: 1 }) as any);
    if (result && Array.isArray(result)) {
      setBins(result);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [dispatch]);

  // Group individual SKU rows into physical Bin Seats
  const groupedSeats = useMemo(() => {
    const map = new Map<string, BinSeat>();

    bins.forEach((b) => {
      const code = b.bin_code || `${b.aisle}${b.bay}${b.shelf}`;
      if (!code) return;

      if (!map.has(code)) {
        map.set(code, {
          bin_code: code,
          aisle: b.aisle || (code.length >= 3 ? code.substring(0, 3) : "A01"),
          bay: b.bay || (code.length >= 6 ? code.substring(3, 6) : "B01"),
          shelf: b.shelf || (code.length >= 9 ? code.substring(6, 9) : "S01"),
          items: [],
          total_quantity: 0,
          is_occupied: false,
        });
      }

      const seat = map.get(code)!;
      if (b.item_code && b.item_code.trim() !== "") {
        seat.items.push(b);
        seat.total_quantity += Number(b.quantity || 0);
        seat.is_occupied = true;
      } else if (b.is_occupied) {
        seat.is_occupied = true;
      }
    });

    // Ensure all standard physical shelves (S01..S05) are represented across all aisles and bays
    // so empty/available bin capacity is fully accounted for in metrics and visual layout
    const aisleBayMap = new Map<string, { aisle: string; bay: string }>();
    map.forEach((seat) => {
      const key = `${seat.aisle}-${seat.bay}`;
      if (!aisleBayMap.has(key)) {
        aisleBayMap.set(key, { aisle: seat.aisle, bay: seat.bay });
      }
    });

    const standardShelves = ["S01", "S02", "S03", "S04", "S05"];
    aisleBayMap.forEach(({ aisle, bay }) => {
      standardShelves.forEach((shelf) => {
        const fullCode = `${aisle}${bay}${shelf}`;
        if (!map.has(fullCode)) {
          map.set(fullCode, {
            bin_code: fullCode,
            aisle,
            bay,
            shelf,
            items: [],
            total_quantity: 0,
            is_occupied: false,
          });
        }
      });
    });

    return Array.from(map.values());
  }, [bins]);

  // Extract distinct Aisles with statistics, sorted numerically/alphabetically
  const aisleSummaries = useMemo(() => {
    const map = new Map<string, { total: number; occupied: number }>();
    groupedSeats.forEach((seat) => {
      const a = seat.aisle || "A01";
      const current = map.get(a) || { total: 0, occupied: 0 };
      current.total += 1;
      if (seat.is_occupied) {
        current.occupied += 1;
      }
      map.set(a, current);
    });

    return Array.from(map.entries())
      .map(([aisle, stats]) => ({
        aisle,
        total: stats.total,
        occupied: stats.occupied,
        percent: stats.total > 0 ? Math.round((stats.occupied / stats.total) * 100) : 0,
      }))
      .sort((a, b) => a.aisle.localeCompare(b.aisle, undefined, { numeric: true }));
  }, [groupedSeats]);

  // Set initial selected aisle if available
  useEffect(() => {
    if (aisleSummaries.length > 0 && selectedAisle === "ALL") {
      // Keep "ALL" or default to first aisle if user prefers
    }
  }, [aisleSummaries]);

  // Extract distinct Bays for the selected Aisle, sorted in strict numerical order (B01, B02...)
  const currentAisleBays = useMemo(() => {
    const relevantSeats =
      selectedAisle === "ALL"
        ? groupedSeats
        : groupedSeats.filter((s) => s.aisle.toUpperCase() === selectedAisle.toUpperCase());

    const map = new Map<string, { total: number; occupied: number }>();
    relevantSeats.forEach((seat) => {
      const b = seat.bay || "B01";
      const current = map.get(b) || { total: 0, occupied: 0 };
      current.total += 1;
      if (seat.is_occupied) {
        current.occupied += 1;
      }
      map.set(b, current);
    });

    return Array.from(map.entries())
      .map(([bay, stats]) => ({
        bay,
        total: stats.total,
        occupied: stats.occupied,
        percent: stats.total > 0 ? Math.round((stats.occupied / stats.total) * 100) : 0,
      }))
      .sort((a, b) => a.bay.localeCompare(b.bay, undefined, { numeric: true }));
  }, [groupedSeats, selectedAisle]);

  // Reset bay to "ALL" whenever aisle changes
  useEffect(() => {
    setSelectedBay("ALL");
  }, [selectedAisle]);

  // Global counts
  const totalBinsCount = groupedSeats.length;
  const occupiedBinsCount = groupedSeats.filter((s) => s.is_occupied).length;
  const availableBinsCount = totalBinsCount - occupiedBinsCount;
  const overallOccupancy =
    totalBinsCount > 0 ? Math.round((occupiedBinsCount / totalBinsCount) * 100) : 0;

  // Distinct Aisles available across all seats
  const allDistinctAisles = useMemo(() => {
    return Array.from(new Set(groupedSeats.map((s) => s.aisle))).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  }, [groupedSeats]);

  // Next suggested Aisle (e.g. A04 if highest is A03)
  const nextSuggestedAisle = useMemo(() => {
    let maxNum = 0;
    allDistinctAisles.forEach((a) => {
      const match = a.match(/\d+/);
      if (match) {
        const num = parseInt(match[0], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    return `A${String(maxNum + 1).padStart(2, "0")}`;
  }, [allDistinctAisles]);

  // Distinct Bays for currently selected newAisle in modal
  const baysInSelectedNewAisle = useMemo(() => {
    const aisleSeats = groupedSeats.filter(
      (s) => s.aisle.toUpperCase() === (newAisle || "A01").toUpperCase()
    );
    return Array.from(new Set(aisleSeats.map((s) => s.bay))).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  }, [groupedSeats, newAisle]);

  // Next suggested Bay in the selected aisle (e.g. B39 if highest is B38)
  const nextSuggestedBayInAisle = useMemo(() => {
    let maxNum = 0;
    baysInSelectedNewAisle.forEach((b) => {
      const match = b.match(/\d+/);
      if (match) {
        const num = parseInt(match[0], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    return `B${String(maxNum + 1).padStart(2, "0")}`;
  }, [baysInSelectedNewAisle]);

  // Calculate next shelf number for a given aisle & bay
  const calculateNextShelf = (targetAisle: string, targetBay: string) => {
    const matchingSeats = groupedSeats.filter(
      (s) =>
        s.aisle.toUpperCase() === targetAisle.toUpperCase() &&
        s.bay.toUpperCase() === targetBay.toUpperCase()
    );
    if (matchingSeats.length === 0) return "S01";
    let maxShelfNum = 0;
    matchingSeats.forEach((s) => {
      const numMatch = s.shelf.match(/\d+/);
      if (numMatch) {
        const num = parseInt(numMatch[0], 10);
        if (num > maxShelfNum) maxShelfNum = num;
      }
    });
    return `S${String(maxShelfNum + 1).padStart(2, "0")}`;
  };

  // Live computed bin code
  const computedBinCode = useMemo(() => {
    const a = (newAisle || "").trim().toUpperCase();
    const b = (newBay || "").trim().toUpperCase();
    const s = (newShelf || "").trim().toUpperCase();
    return `${a}${b}${s}`;
  }, [newAisle, newBay, newShelf]);

  // Real-time Duplicate Check against all existing seats & bins
  const duplicateBinMatch = useMemo(() => {
    if (!computedBinCode || computedBinCode.length < 3) return null;
    return groupedSeats.find((s) => s.bin_code.toUpperCase() === computedBinCode);
  }, [groupedSeats, computedBinCode]);

  const isDuplicateBin = Boolean(duplicateBinMatch);

  // Existing shelves in the selected aisle and bay
  const existingShelvesInBay = useMemo(() => {
    if (!newAisle || !newBay) return [];
    return groupedSeats.filter(
      (s) =>
        s.aisle.toUpperCase() === newAisle.toUpperCase() &&
        s.bay.toUpperCase() === newBay.toUpperCase()
    );
  }, [groupedSeats, newAisle, newBay]);

  // Check if any existing shelf is currently empty/unmapped in this bay
  const emptyShelvesInBay = useMemo(() => {
    return existingShelvesInBay.filter((s) => !s.is_occupied);
  }, [existingShelvesInBay]);

  // Open Add Bin Modal with intelligent pre-selection & next sequence
  const handleOpenAddBinModal = () => {
    const initialAisle =
      selectedAisle !== "ALL" ? selectedAisle : allDistinctAisles[0] || "A01";
    const aisleSeats = groupedSeats.filter(
      (s) => s.aisle.toUpperCase() === initialAisle.toUpperCase()
    );
    const baysInAisle = Array.from(new Set(aisleSeats.map((s) => s.bay))).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
    const initialBay =
      selectedBay !== "ALL" && baysInAisle.includes(selectedBay)
        ? selectedBay
        : baysInAisle[0] || "B01";
    const initialShelf = calculateNextShelf(initialAisle, initialBay);

    setNewAisle(initialAisle);
    setNewBay(initialBay);
    setNewShelf(initialShelf);
    setNewBinCode(`${initialAisle}${initialBay}${initialShelf}`);
    setNewItemCode("");
    setNewItemName("");
    setNewItemGroup("");
    setNewQty(0);
    setIsAddModalOpen(true);
  };

  const handleSelectNewAisle = (aisleVal: string) => {
    const a = aisleVal.toUpperCase().trim();
    setNewAisle(a);
    const aisleSeats = groupedSeats.filter((s) => s.aisle.toUpperCase() === a);
    const baysInAisle = Array.from(new Set(aisleSeats.map((s) => s.bay))).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
    const b = baysInAisle[0] || "B01";
    setNewBay(b);
    const s = calculateNextShelf(a, b);
    setNewShelf(s);
    setNewBinCode(`${a}${b}${s}`);
  };

  const handleSelectNewBay = (bayVal: string) => {
    const b = bayVal.toUpperCase().trim();
    setNewBay(b);
    const s = calculateNextShelf(newAisle, b);
    setNewShelf(s);
    setNewBinCode(`${newAisle}${b}${s}`);
  };

  const handleSelectNewShelf = (shelfVal: string) => {
    const s = shelfVal.toUpperCase().trim();
    setNewShelf(s);
    setNewBinCode(`${newAisle}${newBay}${s}`);
  };

  // Slider Scroll Helpers
  const scrollAisle = (direction: "left" | "right") => {
    if (aisleScrollRef.current) {
      aisleScrollRef.current.scrollBy({
        left: direction === "left" ? -300 : 300,
        behavior: "smooth",
      });
    }
  };

  const scrollBay = (direction: "left" | "right") => {
    if (bayScrollRef.current) {
      bayScrollRef.current.scrollBy({
        left: direction === "left" ? -300 : 300,
        behavior: "smooth",
      });
    }
  };

  // Click seat handler
  const handleSelectSeat = (seat: BinSeat) => {
    setSelectedSeat(seat);
    setMapItemCode("");
    setMapItemName("");
    setMapItemGroup("");
    setMapQty(0);
    setShowAddForm(false);
    setIsDrawerOpen(true);
  };

  // Click empty slot handler (pre-fills drawer for that slot)
  const handleSelectEmptySlot = (aisle: string, bay: string, shelf: string) => {
    const binCode = `${aisle}${bay}${shelf}`;
    const emptySeat: BinSeat = {
      bin_code: binCode,
      aisle,
      bay,
      shelf,
      items: [],
      total_quantity: 0,
      is_occupied: false,
    };
    setSelectedSeat(emptySeat);
    setMapItemCode("");
    setMapItemName("");
    setMapItemGroup("");
    setMapQty(0);
    setShowAddForm(true); // Open with add form ready!
    setIsDrawerOpen(true);
  };

  // Close Drawer & Reset selection
  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
    setSelectedSeat(null);
    setShowAddForm(false);
  };

  // Save new SKU mapping to existing bin
  const handleSaveMapping = async () => {
    if (!selectedSeat) return;
    if (!mapItemCode) {
      toast.error("Please enter an Item Code (SKU)");
      return;
    }
    setIsSubmitting(true);
    const success = await dispatch(
      handleSaveBinMapping({
        binCode: selectedSeat.bin_code,
        aisle: selectedSeat.aisle,
        bay: selectedSeat.bay,
        shelf: selectedSeat.shelf,
        itemCode: mapItemCode,
        itemName: mapItemName,
        itemGroup: mapItemGroup,
        quantity: mapQty,
        warehouseId: 1,
      }) as any
    );
    if (success) {
      await loadData();
      handleCloseDrawer();
    }
    setIsSubmitting(false);
  };

  // Remove SKU from bin
  const handleUnassignItem = async (item: BinItem) => {
    if (!selectedSeat) return;
    setIsSubmitting(true);
    const success = await dispatch(
      handleSaveBinMapping({
        binCode: selectedSeat.bin_code,
        aisle: selectedSeat.aisle,
        bay: selectedSeat.bay,
        shelf: selectedSeat.shelf,
        itemCode: "",
        itemName: "",
        itemGroup: "",
        quantity: 0,
        warehouseId: 1,
      }) as any
    );
    if (success) {
      toast.success(`Removed item ${item.item_code} from ${selectedSeat.bin_code}`);
      await loadData();
      handleCloseDrawer();
    }
    setIsSubmitting(false);
  };

  // Lookup Item Code using dedicated Bin Controller endpoint (TEC_RMART_GET_ITEM_FOR_BIN_MAPPING)
  const handleLookupItem = async (codeToLookup: string) => {
    const code = codeToLookup.trim();
    if (!code) {
      toast.error("Please enter an Item Code (SKU) to search");
      return;
    }
    setIsFetchingItem(true);
    try {
      const result: any = await dispatch(handleLookupBinItem(code) as any);
      if (result && (result.item_code || result.item_name)) {
        const name = result.item_name || "";
        const grp = result.item_group || "General";
        setMapItemName(name);
        setMapItemGroup(grp);
        toast.success(`Loaded: ${name || code} (${grp})`);
      } else {
        toast.error(`Item code "${code}" not found in SAP Item Master`);
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to fetch item details");
    } finally {
      setIsFetchingItem(false);
    }
  };

  // Lookup for Add Bin Modal using dedicated Bin Controller endpoint
  const handleLookupNewItem = async (codeToLookup: string) => {
    const code = codeToLookup.trim();
    if (!code) {
      toast.error("Please enter an Item Code to search");
      return;
    }
    setIsFetchingNewItem(true);
    try {
      const result: any = await dispatch(handleLookupBinItem(code) as any);
      if (result && (result.item_code || result.item_name)) {
        const name = result.item_name || "";
        const grp = result.item_group || "General";
        setNewItemName(name);
        setNewItemGroup(grp);
        toast.success(`Loaded: ${name || code} (${grp})`);
      } else {
        toast.error(`Item code "${code}" not found in SAP Item Master`);
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to fetch item details");
    } finally {
      setIsFetchingNewItem(false);
    }
  };

  // Create new bin
  const handleCreateNewBin = async () => {
    const finalBinCode = (newBinCode || computedBinCode).toUpperCase().trim();
    if (!finalBinCode) {
      toast.error("Please enter or select a valid Bin Code (e.g. A02B01S01)");
      return;
    }
    if (isDuplicateBin) {
      toast.error(`Duplicate Bin: ${finalBinCode} already exists in the system!`);
      return;
    }
    setIsSubmitting(true);
    const aisle = newAisle || finalBinCode.substring(0, 3);
    const bay = newBay || finalBinCode.substring(3, 6);
    const shelf = newShelf || finalBinCode.substring(6, 9);

    const success = await dispatch(
      handleSaveBinMapping({
        binCode: finalBinCode,
        aisle,
        bay,
        shelf,
        itemCode: newItemCode,
        itemName: newItemName,
        itemGroup: newItemGroup || "General",
        quantity: newQty,
        warehouseId: 1,
      }) as any
    );

    if (success) {
      toast.success(`Bin ${finalBinCode} registered successfully!`);
      setIsAddModalOpen(false);
      setNewBinCode("");
      setNewAisle("");
      setNewBay("");
      setNewShelf("");
      setNewItemCode("");
      setNewItemName("");
      setNewItemGroup("");
      setNewQty(0);
      await loadData();
    }
    setIsSubmitting(false);
  };

  // Row items for Data Table View (includes both mapped SKU items and physical empty slots)
  const allRowItems = useMemo(() => {
    const list: BinItem[] = [];
    groupedSeats.forEach((seat) => {
      if (seat.items.length > 0) {
        seat.items.forEach((item) => list.push(item));
      } else {
        // Physical Available / Empty Slot
        list.push({
          id: 0,
          bin_code: seat.bin_code,
          aisle: seat.aisle,
          bay: seat.bay,
          shelf: seat.shelf,
          item_code: "",
          item_name: "Available Bin Slot",
          item_group: "Empty Storage",
          quantity: 0,
          uom: "NOS",
          barcode: "",
          warehouse_id: 1,
          is_occupied: false,
        });
      }
    });
    return list;
  }, [groupedSeats]);

  // Filtered rows for Data Table View
  const filteredRows = useMemo(() => {
    return allRowItems.filter((b) => {
      const matchesAisle =
        selectedAisle === "ALL" || (b.aisle && b.aisle.toUpperCase() === selectedAisle.toUpperCase());
      const matchesBay =
        selectedBay === "ALL" || (b.bay && b.bay.toUpperCase() === selectedBay.toUpperCase());
      const query = search.toLowerCase();
      const matchesSearch =
        !query ||
        b.bin_code.toLowerCase().includes(query) ||
        (b.item_code && b.item_code.toLowerCase().includes(query)) ||
        (b.item_name && b.item_name.toLowerCase().includes(query)) ||
        (b.item_group && b.item_group.toLowerCase().includes(query));

      return matchesAisle && matchesBay && matchesSearch;
    });
  }, [allRowItems, selectedAisle, selectedBay, search]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedAisle, selectedBay, pageSize]);

  // Pagination calculation
  const totalRows = filteredRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage, pageSize]);
  const startRecord = totalRows === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endRecord = Math.min(currentPage * pageSize, totalRows);

  // Active Aisles to display
  const aislesToDisplay = useMemo(() => {
    if (selectedAisle === "ALL") {
      return aisleSummaries.map((a) => a.aisle);
    }
    return [selectedAisle];
  }, [selectedAisle, aisleSummaries]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      {/* Top Banner / Actions */}
      <Card className="border border-slate-200/80 shadow-md shadow-slate-100 rounded-2xl bg-white overflow-hidden">
        <CardContent className="p-6 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 w-full lg:w-auto">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-200 shrink-0">
              <Compass className="h-6 w-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                  Bin Visualizer
                </h1>
                <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-black uppercase tracking-wider hover:bg-blue-100">
                  3-Layer Heirarchy
                </Badge>
              </div>
              <p className="text-xs font-semibold text-slate-400 mt-0.5">
                Guided slide navigation and live interactive bin allocation
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shadow-inner">
              <button
                type="button"
                className={`h-9 px-3.5 rounded-lg text-xs font-bold transition-all flex items-center cursor-pointer ${viewMode === "grid"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                  }`}
                onClick={() => setViewMode("grid")}
              >
                <LayoutGrid className="h-3.5 w-3.5 mr-1.5" />
                Rack View
              </button>
              <button
                type="button"
                className={`h-9 px-3.5 rounded-lg text-xs font-bold transition-all flex items-center cursor-pointer ${viewMode === "table"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                  }`}
                onClick={() => setViewMode("table")}
              >
                <List className="h-3.5 w-3.5 mr-1.5" />
                Data Table ({filteredRows.length})
              </button>
            </div>

            {/* Live Sync from SAP Button */}
            <Button
              className="h-11 px-4 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100 hover:bg-indigo-100 font-bold text-xs uppercase tracking-wider active:scale-95 transition-all shadow-sm"
              onClick={async () => {
                await dispatch(handleRefreshBins() as any);
                await loadData();
              }}
              disabled={loading}
            >
              <RefreshCw
                className={`h-4 w-4 mr-2 ${loading ? "animate-spin text-indigo-600" : ""}`}
              />
              Sync from SAP
            </Button>

            {/* Add New Bin Button */}
            <Button
              className="h-11 px-4 rounded-xl bg-blue-600 text-white hover:bg-blue-700 font-bold text-xs uppercase tracking-wider active:scale-95 transition-all shadow-lg shadow-blue-200"
              onClick={handleOpenAddBinModal}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Add Bin
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total Bins */}
        <Card className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Total Storage Bins
              </p>
              <h3 className="text-2xl font-black text-slate-900 mt-1">{totalBinsCount}</h3>
            </div>
            <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 font-black">
              <Box className="h-5 w-5" />
            </div>
          </div>
        </Card>

        {/* Occupied Bins */}
        <Card className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                  Occupied (Items Mapped)
                </p>
              </div>
              <h3 className="text-2xl font-black text-emerald-900 mt-1">{occupiedBinsCount}</h3>
            </div>
            <span className="bg-emerald-600 text-white font-black text-xs px-2.5 py-1 rounded-full">
              {overallOccupancy}%
            </span>
          </div>
        </Card>

        {/* Available Bins */}
        <Card className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-slate-400" />
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Available (Empty Bins)
                </p>
              </div>
              <h3 className="text-2xl font-black text-slate-700 mt-1">{availableBinsCount}</h3>
            </div>
            <span className="text-slate-600 font-black text-xs px-2 py-0.5 rounded-full border border-slate-200">
              {100 - overallOccupancy}%
            </span>
          </div>
        </Card>

        {/* Live Search */}
        {/* <div className="relative flex items-center">
          <Search className="absolute left-4 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search Bin, SKU, Item..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-11 h-full rounded-2xl bg-white border-slate-200 text-sm font-semibold shadow-sm focus:border-blue-400"
          />
        </div> */}
      </div>

      {/* ======================================================== */}
      {/* LAYER 1: AISLE SLIDER (Slide Left/Right with arrows)      */}
      {/* ======================================================== */}
      <Card className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
        <div className="flex items-center gap-2">
          {/* Slide Left Button */}
          <button
            type="button"
            onClick={() => scrollAisle("left")}
            className="h-10 w-10 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 transition-all shrink-0 cursor-pointer shadow-sm active:scale-95"
            title="Slide Aisles Left"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          {/* Scrollable Track (Zero OS Scrollbar) */}
          <div
            ref={aisleScrollRef}
            className="flex items-center gap-2 overflow-x-auto scroll-smooth py-1 px-1 flex-1 scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
          >
            {/* All Aisles Tab */}
            <button
              type="button"
              onClick={() => setSelectedAisle("ALL")}
              className={`px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all shrink-0 flex items-center gap-2 cursor-pointer ${selectedAisle === "ALL"
                ? "bg-slate-900 text-white shadow-md shadow-slate-300 scale-102"
                : "bg-white text-slate-700 border border-slate-200 hover:border-slate-400 hover:bg-slate-50"
                }`}
            >
              <Layers className="h-4 w-4" />
              All Aisles
              <span
                className={`ml-1 text-[10px] px-2 py-0.5 rounded-full font-bold ${selectedAisle === "ALL" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"
                  }`}
              >
                {totalBinsCount} Bins
              </span>
            </button>

            {/* Individual Aisle Tabs */}
            {aisleSummaries.map((a) => {
              const isSelected = selectedAisle === a.aisle;
              return (
                <button
                  type="button"
                  key={a.aisle}
                  onClick={() => setSelectedAisle(a.aisle)}
                  className={`px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all shrink-0 flex items-center gap-2 cursor-pointer ${isSelected
                    ? "bg-blue-600 text-white shadow-md shadow-blue-200 scale-102"
                    : "bg-white text-slate-700 border border-slate-200 hover:border-blue-400 hover:bg-blue-50/60 hover:text-blue-700"
                    }`}
                >
                  <Compass className={`h-3.5 w-3.5 ${isSelected ? "text-white" : "text-slate-400"}`} />
                  Aisle {a.aisle}
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors ${isSelected
                      ? "bg-white/20 text-white"
                      : a.percent === 100
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        : a.percent > 0
                          ? "bg-blue-100 text-blue-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                  >
                    {a.occupied}/{a.total} ({a.percent}%)
                  </span>
                </button>
              );
            })}
          </div>

          {/* Slide Right Button */}
          <button
            type="button"
            onClick={() => scrollAisle("right")}
            className="h-10 w-10 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 transition-all shrink-0 cursor-pointer shadow-sm active:scale-95"
            title="Slide Aisles Right"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </Card>

      {/* ======================================================== */}
      {/* LAYER 2: BAY SLIDER / TABS (Ordered Numbers: B01, B02...) */}
      {/* ======================================================== */}
      {currentAisleBays.length > 0 && (
        <Card className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-blue-50/40 via-indigo-50/30 to-white p-3 shadow-sm">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-blue-600 inline-block" />
              Select Bay Rack in {selectedAisle === "ALL" ? "Warehouse" : `Aisle ${selectedAisle}`} ({currentAisleBays.length} Bays):
            </span>
            {selectedBay !== "ALL" && (
              <button
                type="button"
                onClick={() => setSelectedBay("ALL")}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> View All Bays
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Slide Left Button */}
            <button
              type="button"
              onClick={() => scrollBay("left")}
              className="h-9 w-9 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 transition-all shrink-0 cursor-pointer shadow-sm active:scale-95"
              title="Slide Bays Left"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {/* Scrollable Track (Zero OS Scrollbar) */}
            <div
              ref={bayScrollRef}
              className="flex items-center gap-2 overflow-x-auto scroll-smooth py-1 px-1 flex-1 scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
            >
              {/* All Bays Tab */}
              <button
                type="button"
                onClick={() => setSelectedBay("ALL")}
                className={`px-3.5 py-2 rounded-xl font-bold text-xs transition-all shrink-0 flex items-center gap-2 cursor-pointer ${selectedBay === "ALL"
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-200 scale-102"
                  : "bg-white text-slate-700 border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50"
                  }`}
              >
                All Bays ({currentAisleBays.length})
              </button>

              {/* Individual Bay Tabs in strict numeric order */}
              {currentAisleBays.map((b) => {
                const isSelected = selectedBay === b.bay;
                return (
                  <button
                    type="button"
                    key={b.bay}
                    onClick={() => setSelectedBay(b.bay)}
                    className={`px-3.5 py-2 rounded-xl font-bold text-xs transition-all shrink-0 flex items-center gap-2 cursor-pointer ${isSelected
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-200 scale-102"
                      : "bg-white text-slate-700 border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50"
                      }`}
                  >
                    <span>Bay {b.bay}</span>
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${isSelected
                        ? "bg-white/20 text-white"
                        : b.occupied === b.total
                          ? "bg-emerald-100 text-emerald-800"
                          : b.occupied > 0
                            ? "bg-blue-100 text-blue-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                    >
                      {b.occupied}/{b.total}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Slide Right Button */}
            <button
              type="button"
              onClick={() => scrollBay("right")}
              className="h-9 w-9 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 transition-all shrink-0 cursor-pointer shadow-sm active:scale-95"
              title="Slide Bays Right"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </Card>
      )}

      {/* ======================================================== */}
      {/* LAYER 3: SHELF VIEW (Zero Horizontal Scrolling)          */}
      {/* ======================================================== */}
      {viewMode === "grid" ? (
        <div className="space-y-8">
          {aislesToDisplay.map((currentAisle) => {
            // Filter seats for this aisle and the search query
            const aisleSeats = groupedSeats.filter((seat) => {
              if (seat.aisle.toUpperCase() !== currentAisle.toUpperCase()) return false;
              if (!search) return true;
              const q = search.toLowerCase();
              return (
                seat.bin_code.toLowerCase().includes(q) ||
                seat.items.some(
                  (i) =>
                    (i.item_code && i.item_code.toLowerCase().includes(q)) ||
                    (i.item_name && i.item_name.toLowerCase().includes(q)) ||
                    (i.item_group && i.item_group.toLowerCase().includes(q))
                )
              );
            });

            // Extract distinct shelves sorted naturally in ascending order: S01 -> S02 -> S03 -> S04 -> S05
            const shelfSet = new Set<string>();
            aisleSeats.forEach((s) => shelfSet.add(s.shelf));
            // Default to at least S01..S05 if empty
            if (shelfSet.size === 0) {
              ["S01", "S02", "S03", "S04", "S05"].forEach((s) => shelfSet.add(s));
            }
            const sortedShelves = Array.from(shelfSet).sort((a, b) =>
              a.localeCompare(b, undefined, { numeric: true })
            );

            // Which bays to render for this aisle
            const baysToDisplay =
              selectedBay === "ALL"
                ? currentAisleBays.map((b) => b.bay)
                : [selectedBay];

            // Build quick matrix map
            const seatMap = new Map<string, BinSeat>();
            aisleSeats.forEach((s) => {
              seatMap.set(`${s.bay}-${s.shelf}`, s);
            });

            return (
              <Card
                key={currentAisle}
                className="border border-slate-200/80 shadow-xl rounded-[2rem] bg-white overflow-hidden"
              >
                {/* Section Header */}
                <div className="bg-slate-50/90 px-8 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                      Warehouse Location:
                    </span>
                    <span className="bg-blue-600 text-white font-black text-xs px-3 py-1 rounded-lg shadow-sm">
                      AISLE {currentAisle}
                    </span>
                    {selectedBay !== "ALL" && (
                      <span className="bg-indigo-600 text-white font-black text-xs px-3 py-1 rounded-lg shadow-sm">
                        BAY {selectedBay}
                      </span>
                    )}
                    <span className="text-slate-300">|</span>
                    <span className="text-xs font-bold text-slate-500">
                      {baysToDisplay.length} {baysToDisplay.length === 1 ? "Bay" : "Bays"} • {sortedShelves.length} Shelves per Bay
                    </span>
                  </div>

                  {/* Status Indicator Legend */}
                  <div className="flex items-center gap-4 text-xs font-bold text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <div className="h-3.5 w-3.5 rounded-md bg-teal-700 shadow-sm" />
                      <span>Occupied (Allocated)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="h-3.5 w-3.5 rounded-md border border-slate-300 bg-white" />
                      <span>Available (Empty)</span>
                    </div>
                  </div>
                </div>

                <CardContent className="p-6">
                  {baysToDisplay.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 font-semibold text-xs">
                      No bays found in Aisle {currentAisle}
                    </div>
                  ) : (
                    /* Horizontal Shelf Rows per Bay */
                    <div className="space-y-4">
                      {baysToDisplay.map((bay) => {
                        const bayStat = currentAisleBays.find((b) => b.bay === bay);
                        return (
                          <div
                            key={bay}
                            className="bg-slate-50/80 border border-slate-200/90 rounded-3xl p-5 shadow-md shadow-slate-300 space-y-3.5"
                          >
                            {/* Bay Header */}
                            <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                              <div className="flex items-center gap-3">
                                <span className="font-black text-sm uppercase tracking-wider text-slate-900 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-xs">
                                  Bay {bay}
                                </span>
                                <span className="text-xs font-bold text-slate-500">
                                  {sortedShelves.length} Shelves
                                </span>
                                {bayStat && (
                                  <span
                                    className={`text-[10px] font-black px-2 py-0.5 rounded-full ${bayStat.occupied === bayStat.total
                                      ? "bg-emerald-100 text-emerald-800"
                                      : bayStat.occupied > 0
                                        ? "bg-blue-100 text-blue-800"
                                        : "bg-slate-100 text-slate-600"
                                      }`}
                                  >
                                    {bayStat.occupied}/{bayStat.total} Occupied ({bayStat.percent}%)
                                  </span>
                                )}
                              </div>
                              {selectedBay === "ALL" && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedBay(bay)}
                                  className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 cursor-pointer"
                                >
                                  Focus Bay {bay} &rarr;
                                </button>
                              )}
                            </div>

                            {/* Horizontal Shelves Grid: S01 -> S02 -> S03 -> S04 -> S05 */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                              {sortedShelves.map((shelf) => {
                                const binKey = `${bay}-${shelf}`;
                                const seat = seatMap.get(binKey);
                                const isOccupied = Boolean(seat?.is_occupied);
                                const isSelected =
                                  Boolean(seat && selectedSeat?.bin_code === seat.bin_code);
                                const skuCount = seat?.items.length || 0;
                                const topItem = seat?.items[0];
                                const binCode = seat?.bin_code || `${currentAisle}${bay}${shelf}`;

                                return isOccupied && seat ? (
                                  /* ========================================== */
                                  /* OCCUPIED BIN CARD (Frosted Emerald/Teal)   */
                                  /* ========================================== */
                                  <div
                                    key={binCode}
                                    onClick={() => handleSelectSeat(seat)}
                                    className={`w-full h-30 rounded-2xl p-3 flex flex-col justify-between cursor-pointer transition-all duration-200 relative group select-none bg-gradient-to-br from-teal-700/90 via-emerald-700/85 to-teal-900/95 backdrop-blur-md text-white border border-white/20 shadow-md shadow-emerald-950/20 hover:shadow-2xl hover:from-teal-600 hover:to-emerald-700 hover:border-white/30 ${isSelected
                                      ? "ring-4 ring-blue-500 ring-offset-2 ring-offset-slate-50 scale-[1.03] shadow-2xl"
                                      : "hover:scale-[1.01]"
                                      }`}
                                  >
                                    {/* Seat Top Bar */}
                                    <div className="flex items-center justify-between gap-1.5">
                                      <span className="text-[10px] font-mono font-black tracking-wider px-2 py-0.5 rounded-lg bg-black/35 backdrop-blur-sm text-white border border-white/20 shadow-sm shrink-0">
                                        {seat.bin_code}
                                      </span>
                                      <span className="bg-emerald-300 text-emerald-950 font-black text-[9px] px-2 py-0.5 rounded-full uppercase shadow-sm whitespace-nowrap tracking-wide shrink-0">
                                        {skuCount} {skuCount === 1 ? "SKU" : "SKUs"}
                                      </span>
                                    </div>

                                    {/* Seat Body */}
                                    {topItem ? (
                                      <div className="space-y-0.5 my-auto">
                                        <div className="flex items-center justify-between text-[10px] font-black font-mono tracking-tight text-emerald-200 drop-shadow-sm">
                                          <span>SKU: {topItem.item_code}</span>
                                          {skuCount > 1 && (
                                            <span className="bg-white/25 backdrop-blur-sm text-white px-1.5 py-0.2 rounded text-[8px] font-black uppercase tracking-wider border border-white/20">
                                              +{skuCount - 1} more
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[12px] font-extrabold text-white line-clamp-1 leading-snug drop-shadow-md">
                                          {topItem.item_name || "Item Allocated"}
                                        </div>
                                        {topItem.item_group && (
                                          <div className="text-[9px] text-teal-100 font-medium truncate drop-shadow-sm">
                                            {topItem.item_group}
                                          </div>
                                        )}
                                      </div>
                                    ) : (
                                      <div className="my-auto text-center">
                                        <p className="text-[11px] font-bold text-emerald-200">
                                          Allocated Bin
                                        </p>
                                      </div>
                                    )}

                                    {/* Seat Bottom Bar */}
                                    <div className="flex items-center justify-between text-[9px] font-bold text-teal-100/90 pt-1 border-t border-white/10">
                                      <span>Shelf {shelf}</span>
                                      <span className="text-emerald-200 font-black text-[10px]">
                                        {Math.round(seat.total_quantity || 0).toLocaleString()} Qty
                                      </span>
                                    </div>
                                  </div>
                                ) : (
                                  /* ========================================== */
                                  /* AVAILABLE / EMPTY BIN CARD (Solid Pearl)  */
                                  /* ========================================== */
                                  <div
                                    key={binKey}
                                    onClick={() => handleSelectEmptySlot(currentAisle, bay, shelf)}
                                    className="w-full h-30 rounded-2xl p-3 flex flex-col justify-between cursor-pointer transition-all duration-200 relative group select-none bg-gradient-to-br from-white via-slate-50/80 to-slate-100/80 border border-slate-200 shadow-md shadow-slate-300 hover:border-blue-500 hover:bg-blue-50/50 hover:shadow-md hover:scale-[1.01]"
                                  >
                                    {/* Seat Top Bar */}
                                    <div className="flex items-center justify-between gap-1.5">
                                      <span className="text-[10px] font-mono font-bold tracking-wider px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 group-hover:bg-blue-100 group-hover:text-blue-800 transition-colors shrink-0">
                                        {binCode}
                                      </span>
                                      <span className="bg-slate-100 text-slate-600 font-bold text-[9px] px-2 py-0.5 rounded-full border border-slate-200 group-hover:bg-blue-100 group-hover:text-blue-700 group-hover:border-blue-300 transition-colors shrink-0">
                                        Empty Slot
                                      </span>
                                    </div>

                                    {/* Center Prompt */}
                                    <div className="my-auto text-center space-y-0.5">
                                      <p className="text-xs font-bold text-slate-700 group-hover:text-blue-700 transition-colors">
                                        Available Bin
                                      </p>
                                      <p className="text-[10px] font-medium text-slate-400 group-hover:text-blue-600 transition-colors">
                                        + Click to Map SKU
                                      </p>
                                    </div>

                                    {/* Seat Bottom Bar */}
                                    <div className="flex items-center justify-between text-[9px] font-bold text-slate-400 group-hover:text-slate-600 transition-colors pt-1 border-t border-slate-200/60">
                                      <span>Shelf {shelf}</span>
                                      <span>0 Qty</span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        /* View Mode: Data Table */
        <Card className="border border-slate-200 rounded-2xl bg-white overflow-hidden shadow-sm">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50 border-b border-slate-200">
                  <TableHead className="font-black text-slate-800 text-[11px] uppercase">
                    Bin Code
                  </TableHead>
                  {/* <TableHead className="font-black text-slate-800 text-[11px] uppercase">
                    Aisle • Bay • Shelf
                  </TableHead> */}
                  <TableHead className="font-black text-slate-800 text-[11px] uppercase">
                    Status
                  </TableHead>
                  <TableHead className="font-black text-slate-800 text-[11px] uppercase">
                    Item Code
                  </TableHead>
                  <TableHead className="font-black text-slate-800 text-[11px] uppercase">
                    Item Name
                  </TableHead>
                  <TableHead className="font-black text-slate-800 text-[11px] uppercase">
                    Item Group
                  </TableHead>
                  <TableHead className="font-black text-slate-800 text-[11px] uppercase text-right">
                    Quantity
                  </TableHead>
                  <TableHead className="font-black text-slate-800 text-[11px] uppercase text-right">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-12 text-center text-slate-400 font-semibold text-xs">
                      No records match the current filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedRows.map((b) => (
                    <TableRow
                      key={`${b.bin_code}-${b.item_code}-${b.id}`}
                      className="hover:bg-blue-50/50 cursor-pointer transition-colors font-semibold text-slate-700"
                      onClick={() => {
                        const matchSeat = groupedSeats.find((s) => s.bin_code === b.bin_code);
                        if (matchSeat) {
                          if (matchSeat.is_occupied) {
                            handleSelectSeat(matchSeat);
                          } else {
                            handleSelectEmptySlot(matchSeat.aisle, matchSeat.bay, matchSeat.shelf);
                          }
                        }
                      }}
                    >
                      <TableCell className="font-mono font-black text-blue-600 text-xs">
                        {b.bin_code}
                      </TableCell>
                      {/* <TableCell className="text-xs">
                        <span className="font-black text-slate-900">{b.aisle}</span> • {b.bay} • {b.shelf}
                      </TableCell> */}
                      <TableCell>
                        {b.is_occupied || (b.item_code && b.item_code.trim() !== "") ? (
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px] px-2 py-0.5 rounded-md inline-block">
                            Occupied
                          </span>
                        ) : (
                          <span className="text-slate-400 border border-slate-200 font-bold text-[10px] px-2 py-0.5 rounded-md inline-block">
                            Available
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-black text-slate-900">
                        {b.item_code || "—"}
                      </TableCell>
                      <TableCell className="text-xs text-slate-800 font-bold max-w-xs truncate">
                        {b.item_name || "—"}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">{b.item_group || "—"}</TableCell>
                      <TableCell className="text-right text-xs font-black text-slate-900">
                        {Math.round(b.quantity || 0).toLocaleString()} {b.uom}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          className={`${b.is_occupied ? "text-blue-600 hover:text-blue-800" : "text-emerald-600 hover:text-emerald-800 font-black"} font-bold text-xs`}
                          onClick={(e) => {
                            e.stopPropagation();
                            const matchSeat = groupedSeats.find((s) => s.bin_code === b.bin_code);
                            if (matchSeat) {
                              if (matchSeat.is_occupied) {
                                handleSelectSeat(matchSeat);
                              } else {
                                handleSelectEmptySlot(matchSeat.aisle, matchSeat.bay, matchSeat.shelf);
                              }
                            }
                          }}
                        >
                          {b.is_occupied ? "View Seat" : "+ Map SKU"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {/* Pagination Controls Footer */}
            <div className="px-6 py-4 bg-slate-50/90 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Left: Record summary & Page size selector */}
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
                <span>
                  Showing <strong className="text-slate-900 font-black">{startRecord}</strong> to{" "}
                  <strong className="text-slate-900 font-black">{endRecord}</strong> of{" "}
                  <strong className="text-slate-900 font-black">{totalRows}</strong> records
                </span>

                <div className="flex items-center gap-2">
                  <span className="text-slate-500 text-xs">Rows per page:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 shadow-xs focus:border-blue-500 cursor-pointer"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
              </div>

              {/* Right: Navigation Buttons */}
              <div className="flex items-center gap-1.5">
                {/* First Page */}
                <button
                  type="button"
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xs"
                  title="First Page"
                >
                  &laquo;
                </button>

                {/* Previous Page */}
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xs flex items-center gap-1"
                  title="Previous Page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>

                {/* Page Indicator Pill */}
                <div className="px-3.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 shadow-xs">
                  Page <span className="text-blue-600 font-black">{currentPage}</span> of{" "}
                  <span className="text-slate-900 font-bold">{totalPages}</span>
                </div>

                {/* Next Page */}
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xs flex items-center gap-1"
                  title="Next Page"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>

                {/* Last Page */}
                <button
                  type="button"
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xs"
                  title="Last Page"
                >
                  &raquo;
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* RedBus-Style Seat Booking Drawer / Details Sheet */}
      <Dialog
        open={isDrawerOpen}
        onOpenChange={(open) => {
          setIsDrawerOpen(open);
          if (!open) {
            setSelectedSeat(null);
            setShowAddForm(false);
          }
        }}
      >
        <DialogContent className="max-w-2xl rounded-[2.5rem] p-8 bg-white border-0 shadow-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase text-blue-600">Storage Bin</span>
                  <span className="font-mono font-black text-base bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-lg">
                    {selectedSeat?.bin_code}
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-bold mt-1">
                  Aisle {selectedSeat?.aisle} • Bay {selectedSeat?.bay} • Shelf {selectedSeat?.shelf}
                </p>
              </div>

              {selectedSeat?.is_occupied ? (
                <span className="bg-emerald-600 text-white font-black text-[10px] uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
                  Occupied ({selectedSeat.items.length} SKUs)
                </span>
              ) : (
                <span className="text-slate-500 border border-slate-200 font-black text-[10px] uppercase tracking-wider px-3 py-1 rounded-full">
                  Empty / Available
                </span>
              )}
            </div>
          </DialogHeader>

          {/* Seat Summary KPI */}
          <div className="grid grid-cols-2 gap-3 pt-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400">Total Items in Bin</span>
                <p className="text-lg font-black text-slate-900">{selectedSeat?.items.length || 0} Products</p>
              </div>
              <Package className="h-6 w-6 text-slate-400" />
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-emerald-700">Total In-Stock Qty</span>
                <p className="text-lg font-black text-emerald-950">{Math.round(selectedSeat?.total_quantity || 0).toLocaleString()}</p>
              </div>
              <Sparkles className="h-6 w-6 text-emerald-500" />
            </div>
          </div>

          {/* List of all items allocated to this bin */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                Assigned SKUs ({selectedSeat?.items.length || 0})
              </h4>
              <Button
                size="sm"
                variant={showAddForm ? "secondary" : "outline"}
                className="h-8 rounded-xl text-xs font-black cursor-pointer"
                onClick={() => setShowAddForm(!showAddForm)}
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                {showAddForm ? "Close Form" : "Map Another SKU"}
              </Button>
            </div>

            {selectedSeat?.items && selectedSeat.items.length > 0 ? (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {selectedSeat.items.map((item, idx) => (
                  <div
                    key={`${item.item_code}-${idx}`}
                    className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between hover:border-blue-300 transition-all"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-[11px] bg-slate-900 text-white px-2 py-0.5 rounded">
                          {item.item_code}
                        </span>
                        <span className="text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-full">
                          {item.item_group || "General"}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-800 leading-snug">
                        {item.item_name || "—"}
                      </p>
                      {item.barcode && (
                        <div className="flex items-center gap-1 text-[10px] font-mono text-slate-400">
                          <Barcode className="h-3 w-3" /> {item.barcode}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-[10px] font-black uppercase text-slate-400 block">Stock Qty</span>
                        <span className="text-sm font-black text-emerald-700">
                          {Math.round(item.quantity || 0).toLocaleString()} {item.uom || ""}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                        title="Remove SKU from Bin"
                        onClick={() => handleUnassignItem(item)}
                        disabled={isSubmitting}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center border-2 border-dashed border-slate-200 rounded-2xl">
                <p className="text-xs font-bold text-slate-400">No SKUs mapped to this bin yet</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Fill the form below to assign an item</p>
              </div>
            )}
          </div>

          {/* Allocation & Item Mapping Form (Accordion / Toggle) */}
          {showAddForm && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 animate-in slide-in-from-top duration-200 mt-2">
              <h4 className="text-xs font-black uppercase text-slate-800 tracking-wider">
                Assign SKU to {selectedSeat?.bin_code}
              </h4>

              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-[10px] font-black text-slate-700 uppercase">
                      Item Code (SKU)
                    </Label>
                    <span className="text-[10px] text-slate-400 font-semibold">
                      Enter SKU & click Fetch
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g. 711096"
                      value={mapItemCode}
                      onChange={(e) => setMapItemCode(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleLookupItem(mapItemCode);
                        }
                      }}
                      className="h-10 rounded-xl font-mono font-bold bg-white flex-1"
                    />
                    <Button
                      type="button"
                      disabled={isFetchingItem || !mapItemCode.trim()}
                      onClick={() => handleLookupItem(mapItemCode)}
                      className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-sm"
                    >
                      {isFetchingItem ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-400" />
                          <span>Loading...</span>
                        </>
                      ) : (
                        <>
                          <Search className="h-3.5 w-3.5" />
                          <span>Fetch</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] font-black text-slate-700 uppercase">
                    Item Name
                  </Label>
                  <Input
                    placeholder="Auto-loaded from SAP or enter manually"
                    value={mapItemName}
                    onChange={(e) => setMapItemName(e.target.value)}
                    className="h-10 rounded-xl font-bold bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[10px] font-black text-slate-700 uppercase">
                      Item Group
                    </Label>
                    <Input
                      placeholder="Auto-loaded from SAP"
                      value={mapItemGroup}
                      onChange={(e) => setMapItemGroup(e.target.value)}
                      className="h-10 rounded-xl font-bold bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[10px] font-black text-slate-700 uppercase">
                      Quantity
                    </Label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={mapQty}
                      onChange={(e) => setMapQty(Number(e.target.value))}
                      className="h-10 rounded-xl font-bold bg-white text-slate-900"
                    />
                  </div>
                </div>

                <Button
                  type="button"
                  className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase cursor-pointer"
                  onClick={handleSaveMapping}
                  disabled={isSubmitting}
                >
                  Save Mapping to Bin
                </Button>
              </div>
            </div>
          )}

          <DialogFooter className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="ghost"
              className="rounded-xl font-bold text-xs cursor-pointer"
              onClick={handleCloseDrawer}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add New Bin Modal (Horizontal Space Optimized, Zero-Scroll) */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="max-w-2xl rounded-3xl p-6 bg-white border-0 shadow-2xl overflow-hidden">
          <DialogHeader className="pb-1">
            <DialogTitle className="text-base font-black text-slate-900 uppercase tracking-tight">
              Register New Bin Location
            </DialogTitle>
            <p className="text-[11px] text-slate-400 font-semibold">
              3-Layer node allocation (Aisle • Bay • Shelf)
            </p>
          </DialogHeader>

          <div className="space-y-3.5 py-2">
            {/* Real-time Status Badge (Compact 1-liner across full width) */}
            <div
              className={`px-3.5 py-2 rounded-xl flex items-center justify-between border text-xs ${
                isDuplicateBin
                  ? "bg-rose-50 border-rose-200 text-rose-800"
                  : "bg-emerald-50 border-emerald-200 text-emerald-900"
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {isDuplicateBin ? (
                  <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                )}
                <span>
                  {isDuplicateBin
                    ? "Duplicate Bin (Already Exists in System)"
                    : "Available Storage Location (No Conflict)"}
                </span>
              </div>
              <span className="font-mono font-black text-sm px-2.5 py-0.5 rounded-lg bg-white border shadow-xs">
                {computedBinCode || "—"}
              </span>
            </div>

            {/* 3-Layer Single-Row Configuration */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-[10px] font-black uppercase text-slate-500">
                  Aisle
                </Label>
                <Input
                  value={newAisle}
                  onChange={(e) => handleSelectNewAisle(e.target.value)}
                  placeholder="A01"
                  className="h-9 rounded-xl font-bold font-mono text-center bg-slate-50 border-slate-200 text-xs focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-[10px] font-black uppercase text-slate-500">
                  Bay
                </Label>
                <Input
                  value={newBay}
                  onChange={(e) => handleSelectNewBay(e.target.value)}
                  placeholder="B01"
                  className="h-9 rounded-xl font-bold font-mono text-center bg-slate-50 border-slate-200 text-xs focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-black uppercase text-slate-500">
                    Shelf
                  </Label>
                  <span className="text-[9px] font-black text-blue-600">Auto Sequential</span>
                </div>
                <Input
                  value={newShelf}
                  onChange={(e) => handleSelectNewShelf(e.target.value)}
                  placeholder="S01"
                  className="h-9 rounded-xl font-bold font-mono text-center text-blue-600 bg-blue-50/50 border-blue-200 text-xs focus:bg-white"
                />
              </div>
            </div>

            {/* Optional SKU Initial Mapping (Generous Horizontal Space, Zero Scroll) */}
            <div className="pt-2.5 border-t border-slate-100 space-y-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                Optional: Initial Item Mapping
              </span>

              {/* Row A: SKU Code (Fetch) + Item Group + Quantity */}
              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-5 space-y-1">
                  <Label className="text-[10px] font-bold text-slate-500 uppercase">
                    SKU Code
                  </Label>
                  <div className="flex gap-1.5">
                    <Input
                      value={newItemCode}
                      onChange={(e) => setNewItemCode(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleLookupNewItem(newItemCode);
                        }
                      }}
                      placeholder="e.g. 711096"
                      className="h-9 rounded-xl font-mono text-xs font-bold bg-slate-50 flex-1 px-2.5"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={isFetchingNewItem || !newItemCode.trim()}
                      onClick={() => handleLookupNewItem(newItemCode)}
                      className="h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      {isFetchingNewItem ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-400" />
                      ) : (
                        <Search className="h-3.5 w-3.5" />
                      )}
                      <span className="ml-1">Fetch</span>
                    </Button>
                  </div>
                </div>

                <div className="col-span-4 space-y-1">
                  <Label className="text-[10px] font-bold text-slate-500 uppercase">
                    Item Group
                  </Label>
                  <Input
                    value={newItemGroup}
                    onChange={(e) => setNewItemGroup(e.target.value)}
                    placeholder="Auto-loaded from SAP"
                    className="h-9 rounded-xl text-xs font-bold bg-slate-50 px-2.5 text-slate-800"
                  />
                </div>

                <div className="col-span-3 space-y-1">
                  <Label className="text-[10px] font-bold text-slate-500 uppercase">
                    Quantity
                  </Label>
                  <Input
                    type="number"
                    value={newQty}
                    onChange={(e) => setNewQty(Number(e.target.value))}
                    placeholder="0"
                    className="h-9 rounded-xl text-xs font-black bg-slate-50 px-2.5 text-slate-900 text-center"
                  />
                </div>

                {/* Row B: Item Name full width with plenty of horizontal space */}
                <div className="col-span-12 space-y-1">
                  <Label className="text-[10px] font-bold text-slate-500 uppercase">
                    Item Name (Full Description)
                  </Label>
                  <Input
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder="Auto-loaded from SAP or enter description"
                    className="h-9 rounded-xl text-xs font-bold bg-slate-50 px-3 text-slate-900 w-full"
                  />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-9 rounded-xl font-bold text-xs cursor-pointer px-4"
              onClick={() => setIsAddModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className={`h-9 rounded-xl font-black text-xs uppercase px-5 cursor-pointer shadow-sm ${
                isDuplicateBin || !computedBinCode
                  ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700 text-white"
              }`}
              onClick={handleCreateNewBin}
              disabled={isSubmitting || isDuplicateBin || !computedBinCode}
            >
              {isDuplicateBin
                ? "Duplicate (Cannot Register)"
                : `Create ${computedBinCode}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LocationMaster;
