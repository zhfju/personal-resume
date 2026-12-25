import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import {
  articleSchema,
  changelogSchema,
  colophonSchema,
  homeSchema,
  musicTrackSchema,
  profileSchema,
  projectSchema,
  siteSchema,
  skillsSchema,
  timelineSchema,
  toolSchema,
} from '../src/content/schemas.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const schemasDir = path.join(rootDir, 'content', 'schemas');

mkdirSync(schemasDir, { recursive: true });

const targets: Array<{ name: string; schema: z.ZodTypeAny }> = [
  { name: 'site.schema.json', schema: siteSchema },
  { name: 'home.schema.json', schema: homeSchema },
  { name: 'profile.schema.json', schema: profileSchema },
  { name: 'skills.schema.json', schema: skillsSchema },
  { name: 'timeline.schema.json', schema: timelineSchema },
  { name: 'project.schema.json', schema: projectSchema },
  { name: 'music-track.schema.json', schema: musicTrackSchema },
  { name: 'article.schema.json', schema: articleSchema },
  { name: 'tool.schema.json', schema: toolSchema },
  { name: 'colophon.schema.json', schema: colophonSchema },
  { name: 'changelog.schema.json', schema: changelogSchema },
];

for (const target of targets) {
  const jsonSchema = z.toJSONSchema(target.schema, { unrepresentable: 'any' });
  const outPath = path.join(schemasDir, target.name);
  writeFileSync(outPath, `${JSON.stringify(jsonSchema, null, 2)}\n`, 'utf-8');
  console.log(`Generated ${path.relative(rootDir, outPath)}`);
}
