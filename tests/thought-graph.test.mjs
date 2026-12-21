import test from "node:test";
import assert from "node:assert/strict";
import {
  thoughtGraph,
  layoutGraph,
  connector,
  edgePorts,
} from "../src/app/workbench/thought-graph.ts";

const note = (id, meta = {}) => ({
  id,
  body: id + "\ntext",
  meta,
  revision: 1,
});
const suggestion = { a: "a", b: "b", ra: 1, rb: 1, words: ["phone", "guitar"] };

test("Every saved thought appears once, even when isolated. Folders never become nodes", () => {
  const graph = thoughtGraph(
    [
      note("a", {
        collections: ["One", "Two", "One"],
        links: ["a", "b", "c", "deleted"],
      }),
      note("b", { collections: ["One"], work: true, replyTo: "a" }),
      note("c", { draft: true, collections: ["One"] }),
      note("d"),
    ],
    [suggestion],
  );
  assert.equal(graph.count, 3);
  assert.equal(graph.nodes.size, 3);
  assert.equal(graph.edges.length, 0);
  assert.equal(graph.nodes.get("d").neighbors.size, 0);
  assert.equal(graph.nodes.get("a").neighbors.size, 0);
  assert.equal(graph.nodes.has("c"), false);
  for (const { from, to } of graph.edges)
    assert.deepEqual([...to.neighbors.keys()], [from.id]);
});

test("Replies, links and suggestions use one edge and explain both directions", () => {
  const a = note("a", { links: ["b"] });
  const b = note("b", { replyTo: "a", links: ["a"] });
  const graph = thoughtGraph([a, b], [suggestion]);
  assert.equal(graph.edges.length, 1);
  assert.equal(graph.nodes.get("b").neighbors.get("a"), "In reply to");
  assert.equal(graph.nodes.get("a").neighbors.get("b"), "Reply");
  assert.equal(graph.edges[0].suggested, false);
  assert.equal(
    thoughtGraph([a, note("b")], [suggestion])
      .nodes.get("b")
      .neighbors.get("a"),
    "Linked",
  );
  assert.equal(
    thoughtGraph([note("a"), note("b")], [suggestion]).edges[0].suggested,
    true,
  );
  assert.equal(
    thoughtGraph([note("a"), note("b")], [{ ...suggestion, ra: 0 }]).edges
      .length,
    0,
  );
});

test("Layouts retain every endpoint at phone and desktop proportions", () => {
  for (const count of [0, 1, 16, 150, 512]) {
    const entries = Array.from({ length: count }, (_, i) =>
      note(String(i), { links: [String((i + 1) % count)] }),
    );
    const graph = thoughtGraph(entries, []);
    for (const aspect of [0.45, 2]) {
      const { points, positions, lines } = layoutGraph(graph, aspect);
      assert.equal(points.length, count);
      assert.equal(new Set(points.map((p) => p.x + "," + p.y)).size, count);
      assert(points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
      assert.equal(lines.length, count > 1 ? count : 0);
      for (const { from, to } of lines) {
        assert.equal(from, positions.get(from.id));
        assert.equal(to, positions.get(to.id));
      }
    }
  }
});

test("Curves attach to facing sides of cards and reverse cleanly", () => {
  for (const [x, y, start, end] of [
    [250, 15, [80, 0], [170, 15]],
    [10, 160, [0, 24], [10, 136]],
    [-50, -100, [0, -24], [-50, -76]],
  ]) {
    const curve = connector(0, 0, x, y, 160, 48);
    assert.deepEqual(curve.start, start);
    assert.deepEqual(curve.end, end);
    const reverse = connector(x, y, 0, 0, 160, 48);
    assert.deepEqual(reverse.start, end);
    assert.deepEqual(reverse.end, start);
  }
});

test("Several links on one side get distinct ordered ports even with mixed directions", () => {
  const hub = { id: "hub", x: 0, y: 0 };
  const lines = [-60, 0, 60].map((x, i) => {
    const other = { id: String(i), x, y: -120 };
    return i === 1 ? { from: other, to: hub } : { from: hub, to: other };
  });
  const offsets = edgePorts(lines, 160, 48);
  const ports = lines.map(({ from, to }, i) => {
    const curve = connector(from.x, from.y, to.x, to.y, 160, 48, offsets[i]);
    return from === hub ? curve.start : curve.end;
  });
  assert.deepEqual(ports, [
    [-24, -24],
    [0, -24],
    [24, -24],
  ]);
});
