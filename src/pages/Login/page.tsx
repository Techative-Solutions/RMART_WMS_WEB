
import { useEffect } from "react";
import { Card, CardContent } from "@/components/ui";
import { Input } from "@/components/ui";
import { Button } from "@/components/ui";
import { Label } from "@/components/ui";
import {
  Warehouse,
  LogIn,
  ShieldCheck,
  Loader2,
  Eye,
  EyeOff,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "@/app/store";
import {
  updateLoginForm,
  togglePasswordVisibility,
  clearLoginForm,
} from "@/app/store/authSlice";
import { handleLoginSubmit } from "@/app/manager/authManager";
import config from "./LoginConfig.json";

// Your existing RMART logo
import rmartLogo from "@/assets/titlelogo.jpeg";

export const Login = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { loading, error, loginForm } = useAppSelector((state) => state.auth);

  useEffect(() => {
    dispatch(clearLoginForm());
  }, [dispatch]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await dispatch(handleLoginSubmit());
    if (success) {
      let isWhUser = false;
      try {
        const stored = localStorage.getItem("userData");
        if (stored) {
          const u = JSON.parse(stored);
          const isAdmin =
            u?.isadmin === true ||
            u?.isadmin === 1 ||
            u?.isadmin === "true" ||
            u?.isAdmin === true ||
            u?.isAdmin === 1 ||
            u?.isAdmin === "true" ||
            u?.ISADMIN === true ||
            u?.ISADMIN === 1 ||
            u?.ISADMIN === "true" ||
            u?.ROLE === 1 ||
            u?.ROLE === "1";

          isWhUser =
            !isAdmin &&
            (u?.is_warehouse_user === "Y" || u?.is_warehouse_user === true);
        }
      } catch (err) {
        console.error("Error reading userData after login", err);
      }

      if (isWhUser) {
        navigate("/warehouse-portal");
      } else {
        navigate("/dashboard");
      }
    }
  };

  return (
    <div className="min-h-screen flex bg-[#FDF9FC]">

      {/* LEFT BRANDING SECTION */}
      <div className="hidden lg:flex lg:w-3/5 items-center justify-center relative overflow-hidden bg-[#2B123D] border-r border-[#EAD6E7]">

        <div className="absolute inset-0 opacity-40 bg-[url('https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80')] bg-cover bg-center" />

        <div className="absolute inset-0 bg-gradient-to-tr from-[#24102F]/95 via-[#351344]/90 to-[#A74A8C]/50" />

        <div className="relative text-left text-white px-16 max-w-2xl transform transition-all duration-700 hover:translate-x-2">

          {/* RMART LOGO */}
          <div className="mb-8 flex items-center gap-4">
            <div className="w-20 h-20 rounded-2xl bg-white/95 flex items-center justify-center shadow-2xl shadow-[#A62E9C]/30 ring-1 ring-[#D8B667]/50 overflow-hidden">
              <img
                src={rmartLogo}
                alt="RMART Logo"
                className="w-full h-full object-contain p-1"
              />
            </div>

            <div>
              <h1 className="text-3xl font-black tracking-tight text-white">
                RMART
              </h1>
              <p className="text-[11px] font-bold tracking-[2px] text-[#D8B667]">
                WAREHOUSE MANAGEMENT
              </p>
            </div>
          </div>

          <h2 className="heading-main mb-6 text-white">
            {config.branding.titlePrefix} <br />
            <span className="text-[#D8B667]">
              {config.branding.titleHighlight}
            </span>{" "}
            {config.branding.titleSuffix}
          </h2>

          <p className="body-main text-slate-200 mb-10 text-xl">
            {config.branding.subtitle}
          </p>

          <div className="flex items-center gap-6">
            <div className="flex -space-x-3">
              {config.branding.nodes.map((node, index) => (
                <div
                  key={index}
                  className="w-10 h-10 rounded-full border-2 border-[#351344] bg-[#A74A8C] flex items-center justify-center text-[10px] font-bold text-white"
                >
                  {node}
                </div>
              ))}
            </div>

            <p className="caption-small text-slate-300">
              <span className="text-[#D8B667]">
                {config.branding.activeNodesLabel}
              </span>{" "}
              {config.branding.activeNodesValue}
            </p>
          </div>
        </div>
      </div>

      {/* RIGHT LOGIN SECTION */}
      <div className="flex-1 flex items-center justify-center p-8 lg:p-12 relative overflow-hidden bg-[#FDF9FC]">

        {/* BACKGROUND GRADIENT */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#A74A8C]/10 rounded-full blur-[120px] -z-10" />

        <div className="w-full max-w-md space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

          {/* LOGIN HEADING */}
          <div className="text-center lg:text-left">

            {/* MOBILE LOGO */}
            <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center mb-4 lg:hidden mx-auto shadow-lg shadow-[#A62E9C]/15 border border-[#EAD6E7]">
              <img
                src={rmartLogo}
                alt="RMART Logo"
                className="w-full h-full object-contain p-1"
              />
            </div>

            <h1 className="heading-section text-[#351344]">
              {config.form.title}
            </h1>

            <p className="body-main mt-1 text-slate-500">
              {config.form.subtitle}
            </p>
          </div>

          {/* LOGIN CARD */}
          <Card className="border border-[#EAD6E7] shadow-2xl shadow-[#A62E9C]/10 rounded-3xl overflow-hidden bg-white">

            <CardContent className="p-8">
              <form
                onSubmit={onSubmit}
                autoComplete="off"
                className="space-y-6"
              >

                {/* USERNAME */}
                <div className="space-y-2">
                  <Label
                    htmlFor="username"
                    className="caption-small ml-1 text-[#351344]"
                  >
                    {config.form.usernameLabel}
                  </Label>

                  <div className="relative">
                    <Input
                      id="username"
                      placeholder={config.form.usernamePlaceholder}
                      value={loginForm.username}
                      onChange={(e) =>
                        dispatch(
                          updateLoginForm({
                            field: "username",
                            value: e.target.value,
                          }),
                        )
                      }
                      autoComplete="off"
                      className="rounded-2xl h-12 bg-[#FDF9FC] border-[#EAD6E7] focus:bg-white focus:ring-4 focus:ring-[#A62E9C]/10 focus:border-[#A62E9C] transition-all font-bold px-4"
                      required
                    />
                  </div>
                </div>

                {/* PASSWORD */}
                <div className="space-y-2">
                  <Label
                    htmlFor="password"
                    title="Secure Credentials"
                    className="caption-small ml-1 text-[#351344]"
                  >
                    {config.form.passwordLabel}
                  </Label>

                  <div className="relative">
                    <Input
                      id="password"
                      type={loginForm.showPassword ? "text" : "password"}
                      placeholder={config.form.passwordPlaceholder}
                      value={loginForm.password}
                      onChange={(e) =>
                        dispatch(
                          updateLoginForm({
                            field: "password",
                            value: e.target.value,
                          }),
                        )
                      }
                      autoComplete="new-password"
                      className="rounded-2xl h-12 bg-[#FDF9FC] border-[#EAD6E7] focus:bg-white focus:ring-4 focus:ring-[#A62E9C]/10 focus:border-[#A62E9C] transition-all font-bold px-4 tracking-widest pr-12"
                      required
                    />

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => dispatch(togglePasswordVisibility())}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 text-[#A74A8C] hover:text-[#A62E9C] hover:bg-[#F9EDF7] rounded-xl transition-all"
                      tabIndex={-1}
                    >
                      {loginForm.showPassword ? (
                        <EyeOff className="icon-sm" />
                      ) : (
                        <Eye className="icon-sm" />
                      )}
                    </Button>
                  </div>
                </div>

                {/* ERROR MESSAGE */}
                {error && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 flex items-start gap-3 animate-in fade-in zoom-in-95">
                    <ShieldCheck className="icon-sm text-rose-600 mt-0.5" />
                    <p className="text-[11px] font-black uppercase text-rose-700 leading-tight tracking-wider">
                      {error}
                    </p>
                  </div>
                )}

                {/* LOGIN BUTTON - WHITE + PURPLE GRADIENT */}
                <Button
                  type="submit"
                  className="w-full rounded-2xl h-14 bg-gradient-to-r from-white via-[#A74A8C] to-[#A62E9C] hover:from-[#A74A8C] hover:to-[#A62E9C] text-[#D8B667] font-black text-base border border-[#A74A8C]/50 shadow-xl shadow-[#A62E9C]/20 transition-all duration-300 active:scale-95 hover:shadow-2xl hover:shadow-[#A62E9C]/30 group/btn"
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="icon-base animate-spin mr-2" />
                  ) : (
                    <LogIn className="icon-base mr-2 group-hover/btn:translate-x-1 transition-transform" />
                  )}

                  {config.form.submitButton}
                </Button>

              </form>
            </CardContent>
          </Card>

          {/* FOOTER */}
          <p className="text-center caption-small pt-4 text-slate-400">
            {config.form.footerText}
          </p>

        </div>
      </div>
    </div>
  );
};
