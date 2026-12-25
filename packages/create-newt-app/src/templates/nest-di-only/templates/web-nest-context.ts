export default {
  filename: "apps/web/lib/nest.ts",
  template: `import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule, services } from '@<%= projectName %>/api';
import type { INestApplicationContext } from '@nestjs/common';

type Services = typeof services;
type Nest = { context: INestApplicationContext; services: Services };

// Next.js can bundle this file separately for pages and route handlers, so a
// module variable would boot one Nest app per bundle. globalThis is shared.
// SAFETY: only this file touches __nest, and it is optional until the first boot.
const store = globalThis as typeof globalThis & { __nest?: Promise<Nest> };

// A hot reload re-runs this file: drop the app built from the old code.
if (process.env.NODE_ENV === 'development') {
  void store.__nest?.then(
    ({ context }) => context.close(),
    () => {},
  );
  store.__nest = undefined;
}

async function boot(): Promise<Nest> {
  const context = await NestFactory.createApplicationContext(AppModule, {
    // Nest exits the process on a boot error by default, taking Next.js with it.
    abortOnError: false,
    logger: ['error', 'warn'],
  });
  return { context, services };
}

function getNest(): Promise<Nest> {
  store.__nest ??= boot().catch((cause: unknown) => {
    store.__nest = undefined;
    throw cause;
  });
  return store.__nest;
}

/** Resolves a service listed in the api package's \`services\` map. */
export async function inject<K extends keyof Services>(
  name: K,
): Promise<InstanceType<Services[K]>> {
  // Nest looks providers up by class, and each bundle has its own copy of the
  // classes, so use the copies the app was booted with.
  const nest = await getNest();
  return nest.context.get<InstanceType<Services[K]>>(nest.services[name]);
}`,
};
