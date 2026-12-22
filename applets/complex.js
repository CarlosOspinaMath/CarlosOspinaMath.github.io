/* Shared complex arithmetic and nontrivial eigenspace cocycle basis.
   Complex numbers are {re, im}; all functions return fresh values. */
(() => {
  "use strict";
  const C = (re, im = 0) => ({re, im});
  const add = (z,w) => C(z.re+w.re,z.im+w.im);
  const sub = (z,w) => C(z.re-w.re,z.im-w.im);
  const mul = (z,w) => C(z.re*w.re-z.im*w.im,z.re*w.im+z.im*w.re);
  const div = (z,w) => {
    const d=w.re*w.re+w.im*w.im;
    return C((z.re*w.re+z.im*w.im)/d,(z.im*w.re-z.re*w.im)/d);
  };
  const abs = z => Math.hypot(z.re,z.im);
  const expi = theta => C(Math.cos(theta),Math.sin(theta));
  function cpow(z,n) {
    let result=C(1);
    for(let i=0;i<n;i++) result=mul(result,z);
    return result;
  }
  // Values on e^1_1,...,e^4_1. Valid for the nontrivial eighth roots.
  function cocycleBasisValues(lambda,u,v) {
    const one=C(1), L2=cpow(lambda,2), L3=cpow(lambda,3);
    const denominator=sub(one,L3);
    const e3=div(add(mul(sub(lambda,one),u),mul(sub(L2,one),v)),denominator);
    const e4=div(add(mul(sub(L3,lambda),u),mul(sub(L3,L2),v)),denominator);
    return [u,v,e3,e4];
  }
  window.AppletComplex=Object.freeze({C,add,sub,mul,div,abs,cpow,expi,cocycleBasisValues});
})();
