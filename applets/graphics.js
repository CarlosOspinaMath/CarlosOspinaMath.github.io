/* Shared SVG and MathJax drawing helpers. The edge/vertex identification
   and orientation conventions remain in the individual applets. */
(() => {
  "use strict";
  const NS="http://www.w3.org/2000/svg";
  function svgEl(tag,attributes={}) {
    const el=document.createElementNS(NS,tag);
    for(const [key,value] of Object.entries(attributes)) el.setAttribute(key,value);
    return el;
  }
  const mathCache=new Map();
  async function mathSVG(latex) {
    if (!mathCache.has(latex)) {
      const pending=window.MathJax.tex2svgPromise(latex,{display:false})
        .then(wrapper=>wrapper.querySelector("svg").cloneNode(true))
        .catch(error=>{mathCache.delete(latex);throw error;});
      mathCache.set(latex,pending);
    }
    return (await mathCache.get(latex)).cloneNode(true);
  }
  async function drawMathLabel(svg,x,y,latex,size=15,color="#26364a",background=false) {
    const math=await mathSVG(latex);
    const viewBox=math.getAttribute("viewBox");
    if(!viewBox) return;
    const [, , naturalWidth,naturalHeight]=viewBox.split(/\s+/).map(Number);
    if (!(naturalHeight>0)) return;
    const height=size,width=height*naturalWidth/naturalHeight;
    if(background) {
      const pad=3;
      svg.appendChild(svgEl("rect",{
        x:x-width/2-pad,y:y-height/2-pad,width:width+2*pad,height:height+2*pad,
        fill:"white","fill-opacity":0.85,stroke:"none"
      }));
    }
    math.setAttribute("x",x-width/2);
    math.setAttribute("y",y-height/2);
    math.setAttribute("width",width);
    math.setAttribute("height",height);
    math.style.color=color;
    svg.appendChild(math);
  }
  // Arrow direction is from (x1,y1) to (x2,y2); position is fractional.
  function drawArrow(svg,x1,y1,x2,y2,position=0.5,{length=5,width=2.5,minLength=5}={}) {
    const dx=x2-x1,dy=y2-y1,dist=Math.hypot(dx,dy);
    if(dist<minLength) return;
    const ux=dx/dist,uy=dy/dist,mx=x1+position*dx,my=y1+position*dy;
    const ax=mx-length*ux,ay=my-length*uy;
    svg.appendChild(svgEl("polygon",{
      points:[`${mx},${my}`,`${ax-uy*width},${ay+ux*width}`,`${ax+uy*width},${ay-ux*width}`].join(" "),
      fill:"#26364a"
    }));
  }
  // Exactly the singularity symbols of translation_surface, without
  // changing which symbol is assigned to any combinatorial vertex.
  function drawMarker(svg,x,y,style) {
    const r=3.2,fill="#202632";
    if(style==="circle") {
      svg.appendChild(svgEl("circle",{cx:x,cy:y,r,fill}));
      return;
    }
    if(style==="square") {
      svg.appendChild(svgEl("rect",{x:x-r,y:y-r,width:2*r,height:2*r,fill}));
      return;
    }
    const n=style==="triangle"?3:10,points=[];
    for(let i=0;i<n;i++) {
      const angle=-Math.PI/2+2*Math.PI*i/n;
      const rr=style==="star"?(i%2===0?5:2.3):4.5;
      points.push(`${x+rr*Math.cos(angle)},${y+rr*Math.sin(angle)}`);
    }
    svg.appendChild(svgEl("polygon",{points:points.join(" "),fill}));
  }
  window.AppletGraphics=Object.freeze({svgEl,mathSVG,drawMathLabel,drawArrow,drawMarker});
})();
