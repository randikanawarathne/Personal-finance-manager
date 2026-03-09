import { NextRequest, NextResponse } from "next/server"
import { 
  getMonthlySummary, 
  getYearlySummaries, 
  getCategorySummary,
  getTotalBalance 
} from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const year = parseInt(searchParams.get("year") || new Date().getFullYear().toString())
    const month = searchParams.get("month")
    const type = searchParams.get("type")

    if (type === "total") {
      const balance = await getTotalBalance()
      return NextResponse.json(balance)
    }

    if (type === "yearly") {
      const summaries = await getYearlySummaries(year)
      return NextResponse.json(summaries)
    }

    if (type === "category" && month) {
      const categorySummary = await getCategorySummary(year, parseInt(month))
      return NextResponse.json(categorySummary)
    }

    if (month) {
      const summary = await getMonthlySummary(year, parseInt(month))
      return NextResponse.json(summary)
    }

    // Default: return current month summary
    const currentMonth = new Date().getMonth() + 1
    const summary = await getMonthlySummary(year, currentMonth)
    return NextResponse.json(summary)
  } catch (error) {
    console.error("Error fetching summary:", error)
    return NextResponse.json(
      { error: "Failed to fetch summary" },
      { status: 500 }
    )
  }
}
