import { Activity, BarChart3, MessageSquareText, Settings, UserRound } from "lucide-react";

const navItems = [
  { id: "dashboard", label: "Operations", icon: Activity, roles: ["clinic_admin", "receptionist", "doctor"] },
  { id: "patient", label: "Patients", icon: UserRound, roles: ["clinic_admin", "receptionist", "doctor"] },
  { id: "analytics", label: "Analytics", icon: BarChart3, roles: ["clinic_admin", "receptionist"] },
  { id: "communications", label: "Communications", icon: MessageSquareText, roles: ["clinic_admin", "receptionist"] },
  { id: "settings", label: "Settings", icon: Settings, roles: ["clinic_admin"] },
];

export default function AppShell({ activeView, onChangeView, children, user, onSignOut }) {
  const visibleNav = navItems.filter((item) => !user?.role || item.roles.includes(user.role));

  return (
    <main className="ops-shell">
      <aside className="ops-sidebar">
        <div className="ops-brand">
          <span>The Patient</span>
          <small>Clinic operations OS</small>
        </div>
        <nav className="ops-nav" aria-label="Operating system navigation">
          {visibleNav.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={activeView === id ? "active" : ""}
              onClick={() => onChangeView(id)}
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
        </nav>
        <p className="ops-positioning">
          Live appointment flow, queue intelligence, and communication. Medical records integration comes later.
        </p>
        {user && (
          <div className="ops-user-card">
            <strong>{user.fullName || "Clinic user"}</strong>
            <span>{user.role?.replace("_", " ")}</span>
            <button className="text-action" onClick={onSignOut}>Sign out</button>
          </div>
        )}
      </aside>
      <div className="ops-content">{children}</div>
    </main>
  );
}
