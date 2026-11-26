
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const CATEGORIES = [
  'AI Engineering',
  'Coding',
  'Video Editing',
  'Photo Editing',
  'Fitness',
  'Language Learning',
  'Content Creation',
  'Course Learning',
  'Project Work',
  'Startup Work',
  'Reading',
  'Other',
]
