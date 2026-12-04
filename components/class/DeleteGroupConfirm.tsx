'use client';

export default function DeleteGroupConfirm({
  title,
  onConfirm,
  onCancel,
}: {
  title: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="class-more-confirm-overlay" onClick={onCancel}>
      <div className="class-more-confirm" onClick={e => e.stopPropagation()}>
        <p>Delete the group &ldquo;{title}&rdquo;? Your decks are kept, they just won&apos;t be grouped any more.</p>
        <div className="class-more-confirm-actions">
          <button className="btn-outline" onClick={onCancel}>Cancel</button>
          <button className="btn-danger" onClick={onConfirm}>Delete group</button>
        </div>
      </div>
    </div>
  );
}
