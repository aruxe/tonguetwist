import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useAccount } from '@/components/AccountProvider';
import { getNextVoteTwister, voteTwister } from '@/lib/account.functions';

export function VoteTwisterCard() {
  const { user } = useAccount();
  const queryClient = useQueryClient();
  const getNext = useServerFn(getNextVoteTwister);
  const vote = useServerFn(voteTwister);
  const next = useQuery({ queryKey: ['vote-twister', user?.id], queryFn: () => getNext(), enabled: !!user });
  const mutation = useMutation({
    mutationFn: (v: { submissionId: string; isGood: boolean }) => vote({ data: v }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vote-twister'] }),
    onError: () => toast.error('Could not save your vote. Please try again.'),
  });
  const item = next.data;
  return (
    <section className="game-panel bg-card p-6 sm:p-8 text-center">
      <h2 className="font-display text-2xl font-bold text-game-ink">Vote on tongue twisters</h2>
      {!user ? (
        <p className="mt-4 text-sm text-muted-foreground"><Link to="/auth" className="underline">Sign in</Link> to vote.</p>
      ) : item ? (
        <>
          <p className="mt-4 text-lg">Is <span className="font-semibold">“{item.text}”</span> a good tongue twister?</p>
          <div className="mt-4 flex justify-center gap-3">
            <Button variant="game" disabled={mutation.isPending} onClick={() => mutation.mutate({ submissionId: item.id, isGood: true })}>Yes</Button>
            <Button variant="outline" disabled={mutation.isPending} onClick={() => mutation.mutate({ submissionId: item.id, isGood: false })}>No</Button>
          </div>
        </>
      ) : next.isLoading ? null : (
        <p className="mt-4 text-sm text-muted-foreground">No tongue twisters to vote on right now.</p>
      )}
    </section>
  );
}
