import { api } from '../api/client';

/** Lee el nombre del archivo del header Content-Disposition: attachment; filename="x.csv" */
function filenameFromDisposition(header: string | undefined, fallback: string) {
  const match = header?.match(/filename="?([^"]+)"?/);
  return match?.[1] ?? fallback;
}

/**
 * Descarga un archivo protegido por JWT.
 * No alcanza con un <a href>, porque el link no enviaría el token: por eso pedimos el archivo
 * con axios (responseType 'blob'), creamos una URL temporal y "clickeamos" un link invisible.
 */
export async function downloadFile(
  url: string,
  params: Record<string, string>,
  fallbackName: string,
) {
  const response = await api.get<Blob>(url, { params, responseType: 'blob' });
  const filename = filenameFromDisposition(
    response.headers['content-disposition'] as string | undefined,
    fallbackName,
  );

  const blobUrl = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(blobUrl);
}
