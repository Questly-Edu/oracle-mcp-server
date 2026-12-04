/**
 * HTTP client para a Oracle API.
 * Autentica com Personal Access Token (orc_*) via header Authorization.
 */

const BASE_URL = process.env.ORACLE_API_URL ?? 'https://api.oracle.questly.com.br';
const TOKEN = process.env.ORACLE_API_TOKEN ?? '';

if (!TOKEN) {
  console.error('⚠️  ORACLE_API_TOKEN não configurado. Configure no claude_desktop_config.json.');
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: { page: number; limit: number; total: number; totalPages: number };
}

export async function oracleGet<T>(path: string): Promise<T> {
  const url = `${BASE_URL}/api/v1${path}`;
  const res = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Oracle API ${res.status}: ${body.slice(0, 200)}`);
  }

  const json = (await res.json()) as ApiResponse<T>;
  return json.data;
}

export async function oraclePost<T>(path: string, body: unknown): Promise<T> {
  const url = `${BASE_URL}/api/v1${path}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Oracle API ${res.status}: ${text.slice(0, 200)}`);
  }

  const json = (await res.json()) as ApiResponse<T>;
  return json.data;
}
