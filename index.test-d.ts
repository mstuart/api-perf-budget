import { expectError, expectType } from "tsd";
import type {
  Budget,
  BudgetCheckResult,
  Measurements,
  Violation,
} from "./index.js";
import {
  checkBudget,
  defineBudget,
  formatResults,
  measureRoute,
  percentile,
} from "./index.js";

// DefineBudget
const budgets = defineBudget({ "/api/users": { p95: 200, p99: 500 } });
expectType<Record<"/api/users", Budget>>(budgets);
expectType<Budget>(budgets["/api/users"]);
declare const knownRoute: keyof typeof budgets;
expectType<"/api/users">(knownRoute);
declare const dynamicBudgets: Record<string, Budget>;
expectType<Record<string, Budget>>(defineBudget(dynamicBudgets));

// MeasureRoute
const measurements = await measureRoute("http://localhost:3000");
expectType<Measurements>(measurements);
expectType<number>(measurements.p50);
expectType<number>(measurements.p75);
expectType<number>(measurements.p90);
expectType<number>(measurements.p95);
expectType<number>(measurements.p99);
expectType<number>(measurements.min);
expectType<number>(measurements.max);
expectType<number>(measurements.mean);
expectType<number>(measurements.median);
expectType<number>(measurements.count);

// MeasureRoute with options
expectType<Promise<Measurements>>(
  measureRoute("http://localhost:3000", {
    body: "{}",
    concurrency: 5,
    headers: { "content-type": "application/json" },
    method: "POST",
    requests: 50,
  })
);

// CheckBudget
const result = checkBudget(measurements, { p95: 200 });
expectType<BudgetCheckResult>(result);
expectType<boolean>(result.passed);
expectType<Violation[]>(result.violations);

// FormatResults
expectType<string>(
  formatResults({
    "/api/users": { budget: { p95: 200 }, measurements, result },
  })
);
const frozenViolations: readonly Violation[] = Object.freeze([
  { actual: 250, limit: 200, metric: "p95" },
]);
expectType<string>(
  formatResults({
    "/api/users": {
      budget: { p95: 200 },
      measurements,
      result: { passed: false, violations: frozenViolations },
    },
  })
);

// Percentile
expectType<number>(percentile([1, 2, 3], 50));
const sortedValues = [1, 2, 3] as const;
expectType<number>(percentile(sortedValues, 50));

// Requires arguments
expectError(measureRoute());
expectError(percentile());
