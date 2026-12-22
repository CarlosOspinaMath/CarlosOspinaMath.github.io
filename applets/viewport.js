/* Shared scrollable/zoomable/vertically resizable SVG viewport.
   Each applet supplies its own scale and redraw implementation. */
(() => {
  "use strict";
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  function bind({viewport,handle,toolbar,svg,getZoom,setZoom,onResize=()=>{}}) {
    const zoom=(value,x,y,reset=false)=>{
      setZoom(clamp(value,0.25,8),x,y,reset);
    };
    toolbar.addEventListener("click",e=>{
      const action=e.target.closest("button")?.dataset.zoom;
      if(!action) return;
      zoom(action==="reset"?1:getZoom()*(action==="in"?1.25:0.8),
        viewport.clientWidth/2,viewport.clientHeight/2,action==="reset");
    });
    viewport.addEventListener("wheel",e=>{
      if(!e.ctrlKey&&!e.metaKey) return;
      e.preventDefault();
      const r=viewport.getBoundingClientRect();
      zoom(getZoom()*Math.exp(-e.deltaY*0.005),e.clientX-r.left,e.clientY-r.top);
    },{passive:false});
    let pan=null;
    viewport.addEventListener("pointerdown",e=>{
      if(e.pointerType!=="mouse"||e.button!==0||!svg.contains(e.target)) return;
      pan={id:e.pointerId,x:e.clientX,y:e.clientY,left:viewport.scrollLeft,top:viewport.scrollTop};
      viewport.setPointerCapture(e.pointerId);
      viewport.classList.add("dragging");
      e.preventDefault();
    });
    viewport.addEventListener("pointermove",e=>{
      if(!pan||pan.id!==e.pointerId) return;
      viewport.scrollLeft=pan.left+pan.x-e.clientX;
      viewport.scrollTop=pan.top+pan.y-e.clientY;
    });
    const endPan=()=>{pan=null;viewport.classList.remove("dragging");};
    for(const event of ["pointerup","pointercancel","lostpointercapture"])
      viewport.addEventListener(event,endPan);
    let resize=null;
    const changeHeight=value=>{viewport.style.height=`${Math.max(150,value)}px`;};
    handle.tabIndex=0;
    handle.setAttribute("role","separator");
    handle.setAttribute("aria-orientation","horizontal");
    handle.setAttribute("aria-label","Resize graphic vertically");
    handle.addEventListener("pointerdown",e=>{
      if(e.button!==0) return;
      resize={id:e.pointerId,y:e.clientY,height:viewport.getBoundingClientRect().height};
      handle.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    handle.addEventListener("pointermove",e=>{
      if(resize&&resize.id===e.pointerId) changeHeight(resize.height+e.clientY-resize.y);
    });
    const endResize=()=>{if(resize){resize=null;onResize();}};
    for(const event of ["pointerup","pointercancel","lostpointercapture"])
      handle.addEventListener(event,endResize);
    handle.addEventListener("dblclick",()=>{changeHeight(300);onResize();});
    handle.addEventListener("keydown",e=>{
      if(!["ArrowUp","ArrowDown","Home"].includes(e.key)) return;
      e.preventDefault();
      changeHeight(e.key==="Home"?300:viewport.getBoundingClientRect().height+(e.key==="ArrowUp"?-20:20));
      onResize();
    });
  }
  window.AppletViewport=Object.freeze({bind});
})();
