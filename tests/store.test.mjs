import test from "node:test";
import assert from "node:assert/strict";

const disk = new Map(); globalThis.localStorage = { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, v), removeItem: (k) => disk.delete(k) };
const { store } = await import("../app/static/js/store.js");

test("real data is saved, by day", () => {
  store.setMe({ name: "Asha" }); store.setWater("2026-12-28", 3); store.setWater("2026-12-28", 99); store.addWeight("2026-12-28", 61.5); store.addWeight("2026-12-28", 61);
  const d = JSON.parse(disk.get("ek-aur")); assert.equal(d.me.name, "Asha"); assert.equal(d.water["2026-12-28"], 20); assert.deepEqual(d.weight, [{ day: "2026-12-28", kg: 61 }]);
});
test("a pain is one entry until it is gone", () => {
  store.setPain("knee", "2026-12-26"); store.setPain("knee", "2026-12-28"); assert.equal(store.pains.length, 1); assert.deepEqual([store.pains[0].first, store.pains[0].last], ["2026-12-26", "2026-12-28"]);
  store.setPain("knee", "2026-12-29", true); store.setPain("knee", "2027-01-20"); assert.equal(store.pains.length, 2);
});
test("the export leaves the key out", () => { store.setKey("secret"); assert.ok(!store.export().includes("secret")); });
test("the made-up sample never touches saved data", () => {
  const before = disk.get("ek-aur"); store.use({ me: { name: "Riya" } });
  store.setMe({ name: "Riya2" }); store.setWater("2026-12-28", 1); store.addFood({ at: 1, day: "2026-12-28", items: [] }); store.addDay({ day: "2026-12-28", moves: [] }); store.setPain("back", "2026-12-28"); store.wipe();
  assert.equal(disk.get("ek-aur"), before);
});

test("watching a pain never undoes a plan that already rests it", () => {
  store.setPain("hip", "2026-12-28", false, true); const p = () => store.pains.find((x) => x.place === "hip"); assert.equal(p().watch, true); store.setPain("hip", "2026-12-29"); assert.equal(p().watch, undefined); store.setPain("hip", "2026-12-29", false, true); assert.equal(p().watch, undefined);
});
