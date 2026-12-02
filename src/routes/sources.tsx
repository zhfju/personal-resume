import { createFileRoute } from '@tanstack/react-router';
import { LinkDirectory } from '@/components/sections/LinkDirectory';
import { site } from '@/content';

export const Route = createFileRoute('/sources')({
  component: () => <LinkDirectory {...site.sources} />,
});
