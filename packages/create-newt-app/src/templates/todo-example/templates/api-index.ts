export default {
  filename: "apps/api/src/index.ts",
  template: `import { AppService } from './app.service';
import { TodosService } from './todos/todos.service';

export { AppModule } from './app.module';
export type { Todo } from '@<%= projectName %>/db';

// The services Next.js can resolve with inject().
export const services = {
  app: AppService,
  todos: TodosService,
};`,
};
