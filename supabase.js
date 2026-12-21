
import { createClient } from
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://wjhdzaaozwakkaphpyxp.supabase.co/rest/v1/';

const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_S9mrqZwvoQrsBdQ4KBp9Uw_vqD_dJW7';

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
