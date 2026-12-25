import type { Selection } from "../../types";
export default {
  when: (s: Selection) => !s.todoExample,
  filename: "apps/api/src/index.ts",
  template: `import { AppService } from './app.service';

export { AppModule } from './app.module';

// The services Next.js can resolve with inject().
export const services = {
  app: AppService,
};`,
};
