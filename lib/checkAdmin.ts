import { supabase } from './supabase'
import { invariant } from './invariant'
import { APIError } from './api-error'
import { handleSupabaseError } from './supabase-error'

export async function checkIsAdmin(userId: string): Promise<boolean> {
  try {
    invariant(userId !== null && userId !== undefined, 'User ID is required')

    const { data: userData, error } = await supabase
      .from('users')
      .select('role')
      .eq('id', userId)
      .single()

    if (error) {
      handleSupabaseError(error)
    }

    invariant(userData !== null, 'User not found in database')

    return userData.role === 'admin'
  } catch (error) {
    return false
  }
}

