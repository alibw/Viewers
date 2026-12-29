import { resolveConfigFetchPolicy } from '../utils/secureConfigFetch';

/**
 * Retrieve a document URL supplied by a DICOM JSON source. Only the source's
 * origin may serve the document, so a metadata value cannot redirect the
 * viewer's authorization header to another server.
 */
export async function retrieveDirectDocument(
  rawUrl,
  { sourceUrl, allowedOrigins, userAuthenticationService, mediaType, signal }
) {
  const source = resolveConfigFetchPolicy(sourceUrl, {
    allowedOrigins,
    userAuthenticationService,
  });
  const url = new URL(rawUrl, source.normalizedUrl);

  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.origin !== source.parsedUrl.origin ||
    url.username ||
    url.password ||
    url.hash
  ) {
    throw new Error('Document URL must use the DICOM JSON source origin');
  }

  const headers = {};
  if (mediaType) {
    headers.Accept = mediaType;
  }
  // The configuration URL can be explicitly allowed on another origin. That
  // permission does not grant it access to the viewer's bearer token.
  const authorization =
    url.origin === window.location.origin
      ? userAuthenticationService?.getAuthorizationHeader?.()?.Authorization
      : undefined;
  if (authorization) {
    headers.Authorization = authorization;
  }

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers,
    credentials: 'same-origin',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    signal,
  });
  if (!response.ok) {
    throw new Error(`Document retrieval failed (${response.status})`);
  }
  return response.arrayBuffer();
}
