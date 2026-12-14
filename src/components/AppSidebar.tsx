import { handleFetchBins } from "@/app/manager/binManager";
import { handleFetchDispatchHistory } from "@/app/manager/dispatchManager";
import { handleFetchFloors } from "@/app/manager/floorManager";
import { handleFetchGins } from "@/app/manager/ginManager";
import { handleFetchAllHST } from "@/app/manager/hstManager";
import { handleFetchAllItems } from "@/app/manager/itemManager";
import {
  handleFetchUsers,
  handleFetchWebUsers,
} from "@/app/manager/masterManager";
import { handleFetchAllPackages } from "@/app/manager/packageManager";
import { handleFetchPutawayHistory } from "@/app/manager/putawayManager";
import {
  handleFetchOnwardPicklist,
  handleFetchOutwardRequests,
} from "@/app/manager/requestManager";
import { handleFetchAllWarehouses } from "@/app/manager/warehouseManager";
import { useAppDispatch, useAppSelector } from "@/app/store";
import { NavLink } from "@/components/NavLink";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui";
import {
  Archive,
  Box,
  ChevronDown,
  ClipboardCheck,
  Grid3X3,
  Home,
  Layers,
  ScanLine,
  Settings,
  Shuffle,
  Smartphone,
  Truck,
  Users,
  Warehouse,
} from "lucide-react";
import { useLocation } from "react-router-dom";

