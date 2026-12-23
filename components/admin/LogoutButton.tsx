"use client";

export function LogoutButton() {
  return (
    <button
      type="button"
      className="btn min-h-[44px] border-2 border-white/70 text-white hover:bg-white/10"
      onClick={async () => {
        await fetch("/api/admin/logout", { method: "POST" }).catch(() => undefined);
        window.location.href = "/admin/login";
      }}
    >
      Sign out
    </button>
  );
}
