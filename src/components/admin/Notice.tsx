const notices: Record<string, string> = {
  saved: "Draft saved.",
  published: "Published.",
  deleted: "Deleted.",
};

export async function Notice({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { notice } = await searchParams;
  const text = typeof notice === "string" ? notices[notice] : undefined;
  return text ? (
    <p role="status" className="mt-4 rounded border border-accent/40 px-4 py-2 text-sm">
      {text}
    </p>
  ) : null;
}
