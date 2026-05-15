import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://xmgppnqewtekfbzlaxvp.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable__SfotZQwKo3Iuw9oGIwPug_jUpNtoY4'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
