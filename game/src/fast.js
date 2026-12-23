// The built-in Math.hypot leaves a scrap of memory behind at every call, and the game asks for thousands of distances a frame.
// Collecting those scraps made some frames late. Up to three numbers go through a plain square root; the rest as before.
const slow = Math.hypot;
Math.hypot = function (a, b, c) { const n = arguments.length; return n === 2 ? Math.sqrt(a * a + b * b) : n === 3 ? Math.sqrt(a * a + b * b + c * c) : slow.apply(null, arguments); };
