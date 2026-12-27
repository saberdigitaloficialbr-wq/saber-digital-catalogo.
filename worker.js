/** Saber Digital — API de catálogo (Cloudflare Workers)
 * Secrets obrigatórios: GITHUB_TOKEN e ADMIN_PASSWORD.
 * Variáveis opcionais: GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH.
 */
const OWNER = "saberdigitaloficialbr-wq";
const REPO = "saber-digital-catalogo.";
const FILE = "catalogo.json";
const BRANCH = "main";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Admin-Password",
  "Access-Control-Max-Age": "86400"
};
const json = (data, status=200) => new Response(JSON.stringify(data), {
  status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});
async function github(env, method="GET", body) {
  const owner = env.GITHUB_OWNER || OWNER;
  const repo = env.GITHUB_REPO || REPO;
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${FILE}`;
  const r = await fetch(url, { method, headers: {
    "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "Saber-Digital-Catalog-Worker",
    "Content-Type": "application/json"
  }, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(()=>({}));
  if (!r.ok) throw new Error(data.message || `GitHub respondeu ${r.status}`);
  return data;
}
export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    const url = new URL(request.url);
    if (url.pathname === "/catalog" && request.method === "GET") {
      if (!env.GITHUB_TOKEN) return json({error:"Configure GITHUB_TOKEN nos Secrets do Worker."},503);
      try {
        const f = await github(env);
        const decoded = atob((f.content || "").replace(/\n/g, ""));
        const bytes = Uint8Array.from(decoded, c => c.charCodeAt(0));
        return new Response(new TextDecoder().decode(bytes), { headers: {
          ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=60"
        }});
      } catch (e) { return json({ error: e.message }, 502); }
    }
    if (url.pathname === "/admin/catalog" && request.method === "PUT") {
      if (!env.ADMIN_PASSWORD || !env.GITHUB_TOKEN) return json({ error: "Configure ADMIN_PASSWORD e GITHUB_TOKEN nos Secrets do Worker." }, 503);
      if (request.headers.get("X-Admin-Password") !== env.ADMIN_PASSWORD) return json({ error: "Senha incorreta." }, 401);
      let incoming;
      try { incoming = await request.json(); } catch { return json({ error: "JSON inválido." }, 400); }
      if (!incoming || incoming.version !== 1 || !Array.isArray(incoming.books)) return json({ error: "Formato de catálogo inválido." }, 400);
      if (incoming.books.length > 500) return json({ error: "Limite de 500 livros." }, 400);
      for (const b of incoming.books) {
        if (!Number.isInteger(b.id) || typeof b.title !== "string" || !Number.isInteger(b.price_cents) || b.price_cents < 0 || typeof b.active !== "boolean")
          return json({ error: "Livro inválido: confira ID, título, preço e disponibilidade." }, 400);
      }
      try {
        const old = await github(env);
        const bytes = new TextEncoder().encode(JSON.stringify(incoming, null, 2) + "\n");
        let binary = ""; for (const byte of bytes) binary += String.fromCharCode(byte);
        const content = btoa(binary);
        await github(env, "PUT", { message: "Atualiza catálogo pelo painel Saber Digital", content, sha: old.sha, branch: env.GITHUB_BRANCH || BRANCH });
        return json({ ok: true, message: "Catálogo atualizado no GitHub." });
      } catch (e) { return json({ error: e.message }, 502); }
    }
    return json({ error: "Rota não encontrada." }, 404);
  }
};