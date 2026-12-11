# NanoHashRing — Zero-Dependency Node.js Consistent Hashing Ring

A deterministic consistent hashing ring in pure Node.js featuring SHA-256 32-bit ring projection, configurable virtual nodes (vnodes), binary-search lookup, and distinct replica placement.

## Architecture & Modules
- **Consistent Hashing Engine (`hashring.js`)**: `ConsistentHashRing` with virtual node balancing, clockwise binary-search routing, and distinct physical-node replica selection.
- **Automated Regression Suite (`hashring.test.js`)**: `node:test` verification asserting deterministic replica sets, minimal key migration (~25%) when scaling from 3 to 4 nodes, and exact restoration on node removal.
