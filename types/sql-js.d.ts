declare module "sql.js" {
  export interface SqlJsConfig {
    wasmBinary?: Buffer
    locateFile?: (file: string) => string
  }

  export interface QueryExecResult {
    columns: string[]
    values: (string | number | null)[][]
  }

  export class Database {
    constructor(data?: Uint8Array)
    run(sql: string, params?: (string | number | null)[]): void
    exec(sql: string, params?: (string | number | null)[]): QueryExecResult[]
    export(): Uint8Array
    close(): void
  }

  export default function initSqlJs(config?: SqlJsConfig): Promise<{
    Database: typeof Database
  }>
}
