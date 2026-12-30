import * as THREE from 'three';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), S = V(), T = V(), D = V(), E = V(), P = V(), r0 = V(), r1 = V(), k = V(), qp = Q(), qa = Q(), qd = Q(), M = new THREE.Matrix4(), X = V(), Y = V(), Z = V();
/** Otočí kosť tak, aby jej potomok smeroval do `ciel` (smer vo svete). `rodic` je otočenie rodiča vo svete, výsledok sa doň zapíše. */
function namier(kost, potomok, smer, rodic) { r0.copy(potomok.position).normalize().applyQuaternion(rodic); qd.setFromUnitVectors(r0, smer); qa.copy(qd).multiply(rodic); kost.quaternion.copy(rodic).invert().multiply(qa); rodic.copy(qa); }
/**
 * Natiahne ruku k bodu vo svete. `strana` je prípona kostí (L, R, 2L, 2R), `lakot` smer, kam sa ohne lakeť.
 * S `drzi` (kam ukazujú prsty) ruka obopne zvislú tyč, ktorá prechádza bodom; bez neho pokračuje v smere predlaktia.
 */
export function natiahni(rig, strana, bod, lakot, drzi) {
  const B = rig.b, arm = B['arm' + strana], fore = B['fore' + strana], hand = B['hand' + strana]; if (!arm) return; arm.parent.updateWorldMatrix(true, false); arm.parent.getWorldQuaternion(qp); arm.parent.getWorldScale(k); S.copy(arm.position).applyMatrix4(arm.parent.matrixWorld); T.copy(bod);
  if (drzi) { Z.set(0, 1, 0); Y.copy(drzi).negate(); X.crossVectors(Y, Z); T.addScaledVector(Y, 0.068 * k.x).addScaledVector(X, (strana.endsWith('L') ? 0.023 : -0.023) * k.x); }
  const a = fore.position.length() * k.x, b = hand.position.length() * k.x; D.subVectors(T, S); const d = Math.min(D.length(), (a + b) * 0.995); D.normalize(); const c = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))); P.copy(lakot).addScaledVector(D, -lakot.dot(D)).normalize();
  E.copy(D).multiplyScalar(a * c).addScaledVector(P, a * Math.sqrt(1 - c * c)); r1.copy(E).normalize(); namier(arm, fore, r1, qp); r1.copy(D).multiplyScalar(d).sub(E).normalize(); namier(fore, hand, r1, qp);
  if (drzi) { M.makeBasis(X, Y, Z); qa.setFromRotationMatrix(M); hand.quaternion.copy(qp).invert().multiply(qa); } else hand.quaternion.identity();
}
