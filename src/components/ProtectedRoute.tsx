import { Navigate, useLocation } from "react-router-dom";
import { useAppSelector } from "@/app/store";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, userData } = useAppSelector((state) => state.auth);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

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

  // Non-admin warehouse users are strictly restricted to the warehouse portal page
  if (isWarehouseUser && location.pathname !== "/warehouse-portal") {
    return <Navigate to="/warehouse-portal" replace />;
  }

  return <>{children}</>;
}
