const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const book=require('../data/figure/figure-knowledge.json');
const drills=require('../data/figure/figure-practice.json');
const drillIdsFor=topic=>{
 const nodes=new Set();
 const walk=node=>{if(node.id)nodes.add(node.id);for(const key of ['contentSections','items','subtopics','subitems'])for(const child of node[key]||[])walk(child)};
 walk(topic);
 return [...new Set(drills.filter(q=>nodes.has(q.knowledgeNodeIds[0])).map(q=>q.knowledgeNodeIds[0]))];
};
const drillQuestions=id=>drills.filter(q=>q.knowledgeNodeIds[0]===id);
const topicById=id=>book.sections.flatMap(section=>section.topics).find(topic=>topic.id===id);
const url=process.env.TEST_URL||'http://127.0.0.1:8000/';
const topics=book.sections[0].topics;

(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
  for(const width of [1440,390]){
   const context=await browser.newContext({viewport:{width,height:900},isMobile:width<800,hasTouch:width<800,serviceWorkers:'block'});
   const page=await context.newPage();
   const errors=[];
   const checkTopicDrills=async id=>{
    const expected=drillIdsFor(topicById(id));
    const card=page.locator('#knowledgeCard');
    assert.deepEqual((await card.locator('.figure-drill').evaluateAll(els=>els.map(el=>el.id))).sort(),expected.map(node=>'figure-drill-'+node).sort(),'Exactly one practice per populated knowledge node');
    for(const node of expected){
     const group=card.locator('#figure-drill-'+node);
     const thumbs=group.locator('.figure-drill-thumb img');
     assert.deepEqual(await thumbs.evaluateAll(els=>els.map(el=>el.getAttribute('src'))),drillQuestions(node).map(q=>q.image),'Every question appears once in its assigned group');
     for(const img of await thumbs.all()){await img.scrollIntoViewIfNeeded();await img.evaluate(el=>el.decode());}
    }
   };
   const thumbFor=(group,id)=>group.locator('.figure-drill-thumb').filter({has:page.locator('img[src="'+drills.find(q=>q.id===id).image+'"]')});
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(url+'#figure/knowledge/'+topics[0].id,{waitUntil:'domcontentloaded'});
   if(width<800){
    const mobileFigureTab=page.locator('#mobileSubjectTabs [data-module="figure"]');
    await mobileFigureTab.waitFor({state:'visible',timeout:20000});
    await page.waitForFunction(()=>document.querySelector('#mobileSubjectTabs [data-module="figure"]')?.getAttribute('aria-pressed')==='true');
   }else{
    await page.locator('#tabFigureKnowledge[aria-selected="true"]').waitFor({state:'visible'});
   }
   await page.waitForFunction(()=>!authRestoring,{timeout:20000});
   assert.equal(await page.locator('#knowledgeCard .kb-breadcrumb').innerText(),book.sections[0].title);
   for(const [index,topic] of topics.entries()){
    const card=page.locator('#knowledgeCard');
    assert.equal(await card.locator('.kb-heading').innerText(),topic.title);
    await checkTopicDrills(topic.id);
    const figures=card.locator('figure.kb-figure-example');
    assert.equal(await figures.count(),[4,0,5][index]);
    for(const [figureIndex,figure] of (await figures.all()).entries()){
     const img=figure.locator('img');
     await img.scrollIntoViewIfNeeded();
     await img.evaluate(el=>el.decode());
     const box=await img.boundingBox();
     assert.ok(box.x>=0&&box.x+box.width<=width+1,'Original diagram fits inside the viewport');
     assert.equal(await figure.locator('a').getAttribute('href'),await img.getAttribute('src'));
     const selection=await img.evaluate(el=>({source:el.currentSrc,srcset:el.getAttribute('srcset'),naturalWidth:el.naturalWidth}));
     assert.ok(selection.naturalWidth>0);
     if(selection.srcset){
      assert.ok(selection.source.includes('/assets/optimized/')||selection.source.endsWith(await img.getAttribute('src')),'Responsive variant selected without replacing original link');
     }
     const imageLink=figure.locator('a');
     assert.equal(await imageLink.getAttribute('data-image-viewer'),'');
     assert.equal(await imageLink.getAttribute('target'),'_blank','Desktop fallback keeps the original new-tab link');
     if(width<768&&index===0&&figureIndex===0){
      const scrollBefore=await page.evaluate(()=>window.scrollY);
      await imageLink.click();
      const viewer=page.locator('.image-viewer');
      await viewer.waitFor({state:'visible'});
      await viewer.locator('.image-viewer__image').evaluate(el=>el.decode());
      const geometry=await viewer.evaluate(el=>{
       const stage=el.querySelector('.image-viewer__stage').getBoundingClientRect();
       const image=el.querySelector('.image-viewer__image').getBoundingClientRect();
       const close=el.querySelector('.image-viewer__close').getBoundingClientRect();
       return {stage:{left:stage.left,top:stage.top,right:stage.right,bottom:stage.bottom,width:stage.width,height:stage.height},
        image:{left:image.left,top:image.top,right:image.right,bottom:image.bottom,width:image.width,height:image.height},
        centerX:Math.abs((image.left+image.right-stage.left-stage.right)/2),
        centerY:Math.abs((image.top+image.bottom-stage.top-stage.bottom)/2),
        close:{top:close.top,bottom:close.bottom}};
      });
      assert.ok(geometry.image.width>0&&geometry.image.height>0,'Preview image is loaded');
      assert.ok(geometry.image.left>=geometry.stage.left-1&&geometry.image.right<=geometry.stage.right+1&&
       geometry.image.top>=geometry.stage.top-1&&geometry.image.bottom<=geometry.stage.bottom+1,
       'The entire image fits inside the safe preview stage');
      assert.ok(geometry.centerX<2&&geometry.centerY<2,'Preview image is centered in the available viewport');
      assert.ok(geometry.close.top>=0&&geometry.close.bottom<=900,'Close control stays inside the viewport');
      const stage=viewer.locator('.image-viewer__stage');
      await stage.dblclick({position:{x:Math.round(geometry.stage.width/2),y:Math.round(geometry.stage.height/2)}});
      assert.ok(await viewer.locator('.image-viewer__image').evaluate(el=>el.style.transform.includes('scale(2.2)')),
       'Double-click zooms the image');
      await stage.dblclick({position:{x:Math.round(geometry.stage.width/2),y:Math.round(geometry.stage.height/2)}});
      assert.ok(await viewer.locator('.image-viewer__image').evaluate(el=>el.style.transform.includes('scale(1)')),
       'Second double-click restores fit-to-screen');

      await viewer.locator('.image-viewer__close').click();
      await viewer.waitFor({state:'hidden'});
      assert.equal(await page.evaluate(()=>document.body.classList.contains('image-viewer-open')),false);
      await page.waitForFunction(y=>window.scrollY===y,scrollBefore,{timeout:2000});
      assert.equal(await page.evaluate(()=>window.scrollY),scrollBefore,'Closing restores the original reading position');
      await figures.nth(1).locator('a').click();
      await viewer.waitFor({state:'visible'});
      await page.keyboard.press('Escape');
      await viewer.waitFor({state:'hidden'});
     }
     const caption=figure.locator('figcaption');
     const captionStyle=await caption.evaluate(el=>{
      const style=getComputedStyle(el),box=el.getBoundingClientRect();
      return {color:style.color,size:parseFloat(style.fontSize),weight:style.fontWeight,center:box.x+box.width/2,top:box.top};
     });
     assert.equal(captionStyle.color,'rgb(98, 107, 118)');
     assert.equal(captionStyle.size,13);
     assert.equal(captionStyle.weight,'400');
     assert.ok(Math.abs(captionStyle.center-(box.x+box.width/2))<1,'Caption is centered under its own image');
     assert.ok(captionStyle.top>box.y+box.height,'Caption sits immediately after the image');
    }
    if(index<topics.length-1)await card.locator('[data-kb-next]').click();
   }
   const wrapped=await page.locator('.kb-figure-example figcaption').nth(1).evaluate(el=>{
    const original=el.textContent;
    const image=el.parentElement.querySelector('img');
    const originalWidth=image.getBoundingClientRect().width;
    el.textContent=original.repeat(10);
    const style=getComputedStyle(el),box=el.getBoundingClientRect();
    const imageBox=image.getBoundingClientRect();
    const range=document.createRange();
    range.selectNodeContents(el);
    const lines=[...range.getClientRects()];
    const result={lines:lines.length,withinImage:box.left>=imageBox.left-1&&box.right<=imageBox.right+1&&imageBox.width===originalWidth,
     leftAligned:lines.every(line=>Math.abs(line.left-box.left)<1),alignment:style.textAlign};
    el.textContent=original;
    return result;
   });
   assert.ok(wrapped.lines>1&&wrapped.withinImage&&wrapped.leftAligned&&wrapped.alignment==='start',
    'A long caption wraps at the image width and aligns to the left');
   if(process.env.FIGURE_SCREENSHOT){
    await page.locator('.kb-figure-example').nth(2).scrollIntoViewIfNeeded();
    await page.screenshot({path:process.env.FIGURE_SCREENSHOT+'-'+width+'.png'});
   }
   await page.goto(url,{waitUntil:'domcontentloaded'});
   if(width<800){
    const mobileFigureTab=page.locator('#mobileSubjectTabs [data-module="figure"]');
    await mobileFigureTab.waitFor({state:'visible',timeout:20000});
    await page.waitForFunction(()=>document.querySelector('#mobileSubjectTabs [data-module="figure"]')?.getAttribute('aria-pressed')==='true');
   }else{
    await page.locator('#tabFigureKnowledge[aria-selected="true"]').waitFor({state:'visible'});
   }
   assert.equal(await page.locator('#knowledgeCard .kb-heading').innerText(),topics[2].title);
   await page.locator('#academicPracticeMode').click();
   if(width<800){
    await page.locator('#card').waitFor({state:'visible'});
    assert.equal(await page.locator('#figureModuleTab').isVisible(),false);
    await page.locator('#academicKnowledgeMode').click();
    await page.locator('#mobileSubjectTabs [data-module="figure"]').click();
    await page.waitForFunction(()=>document.querySelector('#mobileSubjectTabs [data-module="figure"]')?.getAttribute('aria-pressed')==='true');
   }else{
    await page.locator('#tabPractice[aria-selected="true"]').waitFor({state:'visible'});
    assert.equal(await page.locator('#figureModuleTab').isVisible(),false);
    assert.equal(await page.locator('#tabPractice').getAttribute('aria-selected'),'true');
    await page.locator('#academicKnowledgeMode').click();
    await page.locator('#tabFigureKnowledge').click();
    await page.locator('#tabFigureKnowledge[aria-selected="true"]').waitFor({state:'visible'});
   }
   assert.equal(await page.locator('#knowledgeCard .kb-heading').innerText(),topics[2].title);
   await page.locator('#knowledgeCard [data-kb-next]').click();
   assert.equal(await page.locator('#knowledgeCard .kb-breadcrumb').innerText(),'没有一样的图案');
   assert.equal(await page.locator('#knowledgeCard .kb-heading').innerText(),'【1】属性');
   await checkTopicDrills('figure-different-pattern-properties');
   const checkDrillLayout=async(knowledge,practice)=>{
    assert.equal(await knowledge.locator('.figure-drill[id="'+await practice.getAttribute('id')+'"]').count(),0,'Practice is outside its own knowledge card');
    assert.equal(await practice.count(),1,'One adjacent practice per knowledge node');
    const layout=await practice.evaluate(el=>{
     const r=el.getBoundingClientRect(),k=el.previousElementSibling.getBoundingClientRect();
     const header=el.querySelector('.figure-drill-header'),title=header.querySelector('strong');
     return {gap:r.top-k.bottom,left:r.left,right:r.right,header:getComputedStyle(header).backgroundColor,ink:getComputedStyle(title).color,knowledge:getComputedStyle(el.previousElementSibling).backgroundColor};
    });
    assert.ok(layout.gap>=12,'Visible separation from knowledge card');
    assert.ok(layout.left>=0&&layout.right<=width+1,'Practice fits viewport');
    assert.equal(layout.ink,'rgb(255, 255, 255)');
    assert.notEqual(layout.header,layout.knowledge,'Practice header has independent visual treatment');
   };
   const properties=page.locator('#knowledgeCard .kb-figure-example');
   assert.equal(await properties.count(),6);
   for(const figure of await properties.all()){
    const img=figure.locator('img');
    await img.scrollIntoViewIfNeeded();
    await img.evaluate(el=>el.decode());
    const box=await img.boundingBox();
    assert.ok(box.x>=0&&box.x+box.width<=width+1,'Properties image fits inside the viewport');
   }
   assert.equal(await properties.last().locator('figcaption').innerText(),'注意第一幅或最后一幅图没有对称轴，有可能是从0开始或到0递减');
   await page.locator('#knowledgeCard [data-kb-next]').click();
   assert.equal(await page.locator('#knowledgeCard .kb-heading').innerText(),'【2】数量');
   await checkTopicDrills('figure-different-pattern-count');
   const basics=page.locator('#kb-structured-figure-different-pattern-count-basics');
   assert.deepEqual(await basics.locator('h4').allTextContents(),['强特征','弱特征']);
   const basicImages=basics.locator('.kb-figure-example img');
   assert.equal(await basicImages.count(),7);
   for(const img of await basicImages.all()){
    await img.scrollIntoViewIfNeeded();
    await img.evaluate(el=>el.decode());
    const box=await img.boundingBox();
    assert.ok(box.x>=0&&box.x+box.width<=width+1,'Count basics image fits inside the viewport');
   }
   for(const anchor of ['figure-different-basics-endpoints','figure-different-basics-right-angle']){
    const hash=new URL(page.url()).hash;
    await basics.locator('[data-figure-reference="'+anchor+'"]').click();
    assert.equal(await page.evaluate(()=>document.activeElement.id),anchor);
    assert.equal(new URL(page.url()).hash,hash,'In-lesson cross-reference preserves the lesson route');
   }
   const detailsId='figure-different-pattern-count-details';
   await page.locator('[data-kb-structured-jump="'+detailsId+'"]').click();
   const faces=page.locator('#kb-structured-subtopic-figure-different-pattern-face-details');
   assert.equal(await faces.locator('h4').innerText(),'面细化');
   const faceDrill=page.locator('#kb-structured-subtopic-figure-different-pattern-face-details + .figure-drill');
   await checkDrillLayout(faces,faceDrill);
   assert.equal(await faceDrill.count(),1);
   assert.equal(await faceDrill.getAttribute('id'),'figure-drill-figure-different-pattern-face-details');
   const navFace=page.locator('[data-figure-nav-target="kb-structured-subtopic-figure-different-pattern-face-details"]');
   const navPractice=page.locator('[data-figure-nav-target="figure-drill-figure-different-pattern-face-details"]');
   if(width<768)await page.locator('#knowledgeDirectoryFab').click();
   assert.equal(await navFace.innerText(),'2.1\n面细化');
   assert.equal(await navPractice.innerText(),'面细化 · 专项练习');
   await navFace.click();
   assert.equal(await page.evaluate(()=>selectedTopic),'figure-different-pattern-count');
   await checkTopicDrills('figure-different-pattern-count');
   if(width<768)await page.locator('#knowledgeDirectoryFab').click();
   await navPractice.click();
   const drill=faceDrill;
   await page.evaluate(()=>{refreshKnowledgeComments();refreshKnowledgeComments()});
   assert.equal(await drill.count(),1,'Repeated account refresh must not append another drill');
   const faceThumb=thumbFor(drill,'figure-practice-001');
   await faceThumb.click();
   await page.evaluate(()=>{refreshKnowledgeComments();refreshKnowledgeComments()});
   assert.equal(await drill.count(),1);
   assert.equal(await drill.locator('[data-answer="A"]').isVisible(),true,'Open drill survives refresh');
   assert.equal(await drill.locator('.figure-drill-feedback').count(),0);
   const original=drill.locator('.figure-drill-image img');await original.evaluate(el=>el.decode());
   const originalLink=drill.locator('.figure-drill-image a');
   assert.equal(await originalLink.getAttribute('data-image-viewer'),'true','Practice image also uses the mobile viewer');
   if(width<768){
    await originalLink.click();
    const preview=page.locator('.image-viewer');
    await preview.waitFor({state:'visible'});
    await page.keyboard.press('Escape');
    await preview.waitFor({state:'hidden'});
   }
   const imageBox=await original.boundingBox();assert.ok(imageBox.x>=0&&imageBox.x+imageBox.width<=width+1);
   await drill.locator('[data-answer="A"]').click();
   assert.equal(await drill.locator('.figure-drill-option.is-wrong').count(),1);
   assert.equal(await drill.locator('.figure-drill-option.is-correct').getAttribute('data-answer'),'D');
   await drill.getByRole('button',{name:'错题重练'}).click();
   assert.equal(await drill.locator('.figure-drill-feedback').count(),0);
   await drill.locator('[data-answer="D"]').click();
   assert.match(await drill.locator('.figure-drill-feedback').innerText(),/回答正确/);
   await page.evaluate(()=>{refreshKnowledgeComments();refreshRenderedProgress();refreshKnowledgeComments()});
   assert.equal(await drill.count(),1,'Submitting and refreshing must not duplicate the drill');
   assert.match(await drill.locator('.figure-drill-feedback').innerText(),/回答正确/);
   assert.equal(await faceThumb.locator('.figure-drill-status').innerText(),'已答对');
   assert.equal(await page.evaluate(()=>state['figure-practice-001'].practiceAttempts),2,'Refreshes do not add attempts');
   await drill.getByRole('button',{name:'重做本题'}).click();
   await drill.getByRole('button',{name:'没思路，查看解析'}).click();
   assert.match(await drill.locator('.figure-drill-feedback').innerText(),/参考答案 D/);
   await drill.getByRole('button',{name:'收起'}).click();

   assert.deepEqual(await faces.locator('h5').allTextContents(),['所有面','大小面','相同面']);
   assert.deepEqual(await faces.locator('figcaption').allTextContents(),['大小面的各种考法','大小面','相同面的数量、相同面的属性规律']);
   for(const img of await faces.locator('.kb-figure-example img').all()){
    await img.scrollIntoViewIfNeeded();
    await img.evaluate(el=>el.decode());
    const box=await img.boundingBox();
    assert.ok(box.x>=0&&box.x+box.width<=width+1,'Face details image fits inside the viewport');
   }
   const lines=page.locator('#kb-structured-subtopic-figure-different-pattern-line-details');
   assert.equal(await lines.locator('h4').innerText(),'线细化');
   for(const [number,title] of [['2.1','面细化'],['2.2','线细化'],['','贪吃蛇'],['','无小球'],['','首尾']]){
    const heading=number?page.locator('[data-figure-number="'+number+'"]'):page.locator('#knowledgeCard [data-figure-depth][aria-label="'+title+'"]');
    assert.equal(await heading.innerText(),title);
    const layout=await heading.evaluate(el=>{
     const r=el.getBoundingClientRect(),container=el.parentElement,s=getComputedStyle(container);
     return {number:getComputedStyle(el,'::before').content,bg:s.backgroundColor,border:s.borderTopWidth,padding:s.paddingLeft,left:r.left,right:r.right,weight:parseInt(getComputedStyle(el).fontWeight)};
    });
    assert.equal(layout.number,number?'"'+number+'"':'none');
    assert.equal(layout.bg,'rgba(0, 0, 0, 0)','No nested color card');
    assert.equal(layout.border,'0px');
    assert.equal(layout.padding,'0px');
    assert.ok(layout.weight>=700&&layout.left>=0&&layout.right<=width+1);
   }
   assert.deepEqual(await lines.locator('h5').allTextContents(),['斜线、相似三角形','贪吃蛇']);
   const lineImages=lines.locator('.kb-figure-example img');
   assert.equal(await lineImages.count(),6);
   for(const img of await lineImages.all()){
    await img.scrollIntoViewIfNeeded();
    await img.evaluate(el=>el.decode());
    const box=await img.boundingBox();
    assert.ok(box.x>=0&&box.x+box.width<=width+1,'Line details image fits inside the viewport');
   }
   const longCaption=lines.locator('figcaption').filter({hasText:'图形较复杂时考虑穿过小球数量'});
   assert.ok((await longCaption.innerText()).includes('图形较复杂时考虑穿过小球数量'));
   if(width<800){
    const wrapped=await longCaption.evaluate(el=>el.getBoundingClientRect().height>parseFloat(getComputedStyle(el).lineHeight));
    assert.ok(wrapped,'Long line-details caption wraps on mobile');
   }
   const points=page.locator('#kb-structured-subtopic-figure-different-pattern-point-details');
   assert.deepEqual(await points.locator('h4').allTextContents(),['点细化','都有曲线']);
   assert.deepEqual(await points.locator('h5').allTextContents(),['圆形','非圆']);
   assert.deepEqual(await points.locator('figcaption').allTextContents(),[
    '第4题（2023 浙江）。观察直线与几个圆相切。①②⑤中，直线只与一个圆相切。③④⑥中，直线同时与两个圆相切。④⑥中两个切点重合，仍按两个相切的圆计数。因此选 A。',
    '①给强提示，需要考虑圆框。圆框分框内和框外交点','框点无规律，考虑框内',
    '交点位置：都是一曲+4直，模式相同情况下，可以考曲线直线之间的相对位置关系',
    '曲线数量','曲直线数量','曲直交点数是曲线数量的2倍','扇形的圆心角角度增加'
   ]);
   for(const img of await points.locator('.kb-figure-example img').all()){
    await img.scrollIntoViewIfNeeded();
    await img.evaluate(el=>el.decode());
    const box=await img.boundingBox();
    assert.ok(box.x>=0&&box.x+box.width<=width+1,'Point details image fits inside the viewport');
   }
   const elements=page.locator('#kb-structured-subtopic-figure-different-pattern-element-details');
   assert.equal(await elements.locator('h4').innerText(),'元素细化');
   assert.deepEqual(await elements.locator('h5').allTextContents(),['=2种元素','大于2种元素']);
   assert.deepEqual(await elements.locator('figcaption').allTextContents(),[
    '数两种图案的数量','1个向下的箭头=2个向上的箭头','自己的相同元素连线关系',
    '和相邻比较，有几个元素是相同的','元素种类数','（1）封闭图形数量；（2）包含曲线图形数量；（3）元素种类数、开闭性、元素数量'
   ]);
   const checkImages=async(locator,count)=>{
    const images=await locator.locator('.kb-figure-example img').all();
    assert.equal(images.length,count);
    for(const img of images){
     await img.scrollIntoViewIfNeeded();
     await img.evaluate(el=>el.decode());
     const box=await img.boundingBox();
     assert.ok(box.x>=0&&box.x+box.width<=width+1,'Final chapter image fits inside the viewport');
    }
   };
   await checkImages(elements,6);
   await page.locator('#knowledgeCard [data-kb-next]').click();
   assert.equal(await page.locator('#knowledgeCard .kb-heading').innerText(),'【3】图形间位置');
   await checkTopicDrills('figure-different-pattern-relative-position');
   assert.match(new URL(page.url()).hash,/figure-different-pattern-relative-position$/);
   assert.deepEqual(await page.locator('#knowledgeCard .kb-structured-head h3').allTextContents(),['简单：2-4个图案','复杂：共同图案+复杂图案','新趋势：与外框的关系']);
   assert.deepEqual(await page.locator('#knowledgeCard figcaption').allTextContents(),[
    '第17题（2025 事业单位联考）。圆框上的点数、圆内交点数和圆内线条数都没有明显规律。每个圆内都有两个由直线围成的封闭多边形，观察它们的连接方式。前五幅图依次为线连、点连、线连、点连、线连，问号处应为点连。C 中两个三角形只共用一个顶点，选 C。',
    '相交线数量','线的长短、线的相对位置关系','1、箭头方向相同；2、图案位置分布都在对角线上'
   ]);
   await checkImages(page.locator('#knowledgeCard'),4);
   const simple=page.locator('#figure-position-visible-frame');
   const simpleDrill=page.locator('#figure-position-visible-frame + .figure-drill');
   await checkDrillLayout(simple,simpleDrill);
   assert.equal(await simpleDrill.count(),1);
   assert.equal(await simpleDrill.getAttribute('id'),'figure-drill-figure-position-visible-frame');
   const simpleThumb=thumbFor(simpleDrill,'figure-practice-002');
   assert.equal(await simpleThumb.count(),1);
   if(width<768)await page.locator('#knowledgeDirectoryFab').click();
   const simpleNav=page.locator('[data-figure-nav-target="figure-drill-figure-position-visible-frame"]');
   assert.equal(await simpleNav.innerText(),'看得见的外框 · 专项练习');
   await simpleNav.click();
   await simpleThumb.click();
   await simpleDrill.locator('.figure-drill-image img').evaluate(el=>el.decode());
   assert.equal(await simpleDrill.locator('.figure-drill-feedback').count(),0);
   await simpleDrill.locator('[data-answer="D"]').click();
   assert.match(await simpleDrill.locator('.figure-drill-feedback').innerText(),/回答正确/);
   assert.match(await simpleDrill.locator('.figure-drill-feedback').innerText(),/最小内角/);
   assert.equal(await page.evaluate(()=>state['figure-practice-002'].practiceAttempts),1);
   // A deep semantic anchor is shareable and independent of the device bookmark.
   await page.goto(url+'#figure/knowledge/figure-different-pattern-count/figure-point-curve-line-intersections',{waitUntil:'domcontentloaded'});
   await page.locator('#figure-point-curve-line-intersections').waitFor();
   await page.waitForFunction(()=>document.querySelector('.kb-figure-path-items')?.textContent.includes('曲直交点'));
   assert.match(new URL(page.url()).hash,/figure-point-curve-line-intersections$/);
   if(width<768)await page.locator('#knowledgeDirectoryFab').click();
   await page.locator('#knowledgeSearch').fill('曲直交点');
   const deep=page.locator('#knowledgeNav [data-figure-nav-target="figure-point-curve-line-intersections"]');
   await deep.click();
   assert.match(new URL(page.url()).hash,/figure-point-curve-line-intersections$/);
   if(width<768)await page.locator('#knowledgeDirectoryFab').click();
   await page.locator('[data-figure-overview-open]').click();
   await page.locator('.kb-figure-overview[open]').waitFor();
   const map=page.locator('.kb-figure-overview');
   await map.locator('[data-map-action="fit"]').click();
   assert.equal(await map.locator('.kb-mindmap-node').count(),12,'Default three levels');
   assert.equal(await map.locator('svg .kb-mindmap-edge').count(),11);
   assert.equal(await map.locator('[data-map-control]').count(),9,'Eight course toggles and one black-white toggle');
   assert.equal(await map.locator('[data-map-control="focus"]').count(),0);
   assert.equal(await map.locator('[data-map-key="chapter-0"][role="button"]').count(),0,'Category labels are not hidden focus actions');
   const bwToggle=map.locator('[data-map-control="toggle"][data-map-node="chapter-2"]');
   assert.equal(await bwToggle.getAttribute('aria-expanded'),'true');
   await bwToggle.focus();await bwToggle.press('Enter');
   assert.equal(await map.locator('.kb-mindmap-node').count(),10,'Collapse hides both black-white courses');
   assert.equal(await map.locator('[data-map-key="figure-black-white-strong"]').count(),0);
   assert.equal(await bwToggle.getAttribute('aria-expanded'),'false');
   await bwToggle.focus();await bwToggle.press('Enter');
   assert.equal(await map.locator('[data-figure-nav-target="figure-bw-beads-relation"]').count(),1,'One expand reveals the black-white descendants');
   await bwToggle.focus();await bwToggle.press('Enter');
   assert.equal(await map.locator('.kb-mindmap-node').count(),10);
   await map.locator('[data-map-action="collapse"]').click();
   assert.equal(await map.locator('.kb-mindmap-node').count(),12,'Collapse all restores three levels including black-white courses');
   await map.locator('[data-map-action="black-white"]').click();
   assert.equal(await map.locator('.kb-mindmap-node').count(),3,'Black-white has its own scope');
   await map.locator('[data-map-course]').selectOption('figure-black-white-strong');
   assert.equal(await map.locator('[data-figure-nav-target="figure-bw-beads-relation"]').count(),1);
   await map.locator('[data-map-action="fit"]').click();
   assert.ok(parseInt(await map.locator('[data-map-zoom]').innerText(),10)>=85,'Readable overview');
   const quantityKey='figure-different-pattern-count';
   await map.locator('[data-map-control="toggle"][data-map-node="'+quantityKey+'"]').focus();
   const expansionScale=await map.locator('[data-map-zoom]').innerText();
   await map.locator('[data-map-control="toggle"][data-map-node="'+quantityKey+'"]').press('Enter');
   assert.ok(await map.locator('.kb-mindmap-node').count()>12);
   assert.equal(await map.locator('[data-figure-nav-target="figure-point-curve-line-intersections"]').count(),1,'One expand exposes the deepest point method');
   assert.equal(await map.locator('[data-map-zoom]').innerText(),expansionScale,'Expand preserves scale');
   assert.equal(await map.locator('[data-map-control="focus"]').count(),0);
   const qtyToggle=map.locator('[data-map-control="toggle"][data-map-node="'+quantityKey+'"]');
   await qtyToggle.focus();await qtyToggle.press('Enter');
   assert.equal(await map.locator('.kb-mindmap-node').count(),12,'One collapse restores compact overview');
   await map.locator('[data-map-action="different"]').click();
   await map.locator('[data-map-course]').selectOption(quantityKey);
   assert.equal(await map.locator('[data-map-key="chapter-0"]').count(),0);
   assert.equal(await map.locator('[data-map-key="root"]').count(),0);
   assert.ok(await map.locator('[data-map-key="'+quantityKey+'"]').count()===1);
   assert.equal(await map.locator('[data-figure-nav-target="figure-point-curve-line-intersections"]').count(),1,'Course focus reveals all descendants');
   assert.equal(await map.locator('[data-map-quick] button').count(),6);
   const quickPoint=map.locator('[data-map-quick] button').filter({hasText:'点细化'});
   await quickPoint.click();
   assert.equal(await map.locator('[data-map-key="'+quantityKey+'"]').count(),0,'Subtree focus removes unrelated courses');
   assert.equal(await map.locator('[data-figure-nav-target="figure-point-curve-line-intersections"]').count(),1);
   assert.ok(await map.locator('[data-map-trail]').innerText().then(t=>t.includes('点细化')));
   await map.locator('[data-map-action="fit"]').click();
   await map.locator('[data-map-course] optgroup option').filter({hasText:'点细化'}).getAttribute('value').then(async key=>{await map.locator('[data-map-course]').selectOption(key)});
   assert.equal(await map.locator('[data-figure-nav-target="figure-point-curve-line-intersections"]').count(),1,'Direct shortcut from overview');
   await map.locator('[data-map-action="full"]').click();
   assert.ok(await map.locator('svg .kb-mindmap-edge').count()>90,'Full vector mind map');
   assert.equal(await map.locator('[data-figure-nav-target^="figure-drill-"]').count(),new Set(drills.map(q=>q.knowledgeNodeIds[0])).size);
   const fullCount=await map.locator('.kb-mindmap-node').count();
   assert.equal(await map.locator('[data-map-action="full"]').innerText(),'全部展开');
   assert.equal(await map.locator('[data-map-action="collapse"]').innerText(),'全部收缩');
   await map.locator('[data-map-action="full"]').click();
   assert.equal(await map.locator('.kb-mindmap-node').count(),fullCount,'Repeated expand all does not collapse');
   await map.locator('[data-map-action="collapse"]').click();
   assert.equal(await map.locator('.kb-mindmap-node').count(),12);
   assert.ok(parseInt(await map.locator('[data-map-zoom]').innerText(),10)>=85,'Collapse all restores readable zoom');
   await map.locator('[data-map-action="collapse"]').click();
   assert.equal(await map.locator('.kb-mindmap-node').count(),12,'Repeated collapse stays compact');
   await map.locator('[data-map-action="current"]').click();
   assert.ok(await map.locator('.kb-mindmap-node.is-current').count()===1);
   const mapTransform=()=>map.locator('.kb-mindmap-world').getAttribute('transform');
   const beforeZoom=await mapTransform();
   await map.locator('[data-map-action="in"]').click();
   assert.notEqual(await mapTransform(),beforeZoom,'Zoom changes the map transform');
   await map.locator('[data-map-action="fit"]').click();
   const beforePan=await mapTransform();
   const viewport=await map.locator('.kb-mindmap-viewport').boundingBox();
   await page.mouse.move(viewport.x+8,viewport.y+8);
   await page.mouse.down();await page.mouse.move(viewport.x+78,viewport.y+48,{steps:5});await page.mouse.up();
   assert.notEqual(await mapTransform(),beforePan,'Canvas can be dragged');
   await map.locator('input[type="search"]').fill('曲直交点');
   assert.ok(await map.locator('.is-match-current').getAttribute('aria-label')==='曲直交点');
   await map.locator('[data-figure-nav-target="figure-point-curve-line-intersections"]').click();
   await map.waitFor({state:'hidden'});
   assert.match(new URL(page.url()).hash,/figure-point-curve-line-intersections$/);
   if(width<768)await page.locator('#knowledgeDirectoryFab').click();
   await page.locator('[data-figure-overview-open]').click();
   await map.waitFor({state:'visible'});
   await map.locator('[data-map-action="fit"]').click();
   await map.locator('[data-map-action="same"]').click();
   const savedView=await mapTransform();
   await map.locator('[data-figure-overview-close]').click();
   await map.waitFor({state:'hidden'});
   if(width<768)await page.locator('#knowledgeDirectoryFab').click();
   await page.locator('[data-figure-overview-open]').click();
   await map.waitFor({state:'visible'});
   assert.equal(await mapTransform(),savedView,'Restore last map viewport');
   await map.locator('input[type="search"]').fill('点');
   // Locate the unique marker point by expanding its complete ancestor path.
   await map.locator('[data-map-action="fit"]').click();
   await map.locator('[data-map-action="same"]').click();
   await map.locator('[data-map-course]').selectOption('figure-same-pattern-marker');
   await map.locator('[data-figure-nav-target="figure-marker-point"]').focus();
   await map.locator('[data-figure-nav-target="figure-marker-point"]').press('Enter');
   assert.match(new URL(page.url()).hash,/figure-same-pattern-marker\/figure-marker-point$/);
   assert.equal(await page.locator('#figure-marker-point').count(),1);
   await checkTopicDrills('figure-same-pattern-marker');
   assert.deepEqual(errors,[]);
   await context.close();
  }
  console.log('Figure knowledge browser: deep link, desktop/mobile images, topic navigation and resume OK');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
