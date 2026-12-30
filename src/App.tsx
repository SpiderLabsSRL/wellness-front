// src/App.tsx
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { UserProvider, useUser } from "./contexts/UserContext";
import { lazy, Suspense, useEffect, useState } from "react";
import FaltaPago from "./pages/faltapago";
import ErrorCarga from "./pages/ErrorCarga";
import NotFound from "./pages/NotFound";
import { Home } from "./pages/admin/home";
import { obtenerSucursalesActivas } from "@/hooks/useSucursales";
import { setActiveSucursal } from "@/api/loginapi";

// Cada pantalla se descarga al abrirla: el home público no carga el panel
const AccessControl = lazy(() =>
  import("./components/AccessControl").then((m) => ({ default: m.AccessControl })),
);
const LoginForm = lazy(() =>
  import("./components/LoginForm").then((m) => ({ default: m.LoginForm })),
);
const AdminLayout = lazy(() =>
  import("./components/AdminLayout").then((m) => ({ default: m.AdminLayout })),
);
const AccessControlAdmin = lazy(() =>
  import("./pages/admin/AccessControlAdmin").then((m) => ({ default: m.AccessControlAdmin })),
);
const MembersList = lazy(() =>
  import("./pages/admin/MembersList").then((m) => ({ default: m.MembersList })),
);
const RegisterMember = lazy(() =>
  import("./pages/admin/RegisterMember").then((m) => ({ default: m.RegisterMember })),
);
const Services = lazy(() =>
  import("./pages/admin/Services").then((m) => ({ default: m.Services })),
);
const EmployeeManagement = lazy(() =>
  import("./pages/admin/EmployeeManagement").then((m) => ({ default: m.EmployeeManagement })),
);
const Reports = lazy(() =>
  import("./pages/admin/Reports").then((m) => ({ default: m.Reports })),
);
const Products = lazy(() =>
  import("./pages/admin/Products").then((m) => ({ default: m.Products })),
);
const SellProducts = lazy(() =>
  import("./pages/admin/SellProducts").then((m) => ({ default: m.SellProducts })),
);
const SalesControl = lazy(() =>
  import("./pages/admin/SalesControl").then((m) => ({ default: m.SalesControl })),
);
const CashBox = lazy(() =>
  import("./pages/admin/CashBox").then((m) => ({ default: m.CashBox })),
);
const CashSelector = lazy(() =>
  import("./pages/admin/CashSelector").then((m) => ({ default: m.CashSelector })),
);
const NewTransaction = lazy(() =>
  import("./pages/admin/NewTransaction").then((m) => ({ default: m.NewTransaction })),
);
const Pendientes = lazy(() =>
  import("./pages/admin/Pendientes").then((m) => ({ default: m.Pendientes })),
);
const ReporteServicios = lazy(() =>
  import("./pages/admin/ReporteServicios").then((m) => ({ default: m.ReporteServicios })),
);
const ReporteProductos = lazy(() =>
  import("./pages/admin/ReporteProductos").then((m) => ({ default: m.ReporteProductos })),
);
const ReporteEmpleados = lazy(() =>
  import("./pages/admin/ReporteEmpleados").then((m) => ({ default: m.ReporteEmpleados })),
);
const Cupones = lazy(() =>
  import("./pages/admin/Cupones").then((m) => ({ default: m.Cupones })),
);
const RemindersAdmin = lazy(() =>
  import("./pages/admin/RemindersAdmin").then((m) => ({ default: m.RemindersAdmin })),
);
const SucursalSelectorDialog = lazy(() =>
  import("@/pages/admin/SucursalSelectorDialog").then((m) => ({
    default: m.SucursalSelectorDialog,
  })),
);

const queryClient = new QueryClient();

const LoadingSpinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="flex flex-col items-center gap-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      <p className="text-muted-foreground">Cargando...</p>
    </div>
  </div>
);

