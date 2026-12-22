(() => {
"use strict";
/* =========================================================
   10. COMPLEX ARITHMETIC

   A complex number is represented by an object

       { re: real part, im: imaginary part }

   All geometric computations are performed in C.
   ========================================================= */

const {C,add,sub,mul,div,abs,cpow,expi,cocycleBasisValues}=AppletComplex;
const zero=C(0);
const one=C(1);

/* =========================================================
   11. NUMERICAL FORMATTING
   ========================================================= */

function format(x, digits = 4) {

  if (Math.abs(x) < 1e-10) {

    x = 0;

  }

  return Number(x.toFixed(digits)).toString();

}

function formatComplex(z) {

  const re = Number(format(z.re));
  const im = Number(format(z.im));

  if (im === 0) {

    return format(re);

  }

  const imaginaryPart =
    Math.abs(Math.abs(im) - 1) < 1e-10
      ? "i"
      : `${format(Math.abs(im))}i`;

  if (re === 0) {

    return im < 0
      ? `−${imaginaryPart}`
      : imaginaryPart;

  }

  return im < 0
    ? `${format(re)} − ${imaginaryPart}`
    : `${format(re)} + ${imaginaryPart}`;

}


/* =========================================================
   12. APPLET STATE

   lambda = exp(m*pi*i/4)

   z1 = a + bi
   z2 = c + di
   ========================================================= */

const defaults = {

  m: 4,

  a: -1,
  b: 0,

  c: 0,
  d: -1,

  zoom: 1

};

const state = {...defaults};


/* =========================================================
   13. EIGENVALUE AND COMPLEX COEFFICIENTS
   ========================================================= */

function getLambda() {

  return expi(state.m*Math.PI/4);

}

function getZ1() {

  return C(state.a, state.b);

}

function getZ2() {

  return C(state.c, state.d);

}

const lambdaLabels = [

  "1",

  "e^{i\\pi/4}",

  "i",

  "e^{3i\\pi/4}",

  "-1",

  "-e^{i\\pi/4}",

  "-i",

  "-e^{3i\\pi/4}"

];


/* =========================================================
   14. CONSTRUCTION OF A COCYCLE IN H^1_lambda

   Given

       omega(e^1_1) = u
       omega(e^2_1) = v,

   the two cocycle equations determine the remaining values.

   The returned array contains

       [z1, z2, z3, z4].
   ========================================================= */

/* =========================================================
   15. VALUES OF THE BASIS COCYCLES

   omega1(e^1_1) = 1
   omega1(e^2_1) = 0

   omega2(e^1_1) = 0
   omega2(e^2_1) = 1
   ========================================================= */

function getBasis(lambda) {

  const omega1 = cocycleBasisValues(
    lambda, one, zero
  );

  const omega2 = cocycleBasisValues(
    lambda, zero, one
  );

  return {omega1, omega2};

}


/* =========================================================
   16. COMPLEX LINEAR COMBINATION

   omega = z1*omega1 + z2*omega2

   Multiplication of the coefficients is complex
   multiplication, not componentwise multiplication.
   ========================================================= */

function getCocycle(lambda) {

  const {omega1, omega2} = getBasis(lambda);

  const z1 = getZ1();

  const z2 = getZ2();

  return omega1.map((value, j) =>

    add(

      mul(z1, value),

      mul(z2, omega2[j])

    )

  );

}


/* =========================================================
   17. EVALUATION ON AN ARBITRARY EDGE

   The edge e^k_{r^ell} is represented by

       {k: k, ell: ell}.

   The eigenvalue relation is

       omega(e^k_{r^ell})
           = lambda^ell * omega(e^k_1).
   ========================================================= */

function edge(k, ell = 0) {

  return {k, ell};

}

function edgeValue(omega, lambda, e) {

  return mul(

    cpow(lambda, e.ell),

    omega[e.k - 1]

  );

}


/* =========================================================
   18. COMBINATORIAL DESCRIPTION OF THE TWO FACES

   B^1_1:
       e^2_1
       e^3_1
       e^4_1
       e^1_1

   B^2_1:
       e^2_r
       e^3_{r^2}
       e^4_{r^7}
       e^1_1

   Both paths start at zero.

   Both paths have their final nonzero vertex at -z1.
   Consequently, the closing edge is shared.
   ========================================================= */

const faces = [

  {

    name: "B_1^1",

    color: "#7298bf",

    edges: [

      edge(2, 0),

      edge(3, 0),

      edge(4, 0),

      edge(1, 0)

    ],

    markers: ["triangle", "circle", "square", "star"],
  },

  {

    name: "B_1^2",

    color: "#c59b68",

    edges: [

      edge(2, 1),

      edge(3, 2),

      edge(4, 7),

      edge(1, 0)

    ],

    markers: ["triangle", "circle", "square", "star"],
  }

];


/* =========================================================
   19. GEOMETRIC CONSTRUCTION OF A FACE

   Starting at zero, successively concatenate the
   complex values of the cocycle on the four edges.

   The fifth point should coincide with the origin.
   ========================================================= */

function faceGeometry(face, omega, lambda) {

  const points = [C(0)];

  const vectors = [];

  for (const e of face.edges) {

    const vector = edgeValue(omega, lambda, e);

    vectors.push(vector);

    points.push(

      add(points[points.length - 1], vector)

    );

  }

  return {

    face,

    points,

    vectors,

    closureError: abs(points[4])

  };

}


/* =========================================================
   20. SIGNED AREA

   For a closed quadrilateral with successive edge vectors
   a,b,c,d, the shoelace area is

       1/2 Im(conj(a)*b + conj(c)*d).

   Either diagonal gives the same algebraic area, including
   for self-intersecting or degenerate polygons.
   ========================================================= */

function pairing(u, v) {
  return u.re*v.im - u.im*v.re;
}

function signedArea(vectors, faceIndex) {
  const [a, b, c, d] = vectors;

  // B^1_1: pair the first and second, third and fourth edges.
  if (faceIndex === 0) {
    return 0.5*(pairing(a, b) + pairing(c, d));
  }

  // B^2_1: use the other diagonal, with traversal orientation.
  // Negating these terms gives the all-plus combined formula.
  return -0.5*(pairing(a, d) + pairing(c, b));
}


/* =========================================================
   21. SVG UTILITIES
   ========================================================= */

const {svgEl,mathSVG,drawMathLabel,drawMarker,drawArrow}=AppletGraphics;

/* =========================================================
   22. MATHEMATICAL EDGE LABELS
   ========================================================= */

function edgeLabel(e) {

  let groupElement;

  if (e.ell === 0) {

    groupElement = "1";

  } else if (e.ell === 1) {

    groupElement = "r";

  } else {

    groupElement = `r^{${e.ell}}`;

  }

  return `e_{${groupElement}}^{${e.k}}`;

}


/* =========================================================
   26. DRAWING THE COORDINATE AXES
   ========================================================= */

function drawAxes(svg, X, Y, width, height, scale) {

  const originX = X(zero);

  const originY = Y(zero);


  // Horizontal axis.

  svg.appendChild(svgEl("line", {

    x1: 0,

    y1: originY,

    x2: width,

    y2: originY,

    stroke: "#c3cad3",

    "stroke-width": 1

  }));


  // Vertical axis.

  svg.appendChild(svgEl("line", {

    x1: originX,

    y1: 0,

    x2: originX,

    y2: height,

    stroke: "#c3cad3",

    "stroke-width": 1

  }));


  // Horizontal integer tick marks.

  const minReal = Math.ceil(-originX/scale);

  const maxReal = Math.floor((width-originX)/scale);

  for (let j = minReal; j <= maxReal; j++) {

    if (j === 0) continue;

    const x = X(C(j));

    svg.appendChild(svgEl("line", {

      x1: x,

      y1: originY - 4,

      x2: x,

      y2: originY + 4,

      stroke: "#aeb8c5"

    }));

  }


  // Vertical integer tick marks.

  const minImag = Math.ceil((originY-height)/scale);

  const maxImag = Math.floor(originY/scale);

  for (let j = minImag; j <= maxImag; j++) {

    if (j === 0) continue;

    const y = Y(C(0, j));

    svg.appendChild(svgEl("line", {

      x1: originX - 4,

      y1: y,

      x2: originX + 4,

      y2: y,

      stroke: "#aeb8c5"

    }));

  }

}


/* =========================================================
   27. RENDERING VERSION

   MathJax rendering is asynchronous.

   This counter prevents an old rendering from replacing
   a newer rendering when sliders are moved rapidly.
   ========================================================= */

let renderVersion = 0;


/* =========================================================
   28. MAIN GRAPHICAL REPRESENTATION
   ========================================================= */

async function drawSurface(lambda, omega, version) {

  const svg = document.getElementById("surface");


  // Compute the two polygons in the complex plane.

  const geometry = faces.map(face =>

    faceGeometry(face, omega, lambda)

  );


  // Collect the vertices.

  const allPoints = geometry.flatMap(

    item => item.points

  );


  /* -------------------------------------------------------
     28a. COORDINATE SYSTEM

     Both polygons use the same scale.

     The vertical dimension adapts to the geometry.

     The horizontal origin is fixed relative to the
     available viewport, with extra horizontal space
     added when necessary.

     Changing the geometry never changes the scale.
     ------------------------------------------------------- */

  const scale = 100*state.zoom;

  const margin = 55;

  const minX = Math.min(...allPoints.map(p => p.re));

  const maxX = Math.max(...allPoints.map(p => p.re));

  const minY = Math.min(...allPoints.map(p => p.im));

  const maxY = Math.max(...allPoints.map(p => p.im));

  const containerWidth = svg.parentElement.clientWidth;

  const horizontalExtent = Math.max(

    Math.abs(minX),

    Math.abs(maxX)

  );

  const width = Math.max(

    containerWidth,

    2*horizontalExtent*scale + 2*margin

  );

  const height = Math.max(

    svg.parentElement.clientHeight,

    (maxY-minY)*scale + 2*margin

  );

  const originX = width/2;

  const originY = height/2 + (maxY+minY)*scale/2;


  // Natural identification of C with R^2.
  // SVG vertical coordinates increase downwards.

  const X = p => originX + scale*p.re;

  const Y = p => originY - scale*p.im;


  /* -------------------------------------------------------
     28b. DETACHED SVG GROUP

     Draw everything into a detached group first.

     This prevents flickering and partially rendered
     polygons while MathJax is generating labels.
     ------------------------------------------------------- */

  const drawing = svgEl("g");

  const fillLayer = svgEl("g");

  const axisLayer = svgEl("g");

  const edgeLayer = svgEl("g");

  const labelLayer = svgEl("g");

  const vertexLayer = svgEl("g");

  drawing.append(

    fillLayer,

    axisLayer,

    edgeLayer,

    labelLayer,

    vertexLayer

  );


  /* -------------------------------------------------------
     28c. DISPLAY OPTIONS
     ------------------------------------------------------- */

  const checked = id =>

    document.getElementById(id).checked;

  const showEdges = checked("showEdges");

  const showFaces = checked("showFaces");

  const showArrows = checked("showArrows");

  const showVertices = checked("showVertices");

  const showAxes = checked("showAxes");

  const showFill = checked("showFill");


  /* -------------------------------------------------------
     28d. DRAW POLYGON INTERIORS
     ------------------------------------------------------- */

  if (showFill) {

    for (const {face, points} of geometry) {

      fillLayer.appendChild(svgEl("polygon", {

        points: points.slice(0, 4).map(p =>

          `${X(p)},${Y(p)}`

        ).join(" "),

        fill: face.color,

        "fill-opacity": 0.22,

        "fill-rule": "evenodd",

        stroke: "none"

      }));

    }

  }


  /* -------------------------------------------------------
     28e. DRAW COORDINATE AXES
     ------------------------------------------------------- */

  if (showAxes) {

    drawAxes(

      axisLayer,

      X,

      Y,

      width,

      height,

      scale

    );

  }


  /* -------------------------------------------------------
     28f. DRAW EDGES AND ORIENTATION ARROWS

     The shared edge e^1_1 is drawn only once.

     It is represented by the fourth edge of each face.
     ------------------------------------------------------- */

  for (let f = 0; f < geometry.length; f++) {

    const {face, points} = geometry[f];

    for (let j = 0; j < 4; j++) {

      const isShared = j === 3;


      // Avoid drawing the common edge twice.

      if (isShared && f === 1) continue;

      const p = points[j];

      const q = points[j + 1];

      const x1 = X(p);

      const y1 = Y(p);

      const x2 = X(q);

      const y2 = Y(q);

      const length = Math.hypot(x2-x1, y2-y1);


      // Skip edges of zero length.

      if (length < 1e-8) continue;


      // Draw the edge.

      edgeLayer.appendChild(svgEl("line", {

        x1,

        y1,

        x2,

        y2,

        stroke: "#26364a",

        "stroke-width": isShared ? 1.8 : 1.4

      }));


      // Draw its orientation arrow.

      if (showArrows) {

        drawArrow(

          edgeLayer,

          x1,

          y1,

          x2,

          y2,

          isShared ? 0.75 : 0.5,
          {length:8,width:3.5,minLength:12}

        );

      }

    }

  }


  /* -------------------------------------------------------
     28g. DRAW EDGE LABELS

     Non-shared edge labels are placed outside the
     corresponding polygon.

     The common edge label is placed directly on the edge,
     with a slightly transparent white background.
     ------------------------------------------------------- */

  if (showEdges) {

    for (let f = 0; f < geometry.length; f++) {

      const {face, points, vectors} = geometry[f];

      const orientation =

        signedArea(vectors, f) >= 0 ? 1 : -1;

      for (let j = 0; j < 4; j++) {

        const isShared = j === 3;

        if (isShared && f === 1) continue;

        const p = points[j];

        const q = points[j + 1];

        const dx = q.re - p.re;

        const dy = q.im - p.im;

        const length = Math.hypot(dx, dy);

        if (length < 1e-8) continue;


        // Midpoint in complex coordinates.

        const midpoint = C(

          (p.re+q.re)/2,

          (p.im+q.im)/2

        );


        // Outward normal in complex coordinates.

        const nx = orientation*dy/length;

        const ny = -orientation*dx/length;


        // Label offset in pixels.

        const offset = isShared ? 0 : 19;

        await drawMathLabel(

          labelLayer,

          X(midpoint) + offset*nx,

          Y(midpoint) - offset*ny,

          edgeLabel(face.edges[j]),

          15,

          "#26364a",

          isShared

        );

        if (version !== renderVersion) return;

      }

    }

  }


  /* -------------------------------------------------------
     28h. DRAW FACE LABELS

     The arithmetic mean of the four vertices is used
     as the position of the face label.
     ------------------------------------------------------- */

  if (showFaces) {

    for (const {face, points} of geometry) {

      const vertices = points.slice(0, 4);

      const center = C(

        vertices.reduce((sum,p) => sum+p.re, 0)/4,

        vertices.reduce((sum,p) => sum+p.im, 0)/4

      );

      await drawMathLabel(

        labelLayer,

        X(center),

        Y(center),

        face.name,

        19

      );

      if (version !== renderVersion) return;

    }

  }


  /* -------------------------------------------------------
   28i. DRAW VERTEX DECORATIONS

   Shared vertices with identical decorations are drawn
   only once.

   Distinct combinatorial vertices may coincide
   geometrically for particular cocycles.
   ------------------------------------------------------- */

  if (showVertices) {

   const seen = new Set();

   for (const {face, points} of geometry) {

      for (let j = 0; j < 4; j++) {

        const p = points[j];

        const style = face.markers[j];

        const key =
         `${p.re.toFixed(8)},` +
          `${p.im.toFixed(8)},${style}`;

        if (seen.has(key)) continue;

        seen.add(key);

        drawMarker(
          vertexLayer,
          X(p),
          Y(p),
          style
        );

      }

    }

  }


  /* -------------------------------------------------------
     28j. COMMIT THE COMPLETED DRAWING

     Only the most recent rendering is displayed.
     ------------------------------------------------------- */

  if (version !== renderVersion) return;

  svg.setAttribute(

    "viewBox",

    `0 0 ${width} ${height}`

  );

  svg.style.width = `${width}px`;

  svg.style.height = `${height}px`;

  svg.replaceChildren(drawing);

}


/* =========================================================
   29. UPDATE THE TABLE OF COCYCLE VALUES

   Include all distinct edges occurring in B^1_1 and B^2_1.
   ========================================================= */

async function updateTable(lambda, omega, version) {

  const {omega1, omega2} = getBasis(lambda);

  const table = document.getElementById("cocycleTable");

  const fragment = document.createDocumentFragment();

  const tableEdges = [

    edge(1, 0),

    edge(2, 0),

    edge(3, 0),

    edge(4, 0),

    edge(2, 1),

    edge(3, 2),

    edge(4, 7)

  ];

  for (const e of tableEdges) {

    const row = document.createElement("tr");

    const labelCell = document.createElement("td");

    const math = await mathSVG(edgeLabel(e));

    math.style.height = "19px";

    math.style.width = "auto";

    labelCell.appendChild(math);

    row.appendChild(labelCell);


    // Values of omega1, omega2 and omega.

    const w1 = edgeValue(omega1, lambda, e);

    const w2 = edgeValue(omega2, lambda, e);

    const w = edgeValue(omega, lambda, e);

    const values = [

      formatComplex(w1),

      formatComplex(w2),

      formatComplex(w),

      format(abs(w))

    ];

    for (const value of values) {

      const td = document.createElement("td");

      const valueMath = await MathJax.tex2svgPromise(
        value.replaceAll("−", "-"), {display: false}
      );
      if (version !== renderVersion) return;
      td.appendChild(valueMath);

      row.appendChild(td);

    }

    fragment.appendChild(row);

  }

  if (version !== renderVersion) return;

  table.replaceChildren(fragment);

}


/* =========================================================
   30. UPDATE THE GEOMETRIC QUANTITIES
   ========================================================= */

function updateStatistics(lambda, omega) {

  const geometry = faces.map(face =>
    faceGeometry(face, omega, lambda)
  );

  // Use the same signed-area function as the drawing routine.
  const area1 = signedArea(geometry[0].vectors, 0);
  const area2 = -signedArea(geometry[1].vectors, 1);

  // Add the two areas in the surface orientation.
  // This is exactly the displayed four-term all-plus formula.
  const areaSum = area1 + area2;
  const totalArea = 8*areaSum;

  document.getElementById("area1").textContent =
  format(area1);

document.getElementById("area2").textContent =
  format(area2);

document.getElementById("areaSum").textContent =
  format(areaSum);

document.getElementById("totalArea").textContent =
  format(totalArea);
}


/* =========================================================
   31. UPDATE THE COCYCLE DESCRIPTION
   ========================================================= */

async function updateDescription(version) {

  const description =

    document.getElementById("cocycleDescription");

  const latex =

    `\\lambda=${lambdaLabels[state.m]},\\qquad` +

    `\\omega=(${formatComplex(getZ1()).replaceAll("−","-")})` +

    `\\omega_1+` +

    `(${formatComplex(getZ2()).replaceAll("−","-")})` +

    `\\omega_2`;

  const wrapper = await MathJax.tex2svgPromise(latex, {display: false});
  const math = wrapper.querySelector("svg");

  math.style.maxWidth = "100%";

  math.style.height = "auto";

  if (version !== renderVersion) return;

  description.replaceChildren(math);

}


/* =========================================================
   32. MAIN RENDER FUNCTION

   All quantities are recomputed from the current state.
   ========================================================= */

async function render() {

  const version = ++renderVersion;

  const lambda = getLambda();

  const omega = getCocycle(lambda);

  updateStatistics(lambda, omega);

  await Promise.all([

    drawSurface(lambda, omega, version),

    updateTable(lambda, omega, version),

    updateDescription(version)

  ]);

}


/* =========================================================
   33. SCHEDULE RENDERING

   Multiple input events occurring in the same animation
   frame are combined into a single rendering.
   ========================================================= */

let pendingFrame = null;

function scheduleRender() {

  // Invalidate any rendering currently in progress.

  renderVersion++;

  if (pendingFrame !== null) {

    cancelAnimationFrame(pendingFrame);

  }

  pendingFrame = requestAnimationFrame(() => {

    pendingFrame = null;

    render().catch(AppletShell.showError);

  });

}


/* =========================================================
   34. CREATE THE PARAMETER CONTROLS

   Each real parameter has a slider and a numerical input.

   Both controls modify the same state variable.
   ========================================================= */

const parameters = [

  ["a", "\\(\\Re(z_1)\\)", "z1Controls"],

  ["b", "\\(\\Im(z_1)\\)", "z1Controls"],

  ["c", "\\(\\Re(z_2)\\)", "z2Controls"],

  ["d", "\\(\\Im(z_2)\\)", "z2Controls"]

];

function initializeParameters() {

  for (const [name, label, containerId] of parameters) {

    const container =

      document.getElementById(containerId);

    const row = document.createElement("div");

    row.className = "parameter";

    row.innerHTML = `

      <div class="parameter-header">

        <label for="slider-${name}">

          ${label}

        </label>

        <input

          type="number"

          id="number-${name}"

          step="any"

          aria-label="${label}">

      </div>

      <input

        type="range"

        id="slider-${name}"

        min="-3"

        max="3"

        step="0.01">

    `;

    container.appendChild(row);

    const slider =

      document.getElementById(`slider-${name}`);

    const number =

      document.getElementById(`number-${name}`);


    // Slider input.

    slider.addEventListener("input", () => {

      state[name] = Number(slider.value);

      number.value = state[name];

      scheduleRender();

    });


    // Numerical input.

    number.addEventListener("input", () => {

      if (number.value === "") return;

      const value = Number(number.value);

      if (!Number.isFinite(value)) return;

      state[name] = value;


      // Expand the slider range if necessary.

      slider.min = Math.min(-3, value);

      slider.max = Math.max(3, value);

      slider.value = value;

      scheduleRender();

    });

  }

}


/* =========================================================
   35. SYNCHRONIZE THE CONTROLS WITH THE STATE

   Used when selecting a preset or resetting the applet.
   ========================================================= */

function syncControls() {

  document.getElementById("lambda").value = state.m;

  for (const [name] of parameters) {

    const slider =

      document.getElementById(`slider-${name}`);

    const number =

      document.getElementById(`number-${name}`);

    slider.min = Math.min(-3, state[name]);

    slider.max = Math.max(3, state[name]);

    slider.value = state[name];

    number.value = state[name];

  }

  syncZoomControls();

}


/* =========================================================
   36. SET A PRESET COCYCLE
   ========================================================= */

function setCoefficients(a, b, c, d) {

  Object.assign(state, {a, b, c, d});

  syncControls();

  scheduleRender();

}


/* =========================================================
   37. INITIALIZE EVENT LISTENERS
   ========================================================= */

function initializeGraphicsViewport() {
  const viewport=document.getElementById("graphicsViewport");
  AppletViewport.bind({
    viewport,svg:document.getElementById("surface"),
    handle:document.getElementById("graphicsResizer"),
    toolbar:document.getElementById("graphicsToolbar"),
    getZoom:()=>state.zoom,
    setZoom:(value,x,y,reset)=>{
      state.zoom=value;
      if(reset){viewport.scrollLeft=0;viewport.scrollTop=0;}
      syncZoomControls();
      scheduleRender();
    },
    onResize:scheduleRender
  });
  AppletShell.bindSidebar(scheduleRender);
}

function syncZoomControls() {
  document.getElementById("zoom").value = state.zoom;
  const text = `${Math.round(100*state.zoom)}%`;
  document.getElementById("zoomValue").textContent = text;
  document.getElementById("graphicsZoom").textContent = text;
}

function initializeEvents() {
  initializeGraphicsViewport();


  // Eigenvalue selector.

  document.getElementById("lambda")

    .addEventListener("change", event => {

      state.m = Number(event.target.value);

      scheduleRender();

    });


  // Zoom slider.

  document.getElementById("zoom")

    .addEventListener("input", event => {

      state.zoom = Number(event.target.value);

      syncZoomControls();

      scheduleRender();

    });


  // Preset: omega1.

  document.getElementById("preset1")

    .addEventListener("click", () => {

      setCoefficients(1, 0, 0, 0);

    });


  // Preset: omega2.

  document.getElementById("preset2")

    .addEventListener("click", () => {

      setCoefficients(0, 0, 1, 0);

    });


  // Preset: -omega1 - i*omega2.

  document.getElementById("preset3")

    .addEventListener("click", () => {

      setCoefficients(-1, 0, 0, -1);

    });


  // Zero cocycle.

  document.getElementById("presetZero")

    .addEventListener("click", () => {

      setCoefficients(0, 0, 0, 0);

    });


  // Reset all numerical parameters.

  document.getElementById("reset")

    .addEventListener("click", () => {

      Object.assign(state, defaults);

      syncControls();

      scheduleRender();

    });


  // Display options.

  const displayOptions = [

    "showEdges",

    "showFaces",

    "showArrows",

    "showVertices",

    "showAxes",

    "showFill"

  ];

  for (const id of displayOptions) {

    document.getElementById(id)

      .addEventListener("change", scheduleRender);

  }


  // Recompute the graphical canvas on window resize.

  window.addEventListener("resize", scheduleRender);

}


/* =========================================================
   38. INITIALIZE THE APPLET

   Wait until MathJax is ready before drawing the polygons
   and mathematical labels.
   ========================================================= */

window.addEventListener("load", () => AppletShell.ready(async () => {

  initializeParameters();

  await MathJax.typesetPromise([
    document.getElementById("z1Controls"),
    document.getElementById("z2Controls")
  ]);

  initializeEvents();

  syncControls();

  await render();

}));
})();
