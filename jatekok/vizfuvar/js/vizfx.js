/* Vízsugár részecskékkel: lefejtés, utcamosó szórócső, a tank vízágyúja. Egyetlen pontfelhő, gravitációval, a talajon szétfröccsen. */
import * as THREE from 'three';
export function createSpray(scene, ground) { const N = 2600, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N); let k = 0;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setDrawRange(0, N);
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 1, 16, 16, 15); gr.addColorStop(0, 'rgba(220,240,255,1)'); gr.addColorStop(1, 'rgba(160,210,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  const m = new THREE.PointsMaterial({ size: .7, map: new THREE.CanvasTexture(c), transparent: true, opacity: .75, depthWrite: false, color: 0xd8ecff }), pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); for (let i = 0; i < N; i++) pos[i * 3 + 1] = -1e5;
  return { /* o: kiindulási pont, d: irány (egységvektor), seb, szoras, db */
    emit(o, d, seb, szoras, db) { for (let n = 0; n < db; n++) { const i = k = (k + 1) % N; pos[i * 3] = o.x; pos[i * 3 + 1] = o.y; pos[i * 3 + 2] = o.z;
      vel[i * 3] = (d.x + (Math.random() - .5) * szoras) * seb; vel[i * 3 + 1] = (d.y + (Math.random() - .5) * szoras * .6) * seb; vel[i * 3 + 2] = (d.z + (Math.random() - .5) * szoras) * seb; life[i] = 2.4; } },
    update(dt) { for (let i = 0; i < N; i++) { if (life[i] <= 0) continue; life[i] -= dt; vel[i * 3 + 1] -= 9.81 * dt; pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        if (pos[i * 3 + 1] < ground(pos[i * 3], pos[i * 3 + 2])) { if (vel[i * 3 + 1] < -2 && Math.random() < .5) { vel[i * 3 + 1] *= -.25; vel[i * 3] *= .3; vel[i * 3 + 2] *= .3; } else { life[i] = 0; pos[i * 3 + 1] = -1e5; } } if (life[i] <= 0) pos[i * 3 + 1] = -1e5; }
      g.attributes.position.needsUpdate = true; } }; }
