export function createPoseDebug(params, redraw) {
    if (params.get("poseDebug") !== "1") return null;
    let yaw = 0, pitch = 0.15, distance = 1.5;
    const panel = document.createElement("div");
    panel.style.cssText = "position:fixed;right:12px;top:12px;z-index:9999;background:#111e;color:white;padding:10px;border-radius:6px;font:12px sans-serif";
    panel.innerHTML = '<strong>Cupi pose debug</strong><div><button data-a="left">Left</button><button data-a="right">Right</button><button data-a="up">Up</button><button data-a="down">Down</button><button data-a="in">+</button><button data-a="out">-</button><button data-a="reset">Reset</button></div><pre style="margin:6px 0 0"></pre>';
    let enabled = true;
    let measureRequested = false, measured = "";
    let measuredPoint = null, measuredAt = -1;
    const marker = document.createElement("div");
    marker.style.cssText = "position:fixed;width:12px;height:12px;border:2px solid white;border-radius:50%;background:#f33;transform:translate(-50%,-50%);pointer-events:none;z-index:9998;display:none";
    document.body.appendChild(marker);
    const toggle = document.createElement("button"); toggle.textContent = "Morph ON"; panel.querySelector("div").appendChild(toggle);
    toggle.addEventListener("click", e => { e.stopPropagation(); enabled = !enabled; toggle.textContent = enabled ? "Morph ON" : "Morph OFF"; redraw(); });
    const measureButton = document.createElement("button"); measureButton.textContent = "Measure"; panel.querySelector("div").appendChild(measureButton);
    measureButton.addEventListener("click", e => { e.stopPropagation(); measureRequested = true; redraw(); });
    panel.querySelectorAll("button").forEach(b => { b.style.color = "#172d2a"; b.style.fontSize = "12px"; b.style.padding = "4px 6px"; });
    document.body.appendChild(panel);
    const stats = panel.querySelector("pre");
    panel.addEventListener("click", e => { const a = e.target.closest("button")?.dataset.a; if (!a) return; if (a === "left") yaw -= 0.3; if (a === "right") yaw += 0.3; if (a === "up") pitch = Math.min(1.35, pitch + 0.2); if (a === "down") pitch = Math.max(-1.35, pitch - 0.2); if (a === "in") distance = Math.max(0.25, distance * 0.8); if (a === "out") distance = Math.min(10, distance / 0.8); if (a === "reset") { yaw = 0; pitch = 0.15; distance = 1.5; } redraw(); });
    return (cam, actor, t) => {
        const bone = actor.joints.get("Forearm.L")?.[0];
        if (!bone) { stats.textContent = "Forearm.L not found"; return; }
        const target = bone.getWorldPosition(cam.position.clone()), c = Math.cos(pitch);
        cam.position.set(target.x + distance * Math.sin(yaw) * c, target.y + distance * Math.sin(pitch), target.z + distance * Math.cos(yaw) * c);
        cam.lookAt(target);
        if (!enabled && actor.poseTrial) for (const [mesh, i] of actor.poseTrial.targets) mesh.morphTargetInfluences[i] = 0;
        if (measureRequested) { measureRequested = false; measured = enabled && actor.poseTrial ? measureCupiMorph(actor, cam, t, point => { measuredPoint = point; measuredAt = t; }) : "Enable morph and driver to measure"; }
        const canvas = document.querySelector("canvas");
        if (measuredPoint && enabled && Math.abs(t - measuredAt) < 0.001 && canvas) {
            cam.updateMatrixWorld();
            const p = measuredPoint.clone().project(cam), r = canvas.getBoundingClientRect();
            marker.style.left = `${r.left + (p.x + 1) * r.width / 2}px`;
            marker.style.top = `${r.top + (1 - p.y) * r.height / 2}px`;
            marker.style.display = Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && Math.abs(p.z) <= 1 ? "block" : "none";
        } else marker.style.display = "none";
        let value = null, count = 0;
        actor.scene.traverse(o => { const i = o.morphTargetDictionary?.["ElbowBend.L"]; if (i !== undefined && o.morphTargetInfluences) { if (value === null) value = o.morphTargetInfluences[i]; count++; } });
        const fmt = q => [q.x, q.y, q.z, q.w].map(v => v.toFixed(3)).join(", ");
        const p = actor.poseTrial;
        stats.textContent = `t ${t.toFixed(2)} | driver ${p ? "on" : "off"}\nlocal xyzw: ${fmt(bone.quaternion)}\ndelta xyzw: ${p?.delta ? fmt(p.delta) : "n/a"}\nElbowBend.L: ${value === null ? "n/a" : value.toFixed(3)} (${count} targets)\nyaw ${yaw.toFixed(2)} pitch ${pitch.toFixed(2)} distance ${distance.toFixed(2)}`;
        if (measured) stats.textContent += "\n" + measured;
    };
}


function measureCupiMorph(actor, cam, t, setPeak) {
    actor.scene.updateMatrixWorld(true);
    let n = 0, total = 0, max = 0, peak = null;
    const a = cam.position.clone(), b = a.clone();
    for (const [mesh, index] of actor.poseTrial.targets) {
        const pos = mesh.geometry.attributes.position, morph = mesh.geometry.morphAttributes.position?.[index];
        if (!pos || !morph || !mesh.getVertexPosition) continue;
        const influence = mesh.morphTargetInfluences[index];
        if (mesh.skeleton) mesh.skeleton.update();
        const relative = mesh.geometry.morphTargetsRelative;
        try {
            for (let j = 0; j < pos.count; j++) {
                const dx = morph.getX(j) - (relative ? 0 : pos.getX(j));
                const dy = morph.getY(j) - (relative ? 0 : pos.getY(j));
                const dz = morph.getZ(j) - (relative ? 0 : pos.getZ(j));
                if (dx * dx + dy * dy + dz * dz < 1e-16) continue;
                mesh.morphTargetInfluences[index] = 0;
                mesh.getVertexPosition(j, a).applyMatrix4(mesh.matrixWorld);
                mesh.morphTargetInfluences[index] = influence;
                mesh.getVertexPosition(j, b).applyMatrix4(mesh.matrixWorld);
                const d = a.distanceTo(b); total += d; n++;
                if (d > max) { max = d; peak = b.clone(); }
            }
        } finally { mesh.morphTargetInfluences[index] = influence; }
    }
    setPeak(peak);
    return n ? `t=${t.toFixed(2)} vertices=${n} max=${max.toFixed(5)} mean=${(total / n).toFixed(5)} world units\npeak xyz=${peak ? [peak.x, peak.y, peak.z].map(v => v.toFixed(3)).join(", ") : "none"}` : "No affected target vertices";
}