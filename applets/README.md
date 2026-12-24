
## Structure

    translation_surface.html         Page markup and controls
    cocycle_visualizer.html          Page markup and controls
    applets/
        index.html                   Collection page
        applets.css                  Common visual style and layout
        complex.js                   Complex arithmetic and cocycle basis
        graphics.js                  SVG, arrows, labels and vertex symbols
        viewport.js                  Pan, zoom, resize
        mathjax-config.js            MathJax configuration
        shell.js                     Sidebar, startup, footer, error handling
        translation_surface.css      Norm panel-specific styling
        translation_surface.js       Surface geometry and controls
        cocycle_visualizer.css       Numerical panels and tables
        cocycle_visualizer.js        Cocycle polygons, areas and controls

## Editing

- To restyle both applets, edit the variables at the top of applets/applets.css.
  Individual CSS files contain only specific layouts.
- To change singularity symbols or the label background, edit graphics.js.
  The assignments of symbols to vertices remain in each applet's geometry.
- To change zoom ranges, pan behavior or viewport resizers, edit viewport.js.
  Wheel zoom requires Ctrl (or Command); ordinary scrolling remains available.
  Drag a figure with the mouse to pan it; drag the lower handle vertically to
  resize. Double-click the handle to reset the height to 300px.
- To change the nontrivial eigenspace cocycle basis formula, edit complex.js.
  The remaining mathematical computations stay in the applet-specific scripts.

Both applets retain their original presets, coefficient inputs, edge labels,
arrows, singularity assignments and mathematical computations. The translation
surface uses the same reference scale for its two deformed plots, based on the
undeformed surface at 100% zoom. Its GL(2,R) action label now explicitly permits
the positive scalar factor (positive determinant). The cocycle visualizer uses
its existing fixed coordinate scale, with separate independent zoom.

The applets use their own shared CSS rather than inheriting website-wide CSS,
so unrelated changes to the website styling cannot change their controls.

