// components/MainLayout.tsx
import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import Sidebar from "../SideBar";
import AppHeader from "../AppHeader";
import BackRail from "../BackRail";
import { SHOW_FULL_SIDEBAR } from "../../../lib/navigation";
import ElevataLogo from "../../images/elevata.png";
import { useNoIndex } from "../../../lib/seo";

/** App shell: pages open from Quick Actions; every other page gets a back button. */
export default function MainLayout() {
  return SHOW_FULL_SIDEBAR ? <SidebarLayout /> : <HomeScreenLayout />;
}

function HomeScreenLayout() {
  const { pathname } = useLocation();
  useNoIndex();
  const isHome = pathname.replace(/\/+$/, "") === "/quick-actions";

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-100">
      <AppHeader showBack={!isHome} />
      <div className="flex min-h-0 flex-1">
        {!isHome && <BackRail />}
        <main className="min-w-0 flex-1 overflow-y-auto bg-slate-100 p-3 sm:p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/**
 * Full sidebar shell (kept, see SHOW_FULL_SIDEBAR): full-height sidebar on the left, scrolling page on the right.
 * There is no top header — logo, organisation, profile and sign-out live in
 * the sidebar. Phones get a slim menu strip to open the drawer.
 */
function SidebarLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  useNoIndex();

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isCollapsed={isCollapsed}
        onCollapse={() => setIsCollapsed(true)}
        onExpand={() => setIsCollapsed(false)}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
      />

      <div
        className={`flex min-w-0 flex-1 flex-col transition-all duration-200 ${
          isCollapsed ? "md:ml-14" : "md:ml-64"
        }`}
      >
        {/* Phones only: open the menu drawer */}
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-300 bg-white px-3 shadow-sm md:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-body transition hover:bg-surface hover:text-ink"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="flex size-9 items-center justify-center bg-white p-0.5">
            <img src={ElevataLogo} alt="Elevata" className="h-full w-full object-contain" />
          </span>
          <span className="font-heading text-base font-bold tracking-wide text-brand-strong">ELEVATA</span>
        </div>

        <main className="min-w-0 flex-1 overflow-y-auto bg-slate-100 p-3 sm:p-4 md:p-6">
          <Outlet />
        </main>
      </div>

   
    </div>
  );
}
