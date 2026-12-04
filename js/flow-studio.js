(()=>{
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],sb=window.synvioSupabase;
 const studioIcons={conversation:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H12L8 20v-4H6.5A2.5 2.5 0 0 1 4 13.5Z"/></svg>',knowledge:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17.5A2.5 2.5 0 0 0 17.5 17H4Z"/><path d="M4 4.5V20a2 2 0 0 0 2 2h13.5"/><path d="M8 7h8M8 11h7"/></svg>',design:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m13.5 3.5 7 7L11 20l-7-7Z"/><path d="m8 9 7 7"/></svg>',trees:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7.7 7.2 10.5 16M16.3 7.2 13.5 16"/></svg>',capabilities:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m13 2-9 12h7l-1 8 9-12h-7Z"/></svg>',connect:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1.1-1.1"/></svg>',publish:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 4 6-4 12-4-12Z"/><path d="m5 10 7-7 7 7"/></svg>'};
 function applyStudioIcons(){all('#nav button[data-page]').forEach(button=>{const name=button.dataset.page;button.setAttribute('aria-label',button.dataset.title);button.title=button.dataset.title;button.innerHTML=(studioIcons[name]||'')+'<span>'+button.dataset.title+'</span>';});}
 applyStudioIcons();
 const chromeIcons={plus:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',back:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>',play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 10 7-10 7Z"/></svg>',save:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h12l3 3v15H5Z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/></svg>',spark:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8Z"/></svg>',logout:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5H5v14h5M14 8l4 4-4 4M18 12H9"/></svg>'};
 function setButtonIcon(id,icon,label){const button=$('#'+id);if(button)button.innerHTML=(chromeIcons[icon]||'')+'<span>'+label+'</span>';}
 setButtonIcon('home-create','plus','New assistant');setButtonIcon('create','plus','New assistant');setButtonIcon('back-agents','back','All assistants');setButtonIcon('test','play','Test conversation');setButtonIcon('save','save','Save draft');setButtonIcon('help','spark','Kaelia');setButtonIcon('logout','logout','Sign out');
 function channelNotice(id,parent,message){let note=$('#'+id);if(!note){note=document.createElement('p');note.id=id;note.className='channel-summary';parent.append(note);}note.textContent=message;return note;}
 function applyChannelPresentation(){const instagram=['instagram','messenger','whatsapp','email'].includes(c.channel),isMessenger=c.channel==='messenger',isWhatsApp=c.channel==='whatsapp',isEmail=c.channel==='email';
  $('#editor').dataset.channel=c.channel||'web';
  const designTab=$('#nav [data-page="design"]');designTab.hidden=instagram;
  if(instagram&&!$('[data-panel="design"]').hidden)$('#nav [data-page="conversation"]').click();
  $('#help-context').textContent=(bot?.name||'Assistant')+' · '+(isEmail?'Email':isWhatsApp?'WhatsApp':isMessenger?'Messenger':instagram?'Instagram DM':'Website chat');
  $('#test-dialog').dataset.channel=$('#test-dock').dataset.channel=c.channel||'web';
const connectIntro=$('[data-panel="connect"] .intro');const publishIntro=$('[data-panel="publish"] .intro');
  channelNotice('channel-summary',connectIntro,isEmail?'Email is this assistant’s channel. Choose the address it answers and whether it drafts replies for your team.':isWhatsApp?'WhatsApp is this assistant’s channel. Connect a registered Cloud API number. Existing personal WhatsApp accounts cannot be linked here.':isMessenger?'Messenger is this assistant’s channel. Connect your Facebook Page below. Page credentials are encrypted by SYNVIO/APP.':instagram?'Instagram DM is this assistant’s channel. Connect the account securely through SYNVIO/APP; Meta credentials are never stored in FLOW.':'Website chat is this assistant’s channel. Your team can take over from Inbox whenever you want.');
  let instagramControl=$('#instagram-connection');if(instagram&&!isMessenger&&!isWhatsApp&&!isEmail&&!instagramControl){instagramControl=document.createElement('div');instagramControl.id='instagram-connection';instagramControl.className='instagram-connection';instagramControl.innerHTML='<div><h3>Instagram Direct Messages</h3><p id="instagram-account-status">Checking connection…</p></div><div class="row"><button type="button" id="connect-instagram" class="primary">Connect Instagram</button><button type="button" id="disconnect-instagram" hidden>Disconnect Instagram</button><button type="button" id="refresh-instagram">Refresh status</button></div>';$('[data-panel="connect"] .card').before(instagramControl);$('#connect-instagram').onclick=()=>buttonAction($('#connect-instagram'),'Opening secure connection…','Connected',startInstagramConnect);$('#disconnect-instagram').onclick=disconnectInstagram;$('#refresh-instagram').onclick=()=>buttonAction($('#refresh-instagram'),'Checking…','Updated',loadInstagramStatus);}
  if(instagramControl){instagramControl.hidden=!instagram||isMessenger||isWhatsApp||isEmail;if(instagram&&!isMessenger&&!isWhatsApp&&!isEmail)void loadInstagramStatus().catch(()=>{});}
  const origin=$('[data-config="origins"]'),embed=$('#embed'),copy=$('#copy-embed');
  messengerControls(isMessenger);
  window.SynvioWhatsApp?.mount({visible:isWhatsApp,botId:bot?.id,sb,parent:$('[data-panel="connect"] .card')});
  origin.closest('label').hidden=instagram;embed.closest('label').hidden=instagram;copy.hidden=instagram;
  const embedHint=copy.nextElementSibling;if(embedHint?.tagName==='P')embedHint.hidden=instagram;
  channelNotice('channel-publish-note',publishIntro,isEmail?'Publish the email assistant here. Email does not use a website widget or embed code.':isWhatsApp?'Publish WhatsApp settings after connecting a number. Automatic replies are controlled in Connections.':isMessenger?'Publish the Messenger assistant here. Connect a Facebook Page in Connections; Messenger does not use an embed code.':instagram?'Publish the assistant settings here. Manage the connected Instagram account in Connections. Instagram does not use a website widget or embed code.':'Publish the saved draft after adding the website origin. The embed code below is unique to this assistant.');
  $('#publish').textContent=isEmail?'Publish email settings':isWhatsApp?'Publish WhatsApp settings':isMessenger?'Publish Messenger settings':instagram?'Publish Instagram settings':'Publish saved draft';
  setButtonIcon('test','play','Test conversation');
 }

 let messengerConnections=[],messengerStatusRequest=0,messengerAttempt=null;
 async function messengerRequest(path,body){
  const {data}=await sb.auth.getSession();if(!data.session)throw Error('Sign in first.');
  const response=await fetch('https://app.synviocore.xyz/api/integrations/messenger/'+path,{method:body?'POST':'GET',credentials:path==='oauth-start'?'include':'omit',headers:{authorization:'Bearer '+data.session.access_token,...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const result=await response.json();if(!response.ok)throw Error(result.error||'Messenger is unavailable.');return result;
 }
 async function loadMessengerStatus(){
  const id=bot?.id,seq=++messengerStatusRequest,status=$('#messenger-status');messengerConnections=[];
  $('#disconnect-messenger').hidden=true;status.textContent='Checking connection…';
  try{const result=await messengerRequest('status?botId='+encodeURIComponent(id));if(id!==bot?.id||seq!==messengerStatusRequest)return;
   messengerConnections=(result.connections||[]).filter(x=>x.status==='active'&&!x.disconnected_at);
   const connection=messengerConnections[0];
   status.textContent=connection?('Connected: '+connection.page_name+' · Page '+connection.page_id+'. '+(connection.token_expires_at&&Date.parse(connection.token_expires_at)<=Date.now()?'Token expired. Reconnect below.':bot.published?'Assistant published. Complete webhook setup in Meta to receive messages.':'Save and publish this assistant to enable replies.')):'No Facebook Page connected.';
   $('#disconnect-messenger').hidden=!connection;
  }catch(e){if(id===bot?.id&&seq===messengerStatusRequest)status.textContent=e.message;throw e;}
 }
 function messengerControls(show){
  let panel=$('#messenger-connection');
  if(!panel&&show){
   panel=document.createElement('section');panel.id='messenger-connection';panel.className='card messenger-connection';
   panel.innerHTML='<h3>Facebook Messenger</h3><p id="messenger-status" role="status"></p><p class="muted">Sign in with Facebook, allow access to your Page, then choose it here. We securely manage the connection and message subscription for you.</p><div class="row"><button type="button" class="primary" id="authorize-messenger">Connect with Facebook</button><button type="button" id="refresh-messenger">Refresh status</button><button type="button" id="disconnect-messenger" hidden>Disconnect</button></div><section id="messenger-page-picker" hidden><h4>Choose your Facebook Page</h4><p class="muted">Only Pages shared during authorization are listed. This assistant connects to one Page.</p><label>Facebook Page<select id="messenger-page-choice"></select></label><button type="button" class="primary" id="finish-messenger">Connect selected Page</button><p id="messenger-oauth-status" role="status" aria-live="polite"></p></section><details><summary>Advanced · manual token setup</summary><p class="muted">For administrator troubleshooting. Normal setup uses Connect with Facebook above.</p><label>Facebook Page ID<input id="messenger-page-id" inputmode="numeric" autocomplete="off" placeholder="Your numeric Page ID"></label><label>Page access token<input id="messenger-token" type="password" autocomplete="new-password" spellcheck="false" placeholder="Paste the Page token here"></label><button type="button" id="connect-messenger">Connect Page manually</button></details><p class="muted">After connecting, publish this assistant and send a test message to your Page. Standard replies are available for 24 hours after a customer message.</p>';
   $('[data-panel="connect"] .card').before(panel);
   $('#authorize-messenger').onclick=()=>buttonAction($('#authorize-messenger'),'Opening Facebook…','Continue in Facebook',async()=>{
    const id=bot.id;if(dirty)await save();const result=await messengerRequest('oauth-start',{botId:id});
    const target=new URL(result.authorizeUrl);if(target.origin!=='https://www.facebook.com')throw Error('Facebook authorization is unavailable.');
    location.assign(target.href);
   });
   $('#finish-messenger').onclick=()=>buttonAction($('#finish-messenger'),'Connecting…','Connected',async()=>{
    const pending=messengerAttempt;if(!pending||pending.botId!==bot.id)throw Error('Start Connect with Facebook again.');
    const status=$('#messenger-oauth-status');status.textContent='Connecting your Page and enabling messages…';
    try{await messengerRequest('oauth-finish',{attemptId:pending.id,pageId:$('#messenger-page-choice').value});
     if(bot.id===pending.botId){messengerAttempt=null;$('#messenger-page-picker').hidden=true;clearMessengerReturn();await loadMessengerStatus();notice('Facebook Page connected. Publish your assistant, then send a test message.');}
    }catch(e){status.textContent=e.message;throw e;}
   });
   $('#connect-messenger').onclick=()=>buttonAction($('#connect-messenger'),'Connecting…','Connected',async()=>{
    const requested=bot.id,pageId=$('#messenger-page-id').value.trim(),pageToken=$('#messenger-token').value.trim();
    try{if(dirty)await save();await messengerRequest('connect',{botId:requested,pageId,pageToken});if(bot.id===requested)await loadMessengerStatus();}finally{$('#messenger-token').value='';}
   });
   $('#refresh-messenger').onclick=()=>buttonAction($('#refresh-messenger'),'Checking…','Updated',loadMessengerStatus);
   $('#disconnect-messenger').onclick=()=>buttonAction($('#disconnect-messenger'),'Disconnecting…','Disconnected',async()=>{const id=bot.id;for(const connection of messengerConnections)await messengerRequest('disconnect',{botId:id,connectionId:connection.id});if(bot.id===id)await loadMessengerStatus();});
  }
  if(panel){panel.hidden=!show;$('#messenger-token').value='';$('#messenger-page-id').value='';$('#messenger-page-picker').hidden=!show||messengerAttempt?.botId!==bot?.id;if(show)void loadMessengerStatus().catch(()=>{});}
 }
 function clearMessengerReturn(){const url=new URL(location.href);for(const k of ['messenger','attempt'])url.searchParams.delete(k);history.replaceState(null,'',url.href);}
 async function resumeMessengerOAuth(params){
  if(!params.has('messenger'))return;
  if(params.get('messenger')==='cancelled'){clearMessengerReturn();notice('Facebook authorization was cancelled. Your existing connection was not changed.');return;}
  if(!bot||bot.draft.channel!=='messenger')return;
  $('#nav [data-page="connect"]').click();
  if(!params.get('attempt')){clearMessengerReturn();throw Error('The Facebook authorization link expired or was already used. Start Connect with Facebook again.');}
  const result=await messengerRequest('oauth-pages?attemptId='+encodeURIComponent(params.get('attempt')));
  if(result.botId!==bot.id)throw Error('This connection belongs to another assistant. Open its Connections page.');
  if(result.status==='complete'){clearMessengerReturn();await loadMessengerStatus();return;}
  if(result.status!=='ready'){clearMessengerReturn();throw Error(result.error||'Facebook connection is not ready. Start Connect with Facebook again.');}
  messengerAttempt={id:params.get('attempt'),botId:bot.id};
  $('#messenger-page-choice').replaceChildren(...result.pages.map(p=>new Option(p.name+' · '+p.id,p.id)));
  $('#messenger-page-picker').hidden=false;$('#messenger-oauth-status').textContent='Facebook authorization completed. Choose a Page to finish connecting.';
  $('#messenger-page-choice').focus();
 }

 async function instagramRequest(path,options={}){const {data}=await sb.auth.getSession();if(!data.session)throw Error('Sign in first.');let response;try{response=await fetch('https://app.synviocore.xyz/api/integrations/instagram/'+path,{...options,headers:{authorization:'Bearer '+data.session.access_token,...(options.headers||{})}});}catch{throw Error('Could not reach SYNVIO/APP. Check the central integration deployment.');}const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'Instagram connection is unavailable.');return result;}
 async function startInstagramConnect(){const result=await instagramRequest('connect?botId='+encodeURIComponent(bot.id)+'&format=json');if(typeof result.authorizeUrl!=='string')throw Error('Could not start the Instagram connection.');location.assign(result.authorizeUrl);}
 let instagramConnections=[],instagramStatusRequest=0;
 async function loadInstagramStatus(){
  const requestedBot=bot?.id,requestId=++instagramStatusRequest,status=$('#instagram-account-status'),button=$('#connect-instagram'),disconnect=$('#disconnect-instagram');
  instagramConnections=[];if(disconnect)disconnect.hidden=true;if(!requestedBot||!status||!button)return;
  status.textContent='Checking Instagram connection…';
  try{const result=await instagramRequest('status?botId='+encodeURIComponent(requestedBot));if(bot?.id!==requestedBot||requestId!==instagramStatusRequest)return;
   instagramConnections=(result.connections||[]).filter(item=>item.status==='active'&&!item.disconnected_at&&item.id);
   const connection=instagramConnections[0];
   if(connection){const expired=connection.token_expires_at&&Date.parse(connection.token_expires_at)<=Date.now();status.textContent=(expired?'Authorization expired':'Connected')+(connection.instagram_username?' as @'+connection.instagram_username:'')+'. '+(expired?'Reconnect Instagram to receive and send messages.':(bot.published?'Assistant published. Complete webhook setup in Meta to receive messages.':'Publish this assistant to enable replies.')+' '+'Your team can take over in Inbox.');button.textContent='Reconnect Instagram';disconnect.hidden=false;}
   else{status.textContent='No Instagram account connected. Connect an account, then publish the assistant.';button.textContent='Connect Instagram';}
  }catch(error){if(bot?.id===requestedBot&&requestId===instagramStatusRequest)status.textContent=error.message+' Use Refresh status to try again.';throw error;}
 }
 async function disconnectInstagram(){
  const requestedBot=bot?.id,connections=[...instagramConnections],button=$('#disconnect-instagram');
  if(!requestedBot||!connections.length||button.disabled)return;
  if(!await synvioConfirm('Disconnect Instagram from this assistant? New Instagram messages will stop routing to it. Existing conversations are kept.'))return;
  button.disabled=true;notice('');
  try{for(const connection of connections)await instagramRequest('disconnect',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({connectionId:connection.id,botId:requestedBot})});
   if(bot?.id===requestedBot){await loadInstagramStatus();notice('Instagram disconnected. Existing conversations have been kept.');}
  }catch(error){notice(error.message);}finally{button.disabled=false;}
 }
 let bots=[],bot=null,c={},widget=null,testWidget=null,dirty=false,orgId=null;window.__flowState=()=>({bot,dirty});
 let designDevice='desktop',previewWidth=1440,previewHeight=900;
 const layoutKeys=['format','width','height','fontSize','wx','wy','lx','ly','margin'];
 function layout(){return designDevice!=='desktop'&&c.responsive?.[designDevice]?.enabled?c.responsive[designDevice]:c;}
 function layoutInputs(){const active=layout();all('[data-config]').filter(x=>layoutKeys.includes(x.dataset.config)).forEach(x=>{x.value=active[x.dataset.config]??(x.dataset.config==='margin'?10:'');x.disabled=designDevice!=='desktop'&&!c.responsive?.[designDevice]?.enabled;});$('#device-override-label').hidden=designDevice==='desktop';$('#device-override').checked=!!c.responsive?.[designDevice]?.enabled;outputs();}
 $('#preview-contact').onchange=()=>{if(widget){widget.contactPreview=$('#preview-contact').checked;widget.render();}};
 function scalePreview(){const fit=$('#preview-fit');if(!fit.clientWidth)return;const scale=Math.min(1,fit.clientWidth/previewWidth,Math.max(280,innerHeight-270)/previewHeight);$('#stage').style.width=previewWidth+'px';$('#stage').style.height=previewHeight+'px';$('#stage').style.transform='scale('+scale+')';$('#preview-size').style.width=previewWidth*scale+'px';$('#preview-size').style.height=previewHeight*scale+'px';$('#preview-scale').textContent=previewWidth+' × '+previewHeight+' · '+Math.round(scale*100)+'%';if(widget){widget.contactPreview=$('#preview-contact').checked;widget.update(c);}}
 function setDevice(device,preset=true){designDevice=device;$('#design-device').value=device;if(preset){[previewWidth,previewHeight]=device==='phone'?[390,844]:device==='tablet'?[820,1180]:[1440,900];$('#viewport-width').value=previewWidth;$('#viewport-height').value=previewHeight;}layoutInputs();scalePreview();}
 $('#design-device').onchange=e=>setDevice(e.target.value);
 $('#device-override').onchange=e=>{c.responsive??={};c.responsive[designDevice]={...Object.fromEntries(layoutKeys.map(k=>[k,c[k]??(k==='margin'?10:undefined)])),...(c.responsive[designDevice]||{}),enabled:e.target.checked};dirtyState();layoutInputs();scalePreview();};
 function customViewport(){previewWidth=Math.max(280,Math.min(2560,Number($('#viewport-width').value)||1440));previewHeight=Math.max(320,Math.min(1600,Number($('#viewport-height').value)||900));setDevice(previewWidth<=600?'phone':previewWidth<=1024?'tablet':'desktop',false);}
 $('#viewport-width').onchange=customViewport;$('#viewport-height').onchange=customViewport;$('#rotate-preview').onclick=()=>{[previewWidth,previewHeight]=[previewHeight,previewWidth];$('#viewport-width').value=previewWidth;$('#viewport-height').value=previewHeight;customViewport();};new ResizeObserver(scalePreview).observe($('#preview-fit'));
 async function buttonAction(button,pending,done,fn){if(button.disabled)return;const label=button.textContent;button.disabled=true;button.classList.add('is-working');button.textContent=pending;notice('');try{await fn();const restored=button.textContent===pending?label:button.textContent;button.textContent=done;button.classList.add('is-success');setTimeout(()=>{button.textContent=restored;button.classList.remove('is-success');},1600);}catch(e){notice(e.message);button.textContent='Try again';setTimeout(()=>button.textContent=label,1600);}finally{button.disabled=false;button.classList.remove('is-working');}}
 let noticeTimer;
 const notice=t=>{
  const bar=$('#notice');clearTimeout(noticeTimer);bar.replaceChildren();
  if(t){const text=document.createElement('span');text.textContent=t;const close=document.createElement('button');close.type='button';close.className='notice-close';close.setAttribute('aria-label','Dismiss');close.textContent='×';close.onclick=()=>notice('');bar.append(text,close);
   if(!/sign.in|administrator|authentication/i.test(t))noticeTimer=setTimeout(()=>notice(''),Math.min(12000,4000+t.length*40));}
  let homeNotice=$('#home-notice');
  if(!homeNotice){homeNotice=document.createElement('div');homeNotice.id='home-notice';homeNotice.className='card';homeNotice.setAttribute('role','status');$('#agent-home').prepend(homeNotice);}
  homeNotice.replaceChildren();homeNotice.hidden=!t;
  if(t){const message=document.createElement('p');message.textContent=t;homeNotice.append(message);if(/sign.in|administrator|authentication/i.test(t)){const login=document.createElement('a');login.href='/login.html?next=/';login.textContent='Sign in as administrator';homeNotice.append(login);}}
 };
 async function deleteBot(item){try{await call({action:'delete',botId:item.id,revision:item.revision});}catch(e){if(e.code!=='OPEN_CONVERSATIONS')throw e;if(!await window.synvioConfirm(e.message.replace(/ Close (it|them) in Inbox, then delete the assistant.$/,'')+' Close '+(/ 1 conversation /.test(e.message)?'it':'them')+' and delete the assistant? The conversation records are kept.',{title:'Conversations still open',ok:'Close and delete',danger:true}))throw Object.assign(Error('Not deleted: '+e.message),{code:'CANCELLED'});await call({action:'delete',botId:item.id,revision:item.revision,closeOpen:true});}}
 async function call(body){const {data}=await sb.auth.getSession();if(!data.session){location.href='/login.html?next=/';throw Error('Sign in first.');}let response;
  try{response=await fetch('/api/flow',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+data.session.access_token},body:JSON.stringify(body)});}catch{throw Object.assign(Error('Connection lost. Retry the same action.'),{code:'NETWORK'});}
  const r=await response.json();if(!response.ok)throw Object.assign(Error(r.error||'Request failed'),{code:r.code});return r;
 }
 const action=(name,extra={})=>call({action:name,botId:bot?.id,revision:bot?.revision,...extra});
 async function guarded(fn){notice('');try{await fn();}catch(e){notice(e.message);}}
 let saveChain=Promise.resolve(),autoTimer=0;
 function dirtyState(){knowledgeCount();dirty=true;$('#save-state').textContent='Unsaved changes';clearTimeout(autoTimer);autoTimer=setTimeout(autosave,1600);}
 // Quiet save of the draft (never the live bot). It keeps the revision current without redrawing fields, so typing in progress is safe.
 function autosave(){if(!bot||!dirty)return;saveChain=saveChain.catch(()=>{}).then(async()=>{if(!bot||!dirty)return;const owner=bot.id,snapshot=JSON.stringify(c);$('#save-state').textContent='Saving…';try{const r=await action('save',{config:c});if(!bot||owner!==bot.id)return;remember(r.bot);if(JSON.stringify(c)===snapshot){dirty=false;$('#save-state').textContent='Draft saved';if(!$('#test-dock').hidden)startTest();}else{$('#save-state').textContent='Unsaved changes';clearTimeout(autoTimer);autoTimer=setTimeout(autosave,800);}}catch(e){$('#save-state').textContent='Unsaved changes';notice(e.message);}});return saveChain;}
 // One account is both Flow and Workspace: every assistant is linked to Inbox automatically, nothing to connect.
 const linking=new Set();
 function linkInbox(){if(!bot||bot.connected||linking.has(bot.id))return;const id=bot.id;linking.add(id);action('connect',{connected:true}).then(r=>{if(!r?.bot)return;remember(r.bot);if(bot&&bot.id===id&&!dirty)fill();}).catch(()=>linking.delete(id));}
 function fill(){if(helpBot&&helpBot!==bot.id){showHelp(false);helpHistory=[];helpRequest=null;helpBot=null;$('#help-log').replaceChildren();}c=structuredClone(bot.draft);c.teamOnline??=true;c.visitorLanguage??=true;c.handoffButton??=true;for(const [k,v] of Object.entries({format:'floating',width:360,height:520,fontSize:14,margin:10,wx:100,wy:80,lx:100,ly:100,motion:'slide',icon:'chat',fontFamily:'Inter',radius:20,bubbleRadius:12,logoSize:32,scrollWidth:7,accent:'#4167dd',background:'#ffffff',text:'#26334b'}))c[k]??=v;for(const [k,v] of Object.entries({userBackground:c.accent,userText:'#ffffff',aiBackground:'#eef2ff',aiText:c.text,headerBackground:'#f2f5ff',headerText:'#26334b',inputBackground:'#ffffff',inputText:'#26334b',buttonBackground:c.accent,buttonText:'#ffffff',launcherBackground:c.accent,launcherText:'#ffffff',quickBackground:'#ffffff',quickText:'#26334b',borderColor:'#a8b5cf',scrollThumb:'#9aa9c2',scrollTrack:'#eef2f8',contactBackground:c.background,contactText:c.text,contactInputBackground:'#ffffff',contactInputText:'#26334b',contactButtonBackground:c.accent,contactButtonText:'#ffffff'}))c[k]??=v;c.ticketIntroEnabled??=true;c.spamProtection??=true;c.spamMinutes??=1;c.spamBurst??=6;c.spamPerMinute??=10;$('[data-ig-routing]').hidden=c.channel!=='instagram';$('[data-messenger-routing]').hidden=c.channel!=='messenger';knowledgeCount();renderNodes();$('#handoff-toggle').disabled=!bot.connected;$('#handoff-toggle').checked=c.mode!=='ai';dirty=false;$('#secret-box').hidden=true;$('#secret').value='';$('#save-state').textContent='Draft saved';all('[data-config]').forEach(x=>{if(x.type==='checkbox')x.checked=!!c[x.dataset.config];else x.value=c[x.dataset.config]??'';});$('#cards').value=(c.cards||[]).map(x=>x.title+' | '+x.text).join('\n');
  linkInbox();
  all('[data-config="mode"] option').forEach(x=>x.disabled=x.value!=='ai'&&!bot.connected);$('#live-state').textContent=bot.published?'Live · published version':'Offline';
  const target=c.format==='inline'?' data-target="#synvio-chat"':'';
  $('#embed').value=['instagram','messenger','email'].includes(c.channel)?'':(c.format==='inline'?'<div id="synvio-chat"></div>\n':'')+`<script src="${location.origin}/js/flow-widget.js" data-bot="${bot.id}"${target} defer><\/script>`;
  applyChannelPresentation();
  widget?.destroy();widget=new SynvioFlowWidget({mount:$('#stage'),config:c,designer:true,viewport:()=>({width:previewWidth,height:previewHeight}),onMove:cfg=>{c={...cfg};dirtyState();layoutInputs();},call:async()=>{throw Error('Use Test bot above for a real conversation.');}});layoutInputs();scalePreview();
 }
 function knowledgeCount(){const out=$('#knowledge-count');if(out)out.textContent=(c.knowledge||'').length.toLocaleString('en-US')+' / 100,000 characters';}
 let importingKnowledge=false;
 async function importKnowledge(files){if(importingKnowledge)return;const status=$('#knowledge-import-status'),owner=bot?.id;if(!owner)return;importingKnowledge=true;$('#knowledge-drop').setAttribute('aria-busy','true');try{if(!files.length)return;if(files.length>15)throw Error('Choose up to 15 text files at a time.');const sections=[];for(const file of files){if(!/\.(txt|md|markdown)$/i.test(file.name))throw Error('Use TXT or Markdown files. Convert PDF and Word documents to text first.');if(file.size>200000)throw Error(file.name+': maximum file size is 200 KB.');let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}catch{throw Error(file.name+': save this file as UTF-8 text.');}text=text.replace(/\r\n?/g,'\n').trim();if(!text)continue;if(text.includes('\u0000'))throw Error(file.name+': this is not a plain text file.');sections.push('## '+file.name.replace(/[\r\n]/g,' ')+'\n'+text);}if(bot?.id!==owner)throw Error('Agent changed. Open the intended agent and import again.');if(!sections.length)throw Error('No text found in the selected files.');const next=[(c.knowledge||'').trim(),...sections].filter(Boolean).join('\n\n');if(next.length>100000)throw Error('Import would use '+next.length.toLocaleString('en-US')+' characters. Shorten the files or existing knowledge to fit 100,000. Nothing was imported.');c.knowledge=next;$('[data-config=knowledge]').value=next;dirtyState();status.textContent=sections.length+' file(s) added to the draft. Review the text, then Save and Publish.';}catch(e){status.textContent=e.message;}finally{importingKnowledge=false;$('#knowledge-drop').removeAttribute('aria-busy');$('#knowledge-files').value='';}}
 const drop=$('#knowledge-drop'),files=$('#knowledge-files');drop.onclick=()=>files.click();drop.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();files.click();}};files.onchange=()=>importKnowledge([...files.files]);drop.ondragover=e=>{e.preventDefault();drop.classList.add('dragging');};drop.ondragleave=()=>drop.classList.remove('dragging');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('dragging');importKnowledge([...e.dataTransfer.files]);};
 function outputs(){all('[data-output]').forEach(x=>{const v=Math.round(Number(layout()[x.dataset.output]));x.textContent=Number.isFinite(v)?v+' px':'—';});}
 // Opening a bot, switching bots and going back use the list already on screen; the list refreshes quietly afterwards.
 const remember=b=>{bot=b;const i=bots.findIndex(x=>x.id===b.id);if(i>=0)bots[i]=b;};
 window.__flowApi={revert:async()=>{if(!bot)return;if(dirty)await save();const r=await action('revert');remember(r.bot);fill();$('#save-state').textContent='Draft saved';}};
 // Kaelia (js/flow-kaelia-agent.js): who is open, and a confirmed change_assistant applied to the draft, never published.
 window.__flowKaelia={org:()=>orgId,name:id=>bots.find(b=>b.id===id)?.name,bot:()=>bot&&{id:bot.id,name:bot.name,channel:c.channel||'web'},draft:id=>bot&&bot.id===id?structuredClone(c):structuredClone(bots.find(b=>b.id===id)?.draft||null),
  async apply(change){const {applyAssistantChange}=await import('/lib/assistant-change.js?v=4');if(!bots.some(b=>b.id===change.id))throw Error('This assistant is not in the list. Refresh Flow.');
   if(!bot||bot.id!==change.id){if(dirty)await autosave();show(change.id);}
   const {next,field}=applyAssistantChange(c,change);c[field]=structuredClone(next[field]);if(field==='corner'){c.wx=next.wx;c.lx=next.lx;c.ly=next.ly;}
   const input=document.querySelector('[data-config="'+field+'"]');if(input){if(input.type==='checkbox')input.checked=!!c[field];else input.value=c[field]??'';}
   if(field==='mode')$('#handoff-toggle').checked=c.mode!=='ai';
   knowledgeCount();renderNodes();widget?.update(c);dirtyState();clearTimeout(autoTimer);if(!change.noSave)await autosave();return field;},
  // change_assistant_fields: checked together first (all or nothing), then applied one by one and saved once
  async applyMany(id,changes){const {applyAssistantChanges,parseChanges}=await import('/lib/assistant-change.js?v=4');const list=parseChanges(changes);applyAssistantChanges(bot&&bot.id===id?c:(bots.find(b=>b.id===id)?.draft||{}),list);
   const fields=[];for(const x of list)fields.push(await this.apply({...x,id,noSave:true}));clearTimeout(autoTimer);await autosave();return fields;},
  // create_assistant: a new assistant, optionally with the instructions, knowledge and quick answers of another one
  async create(a){if(dirty)await autosave();const r=await call({action:'create',name:String(a.name||'My assistant').slice(0,80),channel:a.channel});await load(r.bot.id);
   const source=a.copy_from&&bots.find(b=>b.id===a.copy_from);
   if(source){const from=source.draft||{};for(const k of ['instructions','knowledge','allowed','forbidden','greeting','rules','handoffWords','fallbackEmail','fallbackPhone','timezone','workDays','openTime','closeTime','hoursEnabled','offlineMessage'])if(from[k]!==undefined)c[k]=structuredClone(from[k]);
    all('[data-config]').forEach(x=>{const k=x.dataset.config;if(!(k in c))return;if(x.type==='checkbox')x.checked=!!c[k];else x.value=c[k]??'';});knowledgeCount();renderNodes();dirtyState();clearTimeout(autoTimer);await autosave();}
   return r.bot.id;},
  // delete_assistant: archive it (widget stops, keys revoked, conversations kept)
  async remove(id){const item=bots.find(b=>b.id===id);if(!item)throw Error('This assistant is not in the list. Refresh Flow.');if(bot&&bot.id===id){if(dirty)await autosave();home();}
   const fresh=bots.find(b=>b.id===id);await deleteBot(fresh);await load();}};
 function show(id){const b=bots.find(x=>x.id===id);if(!b)return false;if(bot&&bot.id!==b.id&&typeof closeTest==='function')closeTest();bot=b;$('#agent-home').hidden=true;$('#editor').hidden=false;$('#bots').value=b.id;fill();return true;}
 function home(){bot=null;renderAgents();$('#agent-home').hidden=false;$('#editor').hidden=true;$('#help-dialog').hidden=true;widget?.destroy();}
 const refreshQuietly=()=>call({action:'list'}).then(r=>{if(r.role!=='admin')return;bots=r.bots;if(!bot){$('#bots').replaceChildren(...bots.map(b=>new Option(b.name,b.id)));renderAgents();}}).catch(()=>{});
 async function load(id){const r=await call({action:'list'});if(r.role!=='admin')throw Error('Only administrators can edit bots. Open Workspace chats to answer visitors.');bots=r.bots;orgId=r.organizationId||orgId;window.dispatchEvent(new CustomEvent('flow:ready',{detail:{org:orgId}}));
  $('#bots').replaceChildren(...bots.map(b=>new Option(b.name,b.id)));
  renderAgents();
  bot=bots.find(b=>b.id===id)||null;
  $('#agent-home').hidden=!!bot;$('#editor').hidden=!bot;
  if(bot){$('#bots').value=bot.id;fill();}else{$('#help-dialog').hidden=true;widget?.destroy();}
 }
 function download(name,text,type='text/plain'){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function confirmDelete(item){return new Promise(resolve=>{const d=document.createElement('dialog');d.className='delete-dialog';const h=document.createElement('h2');h.textContent='Delete '+item.name+'?';const p=document.createElement('p');p.textContent='The bot will be archived, its widget will stop, and API keys will be revoked. Conversation records are retained. You cannot restore this bot from the studio.';const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';label.append(check,document.createTextNode(' I understand that I cannot undo this action in Flow.'));const cancel=document.createElement('button');cancel.textContent='Cancel';const remove=document.createElement('button');remove.textContent='Delete bot';remove.disabled=true;check.onchange=()=>remove.disabled=!check.checked;let answer=false;cancel.onclick=()=>d.close();remove.onclick=()=>{answer=true;d.close();};d.onclose=()=>{d.remove();resolve(answer);};d.append(h,p,label,cancel,remove);document.body.append(d);d.showModal();});}
 function renderAgents(){const list=$('#agent-list');list.replaceChildren();$('#home-total').textContent=bots.length;$('#home-live').textContent=bots.filter(b=>b.published).length;const homeChannels=$('#home-channels');if(homeChannels)homeChannels.textContent=new Set(bots.map(b=>b.draft?.channel||'web')).size;
 if(!bots.length){const p=document.createElement('p');p.className='agent-empty';p.textContent='Create your first assistant, add approved knowledge, test it, then publish it on your website.';list.append(p);}
 const openBot=item=>guarded(async()=>{if(show(item.id))refreshQuietly();else await load(item.id);});
 const closeMenus=()=>document.querySelectorAll('.agent-menu').forEach(m=>{m.hidden=true;m.parentElement.querySelector('.kebab')?.setAttribute('aria-expanded','false');});
 if(!window.__agentMenuClose){window.__agentMenuClose=true;document.addEventListener('click',()=>document.querySelectorAll('.agent-menu').forEach(m=>{m.hidden=true;}));document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.agent-menu').forEach(m=>{m.hidden=true;});});}
 for(const item of bots){const channelKey=item.draft?.channel||'web';const channel={whatsapp:'WhatsApp',messenger:'Messenger',instagram:'Instagram DM',email:'Email'}[channelKey]||'Website chat';
  const card=document.createElement('article');card.className='agent-card';card.tabIndex=0;card.setAttribute('aria-label','Edit '+item.name);
  const top=document.createElement('div');top.className='agent-top';const badge=document.createElement('span');badge.className='agent-icon '+channelKey;badge.innerHTML=window.FlowUI?.icon(channelKey)||'';badge.title=channel;
  const pill=document.createElement('span');pill.className='status-pill '+(item.published?'live':'draft');pill.textContent=item.published?'Live':'Draft';
  const kebab=document.createElement('button');kebab.type='button';kebab.className='kebab';kebab.setAttribute('aria-label','More for '+item.name);kebab.setAttribute('aria-expanded','false');kebab.textContent='⋯';
  const menu=document.createElement('div');menu.className='agent-menu';menu.hidden=true;const remove=document.createElement('button');remove.type='button';remove.className='danger';remove.textContent='Delete assistant';menu.append(remove);
  const right=document.createElement('div');right.className='agent-right';right.append(pill,kebab,menu);top.append(badge,right);
  const title=document.createElement('h3');title.textContent=item.name;
  const sub=document.createElement('p');sub.className='agent-channel';sub.textContent=channel;const state=document.createElement('p');state.className='agent-meta';const stateText=document.createElement('span');stateText.textContent=item.connected?'Your team can take over':'AI only';const openHint=document.createElement('span');openHint.className='open';openHint.textContent='Open →';state.append(stateText,openHint);
  kebab.onclick=e=>{e.stopPropagation();const wasHidden=menu.hidden;closeMenus();menu.hidden=!wasHidden;kebab.setAttribute('aria-expanded',String(wasHidden));};
  remove.onclick=e=>{e.stopPropagation();menu.hidden=true;guarded(async()=>{if(!await confirmDelete(item))return;await deleteBot(item);await load();});};
  card.onclick=e=>{if(e.target.closest('.kebab,.agent-menu'))return;openBot(item);};
  card.onkeydown=e=>{if(e.target===card&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openBot(item);}};
  card.append(top,title,sub,state);list.append(card);}
  const tile=document.createElement('button');tile.type='button';tile.className='agent-card agent-new';tile.innerHTML='<span class="agent-icon">'+(window.FlowUI?.icon('plus')||'+')+'</span><strong>New assistant</strong><span>Website, email, Instagram, Messenger or WhatsApp.</span>';tile.onclick=()=>$('#create-dialog').showModal();if(bots.length)list.append(tile);}
 $('#knowledge-history').onclick=()=>guarded(async()=>{
 const owner=bot.id;const r=await action('knowledge_versions');if(owner!==bot.id)return;
 const dialog=document.createElement('dialog'),title=document.createElement('h2'),close=document.createElement('button');title.textContent='Saved knowledge and tree versions';close.textContent='Close';close.onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.append(title,close);
 const info=document.createElement('p');info.textContent='Latest 100 saved versions. Download JSON to recover knowledge and import its decision trees.';dialog.append(info);
 for(const v of r.versions){const button=document.createElement('button');button.textContent='Download revision '+v.revision+' · '+new Date(v.created_at).toLocaleString();button.onclick=()=>buttonAction(button,'Loading…','Downloaded',async()=>{const result=await call({action:'knowledge_versions',botId:owner,version:v.revision});if(!result.version)throw Error('Version unavailable.');download('knowledge-revision-'+v.revision+'.json',JSON.stringify({version:1,...result.version},null,2),'application/json');});const row=document.createElement('p');row.append(button);dialog.append(row);}
 document.body.append(dialog);dialog.showModal();
 });
 $('#download-knowledge').onclick=()=>download('knowledge.md',c.knowledge||'','text/markdown');
 $('#download-trees').onclick=()=>download('decision-trees.json',JSON.stringify({version:1,rules:c.rules||[]},null,2),'application/json');
 $('#import-trees').onchange=e=>guarded(async()=>{const file=e.target.files[0];try{if(!file)return;if(file.size>200000)throw Error('Choose a JSON file up to 200 KB.');const data=JSON.parse(await file.text()),rules=data.rules;if(data.version!==1||!Array.isArray(rules)||rules.length>40)throw Error('Use an exported version 1 file with up to 40 nodes.');const ids=new Set();for(const n of rules){if(!n||typeof n.id!=='string'||!n.id||n.id.length>40||ids.has(n.id)||typeof n.reply!=='string'||n.reply.length>1800||typeof n.trigger!=='string'||n.trigger.length>200||!['any','on','off'].includes(n.availability)||!Array.isArray(n.choices)||n.choices.length>6)throw Error('Invalid decision node. Nothing was imported.');ids.add(n.id);}for(const n of rules)for(const o of n.choices)if(!o||typeof o.label!=='string'||!o.label||o.label.length>80||!ids.has(o.next))throw Error('Invalid branch destination. Nothing was imported.');if(c.rules?.length&&!await synvioConfirm('Replace draft decision trees with this file? Download a backup first. The live version stays unchanged until Publish.'))return;c.rules=rules;dirtyState();renderNodes();notice('Decision trees imported into the draft. Review before publishing.');}finally{e.target.value='';}});

 async function leave(){if(dirty)await save();closeTest();home();refreshQuietly();}
 $('#back-agents').onclick=()=>guarded(leave);
 const newAgent=()=>$('#create-dialog').showModal();$('#home-create').onclick=newAgent;
 all('input[name="agent-channel"]').forEach(input=>input.onchange=()=>all('.channel-choice').forEach(choice=>choice.classList.toggle('selected',choice.contains(input)&&input.checked)));
 $('#create-form').onsubmit=e=>{e.preventDefault();guarded(async()=>{const button=$('#create-form button[type="submit"]');button.disabled=true;try{if(dirty)await save();const channel=$('input[name="agent-channel"]:checked')?.value||'web';const r=await call({action:'create',name:$('#agent-name').value.trim(),channel});$('#create-dialog').close();$('#create-form').reset();$('#create-channel-web').checked=true;all('.channel-choice').forEach(choice=>choice.classList.toggle('selected',choice.querySelector('#create-channel-web')!==null));await load(r.bot.id);}finally{button.disabled=false;}});};

 async function save(){clearTimeout(autoTimer);await saveChain.catch(()=>{});const r=await action('save',{config:c});remember(r.bot);fill();}
  ['input','change'].forEach(evt=>all('[data-config]').forEach(x=>x.addEventListener(evt,()=>{(layoutKeys.includes(x.dataset.config)?layout():c)[x.dataset.config]=x.type==='checkbox'?x.checked:['range','number'].includes(x.type)?Number(x.value):x.value;if(x.dataset.config==='mode')$('#handoff-toggle').checked=c.mode!=='ai';dirtyState();widget?.update(c);outputs();})));

 $('#logo-file').onchange=()=>guarded(async()=>{const file=$('#logo-file').files[0];if(!file)return;if(!['image/png','image/jpeg','image/webp','image/svg+xml'].includes(file.type)||file.size>2097152)throw Error('Choose a PNG, JPEG, WebP or SVG image up to 2 MB.');const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});c.logo=data;$('[data-config=logo]').value=data;dirtyState();widget?.update(c);});
 $('#remove-logo').onclick=()=>{c.logo='';$('[data-config=logo]').value='';$('#logo-file').value='';dirtyState();widget?.update(c);};
 $('#handoff-toggle').onchange=()=>{c.mode=$('#handoff-toggle').checked?'hybrid':'ai';$('[data-config=mode]').value=c.mode;dirtyState();widget?.update(c);};
 function renderNodes(){
  const host=$('#tree-nodes');host.replaceChildren();const rules=c.rules||[];
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  const nameOf=(n,i)=>{const k=(n.trigger||'').split(',')[0].trim();return k?'“'+k+'”':'Answer '+(i+1);};
  if(!rules.length)host.append(el('p','muted rule-empty','No quick answers yet. Add one for a question that should always get the same reply. It costs no AI tokens.'));
  rules.forEach((node,i)=>{
   const card=el('div','card rule');
   const head=el('div','rule-head');head.append(el('h3',null,nameOf(node,i)),el('span','rule-badge',node.root===false?'Follow-up only':'Starts a conversation'));card.append(head);
   const field=(label,key,kind)=>{const l=el('label',null,label);const x=document.createElement(kind==='textarea'?'textarea':'input');if(kind==='textarea')x.rows=3;x.value=node[key]||'';x.maxLength=key==='reply'?1800:200;x.oninput=()=>{node[key]=x.value;dirtyState();};if(key==='trigger'){x.placeholder='price, delivery, opening hours';x.onchange=()=>renderNodes();}else x.placeholder='Exactly what the customer should read';l.append(x);card.append(l);};
   field('When the customer writes (keywords, comma separated)','trigger');
   field('Reply','reply','textarea');
   const buttons=el('div','rule-buttons');buttons.append(el('span','rule-label','Buttons under the reply'));
   for(const option of node.choices||[]){
    const row=el('div','rule-button');
    const input=document.createElement('input');input.value=option.label;input.placeholder='Button text';input.maxLength=80;input.oninput=()=>{option.label=input.value;dirtyState();};
    const dest=document.createElement('select');rules.forEach((n,j)=>dest.append(new Option('→ '+nameOf(n,j),n.id)));dest.value=option.next;dest.onchange=()=>{option.next=dest.value;dirtyState();};
    const remove=el('button','rule-x','×');remove.type='button';remove.title='Remove button';remove.setAttribute('aria-label','Remove button');remove.onclick=()=>{node.choices=node.choices.filter(o=>o!==option);dirtyState();renderNodes();};
    row.append(input,dest,remove);buttons.append(row);
   }
   const add=el('button',null,'Add button');add.type='button';add.disabled=(node.choices||[]).length>=6;add.onclick=()=>{const other=rules.find(n=>n!==node)||node;(node.choices||=[]).push({label:'More',next:other.id});dirtyState();renderNodes();};buttons.append(add);card.append(buttons);
   const more=el('details','advanced');more.append(el('summary',null,'More options'));
   const av=el('label',null,'Available');const select=document.createElement('select');for(const [v,t] of [['any','Always'],['on','Only when the team can take over'],['off','Only when the team cannot take over']])select.append(new Option(t,v));select.value=node.availability||'any';select.onchange=()=>{node.availability=select.value;dirtyState();};av.append(select);more.append(av);
   const rootLabel=el('label','check');const check=document.createElement('input');check.type='checkbox';check.checked=node.root!==false;check.onchange=()=>{node.root=check.checked;dirtyState();renderNodes();};rootLabel.append(check,el('span',null,'Can start a conversation (otherwise only reachable through a button)'));more.append(rootLabel);
   card.append(more);
   const del=el('button','rule-delete','Delete this answer');del.type='button';del.onclick=async()=>{if(!await synvioConfirm('Delete this quick answer and the buttons that lead to it?'))return;c.rules=c.rules.filter(n=>n!==node);for(const n of c.rules)n.choices=n.choices.filter(o=>o.next!==node.id);dirtyState();renderNodes();};card.append(del);
   host.append(card);
  });
 }
 $('#add-node').onclick=()=>{if((c.rules||[]).length>=40)return; (c.rules||=[]).push({id:crypto.randomUUID().slice(0,8),root:true,trigger:'',reply:'',availability:'any',choices:[]});dirtyState();renderNodes();};
 $('#cards').oninput=()=>{c.cards=$('#cards').value.split('\n').filter(Boolean).slice(0,6).map(x=>{const [title,...rest]=x.split('|');return {title:title.trim(),text:rest.join('|').trim()};});dirtyState();widget.update(c);};
 all('[data-page]').forEach(b=>b.onclick=()=>{all('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==b.dataset.page);all('[data-page]').forEach(n=>n.classList.toggle('selected',n===b));$('#title').textContent=b.dataset.title;if(b.dataset.page==='publish')guarded(keys);scalePreview();});
 all('[data-tab]').forEach(b=>b.onclick=()=>{all('[data-options]').forEach(p=>p.hidden=p.dataset.options!==b.dataset.tab);all('[data-tab]').forEach(n=>n.classList.toggle('selected',n===b));});
 $('#bots').onchange=()=>guarded(async()=>{const id=$('#bots').value;if(dirty)await save();if(show(id))refreshQuietly();else await load(id);});
 $('#create').onclick=newAgent;
 $('#save').onclick=()=>buttonAction($('#save'),'Saving…','✓ Draft saved',save);
 function startTest(){testWidget?.destroy();const Preview=bot.draft.channel==='messenger'?window.SynvioMessengerPreview:bot.draft.channel==='instagram'?window.SynvioInstagramPreview:window.SynvioFlowWidget;const web=!['messenger','instagram'].includes(bot.draft.channel);testWidget=new Preview({mount:$('#test-stage'),config:{...bot.draft,...(web?{format:'inline',width:Math.max(280,Math.min(600,$('#test-stage').clientWidth)),radius:0,height:Math.max(350,Math.min(760,$('#test-stage').clientHeight-4))}:{wx:50,wy:0})},designer:true,call:data=>action(data.action,{...data,preview:true})});}
 function closeTest(){$('#test-dock').hidden=true;$('#editor').classList.remove('test-open');testWidget?.destroy();testWidget=null;$('#test').setAttribute('aria-expanded','false');}
 $('#test').setAttribute('aria-expanded','false');
 $('#test').onclick=()=>guarded(async()=>{if(!$('#test-dock').hidden){closeTest();return;}if(dirty)await save();$('#test-dock').hidden=false;$('#editor').classList.add('test-open');$('#test').setAttribute('aria-expanded','true');startTest();});
 $('#test-restart').onclick=()=>guarded(async()=>{if(dirty)await save();startTest();});
 $('#test-close').onclick=closeTest;
 all('[data-close]').forEach(b=>b.onclick=()=>{document.getElementById(b.dataset.close).close();if(b.dataset.close==='test-dialog'){testWidget?.destroy();testWidget=null;}});
 $('#publish').onclick=()=>buttonAction($('#publish'),'Publishing…','✓ Published',async()=>{if(dirty)throw Error('Save the draft first, then publish.');const r=await action('publish');remember(r.bot);fill();});
 $('#offline').onclick=()=>buttonAction($('#offline'),'Updating…','✓ Offline',async()=>{const r=await action('offline');remember(r.bot);fill();});
 $('#copy-embed').onclick=()=>buttonAction($('#copy-embed'),'Copying…','✓ Copied',async()=>{if(!await window.synvioCopy($('#embed').value,$('#embed')))throw Error('Press Ctrl+C to copy the selected code.');});
 async function keys(){const r=await action('keys');$('#keys').replaceChildren();for(const key of r.keys){const row=document.createElement('div');row.className='key-row';const text=document.createElement('span');text.textContent=key.name+' · '+key.prefix+'…'+(key.revoked_at?' · revoked':'');row.append(text);if(!key.revoked_at){const b=document.createElement('button');b.textContent='Revoke';b.onclick=()=>guarded(async()=>{await action('revoke',{keyId:key.id});await keys();});row.append(b);}$('#keys').append(row);}}
 $('#new-key').onclick=()=>guarded(async()=>{const r=await action('key',{name:'Server integration'});$('#secret-box').hidden=false;$('#secret').value=r.secret;await keys();});
 let helpRequest=null,helpHistory=[],helpBot=null;
 function showHelp(open){$('#editor').append($('#help-dialog'));$('#editor').classList.toggle('assistant-open',open);$('#help-dialog').hidden=!open;$('#help').setAttribute('aria-expanded',String(open));if(open)$('#help-text').focus();}
 function helpLine(role,text){window.SynvioFlowUI.message($('#help-log'),role,text);}

 $('#help').onclick=()=>{if(helpBot!==bot.id){helpHistory=[];helpRequest=null;$('#help-log').replaceChildren();helpBot=bot.id;helpLine('assistant',['instagram','messenger','email'].includes(c.channel)?'Let’s configure '+bot.name+' for '+(c.channel==='email'?'email':c.channel==='whatsapp'?'WhatsApp':c.channel==='messenger'?'Messenger':'Instagram DM')+'. I can help with knowledge, concise replies, decision trees and handoff.':'Let’s configure '+bot.name+'. Ask about knowledge, decision trees, the website widget or publishing.');}showHelp($('#help-dialog').hidden);};
 $('#close-help').onclick=()=>showHelp(false);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#help-dialog').hidden)showHelp(false);});
 async function reviewProposal(proposal,request){
 const {applyBuilderEdits}=await import('/lib/builder-edit.js');
 const before=request.currentDraft,after=applyBuilderEdits(before,proposal),fields=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k]));
 helpLine('assistant',proposal.summary);
 if(!fields.length)return;
 const panel=document.createElement('section');panel.className='builder-proposal';
 for(const field of fields){const details=document.createElement('details'),title=document.createElement('summary');title.textContent='Review '+({accent:'colour',background:'background colour',text:'text colour',hoursEnabled:'working hours',openTime:'opening time',closeTime:'closing time',fallbackEmail:'contact email',fallbackPhone:'contact phone',mode:'conversation mode',origins:'allowed websites'}[field]||field.replace(/([A-Z])/g,' $1').toLowerCase());details.append(title);for(const [label,value] of [['Before',before[field]],['After',after[field]]]){const heading=document.createElement('strong'),pre=document.createElement('pre');heading.textContent=label;pre.textContent=typeof value==='string'?value:JSON.stringify(value,null,2);details.append(heading,pre);}panel.append(details);}
 const apply=document.createElement('button'),undo=document.createElement('button');apply.textContent='Apply to draft';undo.textContent='Undo these changes';undo.hidden=true;
 function updateFields(source){for(const field of fields){c[field]=structuredClone(source[field]);const input=document.querySelector('[data-config="'+field+'"]');if(input){if(input.type==='checkbox')input.checked=!!c[field];else input.value=c[field]??'';}}renderNodes();dirtyState();widget?.update(c);}
 apply.onclick=()=>{if(bot.id!==request.botId||JSON.stringify(c)!==JSON.stringify(before)){notice('Draft changed since this proposal. Request a fresh proposal to preserve your edits.');return;}updateFields(after);apply.disabled=true;undo.hidden=false;notice('Applied to the local draft. Review, save and publish when ready.');};
 undo.onclick=()=>{if(bot.id!==request.botId||fields.some(k=>JSON.stringify(c[k])!==JSON.stringify(after[k]))){notice('These fields changed after applying. Undo would overwrite newer edits.');return;}updateFields(before);undo.disabled=true;notice('Changes undone in the local draft. Save to persist.');};
 panel.append(apply,undo);$('#help-log').append(panel);
 }
 $('#help-form').onsubmit=e=>{e.preventDefault();guarded(async()=>{const button=$('#help-form button');if(button.disabled)return;button.disabled=true;button.textContent='Thinking…';try{if(!helpRequest){const text=$('#help-text').value.trim();if(!text)return;helpRequest={text,botId:bot.id,revision:bot.revision,edit:$('#help-mode').value==='edit',currentDraft:structuredClone(c),webSearch:$('#help-web').checked,sourceSnippet:$('#help-source').value,panel:all('[data-panel]').find(p=>!p.hidden)?.dataset.panel,history:helpHistory.slice(-6),requestId:crypto.randomUUID()};helpLine('user',text);}if(!helpRequest.edit&&/(embed|javascript|java script|kod.*(agenta|bota)|script.*code)/i.test(helpRequest.text)){helpLine('assistant',['instagram','messenger','email'].includes(c.channel)?'This assistant runs in '+c.channel+'. There is no website embed code. Connect the channel in Connections, then publish its settings. For a website widget, create a Website chat assistant.':'Publish this website assistant first, then paste this code into your website:\n\n```html\n'+$('#embed').value+'\n```');helpRequest=null;$('#help-text').value='';return;}const request=helpRequest;const r=await action(request.edit?'assistant_edit':'assistant',request);if(request.botId===bot.id){if(r.proposal)await reviewProposal(r.proposal,request);else helpLine('assistant',r.reply);helpHistory.push({role:'user',content:request.text},{role:'assistant',content:r.reply||r.proposal.summary});}helpRequest=null;$('#help-text').value='';}catch(e){helpLine('assistant',e.message);if(!['NETWORK','REQUEST_PENDING','RECONCILIATION_REQUIRED'].includes(e.code))helpRequest=null;}finally{button.disabled=false;button.textContent=helpRequest?'Retry reply':'Send';}});};
 $('#logout').onclick=$('#top-logout').onclick=async()=>{await sb.auth.signOut();location.href='/login.html?next=/';};
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
 guarded(async()=>{if(!sb)throw Error('Authentication is not configured.');const params=new URLSearchParams(location.search);await load(params.get('bot'));await resumeMessengerOAuth(params);if(params.get('instagram')==='connected')notice('Instagram account connected securely. Next, send a test DM to verify webhook routing.');else if(params.get('instagram')==='cancelled')notice('Instagram connection was cancelled. No account was connected.');});
})();

// The optional Shopify panel is not part of the assistant studio.
