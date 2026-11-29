// Enables Node smoke tests to use the exact Three.js ESM shipped with the web atlas.
export async function resolve(specifier,context,nextResolve){
 if(specifier==='three')return {url:new URL('../../app/dist/vendor/three.module.js',import.meta.url).href,shortCircuit:true};
 return nextResolve(specifier,context);
}
