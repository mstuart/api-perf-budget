<div align="center">
  <img
    src="docs/assets/logo.svg"
    alt="api-perf-budget — Define and enforce per-route latency budgets for Node.js APIs in CI"
    width="720"
  >
</div>

<p align="center">
  <strong
    >Define and enforce per-route latency budgets for Node.js APIs in CI</strong
  >
</p>

<p align="center">
  <a
    href="https://github.com/mstuart/api-perf-budget/actions/workflows/main.yml"
    ><img
      src="https://github.com/mstuart/api-perf-budget/actions/workflows/main.yml/badge.svg"
      alt="CI"
    ></a
  >
  <a href="LICENSE"
    ><img
      src="https://img.shields.io/badge/license-MIT-blue.svg"
      alt="License: MIT"
    ></a
  >
  <a href="https://www.npmjs.com/package/api-perf-budget"
    ><img
      src="https://img.shields.io/npm/v/api-perf-budget?label=npm"
      alt="npm"
    ></a
  >
  <a href="https://deepwiki.com/mstuart/api-perf-budget"
    ><img src="https://deepwiki.com/badge.svg" alt="Ask DeepWiki"></a
  >
  <a href="https://socket.dev/npm/package/api-perf-budget"
    ><img
      src="https://socket.dev/api/badge/npm/package/api-perf-budget"
      alt="Socket"
    ></a
  >
  <img
    src="https://img.shields.io/badge/node-%E2%89%A520-339933.svg"
    alt="Node 20+"
  >
</p>

---

## Install

```sh
npm install api-perf-budget
```

## Usage

```js
import {
  defineBudget,
  measureRoute,
  checkBudget,
  formatResults,
} from "api-perf-budget";

// Define budgets
const budgets = defineBudget({
  "/api/users": { p95: 200, p99: 500 },
  "/api/checkout": { p95: 100 },
});

// Measure a route
const measurements = await measureRoute("http://localhost:3000/api/users", {
  requests: 100,
  concurrency: 10,
});

// Check against budget
const result = checkBudget(measurements, budgets["/api/users"]);
console.log(result.passed);
// => true
```

## API

### `defineBudget(budgets)`

Define latency budgets for API routes.

#### budgets

Type: `Record<string, {p50?, p75?, p90?, p95?, p99?}>`

An object mapping route paths to their latency budgets in milliseconds. TypeScript retains the known route keys in the returned copy; use a `Record<string, Budget>` input for dynamically named routes.

### `measureRoute(url, options?)`

Returns: `Promise<Measurements>`

Send HTTP requests and measure latency through completion of each response body. Bodies are drained without retaining their contents; a body-stream error rejects the measurement.

#### url

Type: `string`

The URL to measure.

#### options

##### requests

Type: `number`\
Default: `100`

Number of requests to send. Must be a positive integer.

##### concurrency

Type: `number`\
Default: `10`

Number of concurrent requests per batch. Must be a positive integer.

##### method

Type: `string`\
Default: `'GET'`

HTTP method.

##### headers

Type: `Record<string, string>`

HTTP headers to include.

##### body

Type: `string`

Request body for POST/PUT/PATCH requests.

#### Return value

Type: `{p50, p75, p90, p95, p99, min, max, mean, median, count}`

### `checkBudget(measurements, budget)`

Returns: `{passed: boolean, violations: [{metric, actual, limit}]}`

Check measurements against a budget.

### `formatResults(routeResults)`

Returns: `string`

Format results as a human-readable report with pass/fail per route. Readonly
or frozen violation arrays are accepted without modification.

### `percentile(sortedValues, p)`

Returns: `number`

Calculate a percentile from a sorted array.

## Related

- [autocannon](https://github.com/mcollina/autocannon) — HTTP benchmarking tool

## License

MIT
