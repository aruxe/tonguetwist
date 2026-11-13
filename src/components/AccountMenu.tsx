import { Link } from '@tanstack/react-router';
import { UserRound, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAccount } from './AccountProvider';
import { toast } from 'sonner';
export function AccountMenu() {
 const { user, loading, signOut } = useAccount();
 if (loading) return <span className="h-10 w-24" />;
 return user ? <div className="flex items-center gap-2"><Button asChild variant="gameOutline" className="h-10"><Link to="/profile"><UserRound />Profile</Link></Button><Button variant="gameOutline" size="icon" title="Sign out" aria-label="Sign out" onClick={() => void signOut().catch(e => toast.error(e.message))}><LogOut /></Button></div> : <Button asChild variant="gameOutline" className="h-10"><Link to="/auth"><UserRound />Sign up / Sign in</Link></Button>;
}
