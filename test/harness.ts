// Minimal test harness: no Jest/Vitest because the installed Node (v14) predates them.

type TestFn = () => void | Promise<void>;

const tests: { name: string; fn: TestFn }[] = [];

export function test(name: string, fn: TestFn): void {
  tests.push({ name, fn });
}

export async function run(): Promise<void> {
  let pass = 0;
  let fail = 0;
  // TEST_SHARD=1/2 runs every second test, so two processes can share the suite.
  const [shard, of] = (process.env.TEST_SHARD ?? '1/1').split('/').map(Number);
  // TEST_ONLY=map: runs only the tests whose name holds it.
  const only = process.env.TEST_ONLY ?? '';
  for (const t of tests.filter((x, i) => i % of === shard - 1 && x.name.includes(only))) {
    try {
      await t.fn();
      pass++;
      console.log(`  ok - ${t.name}`);
    } catch (err) {
      fail++;
      console.error(`  FAIL - ${t.name}`);
      console.error(err instanceof Error ? err.stack ?? err.message : err);
    }
  }
  console.log(`\n${pass} passed, ${fail} failed`);
  if (fail > 0) process.exitCode = 1;
}
