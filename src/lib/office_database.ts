// IndexedDB cannot rename a database. Reuse an installed store so drafts,
// proofing data and history stay together. New installations use the new name.
export async function officeDatabaseName(
  factory: IDBFactory,
  name: string,
  previous: string,
): Promise<string> {
  try {
    const databases = await factory.databases();
    return databases.some((db) => db.name === previous) &&
      !databases.some((db) => db.name === name)
      ? previous
      : name;
  } catch {
    // Without enumeration we cannot rule out an existing store.
    return previous;
  }
}
