import type { Column, Person } from '@/types'
import { supabase } from './client'

export type BoardData = { cols: Column[]; people: Person[] }

const cacheKey = (userId: string) => `fieldwork:board:${userId}`

/** Loads the signed-in user's board, or null when they have not saved one yet. */
export async function loadBoard(userId: string): Promise<BoardData | null> {
  const { data, error } = await supabase
    .from('boards')
    .select('data')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  const board = data?.data as Partial<BoardData> | null | undefined
  if (!board || !Array.isArray(board.cols) || board.cols.length === 0) return null

  return {
    cols: board.cols,
    people: Array.isArray(board.people) && board.people.length > 0 ? board.people : [],
  }
}

/** Upserts the whole board document for a user. */
export async function saveBoard(userId: string, board: BoardData): Promise<void> {
  const { error } = await supabase.from('boards').upsert(
    { user_id: userId, data: board, updated_at: new Date().toISOString() },
    { onConflict: 'user_id' },
  )

  if (error) throw error
}

/**
 * Local safety net used while the database migration is pending or the network
 * is unavailable. The remote row always wins once it can be read.
 */
export function readCachedBoard(userId: string): BoardData | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(cacheKey(userId))
    if (!raw) return null
    const board = JSON.parse(raw) as Partial<BoardData>
    if (!Array.isArray(board.cols) || board.cols.length === 0) return null
    return { cols: board.cols, people: Array.isArray(board.people) ? board.people : [] }
  } catch {
    return null
  }
}

export function writeCachedBoard(userId: string, board: BoardData): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(cacheKey(userId), JSON.stringify(board))
  } catch {
    // Ignore quota or private-mode failures; Supabase remains the source of truth.
  }
}

