import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
function master(environment){const s=environment.BYOK_ENCRYPTION_KEY||'';if(!/^[a-f0-9]{64}$/i.test(s))throw Error('BYOK encryption is not configured.');return Buffer.from(s,'hex');}
export function encryptKey(secret,org,environment){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',master(environment),iv);cipher.setAAD(Buffer.from(org));const data=Buffer.concat([cipher.update(secret,'utf8'),cipher.final()]);return ['v1',iv.toString('base64'),cipher.getAuthTag().toString('base64'),data.toString('base64')].join('.');}
export function decryptKey(value,org,environment){const [v,iv,tag,data]=value.split('.');if(v!=='v1')throw Error('Unsupported key format.');const decipher=createDecipheriv('aes-256-gcm',master(environment),Buffer.from(iv,'base64'));decipher.setAAD(Buffer.from(org));decipher.setAuthTag(Buffer.from(tag,'base64'));return Buffer.concat([decipher.update(Buffer.from(data,'base64')),decipher.final()]).toString('utf8');}
// BYOK was retired on 2026-12-03: one price list, SYNVIO AI through OpenRouter for everyone.
export async function aiRoute(sb,org,environment){return platformRoute(environment);}
// SYNVIO/CORE AI (no BYOK) runs on OpenRouter only. The model stays gpt-4.1-mini: billed-ai.js prices exactly that model.
export function platformRoute(environment){const key=String(environment.OPENROUTER_API_KEY||'').trim();if(key)return {provider:'openrouter',model:'openai/gpt-4.1-mini',key,byok:false};throw Error('SYNVIO/CORE AI is not connected: add OPENROUTER_API_KEY.');}
// Fixed provider endpoints. User-controlled URLs are never accepted.
export function providerRequest(route,payload){
 const output=Math.min(payload.max_output_tokens||900,1200);
 if(route.provider==='openai')return {url:'https://api.openai.com/v1/responses',headers:{Authorization:'Bearer '+route.key,'Content-Type':'application/json'},body:{...payload,model:route.model,max_output_tokens:output,store:false}};
 const items=typeof payload.input==='string'?[{role:'user',content:payload.input}]:payload.input;
 if(route.provider==='openrouter'){
  const part=p=>p.type==='input_image'?{type:'image_url',image_url:{url:typeof p.image_url==='string'?p.image_url:p.image_url?.url}}:{type:'text',text:p.text||''};
  const messages=(items||[]).map(m=>({role:m.role==='assistant'?'assistant':m.role==='system'||m.role==='developer'?'system':'user',content:typeof m.content==='string'?m.content:(m.content||[]).map(p=>{if(!['input_text','output_text','input_image'].includes(p.type))throw Error('This input type is not supported.');return part(p);})}));
  const format=payload.text?.format?.type==='json_schema'?{response_format:{type:'json_schema',json_schema:{name:payload.text.format.name||'answer',strict:payload.text.format.strict!==false,schema:payload.text.format.schema}}}:{};
  return {url:'https://openrouter.ai/api/v1/chat/completions',headers:{Authorization:'Bearer '+route.key,'Content-Type':'application/json','HTTP-Referer':'https://synviocore.xyz','X-Title':'SYNVIO'},
   body:{model:route.model,messages:[...(payload.instructions?[{role:'system',content:payload.instructions}]:[]),...messages],max_tokens:output,stream:false,...format}};
 }
 const messages=(items||[]).map(m=>({role:m.role==='assistant'?'assistant':'user',content:typeof m.content==='string'?m.content:(m.content||[]).map(p=>{if(!['input_text','output_text'].includes(p.type))throw Error('This BYOK adapter supports text only. Choose OpenAI BYOK for image/file inspection.');return p.text||'';}).join('\n')}));
 let instructions=payload.instructions||'';
 if(payload.text?.format?.type==='json_schema')instructions+='\nReturn only valid JSON matching this schema, without markdown: '+JSON.stringify(payload.text.format.schema);
 if(route.provider==='deepseek')return {url:'https://api.deepseek.com/chat/completions',headers:{Authorization:'Bearer '+route.key,'Content-Type':'application/json'},body:{model:route.model,messages:[{role:'system',content:instructions},...messages],max_tokens:output,stream:false,...(payload.text?.format?.type==='json_schema'?{response_format:{type:'json_object'}}:{})}};
 if(route.provider==='anthropic')return {url:'https://api.anthropic.com/v1/messages',headers:{'x-api-key':route.key,'anthropic-version':'2023-06-01','Content-Type':'application/json'},body:{model:route.model,system:instructions,messages,max_tokens:output}};
 throw Error('Unsupported provider.');
}
export function normalizeResponse(provider,r){if(provider==='openai')return r;
 if(provider==='openrouter'){const c=r.choices?.[0]||{},u=r.usage||{};return {id:r.id,model:r.model,status:c.finish_reason==='length'?'incomplete':'completed',output:[{type:'message',role:'assistant',content:[{type:'output_text',text:c.message?.content||''}]}],usage:{input_tokens:u.prompt_tokens??0,output_tokens:u.completion_tokens??0,input_tokens_details:{cached_tokens:u.prompt_tokens_details?.cached_tokens||0}}};}const text=provider==='deepseek'?r.choices?.[0]?.message?.content:(r.content||[]).filter(x=>x.type==='text').map(x=>x.text).join('');const complete=provider==='deepseek'?r.choices?.[0]?.finish_reason==='stop':['end_turn','stop_sequence'].includes(r.stop_reason);return {id:r.id,model:r.model,status:complete?'completed':'incomplete',output:[{type:'message',role:'assistant',content:[{type:'output_text',text:text||''}]}],usage:{input_tokens:r.usage?.input_tokens??r.usage?.prompt_tokens??0,output_tokens:r.usage?.output_tokens??r.usage?.completion_tokens??0}};}
