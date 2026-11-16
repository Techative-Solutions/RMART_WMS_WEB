import { useAppDispatch, useAppSelector } from "@/app/store";
import { setSignOut } from "@/app/store/authSlice";
import { AppSidebar } from "@/components/AppSidebar";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  SidebarProvider
} from "@/components/ui";
import { LogOut, Warehouse } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { userData } = useAppSelector((state) => state.auth);

  const handleLogout = () => {
    dispatch(setSignOut());
    navigate("/login");
  };

  const userEmail =
    userData?.EMAIL || (userData as any)?.email || "admin@wms.com";
  const userName =
    (userData as any)?.username ||
    userData?.USERNAME ||
    (userData as any)?.name ||
    userData?.FIRSTNAME ||
    "Admin";
  const initials = (userName || userEmail).charAt(0).toUpperCase();

  const isAdmin =
    userData?.isadmin === true ||
    userData?.isadmin === 1 ||
    userData?.isadmin === "true" ||
    userData?.isAdmin === true ||
    userData?.isAdmin === 1 ||
    userData?.isAdmin === "true" ||
    (userData as any)?.ISADMIN === true ||
    (userData as any)?.ISADMIN === 1 ||
    (userData as any)?.ISADMIN === "true" ||
    userData?.ROLE === 1 ||
    userData?.ROLE === "1";

  const isWarehouseUser =
    !isAdmin &&
    (userData?.is_warehouse_user === "Y" ||
      userData?.is_warehouse_user === true);

  const whCode =
    userData?.warehouse_code ||
    userData?.DB_WAREHOUSE?.WAREHOUSE_CODE ||
    "WH01";

  const whName =
    (userData as any)?.warehouse_name ||
    (userData as any)?.WarehouseName ||
    userData?.DB_WAREHOUSE?.WAREHOUSE_NAME ||
    "";

  const getPageInfo = (path: string) => {
    // Normalize path: remove trailing slash if it's not the root
    const normalizedPath =
      path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;

    if (normalizedPath.includes("/warehouse-portal"))
      return {
        title: "Warehouse Hub",
        description: "Dynamic operation queues and workstreams",
      };
    if (normalizedPath.includes("/masters/web-users/create"))
      return {
        title: "Add Web User",
        description: "Create a new system web user",
      };
    if (
      normalizedPath.includes("/masters/web-users/") &&
      normalizedPath.endsWith("/edit")
    )
      return {
        title: "Edit Web User",
        description: "Modify existing web user details",
      };
    if (normalizedPath.includes("/masters/users/create"))
      return {
        title: "Add Mobile User",
        description: "Create a new system mobile user",
      };
    if (
      normalizedPath.includes("/masters/users/") &&
      normalizedPath.endsWith("/edit")
    )
      return {
        title: "Edit Mobile User",
        description: "Modify existing mobile user details",
      };
    if (normalizedPath.includes("/masters/users/"))
      return {
        title: "Mobile User Details",
        description: "View system mobile user details",
      };
    if (normalizedPath.includes("/masters/items/create"))
      return {
        title: "Register Item",
        description: "Create a new inventory master record",
      };
    if (
      normalizedPath.includes("/masters/items/") &&
      normalizedPath.endsWith("/edit")
    )
      return {
        title: "Edit Item",
        description: "Modify existing item registry and mappings",
      };
    if (normalizedPath.includes("/masters/items/"))
      return {
        title: "Item Detail",
        description: "Deep dive into item specifications and bin assignments",
      };
    if (normalizedPath.includes("/masters/hst/new"))
      return {
        title: "Add New Device",
        description: "Register a new handheld terminal device",
      };
    if (
      normalizedPath.endsWith("/edit") &&
      normalizedPath.includes("/masters/hst/")
    )
      return {
        title: "Edit Device",
        description:
          "Update handheld terminal details and location assignments",
      };
    if (normalizedPath.includes("/masters/hst/"))
      return {
        title: "Device Detail",
        description:
          "View handheld terminal specifications and location assignments",
      };
    if (normalizedPath.includes("/History/GRNGatePass/GRNGatePassHis"))
      return {
        title: "GRN GatePass Management",
        description:
          "View handheld terminal specifications and location assignments",
      };
    if (
      normalizedPath.includes(
        "/History/FlowThroughDispatch/FlowThroughDispatch",
      )
    )
      return {
        title: "Flow Through Dispatch Management",
        description:
          "View handheld terminal specifications and location assignments",
      };
    if (
      normalizedPath.includes("/History/FlowThroughPicking/FlowThroughPicking")
    )
      return {
        title: "Flow Through Picking Management",
        description:
          "View handheld terminal specifications and location assignments",
      };
    if (normalizedPath.includes("/History/PutawayDispatch/PutawayDispatch"))
      return {
        title: "Putaway Dispatch Management",
        description:
          "View handheld terminal specifications and location assignments",
      };
    if (normalizedPath.includes("/History/PutawayCollection/PutawayCollection"))
      return {
        title: "Putaway Collection Management",
        description:
          "View handheld terminal specifications and location assignments",
      };
    if (normalizedPath.includes("/History/PutawaySorting/PutawaySorting"))
      return {
        title: "Putaway Sorting Management",
        description:
          "View handheld terminal specifications and location assignments",
      };
    if (normalizedPath.includes("/History/PutawayAllocation/PutawayAllocation"))
      return {
        title: "Putaway Allocation Management",
        description:
          "View handheld terminal specifications and location assignments",
      };
    if (normalizedPath.includes("/transactions/tasks/"))
      return {
        title: "Task Details",
        description: "Comprehensive View of Execution and Item Audit",
      };

    const pageData: { [key: string]: { title: string; description: string } } =
      {
        "/dashboard": {
          title: "Dashboard",
          description: "Overview of warehouse operations and activity",
        },
        "/masters/web-users": {
          title: "Web User Master",
          description: "Manage system administrator and web console users",
        },
        "/masters/users": {
          title: "Mobile User Master",
          description: "Manage handheld terminal and mobile app users",
        },
        "/masters/hst": {
          title: "HHT Master",
          description: "Manage handheld terminal devices",
        },
        "/masters/bins": {
          title: "Bin Master",
          description: "Manage warehouse bin locations",
        },
        "/masters/items": {
          title: "Item Master",
          description: "Manage inventory items and attributes",
        },
        "/masters/warehouses": {
          title: "Warehouse Master",
          description: "Manage warehouse facilities",
        },
        "/masters/packages": {
          title: "Package Master",
          description: "Manage packaging types and dimensions",
        },
        "/masters/packages/create": {
          title: "Barcode Generation",
          description: "Generate and register new barcodes",
        },
        "/masters/floors": {
          title: "Floor Master",
          description: "Manage warehouse floor levels and barcodes",
        },
        "/transactions/InwardRequest": {
          title: "Inward Putaway",
          description: "Monitor and manage pending inward warehouse documents",
        },
        "/transactions/OutwardRequest": {
          title: "Outward PickList",
          description: "Track and manage outward shipment and picking queues",
        },
        "/transactions/dispatch-history": {
          title: "Dispatch History",
          description: "Review and track all package dispatches by warehouse",
        },
        "/transactions/dispatch/:whsCode": {
          title: "Warehouse Dispatch Summary",
          description: "Detailed line item breakdown for the selected facility",
        },
        "/transactions/inward-history": {
          title: "Inward Putaway History",
          description: "Archive of processed inward putaway transactions",
        },
        "/transactions/outward-history": {
          title: "Outward Picklist History",
          description: "Archive of processed outward picklist transactions",
        },
        "/transactions/gin/putaway": {
          title: "Putaway Management",
          description:
            "High-precision tracking for warehouse GIN inward movements",
        },
        "/transactions/gin/flow-through": {
          title: "Flow-Through Management",
          description: "Direct transit and cross-docking operations dashboard",
        },
        "/transactions/gin/picklist": {
          title: "Pick List",
          description:
            "Consolidated view for outward transactions and picklist generation",
        },
        "/transactions/outward-picklist": {
          title: "Outward Picklist",
          description: "Manage sales order picking & warehouse distribution",
        },
        "/transactions/picklist/dispatch": {
          title: "Putaway Dispatch",
          description: "Dispatch Type Monitoring",
        },
        "/transactions/putaway/sorting": {
          title: "Putaway Picklist",
          description: "View items organized by putaway zones",
        },
        "/transactions/flow-through/transfer": {
          title: "Flowthrough Picklist",
          description: "Monitor and manage flowthrough transfer picklists",
        },
        "/transactions/ft-dispatch": {
          title: "Flowthrough Dispatch",
          description: "Monitor flowthrough dispatch types and locations",
        },
        "/transactions/picklist/manual-result": {
          title: "Manual Picklist Result",
          description: "Detailed inventory mappings and location assignments",
        },
        "/audit/auditing": {
          title: "Warehouse Auditing",
          description: "Initiate and track warehouse stock audit sessions",
        },
      };

    if (normalizedPath.includes("/transactions/outward-picklist/"))
      return {
        title: "Generated Picklist",
        description: "Deep-dive into picking locations and item verification",
      };
    if (normalizedPath.includes("/transactions/gin/view/"))
      return {
        title: "Transaction Details",
        description: "Comprehensive view of transaction line details",
      };
    if (normalizedPath.includes("/transactions/gin/edit/"))
      return {
        title: "Edit Transaction",
        description: "Modify transaction quantities and details",
      };
    if (path.includes("/transactions/gin/edit-header/"))
      return {
        title: "Edit Header",
        description: "Update transaction header information",
      };
    return (
      pageData[normalizedPath] || {
        title: "Warehouse Management",
        description: "Manage your warehouse operations",
      }
    );
  };

  if (isWarehouseUser) {
    return (
      <div className="min-h-screen flex flex-col w-full bg-slate-50">
        <header className="h-[72px] flex items-center justify-between border-b border-slate-2300 bg-white px-6 md:px-10 shrink-0 shadow-lg shadow-blue-100 sticky top-0 z-50">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-200/80">
              <Warehouse className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-800 tracking-tight leading-none">
                {whName ? whName : "Warehouse Portal"}
              </h1>
              <p className="text-[12px] font-bold text-slate-600 mt-1 font-mono">
                {whCode} Facility
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-black text-slate-800 leading-tight">
                  {userName !== "Admin" ? userName : "Warehouse Operator"}
                </p>
                <p className="text-[12px] font-bold text-slate-600 leading-tight font-mono">
                  {whName ? `${whName} (${whCode})` : `${whCode} Operator`}
                </p>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="rounded-xl h-10 px-3.5 bg-rose-50 hover:bg-rose-600 hover:text-white text-rose-600 font-bold text-xs gap-2 transition-all border border-rose-200/70 shadow-md shadow-rose-500/20 hover:shadow-lg hover:shadow-rose-500/30 active:scale-95"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-4 w-full">{children}</main>
      </div>
    );
  }

  const { title, description } = getPageInfo(location.pathname);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-[72px] flex items-center justify-between border-b border-border bg-card px-8 shrink-0">
            <div className="flex flex-col">
              <h2 className="text-xl font-black text-blue-600 tracking-tight leading-tight font-display">
                {title}
              </h2>
              <p className="caption-small !text-slate-400 mt-0.5">
                {description}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-3 rounded-xl hover:bg-slate-50 p-1.5 pr-4 transition-all duration-300 border border-transparent hover:border-slate-100 shadow-sm active:scale-[0.98]">
                    <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-xs font-bold text-white shadow-lg shadow-blue-100">
                      {initials}
                    </div>
                    <div className="hidden md:block text-left">
                      <p className="body-strong !text-sm leading-tight">
                        {userName.toUpperCase()}
                      </p>
                    </div>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-56 p-2 rounded-2xl shadow-xl border-slate-100 animate-in zoom-in-95 duration-200"
                >
                  <div className="px-4 py-3 mb-2 bg-slate-50/50 rounded-xl border border-slate-100">
                    <p className="body-strong !text-sm">{userEmail}</p>
                  </div>
                  <DropdownMenuItem
                    className="gap-3 py-2.5 px-3 rounded-xl cursor-pointer text-destructive hover:bg-destructive/5 focus:bg-destructive/5 transition-colors"
                    onClick={handleLogout}
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="font-bold text-sm">Logout</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <main className="flex-1 overflow-auto p-6 bg-slate-50/30">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
