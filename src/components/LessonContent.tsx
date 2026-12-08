import { useState } from 'react';
import type { LessonBlock } from '../types';

export const lessonHeadingId = (index: number) => `lesson-heading-${index}`;

export function collectLessonHeadings(content: LessonBlock[]) {
  return content
    .map((block, index) => ({ block, index }))
    .filter(({ block }) => block.type === 'heading' && !!block.text)
    .map(({ block, index }) => ({ id: lessonHeadingId(index), text: block.text as string }));
}

export function LessonContent({ content }: { content: LessonBlock[] }) {
  return (
    <div className="prose-lesson space-y-4">
      {content.map((block, index) => (
        <LessonBlockView key={index} block={block} index={index} />
      ))}
    </div>
  );
}

function LessonImage({ block }: { block: LessonBlock }) {
  const [failed, setFailed] = useState(false);
  if (!block.src) return null;
  return (
    <figure>
      {failed ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          This image could not be loaded. Reconnect and download the lesson again to restore it.
        </div>
      ) : (
        <img
          src={block.src}
          alt={block.alt || block.caption || block.title || 'Lesson diagram'}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="mx-auto w-full max-w-2xl rounded-xl border border-ink-200 bg-white"
        />
      )}
      {block.caption && <figcaption className="mt-2 text-center text-xs text-ink-500">{block.caption}</figcaption>}
    </figure>
  );
}

function LessonBlockView({ block, index }: { block: LessonBlock; index: number }) {
  switch (block.type) {
    case 'heading':
      return (
        <h2 id={lessonHeadingId(index)} className="scroll-mt-24 pt-2 text-lg font-bold text-ink-900">
          {block.text}
        </h2>
      );
    case 'formula':
      return (
        <p className="rounded-xl border border-ink-200 bg-ink-50 px-4 py-3 font-mono text-sm text-ink-800">
          {block.text}
        </p>
      );
    case 'list':
      return (
        <ul className="space-y-1.5">
          {block.items?.map((item) => (
            <li key={item} className="flex items-start gap-2 text-[15px] leading-7 text-ink-700">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
              {item}
            </li>
          ))}
        </ul>
      );
    case 'example':
      return (
        <div className="rounded-2xl border border-ink-200 bg-white p-4">
          <p className="text-sm font-bold text-ink-900">{block.title}</p>
          <ol className="mt-2 space-y-1.5">
            {block.steps?.map((step) => (
              <li key={step} className="flex gap-2 text-sm leading-relaxed text-ink-600">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-ink-300" />
                {step}
              </li>
            ))}
          </ol>
          {block.answer && (
            <p className="mt-2 inline-flex rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
              Answer: {block.answer}
            </p>
          )}
        </div>
      );
    case 'tip':
      return (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm leading-relaxed text-amber-900">
          <span className="font-bold">Tip · </span>
          {block.text}
        </div>
      );
    case 'image':
      return <LessonImage block={block} />;
    case 'paragraph':
    default:
      return <p>{block.text}</p>;
  }
}
