import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE } from '@/lib/admin-auth';
import { isValidAdminToken } from '@/lib/admin-session';

const ADMIN_PATHS = ['/dashboard', '/analytics', '/optimization', '/predictions'];

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isAdminPage = ADMIN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  const validSession = await isValidAdminToken(request.cookies.get(ADMIN_SESSION_COOKIE)?.value);
  if (isAdminPage && !validSession) return NextResponse.redirect(new URL('/admin', request.url));
  if (pathname === '/admin' && validSession) return NextResponse.redirect(new URL('/dashboard', request.url));
  return NextResponse.next();
}

export const config = { matcher: ['/admin', '/dashboard/:path*', '/analytics/:path*', '/optimization/:path*', '/predictions/:path*'] };
