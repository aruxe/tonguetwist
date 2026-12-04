import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAccount } from '@/components/AccountProvider';
import { submitTwister } from '@/lib/account.functions';

export function SubmitTwisterCard() {
  const { user } = useAccount();
  const [text, setText] = useState('');
  const submit = useServerFn(submitTwister);
  const mutation = useMutation({
    mutationFn: (t: string) => submit({ data: { text: t } }),
    onSuccess: () => { setText(''); toast.success('Thanks! Your tongue twister was submitted.'); },
    onError: () => toast.error('Could not submit your tongue twister. Please try again.'),
  });
  const trimmed = text.trim();
  return (
    <section className="game-panel bg-card p-6 sm:p-8">
      <h2 className="text-center font-display text-2xl font-bold text-game-ink">Submit a tongue twister</h2>
      <form className="mt-4 space-y-3" onSubmit={e => { e.preventDefault(); if (user && trimmed.length >= 10) mutation.mutate(trimmed); }}>
        <Textarea value={text} onChange={e => setText(e.target.value)} maxLength={500} rows={3} placeholder="She sells seashells by the seashore…" aria-label="Tongue twister" />
        <div className="flex flex-wrap items-center justify-end gap-3">
          {!user && <p className="text-sm text-muted-foreground"><Link to="/auth" className="underline">Sign in</Link> to submit.</p>}
          <Button type="submit" variant="game" disabled={!user || trimmed.length < 10 || mutation.isPending}>Submit</Button>
        </div>
      </form>
    </section>
  );
}
