import { NextRequest, NextResponse } from "next/server"
import { 
  getTransactions, 
  getTransactionsByMonth, 
  createTransaction 
} from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const year = searchParams.get("year")
    const month = searchParams.get("month")
    const limit = parseInt(searchParams.get("limit") || "50")
    const offset = parseInt(searchParams.get("offset") || "0")

    let transactions
    if (year && month) {
      transactions = await getTransactionsByMonth(parseInt(year), parseInt(month))
    } else {
      transactions = await getTransactions(limit, offset)
    }

    return NextResponse.json(transactions)
  } catch (error) {
    console.error("Error fetching transactions:", error)
    return NextResponse.json(
      { error: "Failed to fetch transactions" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { description, amount, type, categoryId, date, notes } = body

    if (!description || !amount || !type || !date) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    const transaction = await createTransaction(
      description,
      parseFloat(amount),
      type,
      categoryId || null,
      date,
      notes
    )

    return NextResponse.json(transaction, { status: 201 })
  } catch (error) {
    console.error("Error creating transaction:", error)
    return NextResponse.json(
      { error: "Failed to create transaction" },
      { status: 500 }
    )
  }
}
