(() => {
'use strict';
const $ = id => document.getElementById(id);
const original=$('original'), result=$('result');
const octx=original.getContext('2d'), rctx=result.getContext('2d');
let image=null, filter='none', mode='none', picking=false;
const rangeIds=['pixel','scale','brightness','contrast','saturation','hue','gamma','opacity','tint','smart-tolerance','color-tolerance','edge-softness'];
const number=id=>Number($(id).value);
const clamp=(v,min=0,max=255)=>Math.max(min,Math.min(max,v));
const rgbHex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function hsv(r,g,b){
 r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
 let h=0;if(d){if(max===r)h=((g-b)/d)%6;else if(max===g)h=(b-r)/d+2;else h=(r-g)/d+4;h=(h*60+360)%360}
 return [h,max===0?0:d/max,max];
}
function toRgb(h,s,v){
 const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;let a;
 if(h<60)a=[c,x,0];else if(h<120)a=[x,c,0];else if(h<180)a=[0,c,x];else if(h<240)a=[0,x,c];else if(h<300)a=[x,0,c];else a=[c,0,x];
 return a.map(n=>(n+m)*255);
}
function floodMask(data,w,h,targets,tolerance){
 const mask=new Uint8Array(w*h),queue=new Int32Array(w*h);let head=0,tail=0;
 const tol=tolerance*tolerance*3;
 const matches=i=>{const j=i*4;return targets.some(c=>(data[j]-c[0])**2+(data[j+1]-c[1])**2+(data[j+2]-c[2])**2<=tol)};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(x===0||y===0||x===w-1||y===h-1){let i=y*w+x;if(!mask[i]&&matches(i)){mask[i]=1;queue[tail++]=i}}
 while(head<tail){const i=queue[head++],x=i%w;for(const j of [i-1,i+1,i-w,i+w]){if(j<0||j>=w||mask[j])continue;if((j===i-1&&x===0)||(j===i+1&&x===w-1))continue;if(matches(j)){mask[j]=1;queue[tail++]=j}}}
 return mask;
}
function updateLabels(){
 const suffix={pixel:' px',scale:'×',brightness:'',contrast:'',saturation:'%',hue:'°',gamma:'',opacity:'%',tint:'%','smart-tolerance':'','color-tolerance':'','edge-softness':''};
 rangeIds.forEach(id=>{$(id+'-val').textContent=id==='gamma'?(number(id)/100).toFixed(1):number(id)+suffix[id]});
}
function render(){
 if(!image)return;
 const w=image.naturalWidth,h=image.naturalHeight,p=number('pixel'),sw=Math.max(1,Math.round(w/p)),sh=Math.max(1,Math.round(h/p));
 const low=document.createElement('canvas');low.width=sw;low.height=sh;
 const ctx=low.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=true;ctx.drawImage(image,0,0,sw,sh);
 const frame=ctx.getImageData(0,0,sw,sh),d=frame.data;
 let mask=null,targets=[];
 if(mode==='smart'){
  const pts=$('all-corners').checked?[[0,0],[sw-1,0],[0,sh-1],[sw-1,sh-1]]:[[0,0]];
  pts.forEach(([x,y])=>{const i=(y*sw+x)*4;targets.push([d[i],d[i+1],d[i+2]])});
  mask=floodMask(d,sw,sh,targets,number('smart-tolerance'));
 }else if(mode==='color'&&$('color-edge').checked)mask=floodMask(d,sw,sh,[rgbHex($('target-color').value)],number('color-tolerance'));
 const target=rgbHex($('target-color').value),shadow=rgbHex($('shadow').value),highlight=rgbHex($('highlight').value),tint=rgbHex($('tint-color').value);
 const brightness=number('brightness'),contrast=number('contrast'),sat=number('saturation')/100,hue=number('hue'),gamma=number('gamma')/100,opacity=number('opacity')/100,tintMix=number('tint')/100,soft=number('edge-softness');
 const factor=(259*(contrast+255))/(255*(259-contrast));
 for(let i=0;i<d.length;i+=4){
  const idx=i/4;let [r,g,b]=[d[i],d[i+1],d[i+2]],a=d[i+3]/255;
  if(mode==='smart'&&mask[idx])a=0;
  if(mode==='color'){
   if($('color-edge').checked){if(mask[idx])a=0}
   else {const dist=Math.sqrt((r-target[0])**2+(g-target[1])**2+(b-target[2])**2),limit=number('color-tolerance')*Math.sqrt(3);
    if(dist<=limit)a=0;else if(soft&&dist<(number('color-tolerance')+soft)*Math.sqrt(3))a*=Math.min(1,(dist-limit)/(soft*Math.sqrt(3)));
   }
  }
  if(mode==='smart'&&soft&&mask&&!mask[idx]){
   const x=idx%sw,y=Math.floor(idx/sw);let near=false;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<sw&&ny<sh&&mask[ny*sw+nx])near=true}
   if(near)a*=Math.max(0,1-1/Math.max(1,soft/10));
  }
  let [H,S,V]=hsv(r,g,b);[r,g,b]=toRgb((H+hue+360)%360,Math.min(1,S*sat),V);
  if(filter==='grayscale'){const y=.299*r+.587*g+.114*b;r=g=b=y}
  if(filter==='sepia'){const R=r,G=g,B=b;r=.393*R+.769*G+.189*B;g=.349*R+.686*G+.168*B;b=.272*R+.534*G+.131*B}
  if(filter==='invert'){r=255-r;g=255-g;b=255-b}
  if(filter==='duotone'){const y=(.299*r+.587*g+.114*b)/255;r=shadow[0]*(1-y)+highlight[0]*y;g=shadow[1]*(1-y)+highlight[1]*y;b=shadow[2]*(1-y)+highlight[2]*y}
  r=clamp((r-128)*factor+128+brightness);g=clamp((g-128)*factor+128+brightness);b=clamp((b-128)*factor+128+brightness);
  r=255*Math.pow(r/255,1/gamma);g=255*Math.pow(g/255,1/gamma);b=255*Math.pow(b/255,1/gamma);
  r=r*(1-tintMix)+tint[0]*tintMix;g=g*(1-tintMix)+tint[1]*tintMix;b=b*(1-tintMix)+tint[2]*tintMix;
  d[i]=clamp(r);d[i+1]=clamp(g);d[i+2]=clamp(b);d[i+3]=clamp(a*opacity*255);
 }
 ctx.putImageData(frame,0,0);
 // Keep the output canvas tied to the source image dimensions, not the reduced
 // pixel-grid dimensions. Pixel size changes the blockiness, not the artwork's
 // overall size. Cap the longest edge to avoid oversized browser canvases.
 const scale=number('scale');
 const requestedW=w*scale, requestedH=h*scale;
 const cap=Math.min(1,8192/Math.max(requestedW,requestedH));
 result.width=Math.max(1,Math.round(requestedW*cap));
 result.height=Math.max(1,Math.round(requestedH*cap));
 rctx.imageSmoothingEnabled=false;
 rctx.clearRect(0,0,result.width,result.height);
 rctx.drawImage(low,0,0,result.width,result.height);
 original.width=w;original.height=h;octx.drawImage(image,0,0);
 $('original-empty').classList.add('hidden');$('result-empty').classList.add('hidden');
 $('original-size').textContent=`${w} × ${h}`;$('result-size').textContent=`${result.width} × ${result.height}`;
 $('download').disabled=$('export-bottom').disabled=false;
 $('status').textContent=`Ready · ${result.width} × ${result.height} px · ${(sw*sh).toLocaleString()} pixel samples${cap<1?' · max canvas size applied':''}`;
}
function setMode(m){mode=m;document.querySelectorAll('.bgmode').forEach(b=>b.classList.toggle('active',b.dataset.mode===m));['none','smart','color'].forEach(k=>$('bg-'+k).classList.toggle('hidden',k!==m));render()}
function loadFile(file){
 if(!file||!file.type.startsWith('image/'))return;
 const url=URL.createObjectURL(file),im=new Image();
 im.onload=()=>{image=im;$('filename').value=file.name.replace(/\.[^.]+$/,'')+'-pixel-art';render();URL.revokeObjectURL(url)};
 im.onerror=()=>{ $('status').textContent='Unable to read this image.';URL.revokeObjectURL(url)};
 im.src=url;
}
$('dropzone').addEventListener('click',e=>{if(e.target.id!=='file')$('file').click()});
$('file').addEventListener('change',e=>loadFile(e.target.files[0]));
$('dropzone').addEventListener('dragover',e=>{e.preventDefault();$('dropzone').style.borderColor='var(--accent)'});
$('dropzone').addEventListener('dragleave',()=> $('dropzone').style.borderColor='');
$('dropzone').addEventListener('drop',e=>{e.preventDefault();loadFile(e.dataTransfer.files[0])});
rangeIds.forEach(id=>$(id).addEventListener('input',()=>{updateLabels();render()}));
document.querySelectorAll('.preset').forEach(b=>b.addEventListener('click',()=>{$('pixel').value=b.dataset.v;document.querySelectorAll('.preset').forEach(x=>x.classList.toggle('active',x===b));updateLabels();render()}));
document.querySelectorAll('.filter').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.filter;document.querySelectorAll('.filter').forEach(x=>x.classList.toggle('active',x===b));$('duotone-controls').classList.toggle('hidden',filter!=='duotone');render()}));
document.querySelectorAll('.bgmode').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
['all-corners','color-edge','target-color','shadow','highlight','tint-color'].forEach(id=>$(id).addEventListener('input',render));
$('pick-color').addEventListener('click',()=>{picking=!picking;$('pick-color').classList.toggle('active',picking);$('pick-state').textContent=picking?'Eyedropper active — click the result image':'Ready'});
result.addEventListener('click',e=>{if(!picking||!image)return;const r=result.getBoundingClientRect(),x=Math.min(result.width-1,Math.max(0,Math.floor((e.clientX-r.left)/r.width*result.width))),y=Math.min(result.height-1,Math.max(0,Math.floor((e.clientY-r.top)/r.height*result.height))),p=rctx.getImageData(x,y,1,1).data;$('target-color').value='#'+[p[0],p[1],p[2]].map(v=>v.toString(16).padStart(2,'0')).join('');picking=false;$('pick-color').classList.remove('active');$('pick-state').textContent='Sampled '+$('target-color').value;render()});
$('clear-bg').addEventListener('click',()=>setMode('none'));
function download(){
 if(!image)return;const type=$('format').value,c=document.createElement('canvas');c.width=result.width;c.height=result.height;const cx=c.getContext('2d');
 if(type==='image/jpeg'||!$('keep-transparency').checked){cx.fillStyle='#fff';cx.fillRect(0,0,c.width,c.height)}cx.drawImage(result,0,0);
 c.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a'),ext=type==='image/png'?'png':type==='image/webp'?'webp':'jpg';a.href=url;a.download=($('filename').value.trim().replace(/[\\/:*?"<>|]/g,'-')||'pixel-art')+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)},type,.95)
}
$('download').addEventListener('click',download);$('export-bottom').addEventListener('click',download);
$('reset').addEventListener('click',()=>{
 const defaults={pixel:8,scale:3,brightness:0,contrast:0,saturation:100,hue:0,gamma:100,opacity:100,tint:0,'smart-tolerance':35,'color-tolerance':30,'edge-softness':0};
 Object.entries(defaults).forEach(([k,v])=>$(k).value=v);
 filter='none';document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter==='none'));
 $('duotone-controls').classList.add('hidden');$('target-color').value='#ffffff';$('tint-color').value='#ff6688';$('shadow').value='#222244';$('highlight').value='#ffcc88';$('all-corners').checked=true;$('color-edge').checked=false;
 document.querySelectorAll('.preset').forEach(b=>b.classList.toggle('active',b.dataset.v==='8'));setMode('none');updateLabels();render();
});
updateLabels();
})();