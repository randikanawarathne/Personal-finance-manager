import initSqlJs, { Database as SqlJsDatabase } from "sql.js"
import path from "path"
import fs from "fs"

// Store database in a 'data' folder at the project root
const DATA_DIR = path.join(process.cwd(), "data")
const DB_PATH = path.join(DATA_DIR, "finance.db")

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
}

let db: SqlJsDatabase | null = null

async function getDb(): Promise<SqlJsDatabase> {
  if (db) return db

  // Read WASM file from public folder for server-side usage
  const wasmPath = path.join(process.cwd(), "public", "sql-wasm.wasm")
  const wasmBinary = fs.readFileSync(wasmPath)
  
  const SQL = await initSqlJs({
    wasmBinary: wasmBinary,
  })

  // Load existing database or create new one
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH)
    db = new SQL.Database(buffer)
  } else {
    db = new SQL.Database()
  }

  // Initialize schema
  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      color TEXT NOT NULL DEFAULT '#6366f1',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      category_id INTEGER,
      date DATE NOT NULL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
    CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
  `)

  // Insert default categories if none exist
  const result = db.exec("SELECT COUNT(*) as count FROM categories")
  const count = result[0]?.values[0]?.[0] as number || 0

  if (count === 0) {
    // Income categories
    db.run("INSERT INTO categories (name, type, color) VALUES (?, ?, ?)", ["Salary", "income", "#10b981"])
    db.run("INSERT INTO categories (name, type, color) VALUES (?, ?, ?)", ["Freelance", "income", "#06b6d4"])
    db.run("INSERT INTO categories (name, type, color) VALUES (?, ?, ?)", ["Investments", "income", "#8b5cf6"])
    db.run("INSERT INTO categories (name, type, color) VALUES (?, ?, ?)", ["Other Income", "income", "#14b8a6"])

    // Expense categories
    db.run("INSERT INTO categories (name, type, color) VALUES (?, ?, ?)", ["Housing", "expense", "#ef4444"])
    db.run("INSERT INTO categories (name, type, color) VALUES (?, ?, ?)", ["Food & Dining", "expense", "#f97316"])
    db.run("INSERT INTO categories (name, type, color) VALUES (?, ?, ?)", ["Transportation", "expense", "#eab308"])
    db.run("INSERT INTO categories (name, type, color) VALUES (?, ?, ?)", ["Utilities", "expense", "#ec4899"])
    db.run("INSERT INTO categories (name, type, color) VALUES (?, ?, ?)", ["Healthcare", "expense", "#f43f5e"])
    db.run("INSERT INTO categories (name, type, color) VALUES (?, ?, ?)", ["Entertainment", "expense", "#a855f7"])
    db.run("INSERT INTO categories (name, type, color) VALUES (?, ?, ?)", ["Shopping", "expense", "#6366f1"])
    db.run("INSERT INTO categories (name, type, color) VALUES (?, ?, ?)", ["Other Expenses", "expense", "#64748b"])

    saveDb()
  }

  return db
}

function saveDb() {
  if (db) {
    const data = db.export()
    const buffer = Buffer.from(data)
    fs.writeFileSync(DB_PATH, buffer)
  }
}

// Helper to convert sql.js results to objects
function toObjects<T>(result: ReturnType<SqlJsDatabase["exec"]>): T[] {
  if (!result.length) return []
  const columns = result[0].columns
  return result[0].values.map((row: (string | number | null)[]) => {
    const obj: Record<string, unknown> = {}
    columns.forEach((col: string, i: number) => {
      obj[col] = row[i]
    })
    return obj as T
  })
}

function toObject<T>(result: ReturnType<SqlJsDatabase["exec"]>): T | null {
  const arr = toObjects<T>(result)
  return arr[0] || null
}

export interface Category {
  id: number
  name: string
  type: "income" | "expense"
  color: string
  created_at: string
}

export interface Transaction {
  id: number
  description: string
  amount: number
  type: "income" | "expense"
  category_id: number | null
  date: string
  notes: string | null
  created_at: string
  category_name?: string
  category_color?: string
}

export interface MonthlySummary {
  month: string
  total_income: number
  total_expenses: number
  net: number
}

export interface CategorySummary {
  category_id: number
  category_name: string
  category_color: string
  total: number
  type: string
}

// Category operations
export async function getCategories(): Promise<Category[]> {
  const database = await getDb()
  return toObjects<Category>(database.exec("SELECT * FROM categories ORDER BY type, name"))
}

export async function getCategoriesByType(type: "income" | "expense"): Promise<Category[]> {
  const database = await getDb()
  return toObjects<Category>(database.exec("SELECT * FROM categories WHERE type = ? ORDER BY name", [type]))
}

export async function createCategory(name: string, type: "income" | "expense", color: string): Promise<Category> {
  const database = await getDb()
  database.run("INSERT INTO categories (name, type, color) VALUES (?, ?, ?)", [name, type, color])
  const id = database.exec("SELECT last_insert_rowid() as id")[0].values[0][0]
  saveDb()
  return toObject<Category>(database.exec("SELECT * FROM categories WHERE id = ?", [id]))!
}

export async function deleteCategory(id: number): Promise<void> {
  const database = await getDb()
  database.run("UPDATE transactions SET category_id = NULL WHERE category_id = ?", [id])
  database.run("DELETE FROM categories WHERE id = ?", [id])
  saveDb()
}

// Transaction operations
export async function getTransactions(limit = 50, offset = 0): Promise<Transaction[]> {
  const database = await getDb()
  return toObjects<Transaction>(
    database.exec(
      `SELECT t.*, c.name as category_name, c.color as category_color
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      ORDER BY t.date DESC, t.created_at DESC
      LIMIT ? OFFSET ?`,
      [limit, offset]
    )
  )
}

export async function getTransactionsByMonth(year: number, month: number): Promise<Transaction[]> {
  const database = await getDb()
  const startDate = `${year}-${String(month).padStart(2, "0")}-01`
  const endDate = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, "0")}-01`

  return toObjects<Transaction>(
    database.exec(
      `SELECT t.*, c.name as category_name, c.color as category_color
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.date >= ? AND t.date < ?
      ORDER BY t.date DESC, t.created_at DESC`,
      [startDate, endDate]
    )
  )
}

