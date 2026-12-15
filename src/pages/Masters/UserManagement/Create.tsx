
import { handleCreateUser } from "@/app/manager/masterManager";
import { useAppDispatch } from "@/app/store";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Input,
  Label,
} from "@/components/ui";
import { ChevronLeft, Loader2, Save, UserPlus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import config from "./UserConfig.json";

const permissionsList = config.strings.permissions;

const UserCreate = () => {
  const strings = config.strings.create;
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    userId: "",
    employee_id: "",
    firstname: "",
    lastname: "",
    username: "",
    email: "",
    mobile_number: "",
    role: "4", // Warehouse Picker
    password: "",
    device: "0",
    outlet: "1",
    department: "",
    status: "Active",
  });

  const [baseEmpId, setBaseEmpId] = useState("");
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

  const toggleZone = (z: string) => {
    setSelectedZones((prev) =>
      prev.includes(z) ? prev.filter((item) => item !== z) : [...prev, z],
    );
  };

  const cleanBaseEmpId = (baseEmpId || formData.employee_id)
    .split("-Z")[0]
    .trim();
  const displayEmpId = cleanBaseEmpId
    ? selectedZones.length > 0
      ? `${cleanBaseEmpId}-${selectedZones.join(",")}`
      : cleanBaseEmpId
    : selectedZones.length > 0
    ? `${selectedZones.join(",")}`
    : "";

  const [readPages, setReadPages] = useState<string[]>([]);
  const [writePages, setWritePages] = useState<string[]>([]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const permissionPayload = readPages
      .filter((page) => !page.includes("ValueKind"))
      .map((page) => ({
        operationPages: page,
      }));

    const payload = {
      userid: formData.userId,
      username: formData.userId,
      employee_id: displayEmpId,
      password: formData.password,
      department: formData.department,
      role: Number(formData.role),
      status: true,
      permission: permissionPayload,
    };

    const success = await dispatch(handleCreateUser(payload));
    setLoading(false);

    if (success) {
      toast.success("User created successfully");
      navigate("/masters/users");
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4 animate-in fade-in duration-500 pb-10">
      <div className="flex items-center gap-4 mb-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/masters/users")}
          className="rounded-full bg-white border border-[#A74A8C]/40 shadow-lg shadow-[#A74A8C]/10 h-10 w-10 transition-all"
        >
          <ChevronLeft className="h-5 w-5 text-[#A74A8C]" />
        </Button>
        <div>
          <h2 className="heading-section !text-2xl">{strings.title}</h2>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8" autoComplete="off">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card className="border border-[#A74A8C]/20 shadow-lg shadow-[#A74A8C]/10 rounded-2xl bg-white">
            <CardHeader className="bg-gradient-to-r from-white to-[#A74A8C]/10 border-b border-[#A74A8C]/20 py-3 px-6">
              <CardTitle className="text-2xl text-[#A74A8C] flex items-center gap-2">
                <UserPlus className="icon-md w-5 h-5" /> USER DATA
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="label-bold text-slate-800 uppercase text-sm">
                    User Name
                  </Label>
                  <Input
                    placeholder="Enter Your User Name"
                    autoComplete="off"
                    className="rounded-xl h-11 bg-slate-50/50 border-slate-200 body-strong text-sm text-slate-750"
                    required
                    value={formData.userId}
                    onChange={(e) =>
                      setFormData({ ...formData, userId: e.target.value })
                    }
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
                            ? "bg-gradient-to-r from-[#A62E9C] to-[#A74A8C] text-[#D8B667] border-[#A62E9C] shadow-sm"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-[#A74A8C]/10 hover:border-[#A74A8C]/40"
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
                    Access Password
                  </Label>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••••"
                    className="rounded-xl h-11 bg-slate-50/50 border-slate-200 body-strong text-sm text-slate-750"
                    required
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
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
                  <Input
                    value="Active"
                    disabled
                    className="rounded-xl h-11 bg-slate-50 border-[2px] border-slate-200 body-strong text-sm text-slate-750 cursor-not-allowed"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border border-[#A74A8C]/20 shadow-lg shadow-[#A74A8C]/10 rounded-2xl bg-white">
            <CardHeader className="bg-gradient-to-r from-white to-[#A74A8C]/10 border-b border-[#A74A8C]/20 py-4 px-8">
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
                    className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-[#A74A8C]/10 hover:border-[#A74A8C]/30 transition-colors cursor-pointer"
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
            onClick={() => navigate("/masters/users")}
            className="rounded-xl px-10 shadow-md shadow-[#A74A8C]/10 bg-white hover:bg-[#A74A8C] hover:text-white text-black transition-all body-strong uppercase tracking-widest text-xs h-11"
          >
            {strings.discardBtn}
          </Button>
          <Button
            type="submit"
            className="px-12 bg-gradient-to-r from-[#A62E9C] to-[#A74A8C] hover:from-[#A74A8C] hover:to-[#A62E9C] rounded-xl shadow-lg shadow-[#A74A8C]/20 body-strong text-[#D8B667] uppercase text-xs h-11 transition-all active:scale-95"
            disabled={loading}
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

export default UserCreate;
