export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}) {
  try {
    if (
      path.startsWith("content://") ||
      path.startsWith("file://") ||
      path.startsWith("pdfstudio:///com.")
    ) {
      return "/abrindo-pdf";
    }

    return path;
  } catch {
    return "/";
  }
}