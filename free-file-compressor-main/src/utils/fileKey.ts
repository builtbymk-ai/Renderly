const ids = new WeakMap<File, string>();
let seq = 0;

/** Stable React key per uploaded File — file names collide across folders. */
export function fileKey(file: File): string {
  let id = ids.get(file);
  if (!id) {
    id = `file-${++seq}`;
    ids.set(file, id);
  }
  return id;
}
