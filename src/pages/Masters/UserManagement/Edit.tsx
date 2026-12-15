
import {
  handleFetchUsers,
  handleUpdateUser,
} from "@/app/manager/masterManager";
import { useAppDispatch, useAppSelector } from "@/app/store";
import { Button, Card, CardContent, CardHeader, CardTitle, Checkbox, Input, Label } from "@/components/ui";
import { ChevronLeft, Loader2, Save, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import config from "./UserConfig.json";

const permissionsList = config.strings.permissions;

const UserEdit = () => {
  const strings = config.strings.edit;
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: users, loading: fetchLoading } = useAppSelector(
    (state) => state.master.users,
  );

  const currentUser = users.find((u) => u.ID === Number(id));
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    id: 0,
    userid: "",
    employee_id: "",
    firstname: "",
    lastname: "",
    username: "",
    email_id: "",
    mobile_number: "",
    password: "",
    role: "3",
    warehouse: "1",
    department: "",
    status: "Active",
  });

  const AVAILABLE_ZONES = [
    "Z1",
    "Z2",
    "Z3",
    "Z4",
    "Z5",
    "Z6",
    "Z7",
    "Z8",
    "Z9",
    "Z10",
    "Z11",
    "ZNA",
  ];
  const [selectedZones, setSelectedZones] = useState<string[]>([]);
  const [baseEmpId, setBaseEmpId] = useState("");

  const toggleZone = (z: string) => {
    setSelectedZones((prev) =>
      prev.includes(z) ? prev.filter((item) => item !== z) : [...prev, z],
    );
  };

  const [readPages, setReadPages] = useState<string[]>([]);
  const [writePages, setWritePages] = useState<string[]>([]);

  useEffect(() => {
    if (users.length === 0) {
      dispatch(handleFetchUsers({ companyid: 1 }));
    }
  }, [dispatch, users.length]);

  useEffect(() => {
    if (currentUser) {
      const empIdRaw = currentUser.EMPLOYEE_ID || "";
      const zoneMatches = empIdRaw.match(/Z(\d+|NA)/gi) || [];
      const uniqueZones = Array.from(
        new Set(zoneMatches.map((z: string) => z.toUpperCase())),
      );
      setSelectedZones(uniqueZones);

      const basePart = empIdRaw
        .split("-Z")[0]
        .replace(/Z(\d+|NA)(,Z(\d+|NA))*/gi, "")
        .trim();
      const cleanEmp = basePart || empIdRaw.split("-")[0] || empIdRaw;
      setBaseEmpId(cleanEmp);

      setFormData({
        id: currentUser.ID || 0,
        userid: currentUser.USERID || "",
        employee_id: cleanEmp,
        firstname: currentUser.FIRSTNAME || "",
        lastname: currentUser.LASTNAME || "",
        username: currentUser.USERNAME || "",
        email_id: currentUser.EMAIL || "",
        mobile_number: currentUser.MOBILE_NUMBER?.toString() || "",
        password: "", // Leave blank to keep existing
        role: currentUser.ROLE?.toString() || "3",
        warehouse: currentUser.WAREHOUSE_ID?.toString() || "1",
        department: currentUser.DEPARTMENT || "",
        status:
          currentUser.STATUS === "Y" ||
          currentUser.STATUS === "1" ||
          currentUser.STATUS?.toLowerCase() === "active"
            ? "Active"
            : "Inactive",
      });

      if (currentUser.permission && Array.isArray(currentUser.permission)) {
        const permissions: string[] = [];
        currentUser.permission.forEach((perm: any) => {
          if (typeof perm === "string") {
            permissions.push(perm);
          } else if (perm && typeof perm === "object") {
            const pages = perm.operationPages || perm.OperationPages;
            if (Array.isArray(pages)) permissions.push(...pages);
            else if (typeof pages === "string") permissions.push(pages);
          }
        });
        setReadPages(permissions);
      }
    }
  }, [currentUser]);

  const togglePermission = (page: string, type: "read" | "write") => {
    if (type === "read") {
      setReadPages((prev) =>
        prev.includes(page) ? prev.filter((p) => p !== page) : [...prev, page],
      );
    } else {
      setWritePages((prev) =>
        prev.includes(page) ? prev.filter((p) => p !== page) : [...prev, page],
      );
    }
  };

  const toggleAll = (type: "read" | "write") => {
    const list = type === "read" ? readPages : writePages;
    const setter = type === "read" ? setReadPages : setWritePages;

    if (list.length === permissionsList.length) {
      setter([]);
    } else {
      setter(permissionsList.map((p: any) => p.key));
    }
  };

  const rawBase = (baseEmpId || formData.employee_id || "")
    .split("-Z")[0]
    .replace(/Z(\d+|NA)(,Z(\d+|NA))*/gi, "")
    .trim();
  const cleanBaseEmp = rawBase.match(/^Z(\d+|NA)$/i) ? "" : rawBase;

  const displayEmpId = cleanBaseEmp
    ? selectedZones.length > 0
      ? `${cleanBaseEmp}-${selectedZones.join(",")}`
      : cleanBaseEmp
    : selectedZones.length > 0
      ? `${selectedZones.join(",")}`
      : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const permissionPayload = readPages
      .filter((page) => !page.includes("ValueKind"))
      .map((page) => ({
        operationPages: page,
      }));

    const payload = {
      id: Number(formData.id),
      userid: formData.userid,
      username: formData.userid,
      employee_id: displayEmpId,
      password: formData.password?.trim() ? formData.password.trim() : "", // Blank means keep existing password
      department: formData.department,
      role: Number(formData.role),
      status: formData.status === "Active",
      permission: permissionPayload,
    };

    const success = await dispatch(handleUpdateUser(payload));
    setLoading(false);

    if (success) {
      navigate("/masters/users");
    }
  };

  if (fetchLoading) {
    return (
      <div className="p-20 flex flex-col items-center justify-center gap-4 text-slate-500 font-medium">
        <Loader2 className="h-10 w-10 text-[#A62E9C] animate-spin" />
        <p className="uppercase  text-[10px] font-black">
          Loading user data...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-4 animate-in fade-in duration-500 pb-10">
      <div className="flex items-center gap-4 mb-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate(-1)}
          className="rounded-full bg-slate-300 border-1 border-[#A74A8C]/40 shadow-lg shadow-[#A74A8C]/20 h-10 w-10 transition-all bg-white"
        >
          <ChevronLeft className="h-5 w-5 text-[#A74A8C]" />
        </Button>
        <div>
          <h2 className="heading-section !text-2xl">{strings.title}</h2>
          <p className="caption-small !text-slate-400 italic">
            ID: {formData.userid}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8" autoComplete="off">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card className="border-1 border-[#A74A8C]/20 shadow-lg shadow-[#A74A8C]/10 rounded-2xl bg-white">
            <CardHeader className="bg-[#A74A8C]/5 border-b border-[#A74A8C]/20 py-3 px-6">
              <CardTitle className="text-2xl text-[#A74A8C] flex items-center gap-2">
                <ShieldCheck className="icon-md w-5 h-5" /> USER DATA
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="label-bold text-slate-800 uppercase text-sm">
                    User Name
                  </Label>
                  <Input
                    value={formData.userid}
                    disabled
                    className="rounded-xl h-11 bg-slate-50 border-[2px] border-slate-200 body-strong text-sm text-slate-750 cursor-not-allowed"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="label-bold text-slate-800 uppercase text-sm">
                    Zone Mappings
                  </Label>
                  <Input
                    placeholder="EMP-001"
                    autoComplete="off"
                    className="rounded-xl h-11 bg-slate-50/50 border-slate-200 body-strong text-sm text-slate-750"
                    required
                    value={displayEmpId}
                    onChange={(e) => {
                      const val = e.target.value;
                      const clean = val.split("-Z")[0].trim();
                      setBaseEmpId(clean);
                      setFormData({ ...formData, employee_id: clean });
                    }}
                  />
                </div>
              </div>

              {/* MAPPED ZONES SELECTION */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <Label className="label-bold text-slate-800 uppercase text-sm flex items-center justify-between">
                  <span>Mapped Zones (Select Multiple)</span>
                  <span className="text-xs text-[#A74A8C] font-semibold">
                    {selectedZones.length} Selected
                  </span>
                </Label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {AVAILABLE_ZONES.map((z) => {
                    const isSelected = selectedZones.includes(z);
                    return (
                      <button
                        key={z}
                        type="button"
                        onClick={() => toggleZone(z)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                          isSelected
                            ? "bg-[#A62E9C] text-[#D8B667] border-[#A62E9C] shadow-sm"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-[#A74A8C]/10"
                        }`}
                      >
                        {z}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="label-bold text-slate-800 uppercase text-sm">
                    System Role
                  </Label>
                  <Input
                    value="Warehouse User"
                    disabled
                    className="rounded-xl h-11 bg-slate-50 border-[2px] border-slate-200 body-strong text-sm text-slate-750 cursor-not-allowed"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="label-bold text-slate-800 uppercase text-sm">
                    Update Password
                  </Label>
                  <Input
                    type="password"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    autoComplete="new-password"
                    placeholder="Leave blank to keep same"
                    className="rounded-xl h-11 bg-slate-50/50 border-slate-200 body-strong text-sm text-slate-750"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="label-bold text-slate-800 uppercase text-sm">
                    Department
                  </Label>
                  <Input
                    placeholder="Operations"
                    autoComplete="off"
                    className="rounded-xl h-11 bg-slate-50/50 border-slate-200 body-strong text-sm text-slate-750"
                    required
                    value={formData.department}
                    onChange={(e) =>
                      setFormData({ ...formData, department: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label className="label-bold text-slate-800 uppercase text-sm">
                    Status
                  </Label>
                  <div className="flex bg-slate-100 p-1 rounded-xl h-11 border border-slate-200">
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({ ...formData, status: "Active" })
                      }
                      className={`flex-1 rounded-lg body-strong text-sm transition-all ${
                        formData.status === "Active"
                          ? "bg-white text-emerald-600 shadow-sm border border-slate-200/50"
                          : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      Active
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({ ...formData, status: "Inactive" })
                      }
                      className={`flex-1 rounded-lg body-strong text-sm transition-all ${
                        formData.status === "Inactive"
                          ? "bg-white text-rose-600 shadow-sm border border-slate-200/50"
                          : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      Inactive
                    </button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-1 border-[#A74A8C]/20 shadow-lg shadow-[#A74A8C]/10 rounded-2xl bg-white">
            <CardHeader className="bg-[#A74A8C]/5 border-b border-[#A74A8C]/20 py-4 px-8">
              <CardTitle className="text-2xl text-[#A74A8C] flex items-center justify-between">
                <span>USER PERMISSIONS</span>
                <div className="flex items-center gap-3">
                  <span className="body-strong text-sm text-slate-500 uppercase tracking-widest">
                    Select All
                  </span>
                  <Checkbox
                    className="h-7 w-7 border-[#A74A8C]/40 data-[state=checked]:bg-[#A62E9C] data-[state=checked]:border-[#A62E9C]"
                    checked={readPages.length === permissionsList.length}
                    onCheckedChange={() => toggleAll("read")}
                  />
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
                {permissionsList.map((p: any) => (
                  <label
                    key={p.key}
                    htmlFor={p.key}
                    className="flex items-center justify-between p-4 rounded-xl border border-[#A74A8C]/20 bg-slate-50/50 hover:bg-[#A74A8C]/5 transition-colors cursor-pointer"
                  >
                    <span className="body-strong text-sm !text-slate-800 uppercase">
                      {p.label}
                    </span>
                    <Checkbox
                      id={p.key}
                      className="h-5 w-5 border-[#A74A8C]/40 bg-white data-[state=checked]:bg-[#A62E9C] data-[state=checked]:border-[#A62E9C] transition-all rounded-md shadow-sm"
                      checked={readPages.includes(p.key)}
                      onCheckedChange={() => togglePermission(p.key, "read")}
                    />
                  </label>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate(-1)}
            className="rounded-xl px-10 shadow-md shadow-slate-400 bg-white hover:bg-[#A74A8C] hover:text-white text-black transition-all body-strong uppercase tracking-widest text-xs h-11"
          >
            {strings.cancelBtn}
          </Button>
          <Button
            type="submit"
            className="px-12 bg-gradient-to-r from-white to-[#A62E9C] hover:from-[#A74A8C] hover:to-[#A62E9C] rounded-xl shadow-lg shadow-[#A74A8C]/20 body-strong text-[#D8B667] uppercase text-xs h-11 transition-all active:scale-95"
            disabled={loading}
            onClick={handleSubmit}
          >
            {loading ? (
              <Loader2 className="animate-spin icon-sm" />
            ) : (
              <>
                <Save className="icon-base mr-3" /> {strings.saveBtn}
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default UserEdit;
