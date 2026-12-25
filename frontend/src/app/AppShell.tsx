import { useState } from "react";
import { Outlet } from "react-router-dom";
import BottomNav from "./BottomNav";
import AddTransactionSheet from "../features/transactions/AddTransactionSheet";

interface AppShellProps {
  /** Called when the user taps the "+" add-transaction trigger. Task 16 will attach the sheet handler here. */
  onAddTransaction?: () => void;
}

function PlusIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export default function AppShell({ onAddTransaction }: AppShellProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  function handleAdd() {
    setSheetOpen(true);
    if (onAddTransaction) {
      onAddTransaction();
    }
  }

  return (
    <div dir="rtl" lang="fa" className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-card/80 backdrop-blur-md border-b border-muted/20 shadow-sm h-14 flex items-center px-4">
        <h1 className="flex-1 text-lg font-bold text-foreground text-right">دخل و خرج</h1>
      </header>

      {/* Main content area — padded so it clears the bottom nav */}
      <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
        <Outlet />
      </main>

      {/* Prominent circular "+" button */}
      <button
        type="button"
        aria-label="افزودن تراکنش"
        onClick={handleAdd}
        className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-14 h-14 rounded-full bg-accent text-white shadow-lg hover:opacity-90 active:scale-95 transition flex items-center justify-center md:bottom-6"
      >
        <PlusIcon />
      </button>

      {/* Bottom navigation (mobile) */}
      <BottomNav />

      {/* Add-transaction bottom sheet */}
      <AddTransactionSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onCreated={() => {
          window.dispatchEvent(new Event("transaction-created"));
        }}
      />
    </div>
  );
}
