import { createMetricsCollector } from "../src/metrics.ts";

const collector = createMetricsCollector(process.cwd());

console.log(await collector.sample());
await new Promise((resolve) => setTimeout(resolve, 2100));
console.log(await collector.sample());
