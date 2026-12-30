import { createAdminSessionToken } from '../src/lib/auth.ts';

const token = await createAdminSessionToken();
console.log('Generated token:', token);
