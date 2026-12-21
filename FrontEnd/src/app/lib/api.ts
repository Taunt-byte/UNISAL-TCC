// Comunicação com o back-end (Express). Mude a URL em .env.local (NEXT_PUBLIC_API_URL).
//
// Segurança: o token de login fica num cookie httpOnly criado pelo servidor.
// O JavaScript da página nunca vê o token (nada de localStorage), o que impede
// que um script malicioso (XSS) roube a sessão.
// Sem NEXT_PUBLIC_API_URL, a API fica no mesmo endereço do site, porta 4000.
// Assim funciona tanto em localhost:3000 quanto pelo IP da rede (ex.: 192.168.0.10:3000).
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" ? `${window.location.protocol}//${window.location.hostname}:4000` : "http://localhost:4000");

/**
 * fetch já configurado: monta a URL, envia JSON e o cookie de sessão,
 * e lança um Error com a mensagem do servidor quando a resposta não é OK.
 */
export async function apiFetch<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...options, headers, credentials: "include" });
  } catch {
    throw new Error("Não foi possível conectar ao servidor. O back-end está rodando?");
  }

  const data = await res.json().catch(() => ({}));

  // Sessão vencida em alguma página interna: volta para o login
  if (res.status === 401 && !path.startsWith("/auth/") && typeof window !== "undefined") {
    window.location.href = "/login";
  }

  if (!res.ok) throw new Error((data as { error?: string }).error || `Erro ${res.status}`);
  return data as T;
}

/** Mesma regra de senha do servidor: 8+ caracteres, com letras e números. */
export function validarSenha(senha: string): string | null {
  if (senha.length < 8) return "A senha deve ter pelo menos 8 caracteres";
  if (new TextEncoder().encode(senha).length > 72) return "A senha deve ter no máximo 72 caracteres";
  if (!/[A-Za-z]/.test(senha) || !/\d/.test(senha)) return "A senha deve ter letras e números";
  return null;
}

export const formatarMoeda = (v: number) =>
  (v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
