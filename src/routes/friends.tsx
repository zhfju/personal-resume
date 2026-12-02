import { createFileRoute } from '@tanstack/react-router';
import { FriendsWorld } from '@/components/sections/FriendsWorld';

export const Route = createFileRoute('/friends')({
  component: FriendsWorld,
});
