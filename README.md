# Personal Finance Manager

A modern, responsive personal finance tracking application built with Next.js, TypeScript, and Shadcn UI. This application helps you track your income and expenses, visualize your spending habits, and maintain a healthy financial life.

## Features

- **Transaction Management**: Easily add income and expense transactions with details like amount, date, category, and notes.
- **Financial Dashboard**: View your total balance, total income, and total expenses at a glance.
- **Visual Reports**: Interactive pie charts to visualize expense breakdowns by category using Recharts.
- **Category Management**: Organize transactions with customizable categories (Income/Expense) and color coding.
- **Local Database**: Uses a local SQLite database (via `sql.js`) persisted to the filesystem, ensuring your data stays with you.
- **Responsive Design**: Fully responsive interface with a collapsible sidebar, optimized for both desktop and mobile.
- **Modern UI**: Built with Shadcn UI components for a clean and accessible user experience.

## Tech Stack

- **Framework**: Next.js
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Shadcn UI
- **Charts**: Recharts
- **Database**: SQL.js (SQLite)
- **Icons**: Lucide React

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/yourusername/personal-finance-manager.git
   cd personal-finance-manager
   ```

2. **Install dependencies**

   ```bash
   npm install
   # or
   yarn install
   ```

3. **Run the development server**

   ```bash
   npm run dev
   # or
   yarn dev
   ```

4. **Open your browser**

   Navigate to http://localhost:3000 to see the application.

## Project Structure

- `/components`: Reusable UI components and dashboard widgets.
  - `/ui`: Shadcn UI primitive components (Button, Input, Card, etc.).
  - `/dashboard`: Feature-specific components like `TransactionForm` and `CategoryBreakdown`.
- `/lib`: Utility functions and database configuration (`db.ts`).
- `/hooks`: Custom React hooks (e.g., `use-toast`).
- `/data`: Location where the SQLite database file (`finance.db`) is stored.

## License

This project is licensed under the MIT License.