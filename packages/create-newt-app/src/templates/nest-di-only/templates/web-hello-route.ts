export default {
  filename: "apps/web/app/api/hello/route.ts",
  template: `import { NextResponse } from 'next/server';
import { inject } from '@/lib/nest';

export async function GET() {
  const appService = await inject('app');
  return NextResponse.json({ message: appService.getHello() });
}`,
};
