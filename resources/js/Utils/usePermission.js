import { usePage } from '@inertiajs/react';

export function usePermission() {
  const { auth, permissions } = usePage().props;
  const user = auth?.user;
  const isOwner = user?.role === 'owner';
  const actions = permissions?.actions ?? [];

  const can = (key) => {
    if (isOwner) return true;
    return actions.some((a) => a.key === key || a.name === key);
  };

  return { user, isOwner, actions, can };
}
