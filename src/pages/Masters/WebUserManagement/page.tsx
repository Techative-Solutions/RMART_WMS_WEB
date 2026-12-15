
import { useState, useEffect, useMemo } from "react";
import { Card, CardContent } from "@/components/ui";
import { Input } from "@/components/ui";
import { Button } from "@/components/ui";
import { Badge } from "@/components/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";

import {
  Pencil,
  Trash2,
  Search,
  UserPlus,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Warehouse,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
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
import { useDebounce } from "@/hooks/use-debounce";
import { useAppDispatch, useAppSelector } from "@/app/store";
import {
  handleFetchWebUsers,
  handleDeleteWebUser,
} from "@/app/manager/masterManager";

const PAGE_SIZE = 10;

export const WebUserManagement = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const {
    data: webUsers,
    loading,
  } = useAppSelector((state) => state.master.webUsers);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [page, setPage] = useState(1);

  useEffect(() => {
    dispatch(handleFetchWebUsers());
  }, [dispatch]);

  const filteredUsers = useMemo(() => {
    if (!webUsers) return [];

    if (!debouncedSearch) return webUsers;

    const lowerSearch = debouncedSearch.toLowerCase();
    return webUsers.filter(
      (user: any) =>
        user.username?.toLowerCase().includes(lowerSearch) ||
        user.email?.toLowerCase().includes(lowerSearch) ||
        user.phoneno?.toLowerCase().includes(lowerSearch)
    );
  }, [webUsers, debouncedSearch]);

  const paginatedUsers = useMemo(() => {
    const startIndex = (page - 1) * PAGE_SIZE;
    return filteredUsers.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredUsers, page]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const handleDelete = async (id: number) => {
    await dispatch(handleDeleteWebUser(id));
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-700 pb-10">
      <Card className="border-1 border-[#A74A8C]/30 shadow-lg shadow-[#A74A8C]/10 rounded-2xl overflow-hidden bg-white">
        <CardContent className="p-3 flex flex-col lg:flex-row items-center justify-between gap-4">
          <div className="relative w-full lg:w-2/5 shrink-0">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 icon-sm text-[#A74A8C]" />
            <Input
              placeholder="Search by username, email or phone..."
              className="pl-12 h-12 rounded-xl bg-slate-50/50 border-[#A74A8C]/20 hover:bg-white focus:bg-white focus:ring-4 focus:ring-[#A74A8C]/10 focus-visible:ring-[#A74A8C] transition-all body-main !text-sm !text-black w-full"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 justify-end w-full lg:w-auto">
            <Button
              className="rounded-xl bg-[#A62E9C] hover:bg-[#A74A8C] h-12 px-6 body-strong text-white flex items-center gap-2 shadow-lg shadow-[#A74A8C]/20 transition-all active:scale-95"
              onClick={() => navigate("/masters/web-users/create")}
            >
              <UserPlus className="icon-sm" /> Add Web User
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table Section */}
      <Card className="border-1 border-[#A74A8C]/30 shadow-lg shadow-[#A74A8C]/10 rounded-2xl bg-white overflow-hidden relative">
        <CardContent className="p-0">
          <div className="overflow-x-auto scrollbar-premium scrollbar-thin scrollbar-thumb-[#A74A8C]/20">
            <Table className="min-w-full">
              <TableHeader className="bg-[#A74A8C]/10">
                <TableRow className="border-b-2 border-[#A74A8C]/20">
                  <TableHead className="label-bold px-6 py-5 text-left whitespace-nowrap !text-black">
                    S.No
                  </TableHead>
                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap !text-black">
                    Username
                  </TableHead>
                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap !text-black">
                    Email
                  </TableHead>
                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap !text-black">
                    Phone No
                  </TableHead>
                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap !text-black">
                    Admin Status
                  </TableHead>
                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap !text-black">
                    Warehouse User
                  </TableHead>
                  <TableHead className="label-bold px-4 py-5 text-left whitespace-nowrap !text-black">
                    Status
                  </TableHead>
                  <TableHead className="label-bold px-10 py-5 text-right whitespace-nowrap !text-black">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-96 text-left">
                      <div className="flex flex-col items-center justify-center gap-4">
                        <Loader2 className="h-12 w-12 text-[#A74A8C] animate-spin" />
                        <p className="label-bold !text-slate-400">
                          Loading Web User Management...
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : paginatedUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-96 text-left">
                      <div className="flex flex-col items-center justify-center gap-4 opacity-20">
                        <UserPlus className="h-20 w-20 text-[#A74A8C]" />
                        <p className="text-xl font-black text-slate-400 uppercase">
                          No web users registered in the system.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedUsers.map((user, idx) => (
                    <TableRow
                      key={user.userid}
                      className="hover:bg-[#A74A8C]/5 transition-all duration-300 group cursor-default border-b border-[#A74A8C]/10 text-left"
                    >
                      <td className="px-6 py-5 !text-black whitespace-nowrap text-left">
                        {(page - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td className="px-4 py-2 text-sm font-black !text-black rounded-lg whitespace-nowrap text-left">
                        <span className="rounded-lg">{user.username}</span>
                      </td>
                      <td className="px-4 py-5 text-sm font-bold !text-black text-left whitespace-nowrap">
                        {user.email}
                      </td>
                      <td className="px-4 py-5 text-sm font-bold !text-black text-left whitespace-nowrap">
                        {user.phoneno}
                      </td>
                      <td className="px-4 py-5 text-left">
                        {user.isadmin ? (
                          <Badge className="bg-[#A74A8C]/10 text-[#A74A8C] hover:bg-[#A74A8C]/20 hover:text-[#A62E9C] border-[#A74A8C]/20 transition-colors">
                            Admin
                          </Badge>
                        ) : (
                          <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-800 border-slate-200 transition-colors">
                            Web User
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-5 text-left whitespace-nowrap">
                        {user.is_warehouse_user === "Y" || user.is_warehouse_user === true ? (
                          <Badge className="bg-[#A74A8C]/10 text-[#A74A8C] hover:bg-[#A74A8C]/20 border-[#A74A8C]/20 gap-1.5 inline-flex items-center w-fit text-xs font-bold">
                            <Warehouse className="h-3.5 w-3.5" />
                            <span>{user.warehouse_code || "Warehouse User"}</span>
                          </Badge>
                        ) : (
                          <span className="text-slate-400 text-xs font-semibold">General</span>
                        )}
                      </td>
                      <td className="px-4 py-5 text-left whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className={`rounded-lg px-3 py-1 border-0 label-bold transition-colors uppercase tracking-widest text-[10px] ${
                            user.isactive
                              ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                              : "bg-rose-100 text-rose-700 hover:bg-rose-200"
                          }`}
                        >
                          {user.isactive ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="px-10 py-5 text-right pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-10 w-10 rounded-2xl bg-slate-50/80 text-[#A74A8C] shadow-lg shadow-[#A74A8C]/10 hover:bg-[#A74A8C] hover:text-white transition-all duration-300 shadow-sm border border-[#A74A8C]/15"
                            onClick={() =>
                              navigate(`/masters/web-users/${user.userid}/edit`)
                            }
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-10 w-10 rounded-2xl bg-slate-50/80 text-rose-500 shadow-lg shadow-slate-300 hover:bg-red-600 hover:text-white transition-all duration-300 shadow-sm border border-slate-100/50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-[2rem] border-0 shadow-2xl p-0 overflow-hidden bg-white">
                              <div className="bg-[#A74A8C] py-8 w-full flex items-center justify-center gap-2 shadow-inner relative overflow-hidden">
                                <Trash2 className="icon-xl text-white animate-in zoom-in-50 duration-500 relative z-10" />
                                <div className="bg-[#A74A8C] py-8 w-full flex items-center justify-center gap-2 shadow-inner relative overflow-hidden">
  <Trash2 className="icon-xl text-white animate-in zoom-in-50 duration-500 relative z-10" />
  <AlertDialogTitle className="text-2xl font-black text-white tracking-tight relative z-10">
    Confirm Deletion
  </AlertDialogTitle>
</div>
                              </div>
                              <div className="p-10 text-center flex flex-col items-center">
                                <AlertDialogHeader>
                                  <AlertDialogDescription className="body-strong text-slate-500 pt-2 text-[15px] leading-relaxed mx-auto">
                                    Are you sure you want to delete web user {user.username}? This action cannot be reversed.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <div className="flex gap-4 w-full mt-10">
                              <AlertDialogCancel
  style={{
    backgroundColor: "#16A34A",
    color: "#FFFFFF",
    borderColor: "#16A34A",
  }}
  className="rounded-xl body-strong flex-1 h-12 border hover:opacity-90 transition-all"
>
  Nevermind
</AlertDialogCancel><AlertDialogAction
  style={{
    backgroundColor: "#DC2626",
    color: "#FFFFFF",
    borderColor: "#DC2626",
  }}
  className="body-strong rounded-xl px-10 flex-1 h-12 border shadow-lg transition-all active:scale-95 hover:opacity-90"
  onClick={() => handleDelete(user.userid)}
>
  Yes, Delete
</AlertDialogAction>
                                </div>
                              </div>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </td>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Content */}
          <div className="p-8 border-t border-[#A74A8C]/15 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
      <Button
  variant="outline"
  style={{
    backgroundColor: "#A74A8C",
    color: "#FFFFFF",
    borderColor: "#A74A8C",
  }}
  className="h-10 px-4 rounded-xl border flex items-center gap-3 cursor-default pointer-events-none shadow-sm"
>
  <div className="flex items-center gap-2.5">
    <span className="label-bold !text-white text-[11px] uppercase tracking-widest font-black leading-none pt-0.5">
      Total Web Users:
    </span>
    <div className="h-6 px-2.5 bg-white text-[#A74A8C] rounded-[6px] flex items-center justify-center font-black text-xs tabular-nums shadow-md">
      {filteredUsers.length}
    </div>
  </div>
</Button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="h-12 w-12 rounded-2xl border-2 border-[#A74A8C]/20 p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95 hover:bg-[#A74A8C]/10"
                disabled={page === 1 || loading}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-6 w-6 text-[#A74A8C]" />
              </Button>
              <Button
                variant="outline"
                className="h-12 w-12 rounded-2xl border-2 border-[#A74A8C]/20 p-0 flex items-center justify-center disabled:opacity-30 transition-all active:scale-95 hover:bg-[#A74A8C]/10"
                disabled={page * PAGE_SIZE >= filteredUsers.length || loading}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-6 w-6 text-[#A74A8C]" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default WebUserManagement;
