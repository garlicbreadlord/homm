// For pages opened by the tests. A browser without a window answers a captured mouse by moving it, which it then reports as a move, and
// so on: 30 to 40 thousand events a second. While the page is busy they pile up unread, 40 MB a second, until the page is killed.
// So here the page only believes that it has the mouse. Pass to page.addInitScript.
export function noLock(){let el=null;const say=()=>setTimeout(()=>document.dispatchEvent(new Event('pointerlockchange')),0);
  Object.defineProperty(Document.prototype,'pointerLockElement',{configurable:true,get(){return el;}});
  Element.prototype.requestPointerLock=function(){el=this;say();return Promise.resolve();};Document.prototype.exitPointerLock=function(){if(el){el=null;say();}};}
