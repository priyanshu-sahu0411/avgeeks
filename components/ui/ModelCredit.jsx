import { MODEL_CREDITS } from '@/lib/credits';

// One-line CC-BY attribution shown under a viewer that uses a licensed model.
export default function ModelCredit({ id }) {
  const c = MODEL_CREDITS[id];
  if (!c) return null;
  return (
    <p className="model-credit">
      3D model:{' '}
      <a href={c.url} target="_blank" rel="noopener noreferrer">
        {c.title}
      </a>{' '}
      by{' '}
      <a href={c.author.url} target="_blank" rel="noopener noreferrer">
        {c.author.name}
      </a>
      ,{' '}
      <a href={c.license.url} target="_blank" rel="noopener noreferrer">
        {c.license.name}
      </a>
      . {c.changes}
    </p>
  );
}