const AuthGuard = ({ children }: { children: React.ReactNode }) => {
  const { user, isLoading, refreshUser } = useUser();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [showSucursalSelector, setShowSucursalSelector] = useState(false);
  const [eligiendoSucursal, setEligiendoSucursal] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const userData = sessionStorage.getItem("userData");

    let datos: { rol?: string; idsucursal?: number | null } | null = null;
    if (user) {
      datos = user;
    } else if (token && userData) {
      datos = JSON.parse(userData);
    }

    if (!datos) {
      setIsAuthenticated(false);
      return;
    }
    setIsAuthenticated(true);

    // Admin sin sucursal: si hay una sola se elige sola; si hay varias, se pregunta
    if (datos.rol !== "admin" || datos.idsucursal) {
      setShowSucursalSelector(false);
      setEligiendoSucursal(false);
      return;
    }
    let vigente = true;
    setEligiendoSucursal(true);
    obtenerSucursalesActivas()
      .then((sucursales) => {
        if (!vigente) return;
        if (sucursales.length === 1) {
          setActiveSucursal(sucursales[0].id, sucursales[0].nombre);
          setShowSucursalSelector(false);
          setEligiendoSucursal(false);
          refreshUser();
        } else {
          setShowSucursalSelector(true);
        }
      })
      .catch(() => vigente && setShowSucursalSelector(true))
      .finally(() => vigente && setEligiendoSucursal(false));
    return () => {
      vigente = false;
    };
  }, [user, refreshUser]);

  if (eligiendoSucursal) {
    return <LoadingSpinner />;
  }

  if (isLoading || isAuthenticated === null) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <SucursalSelectorDialog
        open={showSucursalSelector}
        // No se puede cerrar sin elegir: se cierra al guardarse la sucursal
        onOpenChange={() => undefined}
      />
      {!showSucursalSelector && children}
    </>
  );
};

const RoleBasedRedirect = () => {
  const { user } = useUser();

  if (user) {
    if (
      user.userType === "empleado" ||
      user.rol === "admin" ||
      user.rol === "recepcionista" ||
      user.rol === "entrenador" ||
      user.rol === "limpieza"
    ) {
      return <Navigate to="/admin/access" replace />;
    } else if (user.userType === "cliente" || user.rol === "cliente") {
      return <Navigate to="/access" replace />;
    }
  }

  const userData = sessionStorage.getItem("userData");
  if (userData) {
    try {
      const user = JSON.parse(userData);
      if (
        user.userType === "empleado" ||
        user.rol === "admin" ||
        user.rol === "recepcionista" ||
        user.rol === "entrenador" ||
        user.rol === "limpieza"
      ) {
        return <Navigate to="/admin/access" replace />;
      } else if (user.userType === "cliente" || user.rol === "cliente") {
        return <Navigate to="/access" replace />;
      }
    } catch (error) {
      console.error("Error al parsear userData:", error);
    }
  }

  return <Navigate to="/login" replace />;
};

const SoloAdmin = () => {
  const { user } = useUser();
  if (!user) return <Navigate to="/login" replace />;
  if (user.rol !== "admin") return <Navigate to="/admin/access" replace />;
  return <Outlet />;
};

const ProtectedAdminLayout = () => {
  return (
    <AuthGuard>
      <AdminLayout />
    </AuthGuard>
  );
};

const AppRoutes = () => {
  const { isLoading } = useUser();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home" replace />} />
      <Route path="/home" element={<Home />} />
      <Route path="/login" element={<LoginForm />} />
      <Route path="/access" element={<AccessControl />} />
      <Route path="/faltapago" element={<FaltaPago />} />
      <Route path="/error" element={<ErrorCarga />} />
      <Route path="/notfound" element={<NotFound />} />

      <Route path="/admin" element={<RoleBasedRedirect />} />
      <Route path="/admin/dashboard" element={<RoleBasedRedirect />} />

      <Route path="/admin" element={<ProtectedAdminLayout />}>
        <Route path="access" element={<AccessControlAdmin />} />
        <Route path="members" element={<MembersList />} />
        <Route path="register" element={<RegisterMember />} />
        <Route path="pending" element={<Pendientes />} />
        <Route path="products" element={<Products />} />
        <Route path="sell" element={<SellProducts />} />
        <Route path="sales" element={<SalesControl />} />
        <Route path="transaction" element={<NewTransaction />} />
        <Route path="reminders" element={<RemindersAdmin />} />
        <Route element={<SoloAdmin />}>
          <Route path="services" element={<Services />} />
          <Route path="cash" element={<CashSelector />} />
          <Route path="cash/:cashBoxId" element={<CashBox />} />
          <Route path="reports" element={<Reports />} />
          <Route path="reporte-servicios" element={<ReporteServicios />} />
          <Route path="reporte-productos" element={<ReporteProductos />} />
          <Route path="reporte-empleados" element={<ReporteEmpleados />} />
          <Route path="employees" element={<EmployeeManagement />} />
          <Route path="cupones" element={<Cupones />} />
        </Route>
      </Route>

      <Route path="/redirect-by-role" element={<RoleBasedRedirect />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const MainApp = () => {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingSpinner />}>
        <AppRoutes />
      </Suspense>
    </BrowserRouter>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <UserProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <MainApp />
      </TooltipProvider>
    </UserProvider>
  </QueryClientProvider>
);

export default App;