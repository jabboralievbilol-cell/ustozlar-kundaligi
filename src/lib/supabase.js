import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/** .env to‘ldirilmagan bo‘lsa ilova avvalgidek faqat localStorage bilan ishlaydi. */
export const isCloudConfigured = Boolean(url && key);

// PKCE: email havolasidan qaytganda token "#" ichida kelmaydi, shuning uchun HashRouter bilan to‘qnashmaydi.
export const supabase = isCloudConfigured ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null;
