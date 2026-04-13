import { useState, useMemo, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Navbar } from "@/components/Navbar"
import { DashboardTabs } from "@/components/DashboardTabs"
import { FilterBar } from "@/components/FilterBar"
import { RequestCard } from "@/components/RequestCard"
import { EmptyState } from "@/components/EmptyState"
import { toast } from "sonner"
import { getRequests, payRequest, declineRequest } from "@/lib/api"
import type { PaymentRequest } from "@/types"

export default function DashboardPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<"sent" | "received">("sent")
  const [statusFilter, setStatusFilter] = useState("All")
  const [search, setSearch] = useState("")
  const [sentRequests, setSentRequests] = useState<PaymentRequest[]>([])
  const [receivedRequests, setReceivedRequests] = useState<PaymentRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    Promise.all([getRequests("sent"), getRequests("received")])
      .then(([sent, received]) => {
        if (!cancelled) {
          setSentRequests(sent)
          setReceivedRequests(received)
        }
      })
      .catch(() => toast.error("Failed to load requests."))
      .finally(() => { if (!cancelled) setIsLoading(false) })
    return () => { cancelled = true }
  }, [])

  const currentList = activeTab === "sent" ? sentRequests : receivedRequests

  const filtered = useMemo(() => {
    let list = currentList
    if (statusFilter !== "All") {
      list = list.filter(r => r.display_status === statusFilter)
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(r =>
        (r.sender_name?.toLowerCase().includes(q)) ||
        (r.sender_email?.toLowerCase().includes(q)) ||
        (r.recipient_email?.toLowerCase().includes(q)) ||
        (r.recipient_phone?.toLowerCase().includes(q))
      )
    }
    return list
  }, [currentList, statusFilter, search])

  const sentPending = sentRequests.filter(r => r.display_status === "PENDING").length
  const receivedPending = receivedRequests.filter(r => r.display_status === "PENDING").length

  const handlePay = async (id: string) => {
    try {
      const updated = await payRequest(id)
      setReceivedRequests(prev => prev.map(r => r.id === id ? updated : r))
      toast.success("Payment sent!")
    } catch {
      toast.error("Payment failed.")
    }
  }

  const handleDecline = async (id: string) => {
    try {
      const updated = await declineRequest(id)
      setReceivedRequests(prev => prev.map(r => r.id === id ? updated : r))
      toast.success("Request declined.")
    } catch {
      toast.error("Failed to decline.")
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 pt-20 pb-8">
        <Button
          onClick={() => navigate("/request/new")}
          className="mb-6 w-full sm:w-auto"
        >
          <Plus className="mr-2 h-4 w-4" />
          New Request
        </Button>

        <DashboardTabs
          activeTab={activeTab}
          onTabChange={setActiveTab}
          sentPendingCount={sentPending}
          receivedPendingCount={receivedPending}
        />

        <div className="mt-4">
          <FilterBar
            status={statusFilter}
            onStatusChange={setStatusFilter}
            search={search}
            onSearchChange={setSearch}
          />
        </div>

        <div className="mt-4 flex flex-col gap-3">
          {isLoading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading...</p>
          ) : filtered.length === 0 ? (
            <EmptyState tab={activeTab} />
          ) : (
            filtered.map(req => (
              <RequestCard
                key={req.id}
                request={req}
                role={activeTab}
                onClick={() => navigate(`/request/${req.id}`)}
                onPay={() => handlePay(req.id)}
                onDecline={() => handleDecline(req.id)}
              />
            ))
          )}
        </div>
      </main>
    </div>
  )
}
