import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import type { AppRole } from '@/types/domain';
import { Button } from '@/components/ui/button';

export function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: AppRole[];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl p-10 text-center text-sm text-slate-600 dark:text-slate-300">
        Verifying your account session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/auth?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  const authorized =
    allowedRoles.includes(user.activeRole) || user.roles.some((r) => allowedRoles.includes(r));

  if (!authorized) {
    return (
      <div className="mx-auto my-12 max-w-lg rounded-xl border border-red-200 bg-white p-8 text-center dark:border-red-900 dark:bg-slate-900">
        <h2 className="font-heading text-xl font-bold text-red-700 dark:text-red-400">
          Access Restricted
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Your current role ({user.activeRole}) does not have permission to open this dashboard.
        </p>
        <Link to="/auth" className="mt-5 inline-block">
          <Button variant="outline">Switch Account Role</Button>
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
