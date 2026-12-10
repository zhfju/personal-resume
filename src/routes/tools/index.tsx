import { createFileRoute } from '@tanstack/react-router';
import { ToolsDirectory } from '@/components/sections/ToolsDirectory';
import { site } from '@/content';

export const Route = createFileRoute('/tools/')({
  component: () => <ToolsDirectory {...site.tools} />,
});
