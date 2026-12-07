import 'dotenv/config';
import { createHash } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: databaseUrl,
  }),
});

const normalize = (value: string): string =>
  value.trim().normalize('NFKC').toLowerCase();

const slugify = (value: string): string =>
  normalize(value).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function seedId(value: string): string {
  const hash = createHash('sha256')
    .update(`soulsync-demo:${value}`)
    .digest('hex');

  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `4${hash.slice(13, 16)}`,
    `8${hash.slice(17, 20)}`,
    hash.slice(20, 32),
  ].join('-');
}

const genres = [
  'Alternative Rock',
  'Indie Rock',
  'Indie Pop',
  'Pop',
  'R&B',
  'Hip Hop',
  'Electronic',
  'House',
  'Psychedelic Pop',
  'Dream Pop',
  'Trip Hop',
  'Art Pop',
];

const artists = [
  {
    name: 'The Weeknd',
    genres: ['Pop', 'R&B'],
    tracks: ['Blinding Lights', 'Save Your Tears'],
  },
  {
    name: 'Arctic Monkeys',
    genres: ['Indie Rock', 'Alternative Rock'],
    tracks: ['Do I Wanna Know?', '505'],
  },
  {
    name: 'Radiohead',
    genres: ['Alternative Rock', 'Art Pop'],
    tracks: ['Creep', 'No Surprises'],
  },
  {
    name: 'Tame Impala',
    genres: ['Psychedelic Pop', 'Indie Pop'],
    tracks: ['The Less I Know the Better', 'Let It Happen'],
  },
  {
    name: 'Daft Punk',
    genres: ['Electronic', 'House'],
    tracks: ['Get Lucky', 'Instant Crush'],
  },
  {
    name: 'Lana Del Rey',
    genres: ['Indie Pop', 'Art Pop'],
    tracks: ['Summertime Sadness', 'Video Games'],
  },
  {
    name: 'Frank Ocean',
    genres: ['R&B', 'Art Pop'],
    tracks: ['Pink + White', 'Nights'],
  },
  {
    name: 'Tyler, The Creator',
    genres: ['Hip Hop', 'R&B'],
    tracks: ['EARFQUAKE', 'See You Again'],
  },
  {
    name: 'Kendrick Lamar',
    genres: ['Hip Hop'],
    tracks: ['HUMBLE.', 'Money Trees'],
  },
  {
    name: 'Billie Eilish',
    genres: ['Pop', 'Art Pop'],
    tracks: ['BIRDS OF A FEATHER', 'bad guy'],
  },
  {
    name: 'Beach House',
    genres: ['Dream Pop', 'Indie Pop'],
    tracks: ['Space Song', 'Myth'],
  },
  {
    name: 'The Neighbourhood',
    genres: ['Alternative Rock', 'Indie Rock'],
    tracks: ['Sweater Weather', 'Daddy Issues'],
  },
  {
    name: 'Massive Attack',
    genres: ['Trip Hop', 'Electronic'],
    tracks: ['Teardrop', 'Angel'],
  },
  {
    name: 'Gorillaz',
    genres: ['Alternative Rock', 'Hip Hop', 'Electronic'],
    tracks: ['Feel Good Inc.', 'On Melancholy Hill'],
  },
  {
    name: 'Portishead',
    genres: ['Trip Hop', 'Electronic'],
    tracks: ['Glory Box', 'Roads'],
  },
];

async function main(): Promise<void> {
  const genreIds = new Map<string, string>();

  for (const name of genres) {
    const slug = slugify(name);

    const genre = await prisma.genre.upsert({
      where: { slug },
      update: {},
      create: {
        id: seedId(`genre:${slug}`),
        name,
        slug,
      },
    });

    genreIds.set(name, genre.id);
  }

  for (const item of artists) {
    const normalizedName = normalize(item.name);
    const id = seedId(`artist:${normalizedName}`);

    const artist = await prisma.artist.upsert({
      where: { id },
      update: {},
      create: {
        id,
        name: item.name,
        normalizedName,
      },
    });

    for (const genreName of item.genres) {
      const genreId = genreIds.get(genreName);

      if (!genreId) {
        throw new Error(`Unknown genre: ${genreName}`);
      }

      await prisma.artistGenre.upsert({
        where: {
          artistId_genreId: {
            artistId: artist.id,
            genreId,
          },
        },
        update: {},
        create: {
          artistId: artist.id,
          genreId,
        },
      });
    }

    for (const title of item.tracks) {
      const normalizedTitle = normalize(title);

      const trackId = seedId(
        `track:${normalizedName}:${normalizedTitle}`,
      );

      await prisma.track.upsert({
        where: { id: trackId },
        update: {},
        create: {
          id: trackId,
          artistId: artist.id,
          title,
          normalizedTitle,
        },
      });
    }
  }

  console.log('SoulSync demo catalog seeded successfully');

  console.table({
    artists: await prisma.artist.count(),
    tracks: await prisma.track.count(),
    genres: await prisma.genre.count(),
  });
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });