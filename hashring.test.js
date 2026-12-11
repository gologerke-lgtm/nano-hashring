const test = require("node:test");
const assert = require("node:assert/strict");
const { ConsistentHashRing } = require("./hashring");

test("ConsistentHashRing routes deterministically, provides distinct replicas, and minimizes remapping", () => {
  const ring = new ConsistentHashRing(150);
  ring.addNode("n1").addNode("n2").addNode("n3");

  const primary = ring.getNode("order:9001");
  const replicas = ring.getReplicas("order:9001", 3);
  assert.equal(replicas[0], primary);
  assert.equal(new Set(replicas).size, 3);

  const sampleKeys = Array.from({ length: 500 }, (_, i) => `item:${i}`);
  const initialOwners = sampleKeys.map((k) => ring.getNode(k));

  ring.addNode("n4");
  const moved = sampleKeys.filter((k, idx) => ring.getNode(k) !== initialOwners[idx]).length;
  assert.ok(moved > 50 && moved < 220, `Expected ~25% remapped, got ${moved}/500`);

  ring.removeNode("n4");
  const restoredOwners = sampleKeys.map((k) => ring.getNode(k));
  assert.deepEqual(restoredOwners, initialOwners);
});
