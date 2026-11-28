// SqueezeNet 1.1 inference, with torchvision ImageNet-1K weights.
globalThis.LensClassifier = (() => {
  let ready;
  async function load() {
    async function resource(path) {
      const response = await fetch(chrome.runtime.getURL(path));
      if (!response.ok) throw Error('Model resource unavailable');
      return response;
    }
    const [data, index, names] = await Promise.all([
      resource('squeeze.bin').then(r => r.arrayBuffer()),
      resource('weights.json').then(r => r.json()),
      resource('classes.txt').then(r => r.text())
    ]);
    const weights = {};
    for (const [name, [start, shape]] of Object.entries(index)) {
      weights[name] = new Float32Array(data, start * 4, shape.reduce((a,b) => a*b,1));
    }
    return {weights, labels:names.trim().split(/\r?\n/)};
  }
  function conv(input, weights, name, kernel, stride=1, padding=0) {
    const {data,size,channels} = input;
    const w = weights[name+'.weight'], bias = weights[name+'.bias'];
    const side = Math.floor((size+2*padding-kernel)/stride)+1;
    const out = new Float32Array(bias.length*side*side);
    for (let o=0;o<bias.length;o++) {
      const start=o*side*side;
      out.fill(bias[o],start,start+side*side);
      for(let c=0;c<channels;c++) {
        const plane=c*size*size, base=(o*channels+c)*kernel*kernel;
        if(kernel===1) {
          const factor=w[base];
          for(let i=0;i<size*size;i++) out[start+i]+=data[plane+i]*factor;
          continue;
        }
        for(let ky=0;ky<kernel;ky++) for(let kx=0;kx<kernel;kx++) {
          const factor=w[base+ky*kernel+kx];
          const left=Math.max(0,Math.ceil((padding-kx)/stride));
          const right=Math.min(side,Math.ceil((size+padding-kx)/stride));
          for(let y=0;y<side;y++) {
            const iy=y*stride+ky-padding;
            if(iy<0||iy>=size) continue;
            const row=plane+iy*size+kx-padding;
            for(let x=left;x<right;x++) out[start+y*side+x]+=data[row+x*stride]*factor;
          }
        }
      }
      for(let i=start;i<start+side*side;i++) out[i]=Math.max(0,out[i]);
    }
    return {data:out,size:side,channels:bias.length};
  }
  function pool({data,size,channels}) {
    const side=Math.ceil((size-3)/2)+1, out=new Float32Array(side*side*channels);
    for(let c=0;c<channels;c++) for(let y=0;y<side;y++) for(let x=0;x<side;x++) {
      let peak=0;
      for(let j=2*y;j<Math.min(size,2*y+3);j++) for(let i=2*x;i<Math.min(size,2*x+3);i++)
        peak=Math.max(peak,data[(c*size+j)*size+i]);
      out[(c*side+y)*side+x]=peak;
    }
    return {data:out,size:side,channels};
  }
  async function infer(frame, weights) {
    const blob=new Blob([Uint8Array.from(atob(frame.split(',')[1]),v=>v.charCodeAt(0))],{type:'image/jpeg'});
    const bitmap=await createImageBitmap(blob);
    const canvas=new OffscreenCanvas(224,224), ctx=canvas.getContext('2d');
    const crop=Math.min(bitmap.width,bitmap.height)*224/256;
    ctx.drawImage(bitmap,(bitmap.width-crop)/2,(bitmap.height-crop)/2,crop,crop,0,0,224,224);
    bitmap.close();
    const pixels=ctx.getImageData(0,0,224,224).data, n=224*224, data=new Float32Array(n*3);
    for(let c=0;c<3;c++) for(let i=0;i<n;i++)
      data[c*n+i]=(pixels[4*i+c]/255-[.485,.456,.406][c])/[.229,.224,.225][c];
    let current=pool(conv({data,size:224,channels:3},weights,'features.0',3,2));
    for(const index of [3,4,6,7,9,10,11,12]) {
      const prefix='features.'+index+'.';
      const squeezed=conv(current,weights,prefix+'squeeze',1);
      const a=conv(squeezed,weights,prefix+'expand1x1',1);
      const b=conv(squeezed,weights,prefix+'expand3x3',3,1,1);
      const joined=new Float32Array(a.data.length+b.data.length);
      joined.set(a.data);joined.set(b.data,a.data.length);
      current={data:joined,size:a.size,channels:a.channels+b.channels};
      if(index===4||index===7) current=pool(current);
    }
    const logits=conv(current,weights,'classifier.1',1);
    const scores=new Float32Array(logits.channels), area=logits.size**2;
    for(let c=0;c<scores.length;c++) for(let i=0;i<area;i++) scores[c]+=logits.data[c*area+i]/area;
    const peak=Math.max(...scores), probs=scores.map(v=>Math.exp(v-peak));
    const total=probs.reduce((a,b)=>a+b);
    return probs.map(v=>v/total);
  }
  async function analyze(payload) {
    ready??=load().catch(error=>{ready=null;throw error});
    const {weights,labels}=await ready;
    const frames=payload.frames.filter((_,i)=>payload.frames.length<=3||i===0||i===Math.floor(payload.frames.length/2)||i===payload.frames.length-1);
    const totals=new Float32Array(labels.length);
    for(const frame of frames) {
      const probs=await infer(frame,weights);
      probs.forEach((value,i)=>totals[i]+=value/frames.length);
    }
    const index=totals.indexOf(Math.max(...totals));
    if (totals[index] < 0.14) {
      const result = await readFrameText(frames).catch(() => null);
      return result ? {state:'ok', result, framesUsed:frames.length, ocr:true} : {state:'uncertain'};
    }
    const label=labels[index];
    const category = index >= 151 && index <= 268 ? 'كلاب' : index >= 281 && index <= 285 ? 'قطط' : index >= 7 && index <= 24 ? 'طيور' : '';
    const subject = category ? category + ' (' + label + ')' : label;
    const result=LensWriting.suggest({title:label,description:'',brief:'',filename:''});
    if (payload.arabic) {
      result.topic = subject;
      result.titles = [subject + ' في لقطات من الفيديو', 'نظرة عن قرب على ' + subject, subject + ' | تفاصيل من المشهد'];
      result.description = 'لقطات تُظهر ' + subject + ' وتفاصيله كما تبدو داخل المشهد.';
      result.tags = [label, category].filter(Boolean);
    }
    return {state:'ok',result,framesUsed:frames.length,audio:false,arabic:payload.arabic,bundled:true};
  }
  return {analyze};
})();
