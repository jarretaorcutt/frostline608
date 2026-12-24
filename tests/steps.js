/* The course page says how many steps each 3D lesson has. This loads every lesson for real, without a browser, and checks that the page told the truth.
   Run make_site.py first, then: node tests/steps.js */
const assert=require('assert'),{lesson,lessons}=require('./load.js'),tiles=lessons();
assert(tiles.length>=22,'the course page lists too few lessons');
let live=0;
for(const {slug,mark,steps,live:has} of tiles){
 assert.strictEqual(slug,mark);
 if(!has){assert.strictEqual(steps,0,slug+' has no 3D part, but the course page counts steps');continue}
 const {L}=lesson(slug);assert(L,slug+' did not register its lesson');
 assert.strictEqual(L.slug,slug);assert.strictEqual(L.stops.length,steps,`${slug} has ${L.stops.length} steps, but the course page says ${steps}`);live++}
console.log(`Steps match on ${live} lessons in 3D and ${tiles.length-live} without.`);
