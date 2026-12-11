const crypto = require("node:crypto");

function hash32(input) {
  const digest = crypto.createHash("sha256").update(String(input)).digest();
  return digest.readUInt32BE(0);
}

class ConsistentHashRing {
  constructor(virtualNodes = 100) {
    this.virtualNodes = virtualNodes;
    this.ring = []; // Sorted [{ hash, node }]
    this.nodes = new Set();
  }

  addNode(node) {
    if (this.nodes.has(node)) return this;
    this.nodes.add(node);
    for (let i = 0; i < this.virtualNodes; i++) {
      this.ring.push({ hash: hash32(`${node}#vnode-${i}`), node });
    }
    this.ring.sort((a, b) => a.hash - b.hash);
    return this;
  }

  removeNode(node) {
    if (!this.nodes.has(node)) return this;
    this.nodes.delete(node);
    this.ring = this.ring.filter((entry) => entry.node !== node);
    return this;
  }

  _findIndex(targetHash) {
    let lo = 0;
    let hi = this.ring.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (this.ring[mid].hash === targetHash) return mid;
      if (this.ring[mid].hash < targetHash) lo = mid + 1;
      else hi = mid - 1;
    }
    return lo >= this.ring.length ? 0 : lo;
  }

  getNode(key) {
    if (this.ring.length === 0) return null;
    const idx = this._findIndex(hash32(key));
    return this.ring[idx].node;
  }

  getReplicas(key, count = 2) {
    if (this.ring.length === 0) return [];
    const limit = Math.min(count, this.nodes.size);
    const replicas = [];
    const seen = new Set();
    let idx = this._findIndex(hash32(key));

    while (replicas.length < limit) {
      const candidate = this.ring[idx].node;
      if (!seen.has(candidate)) {
        seen.add(candidate);
        replicas.push(candidate);
      }
      idx = (idx + 1) % this.ring.length;
    }
    return replicas;
  }
}

if (require.main === module) {
  const ring = new ConsistentHashRing(120);
  ring.addNode("cache-eu-1").addNode("cache-us-1").addNode("cache-af-1");

  const keys = Array.from({ length: 1000 }, (_, i) => `session:${i}`);
  const before = new Map(keys.map((k) => [k, ring.getNode(k)]));

  ring.addNode("cache-ap-1");
  let moved = 0;
  for (const k of keys) {
    if (before.get(k) !== ring.getNode(k)) moved++;
  }

  console.log("Sample key routing:", {
    "session:42": ring.getNode("session:42"),
    replicas: ring.getReplicas("session:42", 3),
  });
  console.log(`Keys remapped after adding 4th node: ${moved}/1000 (${((moved / 1000) * 100).toFixed(1)}%)`);
}

module.exports = { ConsistentHashRing, hash32 };
