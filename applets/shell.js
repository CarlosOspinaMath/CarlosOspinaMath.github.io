/* Common navigation, sidebar and initialization. */
(() => {
  "use strict";
  function bindSidebar(onChange=()=>{}) {
    const button=document.getElementById("toggleSidebar");
    const layout=document.querySelector(".layout");
    if(!button||!layout) return;
    button.addEventListener("click",()=>{
      const collapsed=layout.classList.toggle("sidebar-collapsed");
      button.setAttribute("aria-expanded",String(!collapsed));
      button.title=collapsed?"Show controls":"Hide controls";
      requestAnimationFrame(onChange);
    });
  }
  function showError(error) {
    console.error(error);
    const box=document.getElementById("error");
    if(box){box.hidden=false;box.style.display="block";box.textContent=error.message||String(error);}
  }
  async function ready(initialize) {
    try {
      if(!window.MathJax?.startup?.promise)
        throw new Error("MathJax could not load. Check your internet connection and reload.");
      await window.MathJax.startup.promise;
      await initialize();
    } catch(error){showError(error);}
  }
  // The website's footer.js remains authoritative. Generate the same
  // footer only when testing these files outside the website.
  window.addEventListener("DOMContentLoaded",()=>{
    const placeholder=document.querySelector(".footer-placeholder");
    if(placeholder&&!placeholder.querySelector("footer")){
      const footer=document.createElement("footer");
      footer.textContent=`© ${new Date().getFullYear()} Carlos Ospina · ospina.math@icloud.com`;
      placeholder.appendChild(footer);
    }
  });
  window.AppletShell=Object.freeze({bindSidebar,ready,showError});
})();