export async function createTransaction(
  description: string,
  amount: number,
  type: "income" | "expense",
  categoryId: number | null,
  date: string,
  notes?: string
): Promise<Transaction> {
  const database = await getDb()
  database.run(
    `INSERT INTO transactions (description, amount, type, category_id, date, notes)
    VALUES (?, ?, ?, ?, ?, ?)`,
    [description, amount, type, categoryId, date, notes || null]
  )
  const id = database.exec("SELECT last_insert_rowid() as id")[0].values[0][0]
  saveDb()

  return toObject<Transaction>(
    database.exec(
      `SELECT t.*, c.name as category_name, c.color as category_color
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.id = ?`,
      [id]
    )
  )!
}

export async function updateTransaction(
  id: number,
  description: string,
  amount: number,
  type: "income" | "expense",
  categoryId: number | null,
  date: string,
  notes?: string
): Promise<Transaction> {
  const database = await getDb()
  database.run(
    `UPDATE transactions 
    SET description = ?, amount = ?, type = ?, category_id = ?, date = ?, notes = ?
    WHERE id = ?`,
    [description, amount, type, categoryId, date, notes || null, id]
  )
  saveDb()

  return toObject<Transaction>(
    database.exec(
      `SELECT t.*, c.name as category_name, c.color as category_color
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.id = ?`,
      [id]
    )
  )!
}

export async function deleteTransaction(id: number): Promise<void> {
  const database = await getDb()
  database.run("DELETE FROM transactions WHERE id = ?", [id])
  saveDb()
}

// Summary operations
export async function getMonthlySummary(year: number, month: number): Promise<MonthlySummary> {
  const database = await getDb()
  const startDate = `${year}-${String(month).padStart(2, "0")}-01`
  const endDate = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, "0")}-01`

  const incomeResult = database.exec(
    `SELECT COALESCE(SUM(amount), 0) as total
    FROM transactions
    WHERE type = 'income' AND date >= ? AND date < ?`,
    [startDate, endDate]
  )
  const income = (incomeResult[0]?.values[0]?.[0] as number) || 0

  const expenseResult = database.exec(
    `SELECT COALESCE(SUM(amount), 0) as total
    FROM transactions
    WHERE type = 'expense' AND date >= ? AND date < ?`,
    [startDate, endDate]
  )
  const expenses = (expenseResult[0]?.values[0]?.[0] as number) || 0

  return {
    month: `${year}-${String(month).padStart(2, "0")}`,
    total_income: income,
    total_expenses: expenses,
    net: income - expenses,
  }
}

export async function getYearlySummaries(year: number): Promise<MonthlySummary[]> {
  const summaries: MonthlySummary[] = []
  for (let month = 1; month <= 12; month++) {
    summaries.push(await getMonthlySummary(year, month))
  }
  return summaries
}

export async function getCategorySummary(year: number, month: number): Promise<CategorySummary[]> {
  const database = await getDb()
  const startDate = `${year}-${String(month).padStart(2, "0")}-01`
  const endDate = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, "0")}-01`

  return toObjects<CategorySummary>(
    database.exec(
      `SELECT 
        c.id as category_id,
        c.name as category_name,
        c.color as category_color,
        c.type,
        COALESCE(SUM(t.amount), 0) as total
      FROM categories c
      LEFT JOIN transactions t ON c.id = t.category_id 
        AND t.date >= ? AND t.date < ?
      GROUP BY c.id
      HAVING total > 0
      ORDER BY total DESC`,
      [startDate, endDate]
    )
  )
}

export async function getTotalBalance(): Promise<{ balance: number; total_income: number; total_expenses: number }> {
  const database = await getDb()

  const incomeResult = database.exec(`SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'income'`)
  const income = (incomeResult[0]?.values[0]?.[0] as number) || 0

  const expenseResult = database.exec(
    `SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type = 'expense'`
  )
  const expenses = (expenseResult[0]?.values[0]?.[0] as number) || 0

  return {
    balance: income - expenses,
    total_income: income,
    total_expenses: expenses,
  }
}

export { getDb }
