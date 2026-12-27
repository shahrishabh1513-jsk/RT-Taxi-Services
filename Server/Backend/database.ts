import { DatabaseSync } from "node:sqlite";

export function adapter(sql: DatabaseSync) {
  return {
    prepare(statement: string) {
      const query = sql.prepare(statement);
      return {
        bind(...params: any[]) {
          return {
            async run() {
              return { meta: query.run(...params) };
            },
            async first() {
              return query.get(...params) ?? null;
            },
            async all() {
              return { results: query.all(...params) };
            },
          };
        },
      };
    },
  } as unknown as Database;
}

export type Database = {
  prepare: (sql: string) => {
    bind: (...args: unknown[]) => {
      run: () => Promise<{ meta: { changes: number } }>;
      first: <T = any>() => Promise<T | null>;
      all: <T = any>() => Promise<{ results: T[] }>;
    };
  };
};
