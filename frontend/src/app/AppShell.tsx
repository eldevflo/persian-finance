import { useState, useEffect } from "react";
import { Outlet } from "react-router-dom";
import BottomNav from "./BottomNav";
import AddTransactionSheet from "../features/transactions/AddTransactionSheet";
import InstallPrompt from "../components/InstallPrompt";
import type { DueRecurringOut } from "../api/types";

export default function AppShell() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmDue, setConfirmDue] = useState<DueRecurringOut | null>(null);

  // Any screen can open the add sheet by dispatching this event.
  useEffect(() => {
    function onOpenAdd() {
      setConfirmDue(null);
      setSheetOpen(true);
    }
    // Confirming a due recurring item opens the same sheet, pre-filled.
    function onConfirmRecurring(e: Event) {
      setConfirmDue((e as CustomEvent<DueRecurringOut>).detail);
      setSheetOpen(true);
    }
    window.addEventListener("open-add-transaction", onOpenAdd);
    window.addEventListener("open-confirm-recurring", onConfirmRecurring);
    return () => {
      window.removeEventListener("open-add-transaction", onOpenAdd);
      window.removeEventListener("open-confirm-recurring", onConfirmRecurring);
    };
  }, []);

  return (
    <div dir="rtl" lang="fa" className="relative min-h-screen bg-background text-foreground flex flex-col">
      {/* Ambient aurora glow behind everything */}
      <div className="app-glow" aria-hidden="true" />

      {/* Main content area — no header; pages own their top. Padded to clear the floating nav. */}
      <main className="relative z-10 flex-1 overflow-y-auto pb-28 md:pb-0">
        <Outlet />
      </main>

      {/* Bottom navigation (mobile) */}
      <BottomNav />

      {/* Add-to-home-screen reminder */}
      <InstallPrompt />

      {/* Add-transaction bottom sheet (also used to confirm due recurring items) */}
      <AddTransactionSheet
        open={sheetOpen}
        recurring={confirmDue}
        onClose={() => {
          setSheetOpen(false);
          setConfirmDue(null);
        }}
        onCreated={() => {
          window.dispatchEvent(new Event("transaction-created"));
        }}
      />
    </div>
  );
}
