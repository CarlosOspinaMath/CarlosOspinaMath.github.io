(() => {
"use strict";

// ============================================================
// PARAMETERS
// ============================================================

const defaults = {
  s: 1,
  theta: 1 / (9 * Math.sqrt(2)),
  u: 0.5,
  t: Math.log(1.5),
  x1: -0.25,
  x2: -0.25,
  x3: 0.25,
  x4: 1
};

let state = {...defaults};
const betaKeys = ["x1", "x2", "x3", "x4"];
const r = Math.sqrt(2);
const a = 4-2*r, b = 2-r, c = -4+3*r;
const d = Math.sqrt(a*a-b*b-c*c);
const H = [[a,0,b,c],[0,a,-c,b],[b,-c,a,0],[c,b,0,a]].map(row=>row.map(v=>4*v));
function betaNorm(values=state) {
  const x=betaKeys.map(k=>values[k]);
  return Math.sqrt(Math.max(0,x.reduce((sum,v,i)=>sum+v*H[i].reduce((t,h,j)=>t+h*x[j],0),0)));
}
let angular={R:0,betaTheta:0,phi1:0,phi2:0};
const angleParameters=[
  ["R","\\(\\|\\beta\\|\\)",0,10],
  ["betaTheta","\\(\\chi/\\pi\\)",0,0.5],
  ["phi1","\\(\\phi_1/\\pi\\)",0,2],
  ["phi2","\\(\\phi_2/\\pi\\)",0,2]
];
function phase(y,x) { return ((Math.atan2(y,x)/Math.PI)%2+2)%2; }
function toAngular(values) {
  const {x1,x2,x3,x4}=values;
  const p=a*x1+b*x3+c*x4, q=a*x2+b*x4-c*x3;
  const m=Math.hypot(p,q), n=d*Math.hypot(x3,x4);
  return {R:2*Math.hypot(m,n)/Math.sqrt(a),
    betaTheta:Math.atan2(n,m)/Math.PI,
    phi1:m>1e-14?phase(q,p):0,
    phi2:n>1e-14?phase(x4,x3):0};
}
function fromAngular(values) {
  const {R,betaTheta,phi1,phi2}=values;
  const v=R*Math.sqrt(a)/(2*d)*Math.sin(Math.PI*betaTheta);
  const u=R/(2*Math.sqrt(a))*Math.cos(Math.PI*betaTheta);
  const x3=v*Math.cos(Math.PI*phi2), x4=v*Math.sin(Math.PI*phi2);
  return {x3,x4,x1:u*Math.cos(Math.PI*phi1)-(b*x3+c*x4)/a,
    x2:u*Math.sin(Math.PI*phi1)+(c*x3-b*x4)/a};
}
function numberEntry(name, getValue, setValue) {
  const input=document.createElement("input");
  input.type="number";
  input.id=name+"Value";
  input.step="any";
  input.setAttribute("aria-label",name+" value");
  input.value=String(getValue());
  input.addEventListener("change",()=>{
    const value=input.valueAsNumber;
    if(!Number.isFinite(value) || input.disabled) {
      input.value=String(getValue());
      return;
    }
    setValue(value);
    input.value=String(getValue());
  });
  input.addEventListener("keydown",event=>{
    if(event.key==="Enter") { event.preventDefault(); input.blur(); }
    if(event.key==="Escape") { input.value=String(getValue()); input.blur(); }
  });
  return input;
}
function makeAngularControls() {
  for(const [name,label,min,max] of angleParameters) {
    const div=document.createElement("div"); div.className="control";
    const lab=document.createElement("label"); lab.htmlFor=name;
    const span=document.createElement("span"); span.innerHTML=label;
    const output=numberEntry(name, () => angular[name], value => {
      angular[name]=name==="R" ? Math.max(0,value) : Math.max(min,Math.min(max,value));
      Object.assign(state,fromAngular(angular));
      syncSliders(); render();
    });
    const slider=document.createElement("input");
    slider.type="range"; slider.id=name; slider.min=min; slider.max=max; slider.step="any";
    slider.oninput=()=>{
      angular[name]=Number(slider.value);
      Object.assign(state,fromAngular(angular));
      syncSliders(); render();
    };
    lab.append(span);
    const header=document.createElement("div"); header.className="control-header";
    header.append(lab,output); div.append(header,slider);
    document.getElementById("angularControls").appendChild(div);
  }
}
function syncAngularControls() {
  const locked=document.getElementById("lockNorm").checked;
  document.getElementById("R").disabled=locked;
  document.getElementById("RValue").disabled=locked;
  for(const name of betaKeys) {
    document.getElementById(name).disabled=locked;
    document.getElementById(name+"Value").disabled=locked;
  }
  for(const [name,, ,max] of angleParameters) {
    const slider=document.getElementById(name);
    if(name==="R") slider.max=Math.max(max,angular.R);
    slider.value=angular[name];
    document.getElementById(name+"Value").value=String(angular[name]);
  }
}
function unlockNorm() { document.getElementById("lockNorm").checked=false; }

const parameters = [
  ["s", "Area scaling", 0.2, 3, 0.01],
  ["theta", "Rotation \\(\\theta = r\\pi\\)", -1, 1, 0.01],
  ["u", "Horocycle flow", -2, 2, 0.01],
  ["t", "Geodesic flow", -1.5, 1.5, 0.01],
  ["x1", "\\(x_1\\\)", -2, 2, 0.01],
  ["x2", "\\(x_2\\)", -2, 2, 0.01],
  ["x3", "\\(x_3\\)", -2, 2, 0.01],
  ["x4", "\\(x_4\\)", -2, 2, 0.01]
];

const presets = {
  "\\(M_0\\)": {
    s:1, theta:0, u:0, t:0,
    x1:0,x2:0,x3:0,x4:0
  },

  "\\(A = R_{\\pi/4} = \\begin{pmatrix} \\frac{1}{\\sqrt{2}} & -\\frac{1}{\\sqrt{2}} \\\\ \\frac{1}{\\sqrt{2}} & \\frac{1}{\\sqrt{2}} \\end{pmatrix}\\)": {
    s:1, theta:1/4, u:0, t:0,
    x1:0,x2:0,x3:0,x4:0
  },

  "\\(A = U_{1/2} = \\begin{pmatrix} 1 & \\frac{1}{2} \\\\ 0 & 1 \\end{pmatrix}\\)": {
    s:1, theta:0, u:0.5, t:0,
    x1:0,x2:0,x3:0,x4:0
  },

  "\\(A = g_{\\log(3/2)} = \\begin{pmatrix} \\frac{3}{2} & 0 \\\\ 0 & \\frac{2}{3} \\end{pmatrix}\\)": {
    s:1, theta:0, u:0, t:Math.log(1.5),
    x1:0,x2:0,x3:0,x4:0
  },

  "\\( \\beta = -\\frac{1}{4} \\Re(\\omega_1) - \\frac{1}{4}\\Im(\\omega_1) + \\frac{1}{4}\\Re(\\omega_2) + \\Im(\\omega_2) \\)": {
    s:1, theta:0, u:0, t:0,
    x1:-0.25,x2:-0.25,x3:0.25,x4:1
  }
};

function format(n) {
  if(Math.abs(n)<1e-9) return "0";
  return Number(n.toFixed(3)).toString();
}

function nonzero(n) {
  return Math.abs(n)>1e-9;
}

function makeControls() {
  for(const [name,label,min,max,step] of parameters) {
    const div=document.createElement("div");
    div.className="control";

    const lab=document.createElement("label");
    lab.htmlFor=name;

    const span=document.createElement("span");
    span.innerHTML=label;

    const output=numberEntry(name, () => state[name], value => {
      state[name]=betaKeys.includes(name) ? value : Math.max(min,Math.min(max,value));
      if(betaKeys.includes(name)) angular=toAngular(state);
      syncSliders(); render();
    });

    lab.append(span);
    const header=document.createElement("div"); header.className="control-header";
    header.append(lab,output);

    const slider=document.createElement("input");
    slider.type="range";
    slider.id=name;
    slider.min=min;
    slider.max=max;
    slider.step="any";
    slider.value=state[name];

    slider.addEventListener("input",()=>{
      state[name]=Number(slider.value);
      if(betaKeys.includes(name)) angular=toAngular(state);
      syncSliders();
      render();
    });

    div.append(header,slider);

    document.getElementById(
      name.startsWith("x")?"betaControls":"matrixControls"
    ).appendChild(div);
  }

  const container=document.getElementById("presets");

  for(const [name,values] of Object.entries(presets)) {
    const button=document.createElement("button");
    button.innerHTML = name;
    button.style.margin="3px";

    button.onclick=()=>{
      unlockNorm();
      state={...values};
      angular=toAngular(state);
      syncSliders();
      render();
    };

    container.appendChild(button);
  }
}

function syncSliders() {
  for(const [name,,min,max] of parameters) {
    const slider=document.getElementById(name);
    if(betaKeys.includes(name)) {
      const bound=Math.max(max,Math.abs(state[name]));
      slider.min=-bound; slider.max=bound;
    }
    slider.value=state[name];
    document.getElementById(name+"Value").value=String(state[name]);
  }
  syncAngularControls();
}

// ============================================================
// COMPLEX ARITHMETIC
// ============================================================

const {C,add,sub,mul,div,cpow,cocycleBasisValues}=AppletComplex;

// ============================================================
// COHOMOLOGY CLASSES
// ============================================================

const one=C(1);
const zero=C(0);

const lambda=C(
  Math.cos(Math.PI/4),
  Math.sin(Math.PI/4)
);

const basis=(u,v)=>cocycleBasisValues(lambda,u,v);

const omega1=basis(one,zero);
const omega2=basis(zero,one);

function omegaValue(omega,k,j) {
  return mul(cpow(lambda,k%8),omega[j-1]);
}

function beta(k,j) {
  const w1=omegaValue(omega1,k,j);
  const w2=omegaValue(omega2,k,j);

  return state.x1*w1.re+
         state.x2*w1.im+
         state.x3*w2.re+
         state.x4*w2.im;
}

// ============================================================
// EDGE DEFINITIONS
// ============================================================

const E=(k,j)=>({k:k%8,j});

const bottomTop=[
  E(0,1),E(1,1),E(2,1),E(3,1),
  E(4,1),E(5,1),E(6,1),E(7,1)
];

const bottomBottom=[
  E(0,3),E(3,3),E(2,3),E(5,3),
  E(4,3),E(7,3),E(6,3),E(1,3)
];

const bottomVertical=[
  E(0,2),E(0,4),E(2,2),
  E(2,4),E(4,2),E(4,4),
  E(6,2),E(6,4),E(0,2)
];

const topTop=[
  E(2,3),E(7,3),E(0,3),E(5,3),
  E(6,3),E(3,3),E(4,3),E(1,3)
];

const topBottom=[
  E(0,1),E(7,1),E(6,1),E(5,1),
  E(4,1),E(3,1),E(2,1),E(1,1)
];

const topVertical=[
  E(1,2),E(7,4),E(7,2),
  E(5,4),E(5,2),E(3,4),
  E(3,2),E(1,4),E(1,2)
];

const bottom=[];
const top=[];

for(let col=0;col<8;col++) {
  bottom.push({
    k:col,
    s:col%2===0?1:2,
    row:"bottom",
    col,
    bottom:bottomBottom[col],
    right:bottomVertical[col+1],
    top:bottomTop[col],
    left:bottomVertical[col]
  });

  top.push({
    k:(8-col)%8,
    s:col%2===0?2:1,
    row:"top",
    col,
    bottom:topBottom[col],
    right:topVertical[col+1],
    top:topTop[col],
    left:topVertical[col]
  });
}

// ============================================================
// MATRIX AND GEOMETRY
// ============================================================

function matrixA() {
  const {s,theta,u,t}=state;
  const ct=Math.cos(Math.PI*theta);
  const st=Math.sin(Math.PI*theta);
  const ep=Math.exp(t),em=Math.exp(-t);

  return {
    a:s*ep*ct,
    b:s*em*(u*ct-st),
    c:s*ep*st,
    d:s*em*(u*st+ct)
  };
}

function applyA(z) {
  const {a,b,c,d}=matrixA();
  return C(a*z.re+b*z.im,c*z.re+d*z.im);
}

const directions=[
  C(1,0),C(0,1),C(-1,0),C(0,-1)
];

function sideVector(cell,j,mode) {
  const edges=[
    cell.bottom,cell.right,cell.top,cell.left
  ];

  const edge=edges[j-1];
  let v=directions[j-1];

  if(mode>=1) v=applyA(v);

  if(mode===2) {
    const sign=cell.s===1?1:-1;
    v=C(v.re+sign*beta(edge.k,edge.j),v.im);
  }

  return v;
}

function cellGeometry(cell,mode) {
  const points=[C(0,0)];

  for(let j=1;j<=4;j++)
    points.push(add(
      points[points.length-1],
      sideVector(cell,j,mode)
    ));

  return points;
}

function surfaceGeometry(mode) {
  const gap = 1.3;

  function placeCylinder(cylinder) {
    const cells = [];
    let origin = C(0, 0);
    for (const cell of cylinder) {
      const points = cellGeometry(cell, mode).map(p => add(p, origin));
      cells.push({ cell, points });
      origin = points[1];
    }
    return cells;
  }

  const bottomCells = placeCylinder(bottom);
  const topCells = placeCylinder(top);
  const v = mode === 0 ? C(1, 0) : applyA(C(1, 0));
  const length = Math.hypot(v.re, v.im);
  const n = C(-v.im / length, v.re / length);
  const project = p => p.re * n.re + p.im * n.im;
  const bottomMax = Math.max(...bottomCells.flatMap(item => item.points.map(project)));
  const topMin = Math.min(...topCells.flatMap(item => item.points.map(project)));
  const shift = bottomMax - topMin + gap;

  for (const item of topCells) {
    for (const p of item.points) {
      p.re += shift * n.re;
      p.im += shift * n.im;
    }
  }

  const cells = [...bottomCells, ...topCells];
  const minX = Math.min(...cells.flatMap(item => item.points.map(p => p.re)));
  for (const item of cells) {
    for (const p of item.points) p.re -= minX;
  }
  return cells;
}

// ============================================================
// SVG HELPERS
// ============================================================

const {svgEl,mathSVG,drawMathLabel,drawMarker,drawArrow}=AppletGraphics;

function edgeLabel(edge) {
  const g=edge.k===0?"1":
    edge.k===1?"r":`r^{${edge.k}}`;

  return `e_{${g}}^{${edge.j}}`;
}

function cellLabel(cell) {
  const g=cell.k===0?"1":
    cell.k===1?"r":`r^{${cell.k}}`;

  return `B_{${g}}^{${cell.s}}`;
}

// ============================================================
// SINGULARITY MARKERS
// ============================================================

function singularityStyles(cell) {
  const even=cell.col%2===0;

  if(cell.row==="bottom") {
    return even
      ? ["circle","square","star","triangle"]
      : ["square","circle","triangle","star"];
  }

  return even
    ? ["triangle","star","square","circle"]
    : ["star","triangle","circle","square"];
}

// ============================================================
// DRAW SURFACE
// ============================================================


const surfaceZoom = {surface1: 1, surface2: 1};
const surfaceDimensions = {};
function applySurfaceZoom(id) {
  const dims = surfaceDimensions[id];
  if (!dims) return;
  const svg = document.getElementById(id);
  const viewport = svg.parentElement;
  // Fit the undeformed surface, not the current deformed bounding box.
  const base = Math.max(1, viewport.clientWidth) / (surfaceDimensions.surface0?.width || dims.width);
  const factor = base * surfaceZoom[id];
  svg.style.width = `${dims.width * factor}px`;
  svg.style.height = `${dims.height * factor}px`;
  document.querySelector(`#toolbar${id.slice(-1)} output`).textContent =
    `${Math.round(surfaceZoom[id] * 100)}%`;
}
function initializeSurfaceZoom() {
  for(const id of Object.keys(surfaceZoom)) {
    const svg=document.getElementById(id);
    const viewport=svg.parentElement;
    AppletViewport.bind({
      svg,viewport,
      toolbar:document.getElementById(`toolbar${id.slice(-1)}`),
      handle:document.getElementById(`surfaceResizer${id.slice(-1)}`),
      getZoom:()=>surfaceZoom[id],
      setZoom:(next,x,y,reset)=>{
        const old=surfaceZoom[id],left=viewport.scrollLeft,top=viewport.scrollTop;
        surfaceZoom[id]=next;
        applySurfaceZoom(id);
        viewport.scrollLeft=reset?0:(left+x)*next/old-x;
        viewport.scrollTop=reset?0:(top+y)*next/old-y;
      }
    });
    if(typeof ResizeObserver!=="undefined")
      new ResizeObserver(()=>applySurfaceZoom(id)).observe(viewport);
  }
}

async function drawSurface(id,mode,version) {
  const target=document.getElementById(id);
  const svg=svgEl("g");

  const data=surfaceGeometry(mode);
  const allPoints=data.flatMap(item=>item.points);

  const minX=Math.min(...allPoints.map(p=>p.re));
  const maxX=Math.max(...allPoints.map(p=>p.re));
  const minY=Math.min(...allPoints.map(p=>p.im));
  const maxY=Math.max(...allPoints.map(p=>p.im));

  const scale=40,margin=45;
  const width=(maxX-minX)*scale+2*margin;
  const height=(maxY-minY)*scale+2*margin;


  const X=p=>margin+(p.re-minX)*scale;
  const Y=p=>margin+(maxY-p.im)*scale;

  const showEdges=document.getElementById("showEdges").checked;
  const showCells=document.getElementById("showCells").checked;
  const showArrows=document.getElementById("showArrows").checked;
  const showPoints=document.getElementById("showPoints").checked;
  const showInternalEdges=document.getElementById("showInternalEdges").checked;
  const showInternalLabels=document.getElementById("showInternalLabels").checked;


  const seenMarkers=new Set();
  for(const {cell,points} of data) {
    if(version!==renderVersion) return;
    const P=points.slice(0,4);
    const edges=[
      cell.bottom,cell.right,cell.top,cell.left
    ];

    let area=0;
    for(let j=0;j<4;j++) {
      const q=P[(j+1)%4];
      area+=P[j].re*q.im-q.re*P[j].im;
    }

    const orientation=area>=0?1:-1;

    for(let j=0;j<4;j++) {
      const p=P[j],q=P[(j+1)%4];
      const x1=X(p),y1=Y(p),x2=X(q),y2=Y(q);

    const isInternal =
      (j === 1 && cell.col < 7) ||
      (j === 3 && cell.col > 0);

    // Skip hidden internal edges, including their arrows and labels.
    if (isInternal && !showInternalEdges) continue;
    // Draw each shared internal edge only once.
    if (isInternal && j === 3) continue;

    svg.appendChild(svgEl("line", {
      x1, y1, x2, y2,
      stroke: "#26364a",
      "stroke-width": 1.4,
      ...(isInternal ? {"stroke-dasharray": "5 4"} : {})
    }));

      if(showArrows) {
        const forward=cell.s===1;
        drawArrow(svg,forward?x1:x2,forward?y1:y2,forward?x2:x1,forward?y2:y1);
      }

      if (showEdges && (!isInternal || showInternalLabels)) {
        const dx=q.re-p.re,dy=q.im-p.im;
        const len=Math.hypot(dx,dy);

        if(len>1e-9) {
          const nx=orientation*dy/len;
          const ny=-orientation*dx/len;

          const offset = isInternal ? 0 : 0.35;
          
          const midpoint=C(
            (p.re+q.re)/2+offset*nx,
            (p.im+q.im)/2+offset*ny
          );

          await drawMathLabel(
            svg,X(midpoint),Y(midpoint),
            edgeLabel(edges[j]),12,"#26364a",isInternal
          );
        }
      }
    }

    if(showCells) {
      const cx=P.reduce((sum,p)=>sum+p.re,0)/4;
      const cy=P.reduce((sum,p)=>sum+p.im,0)/4;

      await drawMathLabel(
        svg,X(C(cx,cy)),Y(C(cx,cy)),
        cellLabel(cell),15
      );
    }

    if(showPoints) {
      const styles=singularityStyles(cell);
      for(let j=0;j<4;j++) {
        const key=`${P[j].re.toFixed(8)},${P[j].im.toFixed(8)},${styles[j]}`;
        if(seenMarkers.has(key)) continue;
        seenMarkers.add(key);
        drawMarker(svg,X(P[j]),Y(P[j]),styles[j]);
      }
    }
  }
  if(version!==renderVersion) return;
  target.setAttribute("viewBox",`0 0 ${width} ${height}`);
  surfaceDimensions[id]={width,height};
  target.replaceChildren(svg);
  if(id in surfaceZoom) applySurfaceZoom(id);
}

// ============================================================
// FORMULAS WITH MATHJAX
// ============================================================

function matrixTex(a,b,c,d) {
  return `\\begin{pmatrix}${a}&${b}\\\\${c}&${d}\\end{pmatrix}`;
}

function updateFormulas() {
  const {s,theta,u,t,x1,x2,x3,x4}=state;
  const factors=[];

  if(nonzero(s-1)) factors.push(format(s));

  if(nonzero(theta)) {
    const angle=`${format(theta)}\\pi`;
    factors.push(matrixTex(
      `\\cos(${angle})`,`-\\sin(${angle})`,
      `\\sin(${angle})`,`\\cos(${angle})`
    ));
  }

  if(nonzero(u))
    factors.push(matrixTex("1",format(u),"0","1"));

  if(nonzero(t))
    factors.push(matrixTex(
      `e^{${format(t)}}`,"0",
      "0",`e^{${format(-t)}}`
    ));

  if(!factors.length) factors.push("I");

  const matrixLatex=
    `M=A\\cdot M_0,\\qquad A=${factors.join("")}`;

  document.getElementById("matrixFormula").textContent=
    `\\(${matrixLatex}\\)`;

  const terms=[
    [x1,"\\Re(\\omega_1)"],
    [x2,"\\Im(\\omega_1)"],
    [x3,"\\Re(\\omega_2)"],
    [x4,"\\Im(\\omega_2)"]
  ];

  let expression="";

  for(const [value,basis] of terms) {
    if(!nonzero(value)) continue;

    const magnitude=Math.abs(value);
    const coeff=Math.abs(magnitude-1)<1e-9
      ?""
      :format(magnitude);

    const term=coeff+basis;

    if(!expression)
      expression=(value<0?"-":"")+term;
    else
      expression+=(value<0?"-":"+")+term;
  }

  if(!expression) expression="0";

  const betaLatex=
    `\\operatorname{hol}_{M'}=\\operatorname{hol}_M+\\beta,  \\qquad\\|\\beta\\|=${format(betaNorm())},
     \\qquad\\beta=${expression}`;

  document.getElementById("betaFormula").textContent=
    `\\(${betaLatex}\\)`;
}

// ============================================================
// RENDER AND INITIALIZATION
// ============================================================

function drawNormLevel() {
  const visible=document.getElementById("showNormLevel").checked;
  document.getElementById("normPanel").hidden=!visible;
  document.getElementById("panelResizer").hidden=!visible;
  if(!visible) return;
  const {x1,x2,x3,x4}=state;
  const R=betaNorm();
  const D=R*Math.sqrt(a)/(2*d);
  const cx=-(b*x3+c*x4)/a, cy=(c*x3-b*x4)/a;
  const rho=Math.sqrt(Math.max(0,R*R/(4*a)-d*d*(x3*x3+x4*x4)/(a*a)));
  const scale = D > 1e-12 ? 112/D : 112;
  const X=x=>150+scale*x, Y=y=>150-scale*y;
  function plot(id,horizontal,vertical,ox,oy,radius,px,py,color,filled) {
    const svg=document.getElementById(id);
    svg.replaceChildren();
    const put=(tag,attrs)=>{const el=svgEl(tag,attrs);svg.appendChild(el);return el;};
    const line=(x1,y1,x2,y2,stroke,extra={})=>put("line",{x1,y1,x2,y2,stroke,...extra});
    const label=(x,y,text,anchor="start")=>{put("text",{x,y,"font-size":20,"text-anchor":anchor,fill:"#26364a"}).textContent=text;};
    line(18,150,282,150,"#aab3bf"); line(150,282,150,18,"#aab3bf");
    label(282,166,horizontal,"end"); label(158,20,vertical);
    label(144,165,"0","end");
    put("circle",{cx:X(ox),cy:Y(oy),r:scale*radius,fill:filled?color:"none","fill-opacity":0.07,stroke:color,"stroke-width":1.6});
    line(150,150,X(ox),Y(oy),"#aab3bf",{"stroke-dasharray":"4 3"});
    line(X(ox),Y(oy),X(px),Y(py),color,{"stroke-width":1.5});
    put("circle",{cx:X(ox),cy:Y(oy),r:3,fill:color});
    put("circle",{cx:X(px),cy:Y(py),r:5,fill:color,stroke:"white","stroke-width":1.2});
    label(X(px)+8,Y(py)-8,filled?"v":"u");
  }
  plot("normDisk","x₃","x₄",0,0,D,x3,x4,"#3567b7",true);
  plot("normCircle","x₁","x₂",cx,cy,rho,x1,x2,"#087f78",false);
  document.getElementById("normDiskCaption").textContent =
    `v = (${format(x3)}, ${format(x4)})\nRadius = ${format(D)}`;
  document.getElementById("normCircleCaption").textContent =
    `u = (${format(x1)}, ${format(x2)})\nCenter = (${format(cx)}, ${format(cy)})\nRadius = ${format(rho)}`;
  }

let renderVersion=0;

let renderRunning=false;
async function render() {
  ++renderVersion;
  if(renderRunning) return;
  renderRunning=true;
  try {
    let version;
    do {
      version=renderVersion;
      await renderFrame(version);
    } while(version!==renderVersion);
  } catch(error) {
    AppletShell.showError(error);
  } finally {
    renderRunning=false;
  }
}

async function renderFrame(version) {
  drawNormLevel();


  MathJax.typesetClear([
    document.getElementById("matrixFormula"),
    document.getElementById("betaFormula")
  ]);
  updateFormulas();

  await MathJax.typesetPromise([
    document.getElementById("matrixFormula"),
    document.getElementById("betaFormula")
  ]);

  if(version!==renderVersion) return;

  await drawSurface("surface0",0,version);
  if(version!==renderVersion) return;

  await drawSurface("surface1",1,version);
  if(version!==renderVersion) return;

  await drawSurface("surface2",2,version);
}

function initializePanelResizer() {
  const resizer = document.getElementById("panelResizer");
  const panel = document.getElementById("normPanel");
  const column = document.querySelector(".left-column");

  let startY;
  let startHeight;

  resizer.addEventListener("pointerdown", e => {
    startY = e.clientY;
    startHeight = panel.getBoundingClientRect().height;

    resizer.setPointerCapture(e.pointerId);
    e.preventDefault();
  });

  resizer.addEventListener("pointermove", e => {
    if (!resizer.hasPointerCapture(e.pointerId)) return;

    const available =
      column.clientHeight - resizer.offsetHeight;

    if (available <= 0) return;

    const minHeight = Math.min(60, available / 2);

    const height = Math.max(
      minHeight,
      Math.min(
        available - minHeight,
        startHeight + startY - e.clientY
      )
    );

    panel.style.height = `${100 * height / column.clientHeight}%`;
  });

  resizer.addEventListener("dblclick", () => {
    panel.style.height = "55%";
  });
}

async function initialize() {
  initializeSurfaceZoom();
  AppletShell.bindSidebar(render);
  initializePanelResizer();
  makeControls();
  document.getElementById("showNormLevel").onchange=e=>{
    if(!e.target.checked) { unlockNorm(); syncAngularControls(); }
    drawNormLevel();
  };
  makeAngularControls();
  angular=toAngular(state);
  syncSliders();
  document.getElementById("lockNorm").onchange=syncAngularControls;

  await MathJax.typesetPromise([
    document.getElementById("matrixControls"),
    document.getElementById("betaControls"),
    document.getElementById("angularControls"),
    document.getElementById("presets")
  ]);

  document.getElementById("reset").onclick=()=>{
    unlockNorm();
    state={...defaults};
    angular=toAngular(state);
    syncSliders();
    render();
  };

  document.getElementById("zeroBeta").onclick=()=>{
    unlockNorm();
    for(const name of ["x1","x2","x3","x4"])
      state[name]=0;
    angular=toAngular(state);

    syncSliders();
    render();
  };

  for (const name of [
  "showEdges",
  "showInternalEdges",
  "showInternalLabels",
  "showCells",
  "showArrows",
  "showPoints"
  ]) {
    document.getElementById(name).onchange=render;
  }

  await render();
}

window.addEventListener("load",()=>AppletShell.ready(initialize));
})();
