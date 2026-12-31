/**
 * Saber Digital 2027 — API base (staging only)
 * Required binding: D1 database named DB.
 * No payment provider is connected. Premium status is read from subscriptions.
 */
const ORIGIN = "https://sb.saberdigital-oficial-br.workers.dev";
const COOKIE = "sd_session";
const SESSION_DAYS = 30;
const PBKDF2_ITERATIONS = 210000;

const headers = (origin) => ({
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": origin === ORIGIN ? ORIGIN : ORIGIN,
  "Access-Control-Allow-Credentials": "true",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});
const response = (data, status=200, origin=ORIGIN, extra={}) =>
  new Response(JSON.stringify(data), {status, headers:{...headers(origin),...extra}});
const fail = (message,status=400,origin=ORIGIN) => response({error:message},status,origin);
const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID();
const hex = (bytes) => [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join("");
const randomHex = (n=32) => { const b=new Uint8Array(n); crypto.getRandomValues(b); return hex(b); };
async function digest(value) {
  const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return hex(b);
}
async function passwordHash(password,salt) {
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:new TextEncoder().encode(salt),iterations:PBKDF2_ITERATIONS,hash:"SHA-256"},key,256);
  return hex(bits);
}
function cookieValue(request,name) {
  const raw=request.headers.get("Cookie")||"";
  const part=raw.split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="));
  return part?decodeURIComponent(part.slice(name.length+1)):"";
}
function sessionCookie(token,maxAge=SESSION_DAYS*86400) {
  return `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
async function body(request) { try { return await request.json(); } catch { return null; } }
async function userFrom(request,env) {
  const token=cookieValue(request,COOKIE);
  if(!token) return null;
  const tokenHash=await digest(token);
  const row=await env.DB.prepare(`SELECT u.id,u.name,u.email,u.role,u.status,s.id AS session_id
    FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>? AND u.status='active' LIMIT 1`).bind(tokenHash,now()).first();
  if(row) await env.DB.prepare("UPDATE sessions SET last_seen_at=? WHERE id=?").bind(now(),row.session_id).run();
  return row||null;
}
async function premium(env,userId) {
  const row=await env.DB.prepare(`SELECT status,current_period_end FROM subscriptions
    WHERE user_id=? ORDER BY created_at DESC LIMIT 1`).bind(userId).first();
  const active=!!row && row.status==="active" && (!row.current_period_end || row.current_period_end>now());
  return {active,plan:active?"premium":"free",price_cents:1490,period_end:active?row.current_period_end:null};
}
function validEmail(email) { return typeof email==="string" && email.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }

export default {
 async fetch(request,env) {
  const origin=request.headers.get("Origin")||ORIGIN;
  if(request.method==="OPTIONS") return new Response(null,{status:204,headers:headers(origin)});
  if(!env.DB) return fail("Banco de dados ainda não conectado.",503,origin);
  const url=new URL(request.url), path=url.pathname;
  try {
   if(path==="/api/health" && request.method==="GET") return response({ok:true,service:"saber-digital-api-v2"},200,origin);

   if(path==="/api/auth/register" && request.method==="POST") {
    const data=await body(request);
    const name=String(data?.name||"").trim(),email=String(data?.email||"").trim().toLowerCase(),password=String(data?.password||"");
    if(name.length<2||name.length>80) return fail("Informe seu nome (2 a 80 caracteres).",400,origin);
    if(!validEmail(email)) return fail("Informe um e-mail válido.",400,origin);
    if(password.length<10||password.length>128) return fail("A senha precisa ter entre 10 e 128 caracteres.",400,origin);
    const exists=await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
    if(exists) return fail("Este e-mail já possui cadastro. Entre na sua conta.",409,origin);
    const id=uid(),salt=randomHex(16),hash=await passwordHash(password,salt);
    await env.DB.prepare("INSERT INTO users(id,name,email,password_hash,password_salt) VALUES(?,?,?,?,?)").bind(id,name,email,hash,salt).run();
    const token=randomHex(32),sessionId=uid(),expires=new Date(Date.now()+SESSION_DAYS*86400000).toISOString();
    await env.DB.prepare("INSERT INTO sessions(id,user_id,token_hash,expires_at) VALUES(?,?,?,?)").bind(sessionId,id,await digest(token),expires).run();
    return response({ok:true,user:{id,name,email},subscription:{active:false,plan:"free",price_cents:1490}},201,origin,{"Set-Cookie":sessionCookie(token)});
   }

   if(path==="/api/auth/login" && request.method==="POST") {
    const data=await body(request),email=String(data?.email||"").trim().toLowerCase(),password=String(data?.password||"");
    if(!validEmail(email)||!password) return fail("Confira seu e-mail e sua senha.",400,origin);
    const user=await env.DB.prepare("SELECT id,name,email,password_hash,password_salt,status FROM users WHERE email=?").bind(email).first();
    if(!user||user.status!=="active"||await passwordHash(password,user.password_salt)!==user.password_hash) return fail("E-mail ou senha incorretos.",401,origin);
    const token=randomHex(32),sessionId=uid(),expires=new Date(Date.now()+SESSION_DAYS*86400000).toISOString();
    await env.DB.prepare("INSERT INTO sessions(id,user_id,token_hash,expires_at) VALUES(?,?,?,?)").bind(sessionId,user.id,await digest(token),expires).run();
    await env.DB.prepare("UPDATE users SET last_login_at=?,updated_at=? WHERE id=?").bind(now(),now(),user.id).run();
    return response({ok:true,user:{id:user.id,name:user.name,email:user.email},subscription:await premium(env,user.id)},200,origin,{"Set-Cookie":sessionCookie(token)});
   }

   if(path==="/api/auth/logout" && request.method==="POST") {
    const token=cookieValue(request,COOKIE);
    if(token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();
    return response({ok:true},200,origin,{"Set-Cookie":sessionCookie("",0)});
   }

   const user=await userFrom(request,env);
   if(!user) return fail("Entre ou crie sua conta para continuar.",401,origin);

   if(path==="/api/me" && request.method==="GET")
    return response({user:{id:user.id,name:user.name,email:user.email},subscription:await premium(env,user.id)},200,origin);

   if(path==="/api/books" && request.method==="GET") {
    const r=await fetch("https://raw.githubusercontent.com/saberdigitaloficialbr-wq/saber-digital-catalogo./main/catalogo.json",{cf:{cacheTtl:60}});
    if(!r.ok) return fail("Não foi possível carregar a biblioteca.",502,origin);
    const catalog=await r.json();
    return response({books:(catalog.books||[]).filter(b=>b.active).map(({price_cents,...book})=>book)},200,origin);
   }

   if(path==="/api/progress" && request.method==="GET") {
    const rows=await env.DB.prepare("SELECT book_id,chapter,position,updated_at FROM reading_progress WHERE user_id=? ORDER BY updated_at DESC").bind(user.id).all();
    return response({progress:rows.results||[]},200,origin);
   }
   if(path==="/api/progress" && request.method==="PUT") {
    const d=await body(request),book=Number(d?.book_id),chapter=Number(d?.chapter),position=Number(d?.position);
    if(!Number.isInteger(book)||book<1||!Number.isInteger(chapter)||chapter<1||!Number.isFinite(position)||position<0||position>1) return fail("Progresso de leitura inválido.",400,origin);
    await env.DB.prepare(`INSERT INTO reading_progress(user_id,book_id,chapter,position,updated_at) VALUES(?,?,?,?,?)
      ON CONFLICT(user_id,book_id) DO UPDATE SET chapter=excluded.chapter,position=excluded.position,updated_at=excluded.updated_at`).bind(user.id,book,chapter,position,now()).run();
    return response({ok:true},200,origin);
   }

   if(path==="/api/bookmarks" && request.method==="GET") {
    const rows=await env.DB.prepare("SELECT id,book_id,chapter,label,created_at FROM bookmarks WHERE user_id=? ORDER BY created_at DESC").bind(user.id).all();
    return response({bookmarks:rows.results||[]},200,origin);
   }
   if(path==="/api/bookmarks" && request.method==="POST") {
    const d=await body(request),book=Number(d?.book_id),chapter=d?.chapter==null?null:Number(d.chapter),label=String(d?.label||"").slice(0,120);
    if(!Number.isInteger(book)||book<1||(chapter!==null&&(!Number.isInteger(chapter)||chapter<1))) return fail("Favorito inválido.",400,origin);
    const id=uid();await env.DB.prepare("INSERT INTO bookmarks(id,user_id,book_id,chapter,label) VALUES(?,?,?,?,?)").bind(id,user.id,book,chapter,label).run();
    return response({ok:true,id},201,origin);
   }
   if(path.startsWith("/api/bookmarks/") && request.method==="DELETE") {
    const id=path.slice("/api/bookmarks/".length);
    await env.DB.prepare("DELETE FROM bookmarks WHERE id=? AND user_id=?").bind(id,user.id).run();
    return response({ok:true},200,origin);
   }

   if(path==="/api/highlights" && request.method==="GET") {
    const rows=await env.DB.prepare("SELECT id,book_id,chapter,selected_text,color,created_at FROM highlights WHERE user_id=? ORDER BY created_at DESC").bind(user.id).all();
    return response({highlights:rows.results||[]},200,origin);
   }
   if(path==="/api/highlights" && request.method==="POST") {
    const d=await body(request),book=Number(d?.book_id),chapter=Number(d?.chapter),selected=String(d?.selected_text||"").trim(),color=String(d?.color||"gold");
    if(!Number.isInteger(book)||book<1||!Number.isInteger(chapter)||chapter<1||!selected||selected.length>3000||!["gold","blue","green","rose"].includes(color)) return fail("Destaque inválido.",400,origin);
    const id=uid();await env.DB.prepare("INSERT INTO highlights(id,user_id,book_id,chapter,selected_text,color) VALUES(?,?,?,?,?,?)").bind(id,user.id,book,chapter,selected,color).run();
    return response({ok:true,id},201,origin);
   }

   if(path==="/api/notes" && request.method==="GET") {
    const rows=await env.DB.prepare("SELECT id,book_id,chapter,body,created_at,updated_at FROM notes WHERE user_id=? ORDER BY updated_at DESC").bind(user.id).all();
    return response({notes:rows.results||[]},200,origin);
   }
   if(path==="/api/notes" && request.method==="POST") {
    const d=await body(request),book=Number(d?.book_id),chapter=Number(d?.chapter),bodyText=String(d?.body||"").trim();
    if(!Number.isInteger(book)||book<1||!Number.isInteger(chapter)||chapter<1||!bodyText||bodyText.length>10000) return fail("Anotação inválida.",400,origin);
    const id=uid();await env.DB.prepare("INSERT INTO notes(id,user_id,book_id,chapter,body) VALUES(?,?,?,?,?)").bind(id,user.id,book,chapter,bodyText).run();
    return response({ok:true,id},201,origin);
   }

   return fail("Rota não encontrada.",404,origin);
  } catch(error) {
   return fail("Ocorreu um erro interno. Tente novamente.",500,origin);
  }
 }
};
