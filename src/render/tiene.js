import { ShaderChunk } from 'three';

/** Mäkké tiene najvyššej kvality. Karta vie iba povedať, či je bod v tieni, nie ako ďaleko je to, čo ho vrhá. Preto sa pýta znova o kúsok bližšie k svetlu: ak je tam tieň stále, predmet je vysoko a okraj sa rozptýli; tieň pri nohách ostane ostrý.
    Zapína sa veľkým polomerom tieňa, takže nižšie úrovne počítajú ako doteraz a shadery sa pri zmene kvality neprekladajú. */
export const DEPTH = 169;
export const SOFT = { on: 11, off: 4 };
const FROM = 'shadow = (\n', chunk = ShaderChunk.shadowmap_pars_fragment, at = chunk.indexOf(FROM), end = chunk.indexOf(') * 0.2;', at) + 8;
if (at < 0 || end < at) throw new Error('Tiene: táto verzia three.js má iný shader');
ShaderChunk.shadowmap_pars_fragment = `${chunk.slice(0, at)}if ( shadowRadius > 8.0 ) {
	float far = 0.0;
	for ( int i = 0; i < 6; i ++ ) { vec2 q = shadowCoord.xy + vogelDiskSample( i, 6, phi ) * radius * 1.3; far += 2.0 - texture( shadowMap, vec3( q, shadowCoord.z - ${(0.9 / DEPTH).toFixed(6)} ) ) - texture( shadowMap, vec3( q, shadowCoord.z - ${(5 / DEPTH).toFixed(6)} ) ); }
	far /= 12.0; vec2 wide = radius * mix( 0.16, 1.0, far ); float z = shadowCoord.z - far * ${(0.12 / DEPTH).toFixed(6)}; shadow = 0.0;
	for ( int i = 0; i < 18; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 18, phi ) * wide, z ) );
	shadow /= 18.0;
} else ${chunk.slice(at, end)}${chunk.slice(end)}`;
