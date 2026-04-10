type DashboardTabsProps = {
  activeTab: "sent" | "received"
  onTabChange: (tab: "sent" | "received") => void
  sentPendingCount: number
  receivedPendingCount: number
}

export function DashboardTabs({ activeTab, onTabChange, sentPendingCount, receivedPendingCount }: DashboardTabsProps) {
  const tabs = [
    { key: "sent" as const, label: "Sent", count: sentPendingCount },
    { key: "received" as const, label: "Received", count: receivedPendingCount },
  ]

  return (
    <div className="flex border-b border-border">
      {tabs.map(tab => (
        <button
          key={tab.key}
          onClick={() => onTabChange(tab.key)}
          className={`relative flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
            activeTab === tab.key
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {tab.label}
          {tab.count > 0 && (
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
              {tab.count}
            </span>
          )}
          {activeTab === tab.key && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
          )}
        </button>
      ))}
    </div>
  )
}
