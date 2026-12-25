export default {
  filename: "apps/web/instrumentation.ts",
  template: `// Boot Nest with the server, so a wiring mistake is logged before the first request.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { inject } = await import('@/lib/nest');
    // Throwing here would fail every page. inject() retries on the next request.
    await inject('app').catch(console.error);
  }
}`,
};
