// Meta returns here after Connect with Facebook; hand the result to the Flow tab that opened this window.
(()=>{
 const q=new URLSearchParams(location.search);
 const data={type:'synvio-wa-oauth',code:q.get('code'),state:q.get('state'),error:q.get('error')};
 history.replaceState(null,'',location.pathname);
 if(window.opener&&!window.opener.closed){window.opener.postMessage(data,location.origin);setTimeout(()=>window.close(),300);}
 else document.getElementById('m').textContent='You can close this window and go back to Synvio Flow.';
})();
