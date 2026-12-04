// Supabase returns at most 1,000 rows per request and silently drops the rest, so queries that can
// grow past that (a user's card ratings) have to be read a page at a time.
const PAGE_SIZE = 1000;

interface Page<T> {
  data: T[] | null;
  error: { message: string } | null;
}

// `page` must apply a stable .order() and then .range(from, to).
export async function fetchAllRows<T>(
  page: (from: number, to: number) => PromiseLike<Page<T>>
): Promise<{ data: T[]; error: { message: string } | null }> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await page(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) return { data: rows, error };
    // Stop on an empty page, not a short one, in case the project's row cap is below PAGE_SIZE.
    if (!data || data.length === 0) return { data: rows, error: null };
    rows.push(...data);
  }
}
