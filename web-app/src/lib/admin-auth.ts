import { cookies } from 'next/headers';
import { isValidAdminToken } from './admin-session';

export const ADMIN_SESSION_COOKIE = 'campusmi_admin_session';

export async function isAdminAuthenticated() {
  const cookieStore = await cookies();
  return isValidAdminToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
}
