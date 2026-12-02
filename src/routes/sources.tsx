import { createFileRoute } from '@tanstack/react-router';
import { LinkDirectory } from '@/components/sections/LinkDirectory';
import { friendsWithAvatars, musicTracks, site } from '@/content';

export const Route = createFileRoute('/sources')({
  component: SourcesPage,
});

function SourcesPage() {
  const { musicCredits, friendAvatarsHeading } = site.sources;
  return (
    <LinkDirectory {...site.sources}>
      {musicCredits && musicTracks.length > 0 && (
        <section className="mt-12">
          <h2 className="font-serif text-2xl">{musicCredits.heading}</h2>
          <ul className="my-4 list-none space-y-2 p-0">
            {musicTracks.map(({ id, title, artist, sourceUrl }) => (
              <li key={id}>
                {sourceUrl ? <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{title}</a> : title}
                {artist && ` · ${artist}`}
              </li>
            ))}
          </ul>
          <p className="text-sm text-ink-secondary">{musicCredits.note}</p>
        </section>
      )}
      {friendAvatarsHeading && friendsWithAvatars.length > 0 && (
        <section className="mt-12">
          <h2 className="font-serif text-2xl">{friendAvatarsHeading}</h2>
          <ul className="my-4 list-none space-y-2 p-0">
            {friendsWithAvatars.map(({ name, href }) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{name}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </LinkDirectory>
  );
}
