import { createClient } from "npm:@supabase/supabase-js@2.120.0";
const env=(key:string)=>Deno.env.get(key)||"";
const projectUrl=env("SUPABASE_URL"),serviceKey=env("SUPABASE_SERVICE_ROLE_KEY");
const resendKey=env("RESEND_API_KEY"),fromAddress=env("FORSA_EMAIL_FROM");
const siteUrl=env("FORSA_SITE_URL")||"https://forrsa.vercel.app";
const rolloutAt=env("FORSA_WELCOME_ROLLOUT_AT")||"2026-12-11T07:31:09.423Z";
const allowedOrigins=new Set(["https://forrsa.vercel.app","https://forsa-oka7med.vercel.app","https://forsa-git-main-oka7med.vercel.app"]);
const admin=createClient(projectUrl,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
const [welcomeAr,welcomeEn]=await Promise.all([Deno.readTextFile(new URL("./templates/welcome_ar.html",import.meta.url)),Deno.readTextFile(new URL("./templates/welcome_en.html",import.meta.url))]);
const escapeHtml=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] as string));
function reply(data:unknown,status:number,cors:Record<string,string>){return new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}})}
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"",cors={"Access-Control-Allow-Origin":allowedOrigins.has(origin)?origin:"https://forrsa.vercel.app","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
 if(origin&&!allowedOrigins.has(origin))return reply({error:"Origin not approved"},403,cors);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405,cors);
 if(!projectUrl||!serviceKey||!resendKey||!fromAddress)return reply({error:"Welcome email sender credentials are not configured"},503,cors);
 try{
  const token=(req.headers.get("authorization")||"").match(/^Bearer\s+(.+)$/i)?.[1];
  if(!token)return reply({error:"Sign in required"},401,cors);
  const {data:authData,error:authError}=await admin.auth.getUser(token),user=authData?.user;
  if(authError||!user||user.is_anonymous||!user.email)return reply({error:"A valid signed-in account is required"},401,cors);
  const providers=Array.isArray(user.app_metadata?.providers)?user.app_metadata.providers:[];
  if(!(user.email_confirmed_at||user.confirmed_at||providers.includes("google")))return reply({error:"Verify your email before requesting a welcome message"},403,cors);
  const created=Date.parse(user.created_at||"");
  if(!Number.isFinite(created)||created<Date.parse(rolloutAt))return reply({sent:false,skipped:"pre-existing-account"},200,cors);
  let requestedLocale="en";try{const body=await req.json();if(body?.locale==="ar"||body?.locale==="en")requestedLocale=body.locale}catch{}
  const {data:preference}=await admin.from("user_preferences").select("language").eq("user_id",user.id).maybeSingle();
  const metaLocale=user.user_metadata?.locale;
  const locale=preference?.language==="ar"||preference?.language==="en"?preference.language:metaLocale==="ar"||metaLocale==="en"?metaLocale:requestedLocale;
  const {data:existing,error:existingError}=await admin.from("welcome_email_deliveries").select("status").eq("user_id",user.id).maybeSingle();
  if(existingError)throw existingError;
  if(existing?.status==="sent"||existing?.status==="sending")return reply({sent:false,alreadyProcessed:true},200,cors);
  if(existing?.status==="failed"){
   const {data:claimed,error}=await admin.from("welcome_email_deliveries").update({email:user.email,locale,status:"sending",last_error:null,updated_at:new Date().toISOString()}).eq("user_id",user.id).eq("status","failed").select("user_id").maybeSingle();
   if(error)throw error;if(!claimed)return reply({sent:false,alreadyProcessed:true},200,cors);
  }else{
   const {error}=await admin.from("welcome_email_deliveries").insert({user_id:user.id,email:user.email,locale,status:"sending"});
   if(error){if(error.code==="23505")return reply({sent:false,alreadyProcessed:true},200,cors);throw error}
  }
  const meta=user.user_metadata||{},firstName=String(meta.first_name||meta.full_name||meta.name||user.email.split("@")[0]||"there").trim().split(/\s+/)[0].slice(0,60);
  const html=(locale==="ar"?welcomeAr:welcomeEn).replaceAll("{{FIRST_NAME}}",escapeHtml(firstName)).replaceAll("{{SITE_URL}}",escapeHtml(siteUrl));
  const subject=locale==="ar"?"أهلًا بك في فرصة — اكتشف فرصتك القادمة 💜":"Welcome to FORSA — your next opportunity starts here 💜";
  let provider:Response;
  try{provider=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":`Bearer ${resendKey}`,"Content-Type":"application/json"},body:JSON.stringify({from:fromAddress,to:[user.email],subject,html}),signal:AbortSignal.timeout(10000)})}
  catch{await admin.from("welcome_email_deliveries").update({status:"failed",last_error:"Email provider request failed",updated_at:new Date().toISOString()}).eq("user_id",user.id);return reply({error:"Welcome email provider is temporarily unavailable"},502,cors)}
  const raw=await provider.text();let providerData:Record<string,unknown>={};try{providerData=JSON.parse(raw)}catch{}
  if(!provider.ok){await admin.from("welcome_email_deliveries").update({status:"failed",last_error:String(providerData.message||providerData.name||`Provider HTTP ${provider.status}`).slice(0,500),updated_at:new Date().toISOString()}).eq("user_id",user.id);return reply({error:"Welcome email could not be delivered"},502,cors)}
  const {error:finishError}=await admin.from("welcome_email_deliveries").update({status:"sent",provider_message_id:typeof providerData.id==="string"?providerData.id:null,sent_at:new Date().toISOString(),last_error:null,updated_at:new Date().toISOString()}).eq("user_id",user.id);
  if(finishError)throw finishError;
  return reply({sent:true,locale},200,cors);
 }catch{return reply({error:"Welcome email service request failed"},500,cors)}
});
