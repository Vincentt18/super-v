// Save codes: copy all progress as text, and paste it into another browser or device.
// Everything the game stores lives in localStorage under "superV." keys.
window.createSuperVSave=function(){
 const PREFIX='superV.',TAG='SV1-';
 const skip=k=>k.startsWith(PREFIX+'ghost');// ghost replays are large; best times still travel
 function keys(){const out=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(PREFIX))out.push(k)}return out}
 function toBase64(text){const bytes=new TextEncoder().encode(text);let bin='';for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(bin)}
 function fromBase64(b64){const bin=atob(b64);const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new TextDecoder().decode(bytes)}
 function exportCode(){const data={};for(const k of keys())if(!skip(k))data[k.slice(PREFIX.length)]=localStorage.getItem(k);const body=toBase64(JSON.stringify({v:1,t:Date.now(),d:data}));return TAG+body.replace(/(.{60})/g,'$1\n').trim()}
 function parse(code){
  const clean=String(code||'').replace(/\s+/g,'');if(!clean.startsWith(TAG))return {ok:false,msg:'That is not a Super V save code. It should start with SV1-.'};
  let json;try{json=JSON.parse(fromBase64(clean.slice(TAG.length)))}catch(e){return {ok:false,msg:'The code is incomplete or damaged. Copy the whole code and try again.'}}
  if(!json||json.v!==1||typeof json.d!=='object')return {ok:false,msg:'This save code is from a newer or unknown version.'};
  for(const v of Object.values(json.d))if(typeof v!=='string')return {ok:false,msg:'The code is damaged.'};
  return {ok:true,data:json.d,time:json.t,count:Object.keys(json.d).length,unlocked:(()=>{try{return JSON.parse(json.d.unlocked||'0')}catch{return 0}})()}}
 function importCode(code){const r=parse(code);if(!r.ok)return r;
  for(const k of keys())if(!skip(k))localStorage.removeItem(k);
  for(const [k,v] of Object.entries(r.data))localStorage.setItem(PREFIX+k,v);
  return r}
 return {exportCode,parse,importCode};
};