export function AppSidebar() {
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { userData } = useAppSelector((state) => state.auth);
  const isAdmin =
    userData?.isadmin === true ||
    userData?.isadmin === 1 ||
    userData?.isadmin === "true" ||
    userData?.isAdmin === true ||
    userData?.isAdmin === 1 ||
    userData?.isAdmin === "true";

  const isItemActive = (url: string) => {
    return location.pathname.startsWith(url);
  };

  const handleSidebarClick = (url: string) => {
    // Standard params for initial load
    const params = { page: 1, size: 10, search: "" };

    switch (url) {
      case "/masters/web-users":
        dispatch(handleFetchWebUsers());
        break;
      case "/masters/users":
        dispatch(handleFetchUsers({ companyid: 1 }));
        break;
      case "/masters/hst":
        dispatch(handleFetchAllHST({ companyid: 1 }));
        break;
      case "/masters/bins":
        dispatch(handleFetchBins());
        break;
      case "/masters/items":
        dispatch(handleFetchAllItems());
        break;
      case "/masters/warehouses":
        dispatch(handleFetchAllWarehouses());
        break;
      case "/masters/floors":
        dispatch(handleFetchFloors(1));
        break;
      case "/masters/packages":
        dispatch(handleFetchAllPackages({ page: 1, size: 15 }));
        break;
      case "/transactions/dispatch-history":
        dispatch(handleFetchDispatchHistory({ page: 1, size: 15 }));
        break;
      case "/transactions/inward-history":
        dispatch(handleFetchPutawayHistory("inward", { page: 1, size: 15 }));
        break;
      case "/transactions/outward-history":
        dispatch(handleFetchPutawayHistory("outward", { page: 1, size: 15 }));
        break;
      case "/transactions/gin/gatepasses":
        dispatch(handleFetchGins({}));
        break;
      case "/transactions/ft-dispatch":
        dispatch(handleFetchDispatchHistory({ page: 1, size: 1000 }));
        break;
      case "/transactions/picklist/generation":
        dispatch(handleFetchOutwardRequests({ page: 1, size: 15 }));
        break;
      case "/transactions/picklist/sorting":
        dispatch(handleFetchOnwardPicklist());
        break;
      case "/transactions/picklist/dispatch":
        dispatch(handleFetchDispatchHistory({ page: 1, size: 1000 }));
        break;
      // case "/audit/auditing":
      //   dispatch(handleFetchAllWarehouses({ page: 1, size: 100 }));
      //   break;

      // Transactions
      case "/transactions/InwardRequest":
        break;
      case "/transactions/gin/picklist":
        dispatch(handleFetchOutwardRequests({ page: 1, size: 10 }));
        break;
      default:
        break;
    }
  };

  const SubMenuItem = ({
    title,
    url,
    icon: Icon,
  }: {
    title: string;
    url: string;
    icon: any;
  }) => (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton asChild isActive={isItemActive(url)}>
        <NavLink
          to={url}
          className={`flex items-center gap-3 w-full px-4 py-2 rounded-xl table-cell-bold transition-all duration-300 ${isItemActive(url)
            ? "bg-blue-600 text-white shadow-md shadow-blue-100/50"
            : "text-slate-500 hover:text-blue-600 hover:bg-blue-50/50"
            }`}
          activeClassName=""
          onClick={() => handleSidebarClick(url)}
        >
          <Icon
            className={`icon-sm shrink-0 transition-colors ${isItemActive(url) ? "text-white" : "text-slate-400 group-hover:text-blue-600"}`}
          />
          <div className="whitespace-nowrap relative z-10">{title}</div>
        </NavLink>
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  );

  return (
    <Sidebar className="border-r border-border bg-white selection:bg-blue-100">
      <SidebarHeader className="h-[72px] flex flex-row items-center px-6 border-b border-border gap-3.5">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shrink-0 shadow-lg shadow-blue-200/60 ring-2 ring-blue-50">
          <Box className="w-5 h-5 text-white stroke-[2.5]" />
        </div>
        <div className="flex flex-col">
          <h1 className="heading-section !text-2xl">WMS</h1>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-1.5 py-2 gap-4 scrollbar-hide">
        {/* Dashboard Section */}
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={isItemActive("/dashboard")}>
              <NavLink
                to="/dashboard"
                className={`flex items-center gap-3.5 px-4 py-4 rounded-lg transition-all duration-300 ${isItemActive("/dashboard")
                  ? "bg-blue-600 text-white font-bold shadow-xl shadow-blue-200/80 scale-[1.02]"
                  : "text-slate-600 hover:bg-blue-50 hover:text-blue-600"
                  }`}
                activeClassName=""
                onClick={() => handleSidebarClick("/dashboard")}
              >
                <div
                  className={`p-1.5 rounded-xl transition-colors ${isItemActive("/dashboard") ? "bg-white/20" : "bg-slate-100 group-hover:bg-blue-100/50"}`}
                >
                  <Home
                    className={`icon-base shrink-0 ${isItemActive("/dashboard") ? "text-black" : "text-slate-500 group-hover:text-blue-600"}`}
                  />
                </div>
                <span className="body-strong">Dashboard</span>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        {/* Master Data Section */}
        <SidebarGroup className="p-0">
          <Collapsible defaultOpen={true} className="group/collapsible">
            <CollapsibleTrigger asChild>
              <SidebarMenuButton className="flex items-center justify-between w-full px-4 py-2.5 hover:bg-slate-50/80 rounded-2xl transition-all group/btn">
                <div className="flex items-center gap-3.5">
                  <div className="p-1.5 rounded-xl bg-slate-100 group-hover/btn:bg-blue-100/50 transition-colors">
                    <Settings className="icon-base text-slate-500 group-hover/btn:text-blue-600" />
                  </div>
                  <span className="body-strong !text-slate-800">Masters</span>
                </div>
                <ChevronDown className="icon-sm text-slate-400 group-data-[state=open]/collapsible:rotate-180 transition-transform" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent className="animate-in slide-in-from-top-2 duration-300">
              <SidebarMenuSub className="mt-2 space-y-1 ml-3 border-l-2 border-slate-100 pb-2">
                {isAdmin && (
                  <SubMenuItem
                    title="Web User"
                    url="/masters/web-users"
                    icon={Users}
                  />
                )}
                <SubMenuItem
                  title="Mobile User"
                  url="/masters/users"
                  icon={Users}
                />
                <SubMenuItem
                  title="Bin Master"
                  url="/masters/bins"
                  icon={Grid3X3}
                />
                {/* <SubMenuItem
                  title="HHT"
                  url="/masters/hst"
                  icon={Smartphone}
                /> */}
                <SubMenuItem
                  title="Item Master"
                  url="/masters/items"
                  icon={Box}
                />
                <SubMenuItem
                  title="Warehouse List"
                  url="/masters/warehouses"
                  icon={Warehouse}
                />
                <SubMenuItem
                  title="Barcode Label"
                  url="/masters/packages"
                  icon={Archive}
                />
                {/* <SubMenuItem
                  title="Barcode Report"
                  url="/masters/packages/status-report"
                  icon={Box}
                /> */}
                <SubMenuItem
                  title="Package Type"
                  url="/masters/package-types"
                  icon={Archive}
                />
                {/* <SubMenuItem
                  title="Floor Master"
                  url="/masters/floors"
                  icon={Layers}
                /> */}
              </SidebarMenuSub>
            </CollapsibleContent>
          </Collapsible>
        </SidebarGroup>

        {/* GIN Management Section */}
        <SidebarGroup className="p-0">
          <Collapsible defaultOpen={true} className="group/collapsible">
            <CollapsibleTrigger asChild>
              <SidebarMenuButton className="flex items-center justify-between w-full px-4 py-2.5 hover:bg-slate-50/80 rounded-2xl transition-all group/btn">
                <div className="flex items-center gap-3.5">
                  <div className="p-1.5 rounded-xl bg-slate-100 group-hover/btn:bg-blue-100/50 transition-colors">
                    <ClipboardCheck className="icon-base text-slate-500 group-hover/btn:text-blue-600" />
                  </div>
                  <span className="body-strong !text-slate-800">
                    Transactions
                  </span>
                </div>
                <ChevronDown className="icon-sm text-slate-400 group-data-[state=open]/collapsible:rotate-180 transition-transform" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent className="animate-in slide-in-from-top-2 duration-300">
              <SidebarMenuSub className="mt-2 space-y-1 ml-3 border-l-2 border-slate-100 pb-2">
                {/* <SubMenuItem
                  title="GRN Gatepasses"
                  url="/transactions/gin/gatepasses"
                  icon={PackagePlus}
                /> */}
                <SubMenuItem
                  title="Flowthrough Picklist"
                  url="/transactions/flow-through/transfer"
                  icon={Shuffle}
                />
                {/* <SubMenuItem
                  title="Flowthrough Dispatch"
                  url="/transactions/ft-dispatch"
                  icon={Truck}
                /> */}
                {/* <SubMenuItem
                  title="Picklist Generation"
                  url="/transactions/picklist/generation"
                  icon={ClipboardList}
                /> */}
                {/* <SubMenuItem
                  title="Picklist Sorting"
                  url="/transactions/picklist/sorting"
                  icon={ArrowRightLeft}
                /> */}
                <SubMenuItem
                  title="Putaway Picklist"
                  url="/transactions/putaway/sorting"
                  icon={ScanLine}
                />
                <SubMenuItem
                  title="Dispatch"
                  url="/transactions/picklist/dispatch"
                  icon={Truck}
                />
              </SidebarMenuSub>
            </CollapsibleContent>
          </Collapsible>
        </SidebarGroup>

        {/* Audit Management Section (Visible only to Admin) */}
        {/* {isAdmin && (
          <SidebarGroup className="p-0">
            <Collapsible defaultOpen={true} className="group/collapsible">
              <CollapsibleTrigger asChild>
                <SidebarMenuButton className="flex items-center justify-between w-full px-4 py-2.5 hover:bg-slate-50/80 rounded-2xl transition-all group/btn">
                  <div className="flex items-center gap-3.5">
                    <div className="p-1.5 rounded-xl bg-slate-100 group-hover/btn:bg-blue-100/50 transition-colors">
                      <ClipboardCheck className="icon-base text-slate-500 group-hover/btn:text-blue-600" />
                    </div>
                    <span className="body-strong !text-slate-800">Audit</span>
                  </div>
                  <ChevronDown className="icon-sm text-slate-400 group-data-[state=open]/collapsible:rotate-180 transition-transform" />
                </SidebarMenuButton>
              </CollapsibleTrigger>
              <CollapsibleContent className="animate-in slide-in-from-top-2 duration-300">
                <SidebarMenuSub className="mt-2 space-y-1 ml-3 border-l-2 border-slate-100 pb-2">
                  <SubMenuItem
                    title="Auditing"
                    url="/audit/auditing"
                    icon={ClipboardCheck}
                  />
                </SidebarMenuSub>
              </CollapsibleContent>
            </Collapsible>
          </SidebarGroup>
        )} */}

        {/* <SidebarGroup className="p-0">
          <Collapsible defaultOpen={true} className="group/collapsible">
            <CollapsibleTrigger asChild>
              <SidebarMenuButton className="flex items-center justify-between w-full px-4 py-2.5 hover:bg-slate-50/80 rounded-2xl transition-all group/btn">
                <div className="flex items-center gap-3.5">
                  <div className="p-1.5 rounded-xl bg-slate-100 group-hover/btn:bg-blue-100/50 transition-colors">
                    <ClipboardCheck className="icon-base text-slate-500 group-hover/btn:text-blue-600" />
                  </div>
                  <span className="body-strong !text-slate-800">History</span>
                </div>
                <ChevronDown className="icon-sm text-slate-400 group-data-[state=open]/collapsible:rotate-180 transition-transform" />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent className="animate-in slide-in-from-top-2 duration-300">
              <SidebarMenuSub className="mt-2 space-y-1 ml-3 border-l-2 border-slate-100 pb-2">
                <SubMenuItem
                  title="GRN GatePass"
                  url="/History/GRNGatePass/GRNGatePassHis"
                  icon={ClipboardCheck}
                />

                <SubMenuItem
                  title="FlowThrough Picking"
                  url="/History/FlowThroughPicking/FlowThroughPicking"
                  icon={PackageSearch}
                />

                <SubMenuItem
                  title="FlowThrough Dispatch"
                  url="/History/FlowThroughDispatch/FlowThroughDispatch"
                  icon={Truck}
                />

                <SubMenuItem
                  title="Putaway Allocation"
                  url="/History/PutawayAllocation/PutawayAllocation"
                  icon={Boxes}
                />

                <SubMenuItem
                  title="Putaway Collection"
                  url="/History/PutawayCollection/PutawayCollection"
                  icon={PackageCheck}
                />

                <SubMenuItem
                  title="Putaway Sorting"
                  url="/History/PutawaySorting/PutawaySorting"
                  icon={ScanLine}
                />

                <SubMenuItem
                  title="Putaway Dispatch"
                  url="/History/PutawayDispatch/PutawayDispatch"
                  icon={ArrowUpFromLine}
                />
              </SidebarMenuSub>
            </CollapsibleContent>
          </Collapsible>
        </SidebarGroup> */}

        {/* Activity Logs Section
        <SidebarMenu className="mt-2 caption-small px-4">
          System Auditing
        </SidebarMenu>
        <SidebarMenu>
          <SidebarMenuItem className="mt-1">
            <SidebarMenuButton
              asChild
              isActive={isItemActive("/transactions/dispatch-history")}
            >
              <NavLink
                to="/transactions/dispatch-history"
                className={`flex items-center gap-3.5 px-4 py-4 rounded-lg transition-all duration-300 ${
                  isItemActive("/transactions/dispatch-history")
                    ? "bg-blue-600 text-white font-bold shadow-xl shadow-blue-200/80 scale-[1.02]"
                    : "text-slate-600 hover:bg-blue-50 hover:text-blue-600"
                }`}
                activeClassName=""
                onClick={() =>
                  handleSidebarClick("/transactions/dispatch-history")
                }
              >
                <div
                  className={`p-1.5 rounded-xl transition-colors ${isItemActive("/transactions/dispatch-history") ? "bg-white/20" : "bg-slate-100 group-hover:bg-blue-100/50"}`}
                >
                  <History
                    className={`icon-base shrink-0 ${isItemActive("/transactions/dispatch-history") ? "text-black" : "text-slate-400 group-hover:text-blue-600"}`}
                  />
                </div>
                <span className="body-strong">Dispatch History</span>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu> */}
      </SidebarContent>
    </Sidebar>
  );
}
