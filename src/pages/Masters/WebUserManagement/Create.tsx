
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Label } from "@/components/ui";
import {
  ChevronLeft,
  Save,
  UserPlus,
  Loader2,
  Eye,
  EyeOff,
  Warehouse,
} from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/app/store";
import { handleSaveWebUser } from "@/app/manager/masterManager";
import { handleFetchAllWarehouses } from "@/app/manager/warehouseManager";

const WebUserCreate = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { data: warehouses } = useAppSelector((state) => state.warehouse);

  useEffect(() => {
    if (!warehouses || warehouses.length === 0) {
      dispatch(handleFetchAllWarehouses({ is_paginate: false }));
    }
  }, [dispatch, warehouses]);

  const [formData, setFormData] = useState({
    username: "",
    phoneno: "",
    email: "",
    password: "",
    isactive: true,
    isadmin: false,
    is_warehouse_user: false,
    warehouse_code: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.is_warehouse_user && !formData.warehouse_code) {
      toast.error("Please select an assigned Warehouse for the warehouse user.");
      return;
    }

    setLoading(true);

    const payload = {
      username: formData.username,
      phoneno: formData.phoneno,
      email: formData.email,
      password: formData.password,
      isactive: formData.isactive,
      isadmin: formData.isadmin,
      is_warehouse_user: formData.is_warehouse_user ? "Y" : "N",
      warehouse_code: formData.is_warehouse_user ? formData.warehouse_code : null,
      iS_DELETED: false,
    };

    const success = await dispatch(handleSaveWebUser(payload));
    setLoading(false);

    if (success) {
      navigate("/masters/web-users");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-4 animate-in fade-in duration-500 pb-2">
      <form onSubmit={handleSubmit} className="space-y-8" autoComplete="off">
        <Card className="border-1 border-[#A74A8C]/30 shadow-lg shadow-[#A74A8C]/10 rounded-2xl bg-white">
          <CardHeader className="bg-[#A74A8C]/5 border-b border-[#A74A8C]/20 py-3 px-6 flex flex-row items-center gap-4">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => navigate("/masters/web-users")}
              className="rounded-full bg-white border-1 border-[#A74A8C]/30 shadow-lg shadow-[#A74A8C]/10 h-9 w-9 transition-all shrink-0"
            >
              <ChevronLeft className="h-4 w-4 text-[#A74A8C]" />
            </Button>

            <CardTitle className="text-2xl text-[#A74A8C] flex items-center gap-2">
              <UserPlus className="icon-md w-5 h-5 text-white" />
              WEB USER DATA
            </CardTitle>
          </CardHeader>

          <CardContent className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="label-bold text-slate-800 uppercase text-sm">
                  User Name
                </Label>
                <Input
                  placeholder="Enter User Name"
                  autoComplete="off"
                  className="rounded-xl h-11 bg-slate-50/50 border-[#A74A8C]/20 body-strong text-sm text-slate-750 focus-visible:ring-[#A74A8C]"
                  required
                  value={formData.username}
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label className="label-bold text-slate-800 uppercase text-sm">
                  Email
                </Label>
                <Input
                  type="email"
                  placeholder="Enter Email Address"
                  autoComplete="off"
                  className="rounded-xl h-11 bg-slate-50/50 border-[#A74A8C]/20 body-strong text-sm text-slate-750 focus-visible:ring-[#A74A8C]"
                  required
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="label-bold text-slate-800 uppercase text-sm">
                  Phone Number
                </Label>
                <Input
                  placeholder="Enter Phone Number"
                  autoComplete="off"
                  className="rounded-xl h-11 bg-slate-50/50 border-[#A74A8C]/20 body-strong text-sm text-slate-750 focus-visible:ring-[#A74A8C]"
                  required
                  value={formData.phoneno}
                  onChange={(e) =>
                    setFormData({ ...formData, phoneno: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label className="label-bold text-slate-800 uppercase text-sm">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    className="rounded-xl h-11 bg-slate-50/50 border-[#A74A8C]/20 body-strong text-sm text-slate-750 pr-10 focus-visible:ring-[#A74A8C]"
                    required
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 text-[#A74A8C] hover:text-[#A62E9C] hover:bg-[#A74A8C]/10 rounded-xl transition-all"
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <EyeOff className="icon-sm" />
                    ) : (
                      <Eye className="icon-sm" />
                    )}
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="label-bold text-slate-800 uppercase text-sm">
                  Status (Active)
                </Label>
                <div className="flex bg-slate-100 p-1 rounded-xl h-11 border border-[#A74A8C]/20">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isactive: true })}
                    className={`flex-1 rounded-lg body-strong text-sm transition-all ${
                      formData.isactive
                        ? "bg-white text-[#A74A8C] shadow-sm border border-[#A74A8C]/20"
                        : "text-slate-500 hover:text-[#A74A8C]"
                    }`}
                  >
                    Active
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({ ...formData, isactive: false })
                    }
                    className={`flex-1 rounded-lg body-strong text-sm transition-all ${
                      !formData.isactive
                        ? "bg-white text-rose-600 shadow-sm border border-slate-200/50"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    Inactive
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="label-bold text-slate-800 uppercase text-sm">
                  Role (Is Admin)
                </Label>
                <div className="flex bg-slate-100 p-1 rounded-xl h-11 border border-[#A74A8C]/20">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isadmin: true })}
                    className={`flex-1 rounded-lg body-strong text-sm transition-all ${
                      formData.isadmin
                        ? "bg-white text-[#A74A8C] shadow-sm border border-[#A74A8C]/20"
                        : "text-slate-500 hover:text-[#A74A8C]"
                    }`}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isadmin: false })}
                    className={`flex-1 rounded-lg body-strong text-sm transition-all ${
                      !formData.isadmin
                        ? "bg-white text-[#A74A8C] shadow-sm border border-[#A74A8C]/20"
                        : "text-slate-500 hover:text-[#A74A8C]"
                    }`}
                  >
                    No
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#A74A8C]/15">
              <div className="space-y-2">
                <Label className="label-bold text-slate-800 uppercase text-sm flex items-center gap-2">
                  <Warehouse className="h-4 w-4 text-[#A74A8C]" />
                  Warehouse User
                </Label>
                <div className="flex bg-slate-100 p-1 rounded-xl h-11 border border-[#A74A8C]/20">
                  <button
                    type="button"
                    onClick={() => {
                      const firstWh = warehouses?.[0];
                      const code = firstWh
                        ? firstWh.warehouse_node || (firstWh as any).warehouse_code || (firstWh as any).warehouse_Code || ""
                        : "";
                      setFormData({
                        ...formData,
                        is_warehouse_user: true,
                        warehouse_code: formData.warehouse_code || code,
                      });
                    }}
                    className={`flex-1 rounded-lg body-strong text-sm transition-all ${
                      formData.is_warehouse_user
                        ? "bg-white text-[#A74A8C] shadow-sm border border-[#A74A8C]/20"
                        : "text-slate-500 hover:text-[#A74A8C]"
                    }`}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        is_warehouse_user: false,
                        warehouse_code: "",
                      })
                    }
                    className={`flex-1 rounded-lg body-strong text-sm transition-all ${
                      !formData.is_warehouse_user
                        ? "bg-white text-[#A74A8C] shadow-sm border border-[#A74A8C]/20"
                        : "text-slate-500 hover:text-[#A74A8C]"
                    }`}
                  >
                    No
                  </button>
                </div>
              </div>

              {formData.is_warehouse_user && (
                <div className="space-y-2 animate-in fade-in duration-300">
                  <Label className="label-bold text-slate-800 uppercase text-sm flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Warehouse className="h-4 w-4 text-[#A74A8C]" />
                      <span>Select Warehouse</span>
                    </span>
                    <span className="text-xs text-rose-500 lowercase font-normal">
                      * required
                    </span>
                  </Label>

                  {warehouses && warehouses.length > 0 ? (
                    <div className="relative">
                      <select
                        value={formData.warehouse_code}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            warehouse_code: e.target.value,
                          })
                        }
                        className="w-full rounded-xl h-11 bg-slate-50/50 border border-[#A74A8C]/20 px-3 body-strong text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#A74A8C]"
                        required
                      >
                        <option value="" disabled>
                          Select Assigned Warehouse
                        </option>
                        {warehouses.map((wh: any) => {
                          const code =
                            wh.warehouse_node ||
                            wh.warehouse_code ||
                            wh.warehouse_Code ||
                            wh.id;
                          const name =
                            wh.warehouse_name || wh.warehouse_Name || code;
                          return (
                            <option key={code} value={code}>
                              {code} - {name}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  ) : (
                    <Input
                      placeholder="Enter Warehouse Code (e.g. DC007TRF)"
                      autoComplete="off"
                      className="rounded-xl h-11 bg-slate-50/50 border-[#A74A8C]/20 body-strong text-sm text-slate-750 focus-visible:ring-[#A74A8C]"
                      required
                      value={formData.warehouse_code}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          warehouse_code: e.target.value,
                        })
                      }
                    />
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3 pt-4">
         <Button
  type="button"
  variant="ghost"
  onClick={() => navigate("/masters/web-users")}
  style={{
    backgroundColor: "#DC2626",
    color: "#FFFFFF",
    borderColor: "#DC2626",
  }}
  className="rounded-xl px-10 shadow-md hover:opacity-90 transition-all body-strong uppercase tracking-widest text-xs h-11 border"
>
  Discard
</Button>

        <Button
  type="submit"
  style={{
    backgroundColor: "#16A34A",
    color: "#FFFFFF",
    borderColor: "#16A34A",
  }}
  className="px-12 rounded-xl shadow-lg body-strong uppercase text-xs h-11 transition-all active:scale-95 border hover:opacity-90"
  disabled={loading}
>
  {loading ? (
    <Loader2 className="animate-spin icon-sm" />
  ) : (
    <>
      <Save className="icon-base mr-3" />
      Save Web User
    </>
  )}
</Button>
        </div>
      </form>
    </div>
  );
};

export default WebUserCreate;
