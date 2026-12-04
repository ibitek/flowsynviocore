(()=>{
 let panel,current,version=0;
 const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
 async function request(ctx,action,body){
  const {data}=await ctx.sb.auth.getSession();if(!data.session)throw Error('Sign in first.');
  const url=new URL('https://app.synviocore.xyz/api/integrations/whatsapp/'+action);
  if(!body)url.searchParams.set('botId',ctx.botId);
  const r=await fetch(url,{method:body?'POST':'GET',headers:{authorization:'Bearer '+data.session.access_token,...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify({botId:ctx.botId,...body})}:{})});
  const result=await r.json();if(!r.ok)throw Error(result.error||'WhatsApp is unavailable.');return result;
 }

 let sdk;
 function facebook(appId,version){
  if(window.FB)return Promise.resolve(window.FB);
  return sdk||=new Promise((resolve,reject)=>{
   window.fbAsyncInit=()=>{window.FB.init({appId,autoLogAppEvents:true,xfbml:false,version});resolve(window.FB);};
   const script=document.createElement('script');script.src='https://connect.facebook.net/en_US/sdk.js';script.async=true;script.crossOrigin='anonymous';
   script.onerror=()=>{sdk=null;reject(Error('Facebook could not be loaded. Allow connect.facebook.net (ad blockers can block it) and try again.'));};
   document.head.append(script);
  });
 }
 // Meta reports the chosen account and number in a message from facebook.com; the code arrives in the login callback
 const CALLBACK=location.origin+'/wa-callback.html';
 function login(win,start){
  return new Promise((resolve,reject)=>{
   let code=null,picked=null,done=false;
   const finish=(error,value)=>{if(done)return;done=true;removeEventListener('message',listen);clearTimeout(timer);error?reject(error):resolve(value);};
   const ready=()=>{if(code&&picked)finish(null,{code,...picked});};
   const listen=event=>{
    if(!/^https:\/\/([a-z0-9-]+\.)*facebook\.com$/.test(event.origin))return;
    let data;try{data=typeof event.data==='string'?JSON.parse(event.data):event.data;}catch{return;}
    if(data?.type!=='WA_EMBEDDED_SIGNUP')return;
    const info=data.data||{};
    if(String(data.event).startsWith('FINISH')||info.waba_id){picked={wabaId:info.waba_id,phoneNumberId:info.phone_number_id};ready();}
    else if(data.event==='CANCEL')finish(Error(data.data?.error_message?'Meta stopped the setup: '+data.data.error_message:'Setup was closed before it finished. Nothing was connected.'));
    else if(data.event==='ERROR')finish(Error('Meta reported an error: '+(data.data?.error_message||'unknown')+'. Nothing was connected.'));
   };
   addEventListener('message',listen);
   const timer=setTimeout(()=>finish(Error('Facebook did not answer. Start again.')),15*60000);
   const back=event=>{
    if(event.origin!==location.origin||event.data?.type!=='synvio-wa-oauth')return;
    removeEventListener('message',back);clearInterval(watch);
    if(event.data.state!==start.attemptId)return finish(Error('The Facebook answer did not match this setup. Start again.'));
    code=typeof event.data.code==='string'?event.data.code:null;
    if(!code)return finish(Error(event.data.error==='access_denied'?'Facebook login was cancelled. Nothing was connected.':'Facebook did not finish the setup. Nothing was connected.'));
    // the account message normally comes first; give it a moment
    setTimeout(()=>{if(!picked){picked={};ready();}},4000);
    ready();
   };
   addEventListener('message',back);
   const url=new URL('https://www.facebook.com/'+start.version+'/dialog/oauth');
   for(const [k,v] of Object.entries({client_id:start.appId,redirect_uri:CALLBACK,config_id:start.configId,response_type:'code',override_default_response_type:'true',state:start.attemptId,
    extras:JSON.stringify({version:'v4',...(start.mode==='business'?{featureType:'whatsapp_business_app_onboarding'}:{})})}))url.searchParams.set(k,v);
   if(!win||win.closed)return finish(Error('Your browser blocked the Facebook window. Allow pop-ups for flow.synviocore.xyz and try again.'));
   win.location.href=url.href;
   const watch=setInterval(()=>{if(win.closed&&!code){clearInterval(watch);setTimeout(()=>{if(!code)finish(Error('The Facebook window was closed before it finished. Nothing was connected.'));},1500);}},800);
  });
 }
 async function signup(ctx,mode,box,message,ticket){
  message.textContent='Opening Facebook…';
  // open the window during the click, or browsers block it
  const win=open('about:blank','synvio-whatsapp','width=720,height=820');
  let start;
  try{start=await request(ctx,'start',{mode});}catch(error){win?.close();throw error;}
  message.textContent='Finish the steps in the Facebook window…';
  const result=await login(win,start).finally(()=>{try{win?.close();}catch{}});
  message.textContent='Checking the number with Meta…';
  const auth={attemptId:start.attemptId,nonce:start.nonce};
  const found=await request(ctx,'exchange',{...auth,code:result.code,redirect:'callback',...(result.wabaId?{wabaId:result.wabaId}:{}),...(result.phoneNumberId?{phoneNumberId:result.phoneNumberId}:{})});
  let phone=found.selected;
  if(!phone){
   if(ticket!==version)return;
   phone=await new Promise(resolve=>{
    box.replaceChildren(node('h4','Choose the number'),node('p','Meta shared these numbers. Pick the one this assistant answers.'));
    const list=node('div');list.className='wa-numbers';
    for(const n of found.numbers){const b=node('button',(n.name?n.name+' · ':'')+(n.number||n.id));b.type='button';b.onclick=()=>resolve(n.id);list.append(b);}
    box.append(list);message.textContent='Choose a number.';
   });
  }
  const chosen=found.numbers.find(n=>n.id===phone);
  if(!await synvioConfirm('Connect '+(chosen?.number||'this number')+' to this assistant? Automatic replies start switched off.',{ok:'Connect number'}))throw Error('Not connected. You can start again any time.');
  message.textContent='Connecting the number…';
  await request(ctx,'finish',{...auth,phoneNumberId:phone,confirmed:true});
 }
 async function load(ctx,ticket){
  panel.replaceChildren(node('h3','WhatsApp'),node('p','Checking connection…'));
  try{
   const status=await request(ctx,'status');if(ticket!==version)return;
   panel.replaceChildren(node('h3','WhatsApp'));
   const message=node('p');message.setAttribute('role','status');panel.append(message);
   const run=async(button,action)=>{button.disabled=true;message.textContent='Working…';try{await action();if(ticket===version)await load(ctx,ticket);}catch(e){if(ticket===version)message.textContent=e.message;}finally{button.disabled=false;}};
   const button=(label,action)=>{const b=node('button',label);b.type='button';b.onclick=()=>run(b,action);return b;};
   const connection=status.connections[0];
   const expired=!!(connection?.token_expires_at&&Date.parse(connection.token_expires_at)<=Date.now());
   const actions=node('div');actions.className='wa-actions';
   if(connection){
    message.textContent=(expired?'Reconnect required: ':'Connected: ')+(connection.verified_name||'WhatsApp')+' · '+connection.display_phone_number;
    panel.dataset.state=expired?'expired':'connected';
    if(connection.token_expires_at){const expiry=node('p',expired?'Meta authorization has expired. Incoming messages are saved, but Synvio cannot send replies. Renew authorization below.':'Authorization valid until '+new Date(connection.token_expires_at).toLocaleString()+'. Temporary Meta test tokens must be renewed when they expire.');expiry.className=expired?'wa-warning':'wa-caption';panel.append(expiry);}
    panel.append(node('p',connection.automation==='all'?'AI may answer new conversations automatically.':'Automatic replies are off. New messages go to Inbox; approve AI per conversation.'));
    actions.append(button(connection.automation==='all'?'Turn off automatic replies':'Enable automatic replies',async()=>{
     const all=connection.automation!=='all';if(!await synvioConfirm(all?'Allow AI to answer ALL new conversations on this number? Use this only for a dedicated support number.':'Turn off automatic replies for new conversations?'))return;
     await request(ctx,'automation',{connectionId:connection.id,automation:all?'all':'manual',confirmed:true});
    }),button('Disconnect',async()=>{if(await synvioConfirm('Disconnect this number from Synvio?'))await request(ctx,'disconnect',{connectionId:connection.id});}));
    panel.append(actions);
   }else{
    message.textContent='No WhatsApp number connected.';
    panel.append(node('p','Use a registered Cloud API number. Your personal WhatsApp account is not moved or changed here.'));
    if(!status.workspaceConnected)panel.append(node('p','Connect Workspace below first. Automatic replies start switched off.'));
   }
    if(status.manualSetup&&(!connection||expired)){
     const details=node('details'),summary=node('summary','Administrator setup');details.append(summary,node('p','Use IDs and an access token from the same Meta app. The token is encrypted on the server and is never returned.'));
     const inputs={};for(const [name,label,type] of [['wabaId','WhatsApp account ID','text'],['phoneNumberId','Phone number ID','text'],['token','Access token','password']]){const wrap=node('label',label),input=node('input');input.type=type;input.autocomplete='off';input.maxLength=name==='token'?4096:40;wrap.append(input);details.append(wrap);inputs[name]=input;}
     const connect=button('Connect number',async()=>{const body=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value.trim()]));body.confirmed=true;try{await request(ctx,'connect',body);}finally{inputs.token.value='';}});connect.disabled=!status.workspaceConnected;details.append(connect);panel.append(details);
    }
    if(!connection||expired){
     const box=node('div');box.className='wa-signup';
     if(status.configured){
      box.append(node('h4','Connect with Facebook'),node('p','Log in with the Facebook account that manages your business. Meta lets you pick or create the WhatsApp Business account and number, then Synvio links it to this assistant.'));
      const row=node('div');row.className='wa-actions';
      const primary=button(expired?'Renew with Facebook':'Connect with Facebook',()=>signup(ctx,'new',box,message,ticket));primary.className='wa-primary';primary.disabled=!status.workspaceConnected;row.append(primary);
      if(status.coexistence){const app=button('Use my WhatsApp Business app number',()=>signup(ctx,'business',box,message,ticket));app.disabled=!status.workspaceConnected;row.append(app);}
      box.append(row);
     }else box.append(node('p','Connect with Facebook is not switched on for this workspace yet. Use Administrator setup below, or ask your Synvio administrator.'));
     const manual=panel.querySelector('details');manual?manual.before(box):panel.append(box);
    }
   panel.append(button('Refresh status',async()=>{}),node('p','After connecting, publish this assistant and send a new message from a different WhatsApp account. Standard replies are available for 24 hours after a customer message.'));
  }catch(e){if(ticket===version)panel.replaceChildren(node('h3','WhatsApp'),node('p',e.message));}
 }
 window.SynvioWhatsApp={mount(ctx){
  if(!panel){panel=node('section');panel.id='whatsapp-connection';panel.className='card connection-section wa-connection';ctx.parent.before(panel);}
  panel.hidden=!ctx.visible;if(!ctx.visible){current=null;version++;return;}
  if(!ctx.botId||current===ctx.botId)return;current=ctx.botId;void load(ctx,++version);
 }};
})();
