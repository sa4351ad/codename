// Accounts and results. Everything lives in its own schema, "rings": the database is shared with another project.
const {Pool}=require('pg'),crypto=require('crypto'),{promisify}=require('util');
const {BOTS,LEVELS}=require('../public/core.js');
const scrypt=promisify(crypto.scrypt),sha=t=>crypto.createHash('sha256').update(t).digest('hex');
const pool=process.env.DATABASE_URL?new Pool({connectionString:process.env.DATABASE_URL,max:3,idleTimeoutMillis:20000,connectionTimeoutMillis:10000}):null;
pool?.on('error',e=>console.error('db idle error',e.code));
let ready=false;
async function init(){
  if(!pool||ready)return ready;
  await pool.query(`
    CREATE SCHEMA IF NOT EXISTS rings;
    CREATE TABLE IF NOT EXISTS rings.users(id bigserial PRIMARY KEY,name text NOT NULL,name_key text NOT NULL UNIQUE,pin text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS rings.sessions(token text PRIMARY KEY,user_id bigint NOT NULL REFERENCES rings.users ON DELETE CASCADE,at timestamptz NOT NULL DEFAULT now());
    CREATE INDEX IF NOT EXISTS sessions_user ON rings.sessions(user_id);
    CREATE TABLE IF NOT EXISTS rings.matches(id bigserial PRIMARY KEY,mode text NOT NULL,level int NOT NULL,target int NOT NULL,rounds jsonb NOT NULL,at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS rings.players(match_id bigint NOT NULL REFERENCES rings.matches ON DELETE CASCADE,pos int NOT NULL,user_id bigint REFERENCES rings.users ON DELETE SET NULL,name text NOT NULL,wins int NOT NULL,won boolean NOT NULL,PRIMARY KEY(match_id,pos));
    CREATE INDEX IF NOT EXISTS players_user ON rings.players(user_id,match_id DESC);
    ALTER TABLE rings.users ALTER COLUMN pin DROP NOT NULL;
    ALTER TABLE rings.users ADD COLUMN IF NOT EXISTS google text UNIQUE;
    ALTER TABLE rings.sessions ADD COLUMN IF NOT EXISTS kid text;
    CREATE TABLE IF NOT EXISTS rings.days(day date PRIMARY KEY,level int NOT NULL,st text NOT NULL);
    CREATE TABLE IF NOT EXISTS rings.daily(day date NOT NULL REFERENCES rings.days,user_id bigint NOT NULL REFERENCES rings.users ON DELETE CASCADE,started_at timestamptz NOT NULL DEFAULT now(),ms int,moves int,PRIMARY KEY(day,user_id));
    CREATE TABLE IF NOT EXISTS rings.stats(day date NOT NULL,k text NOT NULL,n int NOT NULL DEFAULT 0,d int NOT NULL DEFAULT 0,m int NOT NULL DEFAULT 0,PRIMARY KEY(day,k));
    CREATE INDEX IF NOT EXISTS daily_rank ON rings.daily(day,ms);`);
  return ready=true;
}
const key=n=>n.normalize('NFKC').toLowerCase().replace(/[\u064B-\u065F\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/\s+/g,' ').trim();
async function hash(pin){const s=crypto.randomBytes(16);return s.toString('hex')+':'+(await scrypt(pin,s,32)).toString('hex')}
async function same(pin,h){const [s,k]=h.split(':');return crypto.timingSafeEqual(await scrypt(pin,Buffer.from(s,'hex'),32),Buffer.from(k,'hex'))}
async function session(id,kid=null){const t=crypto.randomBytes(32).toString('base64url');await pool.query('INSERT INTO rings.sessions(token,user_id,kid) VALUES($1,$2,$3)',[sha(t),id,kid]);await pool.query('DELETE FROM rings.sessions WHERE user_id=$1 AND token NOT IN(SELECT token FROM rings.sessions WHERE user_id=$1 ORDER BY at DESC LIMIT 8)',[id]);return t}
module.exports={
  init,key,sha,on:()=>!!pool,
  async register(name,pin,google=null,kid=null){const r=await pool.query('INSERT INTO rings.users(name,name_key,pin,google) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id,name',[name,key(name),pin===null?null:await hash(pin),google]);return r.rows[0]?this.enter(r.rows[0],kid):null},
  async enter(u,kid=null){return{name:u.name,token:await session(u.id,kid)}},
  async byGoogle(sub){return(await pool.query('SELECT id,name FROM rings.users WHERE google=$1',[sub])).rows[0]||null},
  async link(id,sub,t,kid){await pool.query('UPDATE rings.users SET google=$2 WHERE id=$1',[id,sub]);await pool.query('UPDATE rings.sessions SET kid=$2 WHERE token=$1',[sha(t),kid])},
  async login(name,pin){const u=(await pool.query('SELECT id,name,pin FROM rings.users WHERE name_key=$1',[key(name)])).rows[0];const ok=await same(pin,u?.pin?u.pin:'00'.repeat(16)+':'+'00'.repeat(32));return u?.pin&&ok?{name:u.name,token:await session(u.id)}:null},
  async who(t){if(!pool||typeof t!=='string'||t.length>80||!t)return null;return(await pool.query('SELECT u.id,u.name,s.kid,u.pin IS NOT NULL pin,u.google IS NOT NULL google FROM rings.sessions s JOIN rings.users u ON u.id=s.user_id WHERE s.token=$1',[sha(t)])).rows[0]||null},
  logout:t=>pool.query('DELETE FROM rings.sessions WHERE token=$1',[sha(t)]),
  async remove({id},pin,name){const u=(await pool.query('SELECT pin,name FROM rings.users WHERE id=$1',[id])).rows[0];if(!u||!(u.pin?await same(pin,u.pin):key(name)===key(u.name)))return false; // Google-only players confirm with their name
    
    await pool.query("UPDATE rings.players SET name='لاعب محذوف' WHERE user_id=$1",[id]);await pool.query('DELETE FROM rings.users WHERE id=$1',[id]);return true},
  async save(mode,level,target,rounds,players){
    const c=await pool.connect();
    try{await c.query('BEGIN');const id=(await c.query('INSERT INTO rings.matches(mode,level,target,rounds) VALUES($1,$2,$3,$4) RETURNING id',[mode,level,target,JSON.stringify(rounds)])).rows[0].id;
      for(let i=0;i<players.length;i++){const p=players[i];await c.query('INSERT INTO rings.players VALUES($1,$2,(SELECT id FROM rings.users WHERE id=$3),$4,$5,$6)',[id,i,p.uid||null,p.name,p.wins,p.won])}
      await c.query('COMMIT')}catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}
  },
  async recent(id){return+(await pool.query("SELECT count(*) FROM rings.players p JOIN rings.matches m ON m.id=p.match_id WHERE p.user_id=$1 AND m.mode IN('local','bot') AND m.at>now()-interval '1 day'",[id])).rows[0].count},
  async me(id){
    const [a,b,h]=await Promise.all([
      pool.query('SELECT m.mode,count(*)::int n,count(*) FILTER(WHERE p.won)::int w FROM rings.players p JOIN rings.matches m ON m.id=p.match_id WHERE p.user_id=$1 GROUP BY 1',[id]),
      pool.query("SELECT (r->>'l')::int l,min((r->>'ms')::int)::int ms FROM rings.players p JOIN rings.matches m ON m.id=p.match_id,jsonb_array_elements(m.rounds) r WHERE p.user_id=$1 AND (r->>'p')::int=p.pos GROUP BY 1 ORDER BY 1",[id]),
      pool.query("SELECT m.id,m.mode,m.level,m.target,m.at,(SELECT json_agg(json_build_object('name',q.name,'wins',q.wins,'won',q.won,'me',q.user_id IS NOT DISTINCT FROM $1) ORDER BY q.wins DESC,q.pos) FROM rings.players q WHERE q.match_id=m.id) players FROM rings.players p JOIN rings.matches m ON m.id=p.match_id WHERE p.user_id=$1 ORDER BY m.id DESC LIMIT 50",[id])]);
    return{modes:a.rows,best:b.rows,history:h.rows}
  },
  // the daily puzzle: one board a day for everybody; the clock starts at the first press and is kept here
  async day(day,make){let r=await pool.query('SELECT level,st FROM rings.days WHERE day=$1',[day]);if(!r.rows[0]){const m=make();await pool.query('INSERT INTO rings.days VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[day,m.level,m.st]);r=await pool.query('SELECT level,st FROM rings.days WHERE day=$1',[day])}return r.rows[0]},
  async dayStart(day,id){await pool.query('INSERT INTO rings.daily(day,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[day,id]);return this.dayMine(day,id)},
  async dayMine(day,id){return(await pool.query("SELECT ms,moves,(extract(epoch FROM now()-started_at)*1000)::bigint::float8 el,(SELECT count(*)::int+1 FROM rings.daily q WHERE q.day=d.day AND q.ms<d.ms) rank FROM rings.daily d WHERE day=$1 AND user_id=$2",[day,id])).rows[0]||null},
  async dayEnd(day,id,ms,moves){return(await pool.query('UPDATE rings.daily SET ms=$3,moves=$4 WHERE day=$1 AND user_id=$2 AND ms IS NULL',[day,id,ms,moves])).rowCount},
  async dayTop(day){const [t,c]=await Promise.all([pool.query('SELECT u.name,d.ms,d.moves FROM rings.daily d JOIN rings.users u ON u.id=d.user_id WHERE d.day=$1 AND d.ms IS NOT NULL ORDER BY d.ms,d.moves LIMIT 10',[day]),pool.query('SELECT count(*)::int n FROM rings.daily WHERE day=$1 AND ms IS NOT NULL',[day])]);return{top:t.rows,n:c.rows[0].n}},
  async streak(day,id){const r=(await pool.query("SELECT ($1::date-day) ago FROM rings.daily WHERE user_id=$2 AND ms IS NOT NULL AND day<=$1 ORDER BY day DESC LIMIT 400",[day,id])).rows.map(x=>x.ago);let n=0,want=r[0]===0?0:1;for(const a of r){if(a!==want)break;n++;want++}return n},
  async crown(id){return(await pool.query("SELECT EXISTS(SELECT 1 FROM rings.players p JOIN rings.matches m ON m.id=p.match_id WHERE p.user_id=$1 AND p.won AND m.mode='cup') c",[id])).rows[0].c},
  async prizes(id){return(await pool.query(`WITH mine AS(SELECT m.id,m.mode,m.rounds,p.pos,p.won FROM rings.players p JOIN rings.matches m ON m.id=p.match_id WHERE p.user_id=$1),
    d AS(SELECT day,day-(row_number() OVER(ORDER BY day))::int grp FROM rings.daily WHERE user_id=$1 AND ms IS NOT NULL)
    SELECT (SELECT count(*)::int FROM mine WHERE won) won,(SELECT count(*)::int FROM mine WHERE won AND mode IN('net','team','cup')) net,(SELECT count(*)::int FROM mine WHERE won AND mode='cup') cups,
    (SELECT count(*)::int FROM mine JOIN rings.players q ON q.match_id=mine.id AND q.pos=1 WHERE mine.won AND mode='bot' AND q.name=$2) monster,
    (SELECT count(*)::int FROM mine,jsonb_array_elements(rounds) r WHERE (r->>'p')::int=pos AND (r->>'l')::int=$3) legend,
    (SELECT count(*)::int FROM d) days,COALESCE((SELECT max(n)::int FROM(SELECT count(*) n FROM d GROUP BY grp) x),0) streak`,[id,BOTS[5][0],LEVELS.length-1])).rows[0]},
  // visitor counter: totals per day only (n: all, d: first today on that device, m: first this month), nothing about who came
  hit:(day,k,d,m)=>pool.query('INSERT INTO rings.stats VALUES($1,$2,1,$3,$4) ON CONFLICT(day,k) DO UPDATE SET n=rings.stats.n+1,d=rings.stats.d+$3,m=rings.stats.m+$4',[day,k,d?1:0,m?1:0]),
  async stats(day){const [a,b]=await Promise.all([
    pool.query("SELECT k,sum(n)::int n,sum(d)::int d,sum(m)::int m,COALESCE(sum(d) FILTER(WHERE day=$1),0)::int td,COALESCE(sum(n) FILTER(WHERE day=$1),0)::int tn FROM rings.stats WHERE day>=date_trunc('month',$1::date) AND day<=$1 GROUP BY k",[day]),
    pool.query("SELECT to_char(g,'YYYY-MM-DD') AS day,COALESCE(s.d,0) AS d,COALESCE(s.n,0) AS n FROM generate_series($1::date-13,$1::date,interval '1 day') g LEFT JOIN rings.stats s ON s.day=g::date AND s.k='game' ORDER BY g",[day])]);
    return{month:Object.fromEntries(a.rows.map(({k,...r})=>[k,r])),days:b.rows}},
  // only online matches between at least two signed-in players count
  async top(){return(await pool.query("SELECT u.name,count(*) FILTER(WHERE p.won)::int w,count(*)::int n FROM rings.players p JOIN rings.users u ON u.id=p.user_id JOIN rings.matches m ON m.id=p.match_id WHERE m.mode IN('net','team','cup') AND (SELECT count(*) FROM rings.players q WHERE q.match_id=m.id AND q.user_id IS NOT NULL)>1 GROUP BY u.id,u.name HAVING count(*) FILTER(WHERE p.won)>0 ORDER BY w DESC,n LIMIT 20")).rows}
};
