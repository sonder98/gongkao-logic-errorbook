/* Inline figure drills. Question IDs share the existing progress repository. */
(function(root){
 'use strict';
 function create({document,getRecord,onAnswer,onReveal,onConflict}){
  const groups=new Map(),letters='ABCDE';
  const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node};
  const button=(text,action,cls='btn')=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',action);return b};
  const picture=(q,thumb=false)=>{const img=el('img');img.src=q.image;img.width=q.width;img.height=q.height;img.alt=thumb?'题目缩略图':'原题图形';img.loading=thumb?'lazy':'eager';img.decoding='async';return img};
  const status=q=>{const r=getRecord(q.id);return r?.wrong?'错题':r?.practiceAttempts>0?'已答对':r?.review?'待复习':'未练习'};
  function refresh(){
   for(const group of groups.values()){
    for(const [q,b] of group.thumbs){const value=status(q);b.querySelector('.figure-drill-status').textContent=value;b.dataset.status=value}
    group.wrong.disabled=!group.questions.some(q=>getRecord(q.id)?.wrong||getRecord(q.id)?.review);
   }
  }
  function mount(card,questions){
   const byNode=new Map();
   for(const q of questions)for(const id of q.knowledgeNodeIds){
    const target=document.getElementById('kb-structured-'+id)||document.getElementById('kb-structured-subtopic-'+id)||document.getElementById(id);
    if(!target||!card.contains(target))continue;
    // Fine-grained knowledge anchors may be attached to a heading.
    const host=/^H[1-6]$/.test(target.tagName)?target.parentElement:target;
    if(!byNode.has(host))byNode.set(host,[]);
    if(!byNode.get(host).some(item=>item.id===q.id))byNode.get(host).push(q);
   }
   for(const [host,group] of groups){
    const items=byNode.get(host);
    if(items&&host.nextElementSibling===group.section&&group.questions.length===items.length&&
       group.questions.every((q,i)=>q===items[i]))continue;
    group.section.remove();
    groups.delete(host);
   }
   for(const [host,items] of byNode){
    if(groups.has(host))continue;
    const section=el('section','figure-drill');section.id='figure-drill-'+items[0].knowledgeNodeIds[0];section.tabIndex=0;
    const knowledgeTitle=host.querySelector('h3,h4,h5,h6')?.textContent||'';
    section.setAttribute('aria-label',knowledgeTitle+'专项练习');
    const header=el('div','figure-drill-header'),title=el('strong','',knowledgeTitle+' · 专项练习 · '+items.length+' 题');
    const controls=el('div','figure-drill-controls'),thumbs=el('div','figure-drill-thumbs'),panel=el('div','figure-drill-panel');
    panel.hidden=true;header.append(title,controls);section.append(header,thumbs,panel);
    let sequence=[],index=0,visit=null,touch=null;
    const group={section,questions:items,thumbs:[],wrong:null};groups.set(host,group);
    function start(list,at=0){sequence=list.slice();index=at;visit=null;paint();panel.focus({preventScroll:true})}
    function move(delta){const next=index+delta;if(next<0||next>=sequence.length)return;index=next;visit=null;paint();panel.focus({preventScroll:true})}
    function answer(letter){
     if(visit)return;
     const q=sequence[index],r=getRecord(q.id);
     if(r?._syncConflict){onConflict(q.id);return}
     if(!onAnswer(q,letter))return;
     visit={letter};paint();refresh();panel.focus({preventScroll:true});
    }
    function reveal(){
     if(visit)return;
     const q=sequence[index];
     if(getRecord(q.id)?._syncConflict){onConflict(q.id);return}
     onReveal(q);visit={letter:null};paint();refresh();panel.focus({preventScroll:true});
    }
    function paint(){
     const q=sequence[index];if(!q)return;
     panel.hidden=false;panel.tabIndex=0;
     panel.replaceChildren();
     const bar=el('div','figure-drill-bar'),position=el('span','',String(index+1).padStart(2,'0')+' / '+String(sequence.length).padStart(2,'0'));
     const close=button('收起',()=>{panel.hidden=true;panel.replaceChildren();visit=null;section.focus({preventScroll:true})});
     bar.append(position,close);
     const stem=el('p','figure-drill-stem',q.ask),frame=el('div','figure-drill-image');
     const zoom=el('a');zoom.href=q.image;zoom.target='_blank';zoom.rel='noopener noreferrer';zoom.dataset.imageViewer='true';zoom.setAttribute('aria-label','查看原题大图');zoom.append(picture(q));frame.append(zoom);
     const options=el('div','figure-drill-options');
     q.options.forEach((opt,i)=>{
      const letter=letters[i],b=button('',()=>answer(letter),'figure-drill-option');
      b.dataset.answer=letter;b.append(el('strong','',letter),el('span','',opt));
      if(visit){b.disabled=true;if(letter===q.answer)b.classList.add('is-correct');else if(visit.letter===letter)b.classList.add('is-wrong')}
      options.append(b);
     });
     panel.append(bar,stem,frame,options);
     if(visit){
      const feedback=el('div','figure-drill-feedback');
      feedback.setAttribute('role','status');
      const correct=visit.letter===q.answer;
      const label=el('strong',correct?'is-correct-text':visit.letter?'is-wrong-text':'',visit.letter?(correct?'回答正确':'回答错误 · 正确答案 '+q.answer):'参考答案 '+q.answer);
      feedback.append(label,...q.analysis.map(p=>el('p','',p)));panel.append(feedback);
     }else panel.append(button('没思路，查看解析',reveal));
     const nav=el('div','figure-drill-nav'),prev=button('← 上一题',()=>move(-1)),next=button('下一题 →',()=>move(1));
     prev.disabled=index===0;next.disabled=index===sequence.length-1;
     nav.append(prev,button('重做本题',()=>{visit=null;paint();panel.focus({preventScroll:true})}),next);panel.append(nav);
    }
    const all=button('全部练习',()=>start(items),'btn primary');
    const wrong=button('错题重练',()=>start(items.filter(q=>getRecord(q.id)?.wrong||getRecord(q.id)?.review)));
    group.wrong=wrong;controls.append(all,wrong);
    items.forEach((q,i)=>{
     const b=button('',()=>start(items,i),'figure-drill-thumb');
     const label=el('span','figure-drill-thumb-label');label.append(el('span','','第 '+(i+1)+' 题'),el('span','figure-drill-status'));
     b.append(picture(q,true),label);thumbs.append(b);group.thumbs.push([q,b]);
    });
    section.addEventListener('keydown',event=>{
     if(panel.hidden||event.altKey||event.ctrlKey||event.metaKey)return;
     const key=event.key.toUpperCase();
     if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();event.stopPropagation();move(event.key==='ArrowLeft'?-1:1)}
     else if(!visit&&letters.slice(0,sequence[index].options.length).includes(key)&&key.length===1){event.preventDefault();event.stopPropagation();answer(key)}
    });
    panel.addEventListener('touchstart',e=>{touch=e.touches.length===1&&!e.target.closest('button,a')?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
    panel.addEventListener('touchcancel',()=>{touch=null},{passive:true});
    panel.addEventListener('touchend',e=>{
     if(!touch)return;const {x,y}=touch;touch=null;
     const finger=e.changedTouches[0];if(!finger)return;
     const dx=finger.clientX-x,dy=finger.clientY-y;
     if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1);
    },{passive:true});
    host.after(section);
   }
   refresh();
  }
  return {mount,refresh};
 }
 root.ExamFigurePractice={create};
 if(typeof module==='object'&&module.exports)module.exports={create};
})(typeof window==='undefined'?globalThis:window);
