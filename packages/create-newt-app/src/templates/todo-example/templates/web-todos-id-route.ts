export default {
  filename: "apps/web/app/api/todos/[id]/route.ts",
  template: `import { NextResponse } from 'next/server';
import { HttpException } from '@nestjs/common';
import { headers } from 'next/headers';
import { inject } from '@/lib/nest';
import { auth } from '@<%= projectName %>/auth';

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const { id } = await params;
  const todos = await inject('todos');
  try {
    await todos.remove(session.user.id, id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error instanceof HttpException) {
      return NextResponse.json(error.getResponse(), { status: error.getStatus() });
    }
    throw error;
  }
}`,
};
