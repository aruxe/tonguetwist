import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { getNextVoteTwister, voteTwister } from '@/lib/voting.functions';

function getVoterKey() {
  let key = localStorage.getItem('speakracer-voter');
  if (!key) { key = crypto.randomUUID(); localStorage.setItem('speakracer-voter', key); }
  return key;
}

export function VoteTwisterCard() {
  const [voterKey, setVoterKey] = useState<string | null>(null);
  useEffect(() => setVoterKey(getVoterKey()), []);
  const queryClient = useQueryClient();
  const getNext = useServerFn(getNextVoteTwister);
  const vote = useServerFn(voteTwister);
  const next = useQuery({ queryKey: ['vote-twister', voterKey], queryFn: () => getNext({ data: { voterKey: voterKey! } }), enabled: !!voterKey });
  const mutation = useMutation({
    mutationFn: (v: { submissionId: string; isGood: boolean }) => vote({ data: { ...v, voterKey: voterKey! } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vote-twister'] }),
    onError: () => toast.error('Could not save your vote. Please try again.'),
  });
  const item = next.data;
  return (
    <section className="game-panel bg-card p-6 sm:p-8 text-center">
      <h2 className="font-display text-2xl font-bold text-game-ink">Vote on tongue twisters</h2>
      {item ? (
        <>
          <p className="mt-4 text-lg">Is <span className="font-semibold">“{item.text}”</span> a good tongue twister?</p>
          <div className="mt-4 flex justify-center gap-3">
            <Button variant="game" disabled={mutation.isPending} onClick={() => mutation.mutate({ submissionId: item.id, isGood: true })}>Yes</Button>
            <Button variant="outline" disabled={mutation.isPending} onClick={() => mutation.mutate({ submissionId: item.id, isGood: false })}>No</Button>
          </div>
        </>
      ) : !voterKey || next.isLoading ? null : (
        <p className="mt-4 text-sm text-muted-foreground">No tongue twisters to vote on right now.</p>
      )}
    </section>
  );
}
