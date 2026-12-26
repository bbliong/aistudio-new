import test from "node:test";
import assert from "node:assert/strict";
import {BLUEY_POPO_SAMPLES, evaluateBlueyPopoScene} from "../engine/bluey_popo_samples.js";
import {lidCues, sampleLids} from "../tools/production/gendong-lids.js";

test("Gendong uses existing, nonoverlapping expression clips on each cat", () => {
  const ids = new Set(BLUEY_POPO_SAMPLES.map(s => s.id));
  for (const [role,cues] of Object.entries(lidCues)) {
    let previousEnd = 0;
    for (const [start,end,id] of cues) {
      assert.ok(ids.has(id), id);
      assert.ok(start >= previousEnd && start < end && end <= 38, role);
      previousEnd = end;
      for (const phase of [.18,.5,.78]) {
        const face = evaluateBlueyPopoScene(id,phase,end-start).face;
        const lids = sampleLids(role,start+phase*(end-start),1);
        for (const side of ["L","R"]) {
          if (face.eyesClosed || Math.max(face["blinkTop"+side],face["blinkBot"+side]) < .3) continue;
          for (const [key,source] of [["BlinkTop","blinkTop"],["BlinkBottom","blinkBot"],["Squnt","squnt"]]) {
            assert.ok(Math.abs(lids["bluey."+key+side]-face[source+side]) < 1e-8, id);
          }
        }
      }
    }
  }
});

test("Ireng winks with a sealed left lid, then both kids laugh", () => {
  const wink = sampleLids("ireng",17.34,1);
  assert.equal(wink["bluey.BlinkTopL"],0);
  assert.equal(wink["bluey.BlinkBottomL"],0);
  assert.ok(wink["bluey.BlinkTopR"] > .9);
  for (const role of ["poncat","ireng"]) {
    assert.deepEqual(sampleLids(role,19.95,1), sampleLids(role,0,0));
  }
});

test("Only eyelids are animated, and directed blinks win on every frame", () => {
  for (const role of ["bambang","ireng","poncat"]) {
    const shut = sampleLids(role,0,0);
    for (let f=0;f<912;f++) {
      const lids = sampleLids(role,f/24,1);
      assert.equal(Object.keys(lids).length,10);
      for (const [key,value] of Object.entries(lids)) {
        assert.match(key,/^bluey\.(BlinkTop|BlinkBottom|Squnt|KedipBuka|LashesKedip)[LR]$/);
        assert.ok(value >= 0 && value <= 1,key);
      }
      assert.deepEqual(sampleLids(role,f/24,0),shut);
    }
  }
});
