import test from "node:test";
import assert from "node:assert/strict";
import { socialPost } from "../src/lib/social-post.ts";
import { instagramPreview, xPreview } from "../src/lib/read-post.ts";
import { sharedLink } from "../src/app/workbench/thoughts.ts";
import { findRelated } from "../src/app/workbench/semantic.ts";
import { thoughtGraph } from "../src/app/workbench/thought-graph.ts";

test("Shares retain original destinations but previews only receive a canonical post identifier", () => {
  const groups = [
    [
      "https://www.instagram.com/share/reel/Ab_C-12/",
      ["https://instagram.com/share/reel/Ab_C-12/?igsh=private"],
    ],
    [
      "https://www.instagram.com/reel/A_B-3/",
      ["https://instagram.com/reel/A_B-3?tracking=123"],
    ],
    [
      "https://x.com/i/status/123",
      [
        "https://x.com/test/status/123?s=4",
        "https://mobile.twitter.com/test/status/123/photo/1",
        "https://twitter.com/i/web/status/123",
      ],
    ],
    [
      "https://www.youtube.com/watch?v=a_B-cde1234",
      [
        "https://youtu.be/a_B-cde1234?si=abc",
        "https://youtube.com/shorts/a_B-cde1234",
        "https://m.youtube.com/watch?v=a_B-cde1234&t=15",
      ],
    ],
    [
      "https://www.pinterest.com/pin/123456/",
      [
        "https://www.pinterest.es/pin/123456/sent/?invite_code=abc",
        "https://in.pinterest.com/pin/title--123456/",
      ],
    ],
    ["https://pin.it/Abc123", ["https://pin.it/Abc123?sender=abc"]],
  ];
  for (const [canonical, inputs] of groups)
    for (const url of [...inputs, canonical]) {
      assert.equal(socialPost(url)?.url, canonical);
      assert.equal(sharedLink("#capture=" + encodeURIComponent(url)), url);
    }
  for (const url of [
    "https://x.com.evil.test/a/status/123",
    "https://x.com:500/a/status/123",
    "https://evil.test@instagram.com/reel/abc/",
    "https://pin.it/../abc",
    "javascript:alert(1)",
    "https://youtube.com/watch?v=abc",
    "https://www.instagram.com/accounts/login/",
    "http://127.0.0.1/",
    "https://x.com/user/status/abc",
    "https://www.pinterest.com/user/ideas",
  ])
    assert.equal(socialPost(url), undefined, url);
});

test("Provider markup becomes plain text and approved thumbnails only", () => {
  const preview = instagramPreview(
    '<meta content="27 likes - sam on June 1, 2025: &quot;Music &amp; travel&quot;." property="og:description"><meta property="og:image" content="https://scontent.cdninstagram.com/photo.jpg?a=1&amp;b=2">',
  );
  assert.equal(preview.caption, "Music & travel");
  assert.equal(preview.author, "sam");
  assert.equal(
    preview.image,
    "https://scontent.cdninstagram.com/photo.jpg?a=1&b=2",
  );
  const alt = instagramPreview(
    '<img class="EmbeddedMediaImage" src="https://cdninstagram.com.fake.test/test"><div class="Caption"><a class="CaptionUsername">sam</a>Guitar<br>practice<div class="CaptionComments">comment</div></div>',
  );
  assert.equal(alt.image, undefined);
  assert.equal(alt.caption, "Guitar\npractice");
  assert.equal(
    xPreview(
      "<p>Make <b>music</b> &amp; art.</p><script>ignored()</script>",
      "sam",
    ).caption,
    "Make music & art.",
  );
});

test("A caption connects a link-only post without changing saved words or crossing workspaces", async () => {
  const post = {
    id: "post",
    revision: 1,
    body: "https://x.com/demo/status/123",
  };
  const note = {
    id: "note",
    revision: 1,
    body: "Try an instrument tuning tool.",
  };
  const caption = "Detect the pitch of guitar strings.";
  const items = [post, note, { ...note, id: "work", meta: { work: true } }];
  const matches = await findRelated(
    [{ ...post, body: post.body + "\n" + caption }, ...items.slice(1)],
    new AbortController().signal,
    async () => new Float32Array([1, 0]),
  );
  const graph = thoughtGraph(items, matches, new Map([[post.id, { caption }]]));
  assert.equal(graph.nodes.get(post.id).label, caption);
  assert.equal(graph.nodes.get(post.id).entry.body, post.body);
  assert.equal(graph.edges.length, 1);
  assert.equal(graph.nodes.get("work").neighbors.size, 0);
});
