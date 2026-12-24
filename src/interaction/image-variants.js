/* Generated image variant manifest + runtime helpers. Original files stay unchanged. */
(function(root){
 'use strict';
 const variants = {};
 function attributes(path,width){
  const entry=variants[path];
  if(!entry)return '';
  if(!width||!entry.preview)return entry.full===path?'':' srcset="'+entry.full+'"';
  const size=Math.min(width,1440);
  return ' srcset="'+entry.preview+' '+entry.previewWidth+'w, '+entry.full+' '+entry.width+'w" sizes="(max-width: 767px) calc(100vw - 40px), (max-width: 1200px) 75vw, '+size+'px"';
 }
 root.ExamImageVariants={attributes};
 // An unsupported format or incomplete deployment must never hide a diagram.
 if(root.document)root.document.addEventListener('error',event=>{
  const img=event.target;
  if(img?.tagName==='IMG'&&img.hasAttribute('srcset')&&variants[img.getAttribute('src')]){
   img.removeAttribute('srcset');img.removeAttribute('sizes');
  }
 },true);
})(typeof window==='undefined'?globalThis:window);
