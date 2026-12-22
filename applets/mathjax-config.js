/* Load before MathJax's tex-svg.js script. */
window.MathJax = {
  tex: {
    inlineMath: [['\\(', '\\)']],
    displayMath: [['\\[', '\\]']]
  },
  svg: {fontCache: 'none'},
  startup: {typeset: true}
};
