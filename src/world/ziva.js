import * as THREE from 'three';

/** Spoločné hodnoty pre povrchy sveta: ako je mokro a kde práve kráčajú postavy. Číta ich terén, stavby, tráva aj voda. */
export const N_NOH = 5;
export const MOKRO = { value: 0 }, DAZD = { value: 0 }, NOHY = { value: Array.from({ length: N_NOH }, () => new THREE.Vector4(0, -999, 0, 0)) };
