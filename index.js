export function percentile(sortedValues, p) {
  if (!Number.isFinite(p) || p < 0 || p > 100) {
    throw new RangeError("p must be a finite number between 0 and 100");
  }

  if (sortedValues.length === 0) {
    return 0;
  }

  const index = (p / 100) * (sortedValues.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);

  if (lower === upper) {
    return sortedValues[lower];
  }

  const weight = index - lower;
  return sortedValues[lower] * (1 - weight) + sortedValues[upper] * weight;
}

export function defineBudget(budgets) {
  return { ...budgets };
}

async function measureBatches(url, method, headers, body, count, concurrency) {
  const results = [];

  while (results.length < count) {
    const batchSize = Math.min(concurrency, count - results.length);
    const batch = Array.from({ length: batchSize }, () =>
      measureSingleRequest(url, method, headers, body)
    );
    // Batches must remain sequential to enforce the requested concurrency cap.
    // biome-ignore lint/performance/noAwaitInLoops: intentional bounded batching
    const batchResults = await Promise.all(batch);
    for (const result of batchResults) {
      results.push(result);
    }
  }

  return results;
}

const maximumArrayLength = 2 ** 32 - 1;

export async function measureRoute(url, options = {}) {
  const {
    requests: requestCount = 100,
    concurrency = 10,
    method = "GET",
    headers,
    body,
  } = options;

  if (!Number.isInteger(concurrency) || concurrency <= 0) {
    throw new TypeError("concurrency must be a positive integer");
  }

  if (!Number.isInteger(requestCount) || requestCount <= 0) {
    throw new TypeError("requests must be a positive integer");
  }
  if (requestCount > maximumArrayLength) {
    throw new RangeError(`requests must be at most ${maximumArrayLength}`);
  }
  if (!Number.isSafeInteger(concurrency)) {
    throw new RangeError("concurrency must be a safe integer");
  }

  const latencies = await measureBatches(
    url,
    method,
    headers,
    body,
    requestCount,
    concurrency
  );

  const sorted = latencies.toSorted((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);

  return {
    count: sorted.length,
    max: sorted.at(-1),
    mean: sum / sorted.length,
    median: percentile(sorted, 50),
    min: sorted[0],
    p50: percentile(sorted, 50),
    p75: percentile(sorted, 75),
    p90: percentile(sorted, 90),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99),
  };
}

async function measureSingleRequest(url, method, headers, body) {
  const start = performance.now();

  const normalizedMethod = method.toUpperCase();
  const response = await fetch(url, {
    body:
      normalizedMethod === "GET" || normalizedMethod === "HEAD"
        ? undefined
        : body,
    headers,
    method,
  });
  await response.body?.pipeTo(new WritableStream());

  return performance.now() - start;
}

export function checkBudget(measurements, budget) {
  const violations = [];

  for (const [metric, limit] of Object.entries(budget)) {
    if (typeof limit !== "number" || Number.isNaN(limit) || limit < 0) {
      throw new TypeError(`Budget limit for "${metric}" must be a number`);
    }

    const actual = measurements[metric];

    if (!Number.isFinite(actual) || actual < 0) {
      throw new TypeError(
        `Measurement for "${metric}" must be a non-negative finite number`
      );
    }

    if (actual > limit) {
      violations.push({
        actual,
        limit,
        metric,
      });
    }
  }

  return {
    passed: violations.length === 0,
    violations,
  };
}

export function formatResults(routeResults) {
  const lines = ["API Performance Budget Report", "=".repeat(70), ""];

  for (const [route, { measurements, result }] of Object.entries(
    routeResults
  )) {
    const status = result.passed ? "PASS" : "FAIL";
    lines.push(
      `[${status}] ${route}`,
      `  p50=${measurements.p50.toFixed(1)}ms  p75=${measurements.p75.toFixed(1)}ms  p90=${measurements.p90.toFixed(1)}ms  p95=${measurements.p95.toFixed(1)}ms  p99=${measurements.p99.toFixed(1)}ms`
    );

    if (result.violations.length > 0) {
      for (const violation of result.violations) {
        lines.push(
          `  VIOLATION: ${violation.metric} = ${violation.actual.toFixed(1)}ms (limit: ${violation.limit}ms)`
        );
      }
    }

    lines.push("");
  }

  return lines.join("\n");
}
