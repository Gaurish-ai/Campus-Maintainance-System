import { NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE } from '@/lib/admin-auth';

export async function POST() {
  const response = NextResponse.json({ success: true });
  const cookieOptions = { secure: process.env.NODE_ENV === 'production', sameSite: 'strict' as const, path: '/', maxAge: 0 };
  response.cookies.set(ADMIN_SESSION_COOKIE, '', { ...cookieOptions, httpOnly: true });
  response.cookies.set('campusmi_admin_session_hint', '', cookieOptions);
  return response;
}
