import { createFileRoute } from '@tanstack/react-router';
import { ArticlesDirectory } from '@/components/sections/ArticlesDirectory';
import { site } from '@/content';

export const Route = createFileRoute('/articles/')({
  component: () => <ArticlesDirectory {...site.articles} />,
});
