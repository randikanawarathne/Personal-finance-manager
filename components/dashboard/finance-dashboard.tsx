"use client"

import { useState, useCallback, useEffect } from "react"
import useSWR, { mutate } from "swr"
import { StatsCards } from "./stats-cards"
import { TransactionForm } from "./transaction-form"
import { TransactionList } from "./transaction-list"
import { MonthlyChart } from "./monthly-chart"
import { CategoryBreakdown } from "./category-breakdown"
import { MonthSelector } from "./month-selector"
import { DashboardSkeleton } from "./dashboard-skeleton"
import { Wallet, Shield } from "lucide-react"
import type { Transaction, Category, MonthlySummary, CategorySummary } from "@/lib/db"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function FinanceDashboard() {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)

  useEffect(() => {
    // Set date on the client side to avoid hydration mismatch issues with `new Date()`.
    setSelectedDate(new Date())
  }, [])

  // Default to current year/month for initial SSR/hydration render before client JS runs
  const now = new Date()
  const year = selectedDate ? selectedDate.getFullYear() : now.getFullYear()
  const month = selectedDate ? selectedDate.getMonth() + 1 : now.getMonth() + 1

  // Fetch data - always call hooks unconditionally
  const { data: categories } = useSWR<Category[]>("/api/categories", fetcher)
  const { data: transactions } = useSWR<Transaction[]>(
    `/api/transactions?year=${year}&month=${month}`,
    fetcher
  )
  const { data: monthlySummary } = useSWR<MonthlySummary>(
    `/api/summary?year=${year}&month=${month}`,
    fetcher
  )
  const { data: yearlySummaries } = useSWR<MonthlySummary[]>(
    `/api/summary?year=${year}&type=yearly`,
    fetcher
  )
  const { data: categorySummary } = useSWR<CategorySummary[]>(
    `/api/summary?year=${year}&month=${month}&type=category`,
    fetcher
  )
  const { data: totalBalance } = useSWR<{
    balance: number
    total_income: number
    total_expenses: number
  }>("/api/summary?type=total", fetcher)

  // All useCallback hooks must be called before any conditional return
  const handleAddTransaction = useCallback(
    async (transaction: {
      description: string
      amount: number
      type: "income" | "expense"
      categoryId: number | null
      date: string
      notes?: string
    }) => {
      await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(transaction),
      })

      // Revalidate all data
      mutate((key) => typeof key === "string" && key.startsWith("/api/"), undefined, {
        revalidate: true,
      })
    },
    []
  )

  const handleDeleteTransaction = useCallback(async (id: number) => {
    await fetch(`/api/transactions/${id}`, { method: "DELETE" })

    // Revalidate all data
    mutate((key) => typeof key === "string" && key.startsWith("/api/"), undefined, {
      revalidate: true,
    })
  }, [])

  // Render a loading state until the component has mounted and date is set.
  if (!selectedDate) {
    return <DashboardSkeleton />
  }

  // Defensively ensure categorySummary is an array to prevent runtime errors.
  const categorySummaryData = Array.isArray(categorySummary) ? categorySummary : []

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                <Wallet className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">
                  Personal Finance Manager
                </h1>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Shield className="h-3 w-3" />
                  <span>Self-Hosted - Your data stays local</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <MonthSelector
                currentDate={selectedDate}
                onDateChange={setSelectedDate}
              />
              <TransactionForm
                categories={categories || []}
                onSubmit={handleAddTransaction}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Stats Cards */}
        <StatsCards
          totalBalance={totalBalance?.balance ?? 0}
          monthlyIncome={monthlySummary?.total_income ?? 0}
          monthlyExpenses={monthlySummary?.total_expenses ?? 0}
          monthlyNet={monthlySummary?.net ?? 0}
        />

        {/* Charts Section */}
        <div className="grid gap-6 lg:grid-cols-2">
          <MonthlyChart data={yearlySummaries || []} />
          <CategoryBreakdown data={categorySummaryData} />
        </div>

        {/* Transaction List */}
        <TransactionList
          transactions={transactions || []}
          onDelete={handleDeleteTransaction}
        />
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-4 mt-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>
            Personal Finance Manager - All data stored locally in SQLite database
          </p>
        </div>
      </footer>
    </div>
  )
}
