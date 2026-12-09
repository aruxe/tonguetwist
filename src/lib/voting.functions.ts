import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

const voterKey = z.string().regex(/^[a-zA-Z0-9-]{16,64}$/);

export const getNextVoteTwister = createServerFn({ method: 'POST' })
.inputValidator((input: { voterKey: string }) => z.object({ voterKey }).parse(input))
.handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: votes, error: voteError } = await supabaseAdmin.from('twister_ballots').select('submission_id').eq('voter_key', `guest:${data.voterKey}`);
  if (voteError) throw new Error(voteError.message);
  let query = supabaseAdmin.from('twister_submissions').select('id, text').eq('status', 'voting').order('created_at').limit(1);
  const ids = (votes ?? []).map(v => v.submission_id);
  if (ids.length) query = query.not('id', 'in', `(${ids.join(',')})`);
  const { data: rows, error } = await query;
  if (error) throw new Error(error.message);
  return rows?.[0] ?? null;
});

export const voteTwister = createServerFn({ method: 'POST' })
.inputValidator((input: { voterKey: string; submissionId: string; isGood: boolean }) => z.object({ voterKey, submissionId: z.string().uuid(), isGood: z.boolean() }).parse(input))
.handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: sub } = await supabaseAdmin.from('twister_submissions').select('status').eq('id', data.submissionId).maybeSingle();
  if (sub?.status !== 'voting') return;
  const { error } = await supabaseAdmin.from('twister_ballots').insert({ submission_id: data.submissionId, voter_key: `guest:${data.voterKey}`, is_good: data.isGood });
  if (error && error.code !== '23505') throw new Error(error.message);
});
