import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';

export const getMyAccount = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: profile, error } = await context.supabase.from('profiles').select('display_name, created_at').eq('id', context.userId).single();
  if (error) throw new Error(error.message);
  const { data: averages, error: averageError } = await context.supabase.rpc('my_race_averages');
  if (averageError) throw new Error(averageError.message);
  return { profile, averages: averages?.[0] ?? null };
});
export const getMyHistory = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth])
.inputValidator((input: { page: number }) => z.object({ page: z.number().int().min(0).max(100000) }).parse(input))
.handler(async ({ data, context }) => {
  const { data: rows, count, error } = await context.supabase.from('race_results').select('*', { count: 'exact' }).eq('user_id', context.userId).order('finished_at', { ascending: false }).order('id').range(data.page * 20, data.page * 20 + 19);
  if (error) throw new Error(error.message);
  return { rows: rows ?? [], count: count ?? 0 };
});
export const saveDisplayName = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
.inputValidator((input: { displayName: string }) => z.object({ displayName: z.string().trim().min(1).max(40) }).parse(input))
.handler(async ({ data, context }) => {
  const { error } = await context.supabase.from('profiles').update({ display_name: data.displayName }).eq('id', context.userId);
  if (error) throw new Error(error.message);
});
export const saveRaceResult = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
.inputValidator((input: unknown) => z.object({ race_key: z.string().min(1).max(160), twister_text: z.string().min(1).max(10000), word_count: z.number().int().min(1).max(2000), elapsed_ms: z.number().int().min(1).max(86400000), wpm: z.number().int().min(0).max(10000), accuracy: z.number().min(0).max(100), placement: z.number().int().min(1).max(5), player_count: z.number().int().min(2).max(5) }).refine(v => v.placement <= v.player_count).parse(input))
.handler(async ({ data, context }) => {
  const { error } = await context.supabase.from('race_results').upsert({ ...data, user_id: context.userId }, { onConflict: 'user_id,race_key', ignoreDuplicates: true });
  if (error) throw new Error(error.message);
});
export const deleteMyAccount = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
.inputValidator((input: { confirmation: string }) => z.object({ confirmation: z.literal('DELETE') }).parse(input))
.handler(async ({ context }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { error } = await supabaseAdmin.auth.admin.deleteUser(context.userId);
  if (error) throw new Error(error.message);
});
export const submitTwister = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
.inputValidator((input: { text: string }) => z.object({ text: z.string().trim().min(10).max(500) }).parse(input))
.handler(async ({ data, context }) => {
  const { error } = await context.supabase.from('twister_submissions').insert({ text: data.text, user_id: context.userId });
  if (error) throw new Error(error.message);
});
export const getNextVoteTwister = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: votes, error: voteError } = await context.supabase.from('twister_votes').select('submission_id').eq('user_id', context.userId);
  if (voteError) throw new Error(voteError.message);
  let query = context.supabase.from('twister_submissions').select('id, text').eq('status', 'voting').neq('user_id', context.userId).order('created_at').limit(1);
  const ids = (votes ?? []).map(v => v.submission_id);
  if (ids.length) query = query.not('id', 'in', `(${ids.join(',')})`);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data?.[0] ?? null;
});
export const voteTwister = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
.inputValidator((input: { submissionId: string; isGood: boolean }) => z.object({ submissionId: z.string().uuid(), isGood: z.boolean() }).parse(input))
.handler(async ({ data, context }) => {
  const { error } = await context.supabase.from('twister_votes').insert({ submission_id: data.submissionId, is_good: data.isGood, user_id: context.userId });
  if (error && error.code !== '23505') throw new Error(error.message);
});
