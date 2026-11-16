import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Label } from "@/components/ui";
import {
  ChevronLeft,
  Save,
  ShieldCheck,
  Loader2,
  Eye,
  EyeOff,
  Warehouse,
} from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "@/app/store";
import {
  handleFetchWebUsers,
  handleSaveWebUser,
} from "@/app/manager/masterManager";
import { handleFetchAllWarehouses } from "@/app/manager/warehouseManager";

const WebUserEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: webUsers, loading: fetchLoading } = useAppSelector(
    (state) => state.master.webUsers,
  );
  const { data: warehouses } = useAppSelector((state) => state.warehouse);

  const currentUser = webUsers.find((u) => u.userid === Number(id));
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    userid: 0,
    username: "",
    phoneno: "",
    email: "",
    password: "",
    isactive: true,
    isadmin: false,
    is_warehouse_user: false,
    warehouse_code: "",
  });

  useEffect(() => {
    if (webUsers.length === 0) {
      dispatch(handleFetchWebUsers());
    }
    if (!warehouses || warehouses.length === 0) {
      dispatch(handleFetchAllWarehouses({ is_paginate: false }));
    }
  }, [dispatch, webUsers.length, warehouses]);

  useEffect(() => {
    if (currentUser) {
      const isWhUser =
        currentUser.is_warehouse_user === "Y" ||
        currentUser.is_warehouse_user === true;

      setFormData({
        userid: currentUser.userid || 0,
        username: currentUser.username || "",
        phoneno: currentUser.phoneno || "",
        email: currentUser.email || "",
        password: currentUser.password || "",
        isactive: currentUser.isactive ?? true,
        isadmin: currentUser.isadmin ?? false,
        is_warehouse_user: isWhUser,
        warehouse_code: currentUser.warehouse_code || "",
      });
    }
  }, [currentUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.is_warehouse_user && !formData.warehouse_code) {
      toast.error("Please select an assigned Warehouse for the warehouse user.");
      return;
    }

    setLoading(true);

    const payload = {
      userid: Number(formData.userid),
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

  if (fetchLoading) {
    return (
      <div className="p-20 flex flex-col items-center justify-center gap-4 text-slate-500 font-medium">
        <Loader2 className="h-10 w-10 text-blue-600 animate-spin" />
        <p className="uppercase text-[10px] font-black">
          Loading Web User data...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-4 animate-in fade-in duration-500 pb-2">
      <form onSubmit={handleSubmit} className="space-y-8" autoComplete="off">
        <Card className="border-1 border-slate-200 shadow-lg shadow-slate-300 rounded-2xl bg-white">
          <CardHeader className="bg-slate-50/50 border-b border-slate-200 py-3 px-6 flex flex-row items-center gap-4">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="rounded-full bg-slate-300 border-1 border-slate-400 shadow-lg shadow-slate-300 h-9 w-9 transition-all bg-white shrink-0"
            >
              <ChevronLeft className="h-4 w-4 text-slate-600" />
            </Button>
            <CardTitle className="text-2xl text-slate-500 flex items-center gap-2">
              <ShieldCheck className="icon-md w-5 h-5" /> WEB USER DATA
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="label-bold text-slate-800 uppercase text-sm">
                  User Name
                </Label>
                <Input
                  value={formData.username}
                  onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                  }
                  className="rounded-xl h-11 bg-slate-50/50 border-slate-200 body-strong text-sm text-slate-750"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label className="label-bold text-slate-800 uppercase text-sm">
                  Email
                </Label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  className="rounded-xl h-11 bg-slate-50/50 border-slate-200 body-strong text-sm text-slate-750"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="label-bold text-slate-800 uppercase text-sm">
                  Phone Number
                </Label>
                <Input
                  value={formData.phoneno}
                  onChange={(e) =>
                    setFormData({ ...formData, phoneno: e.target.value })
                  }
                  className="rounded-xl h-11 bg-slate-50/50 border-slate-200 body-strong text-sm text-slate-750"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label className="label-bold text-slate-800 uppercase text-sm">
                  Update Password
                </Label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    autoComplete="new-password"
                    placeholder="Leave blank to keep same"
                    className="rounded-xl h-11 bg-slate-50/50 border-slate-200 body-strong text-sm text-slate-750 pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 text-slate-650 hover:text-slate-900 hover:bg-slate-100/50 rounded-xl transition-all"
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
                <div className="flex bg-slate-100 p-1 rounded-xl h-11 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isactive: true })}
                    className={`flex-1 rounded-lg body-strong text-sm transition-all ${
                      formData.isactive
                        ? "bg-white text-emerald-600 shadow-sm border border-slate-200/50"
                        : "text-slate-500 hover:text-slate-700"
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
                <div className="flex bg-slate-100 p-1 rounded-xl h-11 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isadmin: true })}
                    className={`flex-1 rounded-lg body-strong text-sm transition-all ${
                      formData.isadmin
                        ? "bg-white text-purple-600 shadow-sm border border-slate-200/50"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, isadmin: false })}
                    className={`flex-1 rounded-lg body-strong text-sm transition-all ${
                      !formData.isadmin
                        ? "bg-white text-blue-600 shadow-sm border border-slate-200/50"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    No
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div className="space-y-2">
                <Label className="label-bold text-slate-800 uppercase text-sm flex items-center gap-2">
                  <Warehouse className="h-4 w-4 text-blue-600" />
                  Warehouse User
                </Label>
                <div className="flex bg-slate-100 p-1 rounded-xl h-11 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      const firstWh = warehouses?.[0];
                      const code = formData.warehouse_code
                        ? formData.warehouse_code
                        : (firstWh ? (firstWh.warehouse_node || (firstWh as any).warehouse_code || (firstWh as any).warehouse_Code || "") : "");
                      setFormData({
                        ...formData,
                        is_warehouse_user: true,
                        warehouse_code: code,
                      });
                    }}
                    className={`flex-1 rounded-lg body-strong text-sm transition-all ${
                      formData.is_warehouse_user
                        ? "bg-white text-blue-600 shadow-sm border border-slate-200/50"
                        : "text-slate-500 hover:text-slate-700"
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
                        ? "bg-white text-slate-800 shadow-sm border border-slate-200/50"
                        : "text-slate-500 hover:text-slate-700"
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
                      <Warehouse className="h-4 w-4 text-blue-600" />
                      <span>Select Warehouse</span>
                    </span>
                    <span className="text-xs text-rose-500 lowercase font-normal">* required</span>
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
                        className="w-full rounded-xl h-11 bg-slate-50/50 border border-slate-200 px-3 body-strong text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      >
                        <option value="" disabled>
                          Select Assigned Warehouse
                        </option>
                        {warehouses.map((wh: any) => {
                          const code = wh.warehouse_node || wh.warehouse_code || wh.warehouse_Code || wh.id;
                          const name = wh.warehouse_name || wh.warehouse_Name || code;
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
                      className="rounded-xl h-11 bg-slate-50/50 border-slate-200 body-strong text-sm text-slate-750"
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
            onClick={() => navigate(-1)}
            className="rounded-xl px-10 shadow-md shadow-slate-400 bg-white hover:bg-red-500 hover:text-white text-black transition-all body-strong uppercase tracking-widest text-xs h-11"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="px-12 bg-blue-600 hover:bg-blue-700 rounded-xl shadow-lg shadow-blue-200 body-strong text-white uppercase text-xs h-11 transition-all active:scale-95"
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="animate-spin icon-sm" />
            ) : (
              <>
                <Save className="icon-base mr-3" /> Save Changes
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default WebUserEdit;
