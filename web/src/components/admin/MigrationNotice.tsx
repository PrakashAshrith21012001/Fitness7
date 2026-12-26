/** Shown when a migration (billing's 005 by default) hasn't been created in Supabase yet. */
export function MigrationNotice({ file = "migration-005-billing.sql", what = "payments and reminders can't be saved" }: { file?: string; what?: string }) {
  return (
    <div className="mt-4 rounded-xl border border-amber-300/40 px-4 py-3 text-sm tone-amber">
      <p className="font-bold">One-time setup needed</p>
      <p className="mt-1">
        Open Supabase → SQL editor, paste the contents of <code>supabase/{file}</code> and press Run. Until then, {what}.
      </p>
    </div>
  );
}
